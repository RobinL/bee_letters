import test from 'node:test';
import assert from 'node:assert/strict';
import { guestPainting } from './guestPainting.js';

function setup(t) {
    const previous = globalThis.document;
    t.after(() => {
        if (previous) globalThis.document = previous;
        else delete globalThis.document;
    });
    globalThis.document = {
        createElement: () => ({ getContext: () => ({ scale() {}, translate() {}, clearRect() {} }) })
    };
    const painted = [], live = new Map();
    let uploads = 0;
    const image = {
        willRender() { return this.alpha > 0; },
        setDepth() { return this; },
        setTexture(key) { this.key = key; return this; },
        setScale(s) { this.scale = s; return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setRotation(angle) { this.rotation = angle; return this; },
        setAlpha(a) { this.alpha = a; return this; },
        destroy() {}
    };
    const scene = {
        add: { image: () => image },
        textures: {
            addImage(key, canvas) {
                assert.ok(!live.has(key));
                live.set(key, canvas);
                uploads++;
                return { source: [{ update() { uploads++; } }] };
            },
            get: key => ({ getSourceImage: () => live.get(key) }),
            remove: key => live.delete(key)
        }
    };
    const body = guestPainting(scene, 'visitor', 336, 176, () => painted.push(image.x));
    function render(x = 0) {
        const result = image.willRender({ worldView: { x, y: 0, right: x + 200, bottom: 200 } });
        assert.equal(painted.length, uploads);
        assert.ok(live.size <= 1);
        return result;
    }
    return { body, scene, render, live, painted };
}

test('a hidden visitor keeps moving without drawing, then paints its current pose on return', t => {
    const { body, render, live, painted } = setup(t);
    body.move(0, 100, 80, 0);
    assert.ok(!render());
    body.move(0.3, 710, 80, 1);
    assert.ok(!render());
    assert.equal(live.size, 0);
    assert.ok(render(550));
    body.move(0.31, 711, 80, 1);
    assert.ok(render(550));
    assert.deepEqual(painted, [710]); // Between paint ticks.
    assert.ok(!render(0));
    body.move(0.32, 712, 80, 1);
    assert.ok(render(550));
    assert.deepEqual(painted, [710, 712]);
    for (let i = 1; i <= 60; i++) {
        body.move(0.32 + i / 60, 712 - i, 80, 1);
        assert.ok(!render(0));
    }
    assert.ok(render(300)); // The tail enters before the rest.
    assert.deepEqual(painted, [710, 712, 652]);
    body.destroy();
    assert.equal(live.size, 0);
});

test('still, Retina and close views share one correctly sized guest texture across resizes', t => {
    const { body, scene, render, live, painted } = setup(t);
    scene.displayDensity = 1.5;
    body.move(0, 120, 100, 1);
    render();
    const high = live.get('visitor-fine');
    assert.equal(high.width, 672);
    assert.equal(high.width * body.image.scale, 336);
    body.detail(true);
    render();
    scene.displayDensity = 1;
    render(600);
    render();
    assert.equal(painted.length, 1);
    body.detail(false);
    render(600);
    assert.equal(painted.length, 1);
    render();
    const low = live.get('visitor');
    assert.equal(low.width, 336);
    assert.equal(low.width * body.image.scale, 336);
    assert.equal(high.width, 1);
    scene.displayDensity = 1.2;
    render();
    assert.equal(low.width, 1);
    assert.equal(painted.length, 3);
    body.destroy();
    assert.equal(live.size, 0);
});
