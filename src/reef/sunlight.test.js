import test from 'node:test';
import assert from 'node:assert/strict';
import { WIDTH } from './layout.js';
import { createSunlight, refract, waterScale } from './sunlight.js';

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

test('Retina water keeps a bounded backing store even at extreme pixel densities', () => {
    assert.equal(waterScale(), 1);
    assert.equal(waterScale(0.6), 1);
    assert.equal(waterScale(1.1), 1);
    assert.equal(waterScale(1.2), 1.25);
    assert.equal(waterScale(1.45), 1.5);
    assert.equal(waterScale(4), 1.5);
});

test('sunlight finds the painted shaft at every density and mirrors it across the full width', () => {
    const reused = [[], []];
    for (const scale of [1, 1.25, 1.5]) {
        for (const flip of [0, 1]) {
            const width = WIDTH * scale, height = 352 * scale;
            const water = new Uint8ClampedArray(4 * width * height);
            const index = (x, y) => (y * width + (flip ? width - 1 - x : x)) * 4;
            // A warm patch on the third beam and a second outside it.
            for (const x of [378, 1160]) {
                for (let j = -2; j <= 2; j++) {
                    for (let i = -2; i <= 2; i++) {
                        water.set([219, 235, 208, 255], index(Math.round(x * scale) + i, 100 * scale + j));
                    }
                }
            }
            const images = reused[flip];
            const scene = { add: { image: () => {
                assert.equal(scale, 1, 'the same eight sprites should survive a live resolution change');
                return {
                    setTexture() { return this; },
                    setOrigin(x, y) { this.originY = y; return this; },
                    setScale(s) { this.scaleY = s; return this; },
                    setDepth() { return this; }
                };
            } } };
            const frames = [];
            const shine = createSunlight({
                scene, plan: { seed: flip }, offsetX: 448, waterScale: scale,
                canvas(key, w, h) {
                    assert.equal(w, 672 * scale);
                    assert.equal(h, height);
                    return {
                        key, refresh() {},
                        context: { createImageData: () => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {} },
                        texture: { add(name, source, x, y, fw, fh) {
                            assert.ok(x >= 0 && y >= 0 && x + fw <= w && y + fh <= h);
                            assert.ok([x, y, fw, fh].every(Number.isInteger));
                            frames.push(fh);
                        } }
                    };
                }
            }, {
                getImageData(x, y, w, h) {
                    assert.deepEqual([x, y, w, h], [0, 0, width, height]);
                    return { data: water };
                },
                putImageData() {}
            }, images);
            shine(8.2);
            const sample = x => water[index(Math.round(x * scale), 100 * scale)];
            assert.ok(sample(378) < 200);
            assert.equal(sample(1160), 219);
            assert.equal(images.length, 8);
            assert.ok(Math.abs(images[2].x - 448 - (flip ? WIDTH - 396 : 396)) < 6);
            for (const [i, image] of images.entries()) {
                assert.equal(Math.sign(image.scaleX), flip ? -1 : 1);
                assert.ok(Math.abs(image.originY * frames[i] * image.scaleY - 80) < 1e-6);
                assert.ok(Math.abs(Math.abs(image.scaleX * scale * 0.5) - 1) < 0.08);
            }
        }
    }
});
