import test from 'node:test';
import assert from 'node:assert/strict';
import { bedLayers } from './bed.js';
import { planPatch } from './layout.js';
import { stamps } from './recordPaint.js';

const sizes = {
    blue: [201, 212], bowl: [212, 171], clay: [202, 212], lavender: [147, 212],
    barrow: [212, 137], hat: [212, 157], packet: [171, 212], trowel: [81, 212]
};
const art = key => ({ key, width: sizes[key][0], height: sizes[key][1] });

test('cropping preserves the original pots, props and tool tilts in saved patches', () => {
    for (const [seed, left, right, prop, side] of [
        [0, 'blue', 'bowl', 'barrow', -1],
        [42, 'blue', 'clay', 'barrow', 1],
        [1234567890, 'bowl', 'clay', 'hat', 1],
        [0xffffffff, 'clay', 'bowl', 'hat', -1]
    ]) {
        const { plots } = planPatch(9, seed);
        const layers = bedLayers(plots, art, seed);
        const props = new Map();
        for (const layer of layers) {
            for (const p of stamps(layer)) {
                const x = layer.left + p.x - Math.sin(p.angle) * p.height / 2;
                const y = layer.top + p.y + Math.cos(p.angle) * p.height / 2;
                props.set(p.key, { x, y, angle: p.angle, height: p.height });
            }
        }
        const check = (key, x, y, angle = 0) => {
            const p = props.get(key);
            assert.ok(Math.hypot(x - p.x, y - p.y) < 1e-6);
            assert.ok(Math.abs(angle - p.angle) < 1e-6);
        };
        assert.equal(props.size, 6);
        for (const plot of plots.filter(p => p.pot)) {
            const key = plot.x < 672 ? left : right;
            check(key, plot.x, plot.y + props.get(key).height * 0.83);
        }
        check('lavender', 865, 253);
        if (prop === 'barrow') check(prop, 543, 257);
        else check(prop, 555, 247, -0.13);
        check('packet', 672 - side * 560, 576, side * 0.17);
        check('trowel', 672 + side * 535, 580, -side * 0.73);
    }
});

test('the four small layers fit rotated cutouts and shadows on the same quarter-step pixel grid', () => {
    for (let i = 0; i < 48; i++) {
        const seed = Math.round(i * 0xffffffff / 47);
        const layers = bedLayers(planPatch(9, seed).plots, art, seed);
        assert.equal(layers.length, 4);
        assert.ok(layers.reduce((sum, b) => sum + b.width * b.height, 0) < 1344 * 768 * 0.1);
        for (const layer of layers) {
            const { left, top, width, height } = layer;
            assert.ok([left, top, width, height].every(n => n % 4 === 0));
            const inside = (x, y, dx, dy) => {
                assert.ok(x - dx >= 3 && x + dx <= width - 3);
                assert.ok(y - dy >= 3 && y + dy <= height - 3);
            };
            const images = stamps(layer);
            if (images.length > 1) assert.ok(['packet', 'trowel'].includes(images[1].key));
            for (const p of images) {
                const dx = (Math.abs(p.a) * p.width + Math.abs(p.c) * p.height) / 2;
                const dy = (Math.abs(p.b) * p.width + Math.abs(p.d) * p.height) / 2;
                inside(p.x, p.y, dx, dy);
                inside(p.x + p.c * p.height / 2, p.y + p.d * p.height / 2, p.width * 0.59, p.width * 0.118);
            }
        }
    }
});
