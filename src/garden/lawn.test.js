import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenPath, steppingStones } from './lawn.js';
import { gardenRandom, planGarden } from './planting.js';

test('the cherry path turns inwards while the field paths go around the planting', () => {
    for (const ending of ['blossom', 'orchard', 'windmill']) {
        for (let i = 0; i < 64; i++) {
            const path = gardenPath(ending, gardenRandom(i * 64231007));
            const tree = ending === 'blossom';
            assert.ok(tree ? path.at(-1).x < 900 : path.at(-1).x > 1090);
            for (const [j, p] of path.entries()) {
                assert.ok(p.x + p.radius < 1199 && p.y > 255 && p.y < 600);
                if (j) assert.ok(p.y - path[j - 1].y > p.radius);
            }
        }
    }
});

test('stepping stones wind around the water and stop short of the animal clearing', () => {
    const routes = new Set();
    for (let i = 0; i < 256; i++) {
        const plan = planGarden(20, gardenRandom(i * 16843009), 'pond');
        const { pool, seed } = plan.at(-1)[0];
        const stones = steppingStones(pool, gardenRandom(seed ^ 0x4acc7e1));
        assert.ok(stones.length >= 2);
        routes.add(stones.at(-1).y < pool.y ? 'shore' : 'bend');
        let last = 0;
        for (const { x, y, radius } of stones) {
            assert.ok(y > last);
            last = y;
            const dx = (x - pool.x) / (322 * pool.size + radius);
            const dy = (y - pool.y) / (135 * pool.size + radius / 2);
            assert.ok(Math.hypot(dx, dy) >= 1);
            assert.ok(x + radius < 1199);
        }
    }
    assert.deepEqual(routes, new Set(['shore', 'bend']));
});
