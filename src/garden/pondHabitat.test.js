import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from './planting.js';
import { pondHabitat } from './pondHabitat.js';

test('a seed keeps its animals and banks across changes of light', () => {
    const kinds = new Set(), visitors = new Set(), broods = new Set(), coats = new Set(), shoals = new Set();
    for (let i = 0; i < 128; i++) {
        const seed = i * 16843009, side = i % 2 ? 1 : -1;
        const { bank, shallows, reflection, ...pond } = pondHabitat(gardenRandom(seed), side);
        assert.equal(reflection, null);
        for (const light of ['gold', 'day', 'sea', 'shade']) {
            const { bank: otherBank, shallows: otherShallows, reflection, ...other } =
                pondHabitat(gardenRandom(seed), side, light);
            assert.deepEqual(pond, other);
            assert.equal(reflection?.light, light === 'gold' ? light : undefined);
            for (const x of [-241, -152, 0, 118, 236]) {
                assert.equal(otherBank(x, false), bank(x, false));
                assert.equal(otherBank(x, true), bank(x, true));
                assert.equal(otherShallows(x, 20), shallows(x, 20));
            }
        }
        kinds.add(pond.kind);
        visitors.add(pond.visitor);
        broods.add(pond.brood);
        coats.add(pond.coat);
        shoals.add(pond.shoal);
    }
    assert.deepEqual(kinds, new Set(['bridge', 'duckhouse', 'spring', 'marsh', 'willow']));
    assert.deepEqual(visitors, new Set([null, 'terrapin', 'kingfisher']));
    assert.deepEqual(broods, new Set([2, 3, 4]));
    assert.deepEqual(coats, new Set(['calico', 'copper', 'pearl']));
    assert.deepEqual(shoals, new Set([true, false]));
});

test('the longest duck route and the whole landing pad stay afloat', () => {
    for (let i = 0; i < 512; i++) {
        const { bank, pad, rock, radius } = pondHabitat(gardenRandom(i * 104729), i % 2 ? -1 : 1);
        assert.equal(bank(radius, false), bank(radius, true));
        assert.equal(bank(-radius, false), bank(-radius, true));
        assert.ok(rock.y < bank(rock.x, false));
        for (let j = 0; j < 24; j++) {
            const u = Math.cos(j * Math.PI / 12), v = Math.sin(j * Math.PI / 12);
            const x = 2 + u * 115, y = 21 + v * 34;
            assert.ok(bank(x, false) + 17 < y && bank(x, true) - 17 > y);
            const px = pad.x + u * 30, py = pad.y + v * 13.2;
            assert.ok(bank(px, false) < py && bank(px, true) > py);
        }
    }
});
