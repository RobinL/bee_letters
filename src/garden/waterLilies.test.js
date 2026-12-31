import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from './planting.js';
import { pondHabitat } from './pondHabitat.js';
import { lilySites } from './waterLilies.js';

test('the flowers float in opposite shallows outside the ducks’ route and frog crossing', () => {
    for (let i = 0; i < 256; i++) {
        const seed = i * 16843009;
        const pond = pondHabitat(gardenRandom(seed), i % 2 ? -1 : 1);
        const [flower, small, bud] = lilySites(gardenRandom(seed), pond);
        assert.deepEqual(lilySites(gardenRandom(seed), pond), [flower, small, bud]);
        assert.ok(flower.x * pond.rock.x < 0);
        assert.ok(small.x * pond.rock.x > 0);
        assert.ok(bud.x * pond.pad.x < 0);

        // The outermost ducks turn at x = 2 ± 115 and reach y = 21 + 34.
        assert.ok(Math.abs(flower.x - 2) - 40 * flower.size > 115);
        assert.ok(Math.abs(small.x - 2) - 40 * small.size > 115);
        assert.ok(bud.y - 25 * bud.size > 55);
        assert.ok(pond.pad.y - small.y > 39);

        // The pads stay inside the water even at the crest of their bob.
        for (const { x, y, size } of [flower, small, bud]) {
            for (let j = 0; j < 12; j++) {
                const a = j * Math.PI / 6;
                const px = x + 24 * size * Math.cos(a), py = y + 11 * size * Math.sin(a);
                assert.ok(pond.bank(px, false) < py && py + 1.45 < pond.bank(px, true));
            }
        }
    }
});
