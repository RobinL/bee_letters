import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { closeView, explore } from './explore.js';

test('the detail view pans all the way to each painted edge on phones and tablets', () => {
    for (const aspect of [0.45, 0.5, 0.8, 1, 1.75, 7/3, 3.2]) {
        const a = closeView(aspect, -10000, -4000);
        const b = closeView(aspect, 4000, 10000);
        assert.ok(a.width <= 1344 && a.height <= 768);
        assert.equal(a.x - a.width / 2, 0);
        assert.equal(a.y - a.height / 2, 0);
        assert.equal(b.x + b.width / 2, 1344);
        assert.equal(b.y + b.height / 2, 768);
        assert.ok(Math.abs(b.width / b.height - aspect) < 1e-6);
    }
});

test('wheel and pinch keep their anchor under the pointer until an edge is reached', () => {
    for (const aspect of [0.46, 1.1, 1.75, 2.3]) {
        for (const zoom of [1, 1.25, 2.6, 3.6, 12]) {
            const { width, height } = closeView(aspect, 672, 384, zoom);
            for (const [u, v] of [[0.25, 0.2], [0.72, 0.94], [0.5, 0.5]]) {
                const x = 672 + (u - 0.5) * width;
                const y = 384 + (v - 0.5) * height;
                const view = closeView(aspect, x, y, zoom, u, v);
                assert.ok(Math.abs(view.x - 672) < 0.000001);
                assert.ok(Math.abs(view.y - 384) < 0.000001);
                assert.ok(view.zoom <= 3.6 && view.zoom >= 1);
                const edge = closeView(aspect, 4000, -480, zoom, u, v);
                assert.ok(edge.x + width / 2 <= 1344.000001);
                assert.equal(edge.y, height / 2);
            }
        }
    }
});

function board(t, maxTouchPoints = 0) {
    const before = [globalThis.window, globalThis.document];
    t.after(() => {
        for (const [i, key] of ['window', 'document'].entries()) {
            if (before[i]) globalThis[key] = before[i];
            else delete globalThis[key];
        }
    });
    globalThis.window = Object.assign(new EventTarget(), {
        navigator: { maxTouchPoints }, devicePixelRatio: 1, matchMedia: () => ({ matches: false })
    });
    globalThis.document = { getElementById: () => null };
    let measures = 0, changes = 0;
    const canvas = Object.assign(new EventTarget(), {
        style: {}, parentElement: { clientWidth: 1200, clientHeight: 600 },
        getBoundingClientRect() {
            measures++;
            return camera.width === 1200
                ? { left: 0, top: 0, width: 1200, height: 600 }
                : { left: 100, top: 80, width: 1000, height: 500 };
        }
    });
    const camera = {
        width: 1792, height: 768,
        getWorldPoint: (x, y) => ({ x, y }),
        setSize(w, h) { this.width = w; this.height = h; return this; },
        setZoom() { return this; }, centerOn() {}, preRender() {}
    };
    const scene = {
        cameras: { main: camera }, game: { canvas }, events: new EventEmitter(),
        garden: { offsetX: 448 }, input: new EventEmitter(),
        scale: { getParentBounds() {}, setGameSize() {} }
    };
    const explorer = explore(scene, { setAttribute() {} }, () => {}, undefined, () => changes++);
    function send(type, props) {
        const event = Object.assign(new Event(type, { cancelable: true }), props);
        canvas.dispatchEvent(event);
        return event.defaultPrevented;
    }
    return { scene, explorer, send, counts: () => [measures, changes] };
}

test('Safari pinch keeps the original point through canvas resize and uses cumulative scale', t => {
    const { explorer, send, counts, scene } = board(t);
    assert.ok(send('gesturestart', { clientX: 700, clientY: 380 }));
    assert.ok(explorer.panning);
    send('gesturechange', { scale: 1 });
    assert.ok(!explorer.zoomed);
    for (const scale of [1.5, 2, 2.3]) {
        assert.ok(send('gesturechange', { scale }));
        const { x, y, width, height, zoom } = explorer.view;
        assert.equal(zoom, scale);
        assert.ok(Math.abs(x + (700 / 1200 - 0.5) * width - (0.6 * 1792 - 448)) < 1e-6);
        assert.ok(Math.abs(y + (380 / 600 - 0.5) * height - 0.6 * 768) < 1e-6);
    }
    send('gesturechange', { scale: 2.3 });
    assert.ok(send('wheel', { ctrlKey: true, deltaY: -80 }));
    assert.deepEqual(counts(), [2, 3]);
    assert.ok(send('gestureend'));
    assert.ok(!explorer.panning);
    assert.ok(!send('wheel', { metaKey: true, deltaY: -100 }));
    assert.ok(send('wheel', { clientX: 700, clientY: 380, deltaY: 80 }));
    assert.ok(explorer.view.zoom < 2.3);
    scene.events.emit('shutdown');
    assert.ok(!send('gesturestart', { clientX: 700, clientY: 380 }));
    assert.ok(!send('wheel', { deltaY: -100 }));
});

test('inward gestures restore the board and a window blur cancels a trackpad pinch', t => {
    const { explorer, send, scene } = board(t);
    scene.input.activePointer = { x: 1100, y: 412 };
    send('gesturestart');
    send('gesturechange', { scale: 2 });
    send('gestureend');
    send('gesturestart');
    send('gesturechange', { scale: 0.8 });
    assert.equal(explorer.view.zoom, 1.6);
    send('gesturechange', { scale: 0.4 });
    assert.ok(!explorer.zoomed);
    send('gesturestart');
    window.dispatchEvent(new Event('blur'));
    assert.ok(!send('gesturechange', { scale: 2 }));
    assert.ok(!explorer.zoomed);
});

test('iOS fingers control the pinch without a second zoom from WebKit gestures', t => {
    const { explorer, send } = board(t, 5);
    const fingers = dx => ({ targetTouches: [700 - dx, 700 + dx].map(clientX => ({ clientX, clientY: 380 })) });
    send('touchstart', fingers(50));
    assert.ok(!send('gesturestart'));
    assert.ok(!send('gesturechange', { scale: 2.7 }));
    assert.ok(!explorer.zoomed);
    send('touchmove', fingers(90));
    assert.equal(explorer.view.zoom, 1.8);
    send('touchend', { targetTouches: [] });
    assert.ok(!explorer.panning);
});
