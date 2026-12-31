import test from 'node:test';
import assert from 'node:assert/strict';
import { makeRig, swimmer } from './fish.js';
import { grid } from './grid.js';

test('a mirrored skin shares its bending edge and clips only cells entirely beyond the camera', () => {
    const { points, draw } = grid(3, 1, (i, j) => ({ x: 10 * i, y: 10 * j, u: i / 3, v: j }));
    const image = { x: 32, y: 25, scaleX: -1, scaleY: 1, rotation: 0, alpha: 0.5, frame: { glTexture: 'fish' } };
    const camera = {
        alpha: 0.5, scrollX: 17, scrollY: 21, x: 0, y: 0, width: 80, height: 40, addToRenderList() {},
        matrix: { a: 2, b: 0, c: 0, d: 2, e: 0, f: 0 }
    };
    let flushed = false;
    const quads = [];
    const pipeline = {
        shouldFlush: n => n > 12, flush() { flushed = true; },
        setGameObject() { assert.ok(flushed); return 2; },
        batchQuad(src, ...data) { quads.push(data); }
    };
    const renderer = { pipelines: { set: () => pipeline, preBatch() {}, postBatch() {} } };
    points[1].y = 1;
    draw(renderer, image, camera);
    assert.equal(quads.length, 2);
    assert.deepEqual(quads[0].slice(0, 12), [10, 10, 10, 28, 30, 28, 30, 8, 1 / 3, 0, 0, 1]);
    assert.deepEqual(quads[1].slice(0, 8), [-10, 8, -10, 28, 10, 28, 10, 10]);
    assert.deepEqual(quads[0].slice(-7), [0x3fffffff, 0x3fffffff, 0x3fffffff, 0x3fffffff, 0, 'fish', 2]);
});

function fish(still = false) {
    const images = [];
    function image() {
        const sprite = {
            width: 88, height: 46, visible: true,
            willRender() { return this.visible && this.alpha > 0; },
            setDepth(d) { this.depth = d; return this; },
            texture: { key: 'painting-wrasse' },
            setTexture(key) { this.texture.key = key; return this; },
            setVisible(v) { this.visible = v; return this; },
            setAlpha(a) { this.alpha = a; return this; },
            setScale(x, y) { this.scaleX = x; this.scaleY = y; return this; },
            setPosition(x, y) { this.x = x; this.y = y; return this; },
            setRotation(r) { this.rotation = r; return this; },
            setDisplaySize(w, h) { return this.setScale(w / this.width, h / this.height); },
            setFrame() { return this; }, setFlipX() { return this; }
        };
        images.push(sprite);
        return sprite;
    }
    const rig = { species: 'wrasse', width: 86, height: 44, still, turnX: 1, turnY: 1, key: 'reef-rig-wrasse' };
    const bounds = {};
    const pose = swimmer({ add: { image } }, rig, 240, -3, bounds);
    function seen(left) {
        const worldView = { x: left, right: left + 150, y: 0, bottom: 160 };
        return images.filter(a => a.willRender({ worldView })).length;
    }
    return { pose, seen, bounds };
}

test('a cropped swimmer keeps its guide position and reappears on a camera pan without an update', () => {
    for (const still of [false, true]) {
        const { pose, seen, bounds } = fish(still);
        pose(800, 128, 60, -1, 0.3, 2, 0.7);
        assert.equal(seen(500), 0);
        pose(860, 113, 60, -1, 0.35, 3, 0.7);
        assert.equal(seen(500), 0);
        assert.deepEqual([bounds.x, bounds.y, bounds.width, bounds.alpha], [860, 113, 60, 0.7]);
        assert.equal(seen(930), 1); // Only the edge of the tail has entered.
        assert.equal(seen(1000), 1);
        assert.equal(seen(1300), 0);
    }
});

test('both blended turning poses are culled, including the transition back to a flexing profile', () => {
    const { pose, seen } = fish();
    for (const turn of [0.31, -0.8]) {
        pose(800, 120, 48, turn, 0, 1, 0.9);
        assert.equal(seen(0), 0);
        assert.equal(seen(1020), 2);
        pose(800, 120, 48, turn, 0, 1, 0);
        assert.equal(seen(1020), 0);
    }
});

test('turn preparation can pause, then publish eight padded views in one compact texture', t => {
    const previous = globalThis.document;
    t.after(() => {
        if (previous) globalThis.document = previous;
        else delete globalThis.document;
    });
    const frames = [], copies = [];
    const data = (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) });
    const pen = {
        drawImage() {}, createImageData: data,
        getImageData(x, y, w, h) {
            const image = data(w, h);
            image.data.fill(255);
            return image;
        },
        putImageData(src, dx, dy, x, y, w, h) {
            copies.push([x + dx, y + dy, w, h]);
            const middle = src.width * Math.floor(y + h / 2);
            assert.equal(src.data[4 * (middle + x) + 3], 0);
            assert.equal(src.data[4 * (middle + x + w - 1) + 3], 0);
            assert.equal(src.data[4 * (middle + x + w / 2) + 3], 255);
        }
    };
    globalThis.document = { createElement: () => ({ getContext: () => pen }) };
    const textures = {
        get: () => ({ getSourceImage: () => ({ width: 400, height: 200 }) }),
        addImage(key, sheet) {
            assert.equal(copies.length, 8);
            assert.ok(sheet.width * sheet.height < 88 * 45 * 8 * 1.1);
            return { add(name, i, ...bounds) { frames.push(bounds); } };
        }
    };
    const scene = { sys: { game: { renderer: {} } }, textures };
    assert.equal(makeRig(scene, 'wrasse', true).prepare, undefined);
    const rig = makeRig(scene, 'wrasse');
    rig.prepare(-1);
    assert.equal(rig.key, undefined);
    assert.equal(frames.length, 0);
    rig.prepare();
    assert.equal(rig.prepare, null);
    assert.equal(rig.key, 'reef-rig-wrasse');
    assert.deepEqual(frames, copies);
    assert.ok(rig.turnX < 0.8 && rig.turnY < 0.8);
    for (let i = 0; i < 8; i += 2) {
        assert.equal(frames[i][0], 0);
        assert.equal(frames[i + 1][0], frames[i][2]);
    }
});
