import test from 'node:test';
import { EventEmitter } from 'node:events';
import assert from 'node:assert/strict';
import { richDisplay, surface, closeSurface, watchSize } from './display.js';

function hardware(cores, memory, touch = false) {
    return {
        navigator: { hardwareConcurrency: cores, deviceMemory: memory },
        matchMedia() { return { matches: touch }; }
    };
}

test('a Retina notebook uses the physical pixels of both the board and the close-up', () => {
    for (const width of [1440, 1512, 1728, 1792, 1920]) {
        const box = { width, height: 940 };
        // Safari exposes core count but normally no memory hint.
        const rich = richDisplay(box, hardware(8, undefined));
        const normal = surface(1792, 768, box, 2, rich);
        assert.equal(normal.width, width * 2);
        assert.ok(Math.abs(normal.height - width * 2 * 768 / 1792) <= 1);
        const ratio = Math.min(2, normal.width / 1792);
        assert.ok(normal.paintScale >= ratio && normal.paintScale < ratio + 0.25);
        const zoom = closeSurface(width, box.height, 2, rich);
        assert.deepEqual(zoom, { width: width * 2, height: box.height * 2 });
    }
});

test('lighter paths for phones and limited hardware stay within their memory budgets', () => {
    const box = { width: 1728, height: 1000 };
    assert.ok(!richDisplay(box, hardware(2, 8)));
    assert.ok(!richDisplay(box, hardware(12, 2)));
    assert.ok(!richDisplay({ width: 844, height: 358 }, hardware(10, 8, true)));
    assert.ok(!richDisplay({ width: 420, height: 863 }, hardware(10, 8, true)));
    assert.ok(richDisplay({ width: 1024, height: 768 }, hardware(8, 8, true)));
    const limited = surface(1792, 768, box, 2, false);
    assert.equal(limited.paintScale, 1);
    assert.equal(limited.density, 1);
    for (const size of [surface(1792, 768, { width: 5120, height: 2880 }, 2, true),
        closeSurface(5120, 2880, 2, true)]) {
        assert.ok(size.width <= 4096 && size.width * size.height <= 9450000);
    }
});

test('changing displays at fixed window size refreshes once and releases the resolution listener', t => {
    let resize;
    const before = [globalThis.window, globalThis.ResizeObserver];
    t.after(() => {
        for (const [i, key] of ['window', 'ResizeObserver'].entries()) {
            if (before[i]) globalThis[key] = before[i];
            else delete globalThis[key];
        }
    });
    const media = new EventTarget();
    globalThis.window = { devicePixelRatio: 1, matchMedia: () => media };
    globalThis.ResizeObserver = class {
        constructor(fn) { resize = fn; }
        observe() {}
        disconnect() {}
    };
    const calls = [];
    const events = new EventEmitter();
    watchSize({ events }, { clientWidth: 1512, clientHeight: 940 }, () => calls.push(window.devicePixelRatio));
    resize();
    window.devicePixelRatio = 2;
    media.dispatchEvent(new Event('change'));
    resize();
    window.devicePixelRatio = 1;
    events.emit('preupdate', 800);
    events.emit('preupdate', 1600);
    events.emit('shutdown');
    window.devicePixelRatio = 2;
    media.dispatchEvent(new Event('change'));
    events.emit('preupdate', 3000);
    assert.equal(events.listenerCount('preupdate'), 0);
    assert.deepEqual(calls, [1, 2, 1]);
});

