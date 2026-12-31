import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../planting.js';
import { windmillLayout } from './windmill.js';

const layout = seed => windmillLayout(gardenRandom(seed));

test('replaying a seed keeps the same mill, field and wildflowers', () => {
    const field = layout(173);
    assert.deepEqual(layout(173), field);
    assert.notDeepEqual(layout(174).rows, field.rows);
});

test('seeds vary the mill, its orientation and the number of sails', () => {
    const plans = Array.from({ length: 100 }, (_, seed) => layout(seed));
    const kinds = new Set(['tower', 'gallery', 'post', 'island']);
    assert.deepEqual(new Set(plans.map(p => p.kind)), kinds);
    for (const kind of kinds) {
        const family = plans.filter(p => p.kind === kind);
        assert.deepEqual(new Set(family.map(p => p.facing)), new Set([-1, 1]));
        assert.deepEqual(new Set(family.map(p => p.sails.count)), new Set(kind === 'island' ? [6, 8] : [4]));
        assert.ok(new Set(family.map(p => p.colour)).size > 1);
        assert.notDeepEqual(family[0].rows, family[1].rows);
    }
});

test('the sails clear the feeder and both sides offer flowers beyond the rotating tips', () => {
    for (let i = 0; i < 200; i++) {
        const { x, y, facing, sails, blooms } = layout(i * 278312213);
        assert.ok(sails.y - sails.radius >= 65);
        assert.ok(Math.hypot(sails.x - 755, sails.y - 96) > sails.radius);
        for (const side of [-1, 1]) {
            const bank = blooms.filter(p => (p.x - sails.x) * side > 0);
            assert.ok(bank.some(p => p.poppy));
            assert.ok(bank.some(p => !p.poppy));
        }
        for (const p of blooms) {
            assert.equal(p.x, x + facing * (p.px + p.lean));
            assert.equal(p.y, y + p.py - p.h);
            assert.ok(Math.hypot(p.x - sails.x, p.y - sails.y) > sails.radius + p.size / 2);
            assert.ok(p.x > 195 && p.x < 1065 && p.y < 553);
        }
    }
});

test('each bank fits the lawn and keeps the reveal within its crop budget', () => {
    for (let i = 0; i < 100; i++) {
        const { x, y, facing, rows } = layout(i * 278312213);
        assert.ok(rows.length <= 140);
        for (const row of rows) {
            const foot = x + facing * row.x;
            const extent = row.width / 2 + row.height * Math.abs(Math.sin(row.sway));
            assert.ok(foot - extent > 195 && foot + extent < 1065);
            assert.ok(y + row.y - row.height > 215 && y + row.y < 553);
        }
    }
});
