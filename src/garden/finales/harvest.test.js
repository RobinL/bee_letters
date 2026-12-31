import test from 'node:test';
import assert from 'node:assert/strict';
import { basketPath } from './harvest.js';

test('picked fruit leaves its branch, bounces above the basket and settles behind the rim', () => {
    const basket = { x: 625, y: 483 };
    for (const x of [285, 450, 621, 849, 984]) {
        const p = { x, y: 232, turn: x % 5 - 2 };
        assert.deepEqual(basketPath(p, basket, 0), { x, y: p.y, angle: p.turn, alpha: 1 });
        let minY = Infinity, reached = false, bounced = false;
        for (let age = 0; age < 1.61; age += 0.01) {
            const v = basketPath(p, basket, age);
            assert.ok(v.y <= basket.y);
            minY = Math.min(minY, v.y);
            if (v.y > basket.y - 3) {
                assert.ok(Math.abs(v.x - basket.x) < 12);
                reached = true;
            }
            if (reached && v.y < basket.y - 10) bounced = true;
        }
        assert.ok(minY > 80 && bounced);
        assert.equal(basketPath(p, basket, 1.6).alpha, 0);
    }
});
