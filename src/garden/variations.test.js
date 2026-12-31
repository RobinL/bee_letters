import test from 'node:test';
import assert from 'node:assert/strict';
import { ENDINGS, gardenRandom } from './planting.js';
import { nextVariant, variations } from './variations.js';
import { cherrySkeleton } from './finales/blossomWood.js';
import { cropFor } from './finales/fruitTrees.js';
import { pondHabitat } from './pondHabitat.js';
import { windmillLayout } from './finales/windmill.js';

const choose = {
    blossom: (random, pin) => cherrySkeleton(random, pin).habit,
    orchard: (random, pin) => cropFor(random, 'shade', pin).kind,
    pond: (random, pin) => pondHabitat(random, -1, 'sea', pin).kind,
    windmill: (random, pin) => windmillLayout(random, pin).kind
};

test('each tour button cycles through every design, even a crop rare in this climate', () => {
    assert.deepEqual(new Set(Object.keys(variations)), new Set(ENDINGS));
    for (const kind of ENDINGS) {
        const visible = new Set();
        const start = choose[kind](gardenRandom(77));
        let current = start;
        do {
            assert.ok(!visible.has(current));
            visible.add(current);
            const next = nextVariant(kind, current);
            current = choose[kind](gardenRandom(77), next);
            assert.equal(current, next);
        } while (current !== start);
        assert.deepEqual(visible, new Set(Object.keys(variations[kind])));
    }
});

test('linking directly or ignoring an unknown variant preserves the seed stream', () => {
    for (const kind of ENDINGS) {
        for (let seed = 0; seed < 24; seed++) {
            const random = gardenRandom(seed);
            const name = choose[kind](random);
            const next = random();
            for (const value of [name, 'constructor', 'unknown']) {
                const replay = gardenRandom(seed);
                assert.equal(choose[kind](replay, value), name);
                assert.equal(replay(), next);
            }
        }
    }
});
