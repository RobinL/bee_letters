import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../planting.js';
import { windmillLayout } from './windmill.js';

const layout = seed => windmillLayout(gardenRandom(seed));

test('replaying a seed keeps the same wheat ridges and wildflowers', () => {
    const field = layout(173);
    assert.deepEqual(layout(173), field);
    assert.notDeepEqual(layout(174).rows, field.rows);
});

test('the sails clear the feeder and both sides offer flowers beyond the rotating tips', () => {
    for (let i = 0; i < 200; i++) {
        const { sails, blooms } = layout(i * 278312213);
        assert.ok(sails.y - sails.radius >= 65);
        assert.ok(Math.hypot(sails.x - 755, sails.y - 96) > sails.radius);
        const perches = blooms.filter(p => p.poppy);
        assert.ok(perches.some(p => p.x < sails.x));
        assert.ok(perches.some(p => p.x > sails.x));
        for (const p of perches) {
            assert.ok(Math.hypot(p.x - sails.x, p.y - sails.y) > sails.radius + p.size / 2);
            assert.ok(p.x > 195 && p.x < 1065 && p.y < 553);
        }
    }
});
