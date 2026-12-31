import test from 'node:test';
import assert from 'node:assert/strict';
import { gardenRandom } from '../garden/planting.js';
import { makeCrop } from './crops.js';
import { planPatch } from './layout.js';
import { pickingPoints, pickingTarget } from './picking.js';
import { rabbitChoice } from './rabbit.js';

test('rabbit asks for five different crops and always points to something left to pick', () => {
    const art = key => ({ key, width: 50, height: 60 });
    for (let seed = 0; seed < 80; seed++) {
        const random = gardenRandom(seed);
        const plants = planPatch(9, seed).plots.filter(p => !p.companion).map(plot => {
            const crop = makeCrop(plot, art);
            const points = pickingPoints(crop, art);
            const picked = new Set(points.filter(() => random() < 0.45).map(p => p.item));
            return { plot, crop, points, picked, image: { rotation: 0 } };
        });
        const found = new Set();
        let last;
        for (let i = 0; i < 5; i++) {
            const { plant, point, bed } = rabbitChoice(plants, found, random, last);
            const { item } = point;
            assert.ok(!plant.picked.has(item));
            assert.ok(!found.has(item.key));
            const hit = pickingTarget(plants, plant.plot.x + item.x, plant.plot.y + item.y);
            assert.equal(hit.fruit, item);
            found.add(item.key);
            last = bed;
            plant.picked.add(item);
        }
        for (const p of plants) p.picked = new Set(p.points.map(point => point.item));
        assert.equal(rabbitChoice(plants, found, random), undefined);
    }
});

