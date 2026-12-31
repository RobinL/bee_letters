import assert from 'node:assert/strict';
import test from 'node:test';
import { reefDeck, waterFor } from './waters.js';
import { planReef } from './layout.js';
import { randomStream } from './random.js';
import { bloom } from './plankton.js';
import { neighbours, fieldNotes } from './guide.js';

test('reef replays and resumed games visit each water and vary the guest', () => {
    const guests = new Set(), formations = new Set();
    for (let i = 0; i < 32; i++) {
        const saved = i % 2 === 0 ? i : undefined;
        const deal = reefDeck(randomStream(157 * i), saved);
        let previous;
        const seen = [];
        for (let j = 0; j < 7; j++) {
            const seed = j === 0 && saved != null ? saved : deal();
            assert.equal(seed, seed >>> 0);
            const water = waterFor(seed);
            assert.ok(!seen.slice(-2).includes(water));
            seen.push(water);
            const { guest, design } = planReef(9, seed);
            if (j > 0) assert.notEqual(guest, previous);
            previous = guest;
            guests.add(guest);
            formations.add(design);
        }
    }
    assert.equal(guests.size, 4);
    assert.equal(formations.size, 4);
});

test('the field guide cycles through the animals present, once per species', () => {
    const small = { key: 'tang', width: 51 }, big = { key: 'tang', width: 80 };
    const turtle = { key: 'turtle', width: 330 };
    const animals = [small, turtle, big];
    assert.equal(neighbours(animals, turtle.key, 1), big);
    assert.equal(neighbours(animals, big.key, -1), turtle);
    assert.equal(neighbours([], small.key, 1), undefined);
    assert.equal(Object.keys(fieldNotes).length, 26);
});

test('a drifting cloud stays within feeding depth and a bite removes only the nearest speck', () => {
    for (const [x, y] of [[0, 0], [1320, 745], [672, 176]]) {
        const cloud = bloom(x, y, 301);
        assert.deepEqual(cloud.dots, bloom(x, y, 301).dots);
        cloud.step(1550);
        const dot = cloud.dots[12];
        cloud.bite(-2000, 0);
        assert.ok(cloud.dots.every(d => !d.eaten));
        cloud.bite(dot.x, dot.y);
        assert.deepEqual(cloud.dots.filter(d => d.eaten), [dot]);
        for (let i = 0; i < 100; i++) {
            cloud.step(50);
            assert.ok(cloud.x >= 70 && cloud.x <= 1274 && cloud.y >= 92 && cloud.y <= 520);
        }
        assert.equal(cloud.life, 0);
    }
});
