import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCrop } from './crops.js';
import { planPatch } from './layout.js';
import { liftPoint, pickingPoints, pickingTarget } from './picking.js';
import { stamps } from './recordPaint.js';

const art = key => ({ key, width: key.endsWith('potato') ? 93 : 42, height: 60 });

function ediblePlots(seed) {
    return planPatch(9, seed).plots.filter(p => !p.companion).map(plot => {
        const crop = makeCrop(plot, art);
        const rotation = plot.row || plot.support ? 0 : seed % 2 ? -0.057 : 0.064;
        return { plot, image: { rotation }, crop, points: pickingPoints(crop, art) };
    });
}

test('a tap at every ripe centre in the breeze lifts that exact item from its painted position', () => {
    for (let seed = 0; seed < 40; seed++) {
        const plants = ediblePlots(seed);
        for (const plant of plants) {
            const { crop, points } = plant;
            const ripe = stamps(crop, 1);
            assert.equal(points[0].item, crop.harvest);
            for (const { item } of points) {
                const point = liftPoint(plant, item);
                const description = item.key + ' in garden ' + seed;
                assert.ok(point.x > 0 && point.x < 1344 && point.y > 0 && point.y < 768, description);
                const target = pickingTarget(plants, point.x, point.y);
                assert.equal(target?.fruit, item, description);
                assert.ok(ripe.some(p => p.key === item.key && Math.abs(p.x - item.x) < 1e-6
                    && Math.abs(p.y - item.y) < 1e-6 && Math.abs(p.height - item.height) < 1e-6), description);
            }
        }
    }
});

test('taking a second fruit, then gathering the rest never collects the same fruit twice', () => {
    for (const plant of ediblePlots(3)) {
        const { points, crop } = plant;
        const key = crop.harvest.key;
        const count = picked => stamps(crop, 1, picked).filter(p => p.key === key).length;
        const full = count();
        const picked = new Set();
        plant.picked = picked;
        for (const { item } of [...points].reverse()) {
            const { x, y } = liftPoint(plant, item);
            assert.equal(pickingTarget([plant], x, y)?.fruit, item);
            picked.add(item);
            assert.notEqual(pickingTarget([plant], x, y)?.fruit, item);
            assert.equal(count(picked), full - picked.size);
        }
        assert.equal(pickingTarget([plant], plant.plot.x, plant.plot.y), undefined);
    }
});

test('small hands can tap root leaves, but empty lawn and flower margins stay clear', () => {
    for (const seed of [1, 16, 93, 740]) {
        const plants = ediblePlots(seed);
        for (const plant of plants.filter(p => p.crop.harvest.leaf)) {
            const { x, y } = plant.plot;
            assert.equal(pickingTarget(plants, x, y - 70)?.plant, plant);
        }
        assert.equal(pickingTarget(plants, 380, 410), undefined);
    }
});
