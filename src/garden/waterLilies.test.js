import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from './planting.js';
import { lilySites } from './waterLilies.js';

test('the flowers float in opposite shallows outside the ducks’ route and frog crossing', () => {
    const sides = new Set();
    for (let i = 0; i < 256; i++) {
        const seed = i * 16843009;
        const [flower, bud] = lilySites(gardenRandom(seed));
        assert.deepEqual(lilySites(gardenRandom(seed)), [flower, bud]);
        sides.add(Math.sign(flower.x));
        assert.ok(flower.x * bud.x < 0);

        // Even at their largest the ducks turn at x = 2 ± 119 and
        // reach y = 21 + 38. Include the farthest tip on each plant.
        assert.ok(Math.abs(flower.x - 2) - 40 * flower.size > 119);
        assert.ok(bud.y - 25 * bud.size > 59);
        assert.ok(Math.abs(flower.x) + 28 * flower.size < 230 - 45 / 2);
        assert.ok(bud.y + 10 * bud.size < 88);
    }
    assert.deepEqual(sides, new Set([-1, 1]));
});
