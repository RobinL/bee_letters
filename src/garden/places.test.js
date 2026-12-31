import test from 'node:test';
import assert from 'node:assert/strict';
import { gardenDeck, places, placeFor, seedIn } from './places.js';
import { gardenRandom, planGarden } from './planting.js';
import { cropFor } from './finales/fruitTrees.js';

test('saved gardens retain their setting and retired landscapes map to playable alternatives', () => {
    assert.deepEqual(places.map(p => p.id), ['downs', 'coast', 'woodland', 'valley']);
    assert.deepEqual(Array.from({ length: 6 }, (_, i) => placeFor(753360 + i).id),
        ['downs', 'coast', 'coast', 'woodland', 'valley', 'woodland']);
});

test('each landscape has a portable unsigned seed, including the first and last possible draws', () => {
    for (const place of places) {
        for (const random of [() => 0, () => 1 - Number.EPSILON, gardenRandom(3)]) {
            const seed = seedIn(place, random);
            assert.equal(seed, seed >>> 0);
            assert.equal(placeFor(seed), place);
            assert.equal(placeFor(Number(String(seed))), place);
        }
    }
});

test('landscapes are dealt without replacement, including a resumed round and a new shuffle', () => {
    const next = gardenDeck(gardenRandom(553), 1234);
    let last;
    const seen = new Set();
    for (let i = 0; i < 60; i++) {
        const place = placeFor(i ? next() : 1234);
        assert.notEqual(place, last);
        assert.ok(!seen.has(place));
        seen.add(place);
        if (seen.size === places.length) seen.clear();
        last = place;
    }
    assert.equal(seen.size, 0);
});

test('each horizon has daylight between mature crowns, clear of the bough and of nearer trees', () => {
    const random = gardenRandom(425);
    const ornaments = new Set();
    for (const place of places) {
        const crops = new Set();
        for (let i = 0; i < 60; i++) {
            const seed = seedIn(place, random);
            const patches = planGarden(30, seed, 'orchard').flat();
            const focus = patches.find(p => p.kind === 'pots').lookout;
            assert.ok(focus > 140 && focus < 670, 'lookout at ' + focus);
            const sides = patches.filter(p => p.kind === 'ornament');
            assert.equal(sides.length, 2);
            assert.notEqual(sides[0].species, sides[1].species);
            for (const p of sides) {
                ornaments.add(p.species);
                assert.ok(place.ornaments.includes(p.species));
            }
            for (const p of patches) {
                if (p.kind === 'bough') assert.ok(p.width < focus - 60);
                if (['tree', 'arch', 'climber', 'grove'].includes(p.kind)) {
                    assert.ok(Math.abs(p.x - focus) - p.width / 2 > 53);
                }
            }
            const crop = cropFor(random, place.light);
            assert.equal(new Set(Object.values(crop.fruit)).size, 3);
            crops.add(crop.kind);
        }
        assert.ok(crops.size >= 2);
    }
    assert.deepEqual(ornaments, new Set(['rockery', 'hive', 'barrow', 'wateringCan', 'toadstool', 'birdbath']));
});
