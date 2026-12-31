import assert from 'node:assert/strict';
import test from 'node:test';
import { reefDeck, waterFor } from './waters.js';
import { planReef } from './layout.js';
import { randomStream } from './random.js';
import { specimen, colonyAt } from './specimens.js';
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
    for (let seed = 0; seed < 64; seed++) {
        const { opening, answers, finale, guest } = planReef(9, seed);
        for (const p of [...opening, ...answers.flat(), ...finale]) {
            assert.ok(fieldNotes[p.species], p.species);
        }
        assert.ok(fieldNotes[guest]);
    }
});

test('touch through a gap reaches the lower colony and reuses both silhouettes', () => {
    const patch = { x: 400, y: 280, width: 180, height: 120 };
    const lower = specimen({ ...patch, species: 'sponge' }, -5, 'solid');
    const upper = specimen({ ...patch, species: 'fan' }, -4, 'lacy');
    let reads = 0;
    const mask = {
        clearRect() {},
        drawImage(image) { this.image = image; },
        getImageData(x, y, width, height) {
            reads++;
            const data = new Uint8Array(width * height * 4).fill(255);
            if (this.image === 'lacy') data[(16 * width + 16) * 4 + 3] = 0;
            return { data };
        }
    };
    assert.equal(colonyAt([lower, upper], 400, 220, mask), lower);
    assert.equal(colonyAt([upper, lower], 400, 220, mask), lower);
    assert.equal(colonyAt([lower, upper], 430, 220, mask), upper);
    assert.equal(colonyAt([upper, lower], 430, 220, mask), upper);
    assert.equal(colonyAt([lower, upper], 200, 220, mask), undefined);
    assert.equal(reads, 2);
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
