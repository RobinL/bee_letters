import test from 'node:test';
import assert from 'node:assert/strict';
import { planPatch } from './layout.js';
import { makeCrop } from './crops.js';
import { nextSowing, wateringRoute } from './secondSowing.js';
import { pickingPoints, pickingTarget } from './picking.js';
import { stamps } from './recordPaint.js';

test('new sowings rotate annual varieties by row and keep permanent fruit trees', () => {
    const art = key => ({ key, width: 50, height: 60 });
    for (let seed = 0; seed < 32; seed++) {
        const { plots } = planPatch(9, seed);
        const beds = plots.filter(plot => !plot.companion);
        const original = structuredClone(beds);
        for (const season of [1, 2, 3]) {
            const rows = new Map();
            const route = wateringRoute(plots, season);
            for (const bed of beds) {
                const plot = nextSowing(bed, season);
                if (bed.woody) assert.equal(plot, bed);
                if (bed.row) {
                    assert.notEqual(plot.seed, bed.seed);
                    if (rows.has(plot.row)) assert.equal(rows.get(plot.row), plot.cultivar);
                    rows.set(plot.row, plot.cultivar);
                }
                assert.deepEqual(plot, nextSowing(bed, season));
                const { delay, duration } = route.times.get(bed);
                const { x, y } = route.at(delay - 325);
                assert.ok(Math.hypot(x - bed.x, y - bed.y) < 0.001);
                assert.ok(delay >= 0 && duration > 0 && delay + duration < 10000);
                const crop = makeCrop(plot, art);
                const points = pickingPoints(crop, art);
                const plant = { plot, crop, points, image: { rotation: 0 } };
                assert.ok(points.length);
                const ripe = stamps(crop, 1);
                for (const { item } of points) {
                    const target = pickingTarget([plant], plot.x + item.x, plot.y + item.y);
                    assert.equal(target.fruit, item);
                    assert.ok(ripe.some(p => p.key === item.key));
                }
            }
        }
        assert.deepEqual(beds, original);
    }
});

