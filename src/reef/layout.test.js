import test from 'node:test';
import assert from 'node:assert/strict';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { WIDTH, HEIGHT, BUBBLE_RADIUS, bubblePosition, bubbleSlots, planReef } from './layout.js';
import { randomStream } from './random.js';

// A picture shared between two sounds is only dragged once.
const groups = Object.values(manifest.items);
const sizes = new Set([1, 64]);
for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
        for (let k = j + 1; k < groups.length; k++) {
            sizes.add(new Set([...groups[i], ...groups[j], ...groups[k]]).size);
        }
    }
}

const seeds = Array.from({ length: 64 }, (_, i) => Math.round(i * 0xffffffff / 63));

test('phone-sized bubbles keep five stable, separate slots across restores', () => {
    for (const seed of seeds) {
        const slots = bubbleSlots(seed);
        assert.equal(slots.length, 5);
        assert.deepEqual(slots, bubbleSlots(seed));
        const radius = BUBBLE_RADIUS * 146 / 130 * 1.05;
        for (const p of slots) {
            assert.ok(p.x - radius > 163 && p.x + radius < WIDTH - 163);
            assert.ok(p.y - radius > 230 && p.y + radius < 561);
            for (const q of slots) {
                if (p !== q) assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 2 * radius);
            }
        }
    }
});

test('each distinct picture earns growth, with a prominent first reward', () => {
    for (const size of sizes) {
        for (const seed of seeds) {
            const { answers } = planReef(size, seed);
            assert.equal(answers.length, size);
            assert.ok(answers.every(group => group.length > 0));
            const first = answers[0][0];
            assert.ok(first.width > 90 && first.height > 65);
        }
    }
});

test('separate seeds give repeatable, independent reefs and colonies', () => {
    const layout = planReef(25, 122);
    const { opening, answers, finale } = layout;
    const all = [...opening, ...answers.flat(), ...finale];
    assert.equal(new Set(all.map(p => p.seed)).size, all.length);
    assert.notDeepEqual(planReef(25, 123), layout);
    assert.deepEqual(planReef(25, 122), layout);
});

test('new and replacement bubbles stay in the picture area with space to pulse', () => {
    const margin = WIDTH * 0.175 + 11;
    const vertical = HEIGHT * 0.36 + 11;
    const bounds = { minX: margin, maxX: WIDTH - margin, minY: vertical + 34, maxY: HEIGHT - vertical };
    const radius = BUBBLE_RADIUS * 1.05;
    for (const seed of seeds) {
        const random = randomStream(seed);
        const items = [];
        for (let i = 0; i < 100; i++) {
            if (items.length === 5) items.splice(Math.floor(random() * 5), 1);
            const { x, y } = bubblePosition(bounds, items, random);
            assert.ok(x - radius > 163 && x + radius < WIDTH - 163);
            assert.ok(y - radius > 230 && y + radius < 561);
            for (const item of items) {
                assert.ok(Math.hypot(x - item.originalX, y - item.originalY) >= 2 * radius);
            }
            items.push({ originalX: x, originalY: y });
        }
    }
});

test('only the finale grows into the channel, with room above for the controls', () => {
    const designs = new Set(), animals = new Set(), species = new Set();
    for (const seed of seeds) {
        for (const count of [10, 25, 35, 64]) {
            const { opening, answers, design, finale, guest, rocks } = planReef(count, seed);
            designs.add(design);
            animals.add(guest);
            for (const p of [...opening, ...answers.flat()]) {
                species.add(p.species);
                const top = p.y - p.height;
                const inside = Math.min(p.x, WIDTH - p.x) + p.width / 2;
                assert.ok(top >= 80);
                assert.ok(inside < 157 || top >= 567, JSON.stringify(p));
            }
            assert.ok(rocks.length > 0);
            assert.ok(finale.some(p => p.y - p.height < 520 && Math.abs(p.x - WIDTH / 2) < 450));
            assert.ok(finale.every(p => p.x > 74 && p.x < WIDTH - 74 && p.y - p.height > 185));
        }
    }
    assert.deepEqual(designs, new Set(['arch', 'pinnacle', 'twins', 'crescent']));
    assert.deepEqual(animals, new Set(['turtle', 'manta', 'whaleShark', 'octopus', 'cuttlefish']));
    assert.deepEqual(species, new Set(['staghorn', 'fan', 'table', 'plate', 'brain', 'sponge', 'anemone',
        'finger', 'kelp', 'ribbons', 'star', 'clam', 'crab', 'urchin',
        'antler', 'candelabra', 'carnation', 'harp', 'porites']));
});

test('short and long rounds share a guest, the same finale and a clear path for the cleaner shrimp', () => {
    for (const seed of seeds.slice(0, 16)) {
        const quick = planReef(9, seed);
        for (const n of [9, 35, Math.max(...sizes)]) {
            const p = planReef(n, seed);
            assert.equal(p.guest, quick.guest);
            assert.equal(p.design, quick.design);
            assert.deepEqual(p.rocks, quick.rocks);
            assert.deepEqual(p.finale, quick.finale);
            const colonies = [...p.opening, ...p.answers.flat(), ...p.finale];
            assert.equal(new Set(colonies.map(c => c.seed)).size, colonies.length);
            const hosts = p.answers.flat().filter(c => c.worm != null);
            assert.equal(hosts.length, 2);
            assert.notEqual(hosts[0].worm, hosts[1].worm);
            assert.equal(hosts.filter(c => c.cleaner).length, 1);
            const home = hosts.find(c => c.cleaner);
            const run = home.x + home.cleaner * 94;
            assert.ok(run >= 81 && run <= WIDTH - 81);
            assert.ok(colonies.every(c => c.y < 718 || Math.abs(c.x - run) > 74));
        }
    }
});
