import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH } from './layout.js';
import { createSunlight, refract } from './sunlight.js';

test('light narrows when it brightens and follows the same swell in a mirrored lagoon', () => {
    const beam = { anchor: 396, image: {}, x: 396 };
    const mirror = { ...beam, anchor: WIDTH - beam.x, image: {} };
    const angles = [];
    for (let step = 0; step < 1200; step++) {
        refract(beam, step / 60, 1);
        refract(mirror, step / 60, -1);
        const { x, y, rotation, scaleX, alpha } = beam.image;
        assert.ok(Math.abs(x + mirror.image.x - WIDTH) < 1e-6);
        assert.equal(rotation, -mirror.image.rotation);
        assert.equal(alpha, mirror.image.alpha);
        assert.ok(Math.abs(x - beam.anchor) < 6 && Math.abs(y - 80) < 1.3);
        assert.ok(alpha > 0.61 && alpha < 0.99 && (scaleX - 2) * (alpha - 0.8) <= 0);
        if (step > 0) assert.ok(Math.abs(rotation - angles.at(-1)) < 0.002);
        angles.push(rotation);
    }
    assert.ok(Math.min(...angles) < -0.05 && Math.max(...angles) > 0.05);
});

test('a single shared texture holds the light, leaving the blue water and unlit areas intact', () => {
    const rgba = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    const water = rgba(WIDTH, 352);
    const clear = [140, 209, 220, 255];
    for (let p = 0; p < water.data.length; p += 4) water.data.set(clear, p);
    const point = (x, y) => 4 * (y * WIDTH + x);
    for (const x of [378, 1160]) {
        for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
            water.data.set([219, 235, 208, 255], point(x + i, 100 + j));
        }
    }
    let writes = 0, frames = 0;
    const scene = { add: { image: () => ({
        setDepth() { return this; }, setScale() { return this; }, setOrigin() { return this; }
    }) } };
    const shine = createSunlight({
        scene, plan: { seed: 2 }, offsetX: 0,
        canvas: () => ({
            context: { createImageData: rgba, putImageData() { writes++; } },
            texture: { add() { frames++; } }, refresh() { writes++; }
        })
    }, { getImageData: () => water, putImageData() { writes++; } });
    assert.equal(frames, 8);
    assert.ok(water.data[point(378, 100)] < 200);
    assert.equal(water.data[point(1160, 100)], 219);
    assert.equal(water.data[point(396, 80)], clear[0]);
    const before = writes;
    for (let frame = 0; frame < 600; frame++) shine(frame / 60);
    assert.equal(writes, before);
});
