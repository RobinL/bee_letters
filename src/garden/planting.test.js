import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom, planGarden } from './planting.js';

// Mixed sound rounds can share pictures. Count each word only once, as in getRoundPictures.
const groups = Object.values(manifest.items);
const roundSizes = new Set();
for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
        for (let k = j + 1; k < groups.length; k++) {
            roundSizes.add(new Set([...groups[i], ...groups[j], ...groups[k]]).size);
        }
    }
}

// Spread the seeds across the full 32-bit range so the first draw varies too.
const seeds = Array.from({ length: 64 }, (_, i) => Math.round(i * 0xffffffff / 63));
const plan = (total, seed) => planGarden(total, gardenRandom(seed));

test('the first answer echoes the matched flower and every answer earns a main feature', () => {
    // Also exercise longer rounds where extra flowers fill the later answers.
    const totals = new Set(roundSizes);
    for (let n = Math.max(...roundSizes) + 1; n <= 64; n++) totals.add(n);
    for (const total of totals) {
        for (const seed of seeds) {
            const answers = plan(total, seed);
            assert.equal(answers.length, total);
            assert.equal(answers[0][0].kind, 'flowers');
            assert.equal(answers[0][0].species, 'echo');
            for (const [i, patches] of answers.entries()) {
                assert.ok(patches.some(p => p.kind !== 'understory'),
                    `Missing reward on answer ${i + 1} of ${total}, seed ${seed}`);
            }
        }
    }
});

test('other rounds do not change a seeded layout or its individual patch seeds', () => {
    const total = Math.max(...roundSizes);
    const first = plan(total, 42);
    const patchSeeds = first.flat().map(p => p.seed);
    assert.ok(patchSeeds.every(Number.isInteger));
    assert.equal(new Set(patchSeeds).size, patchSeeds.length);
    assert.notDeepEqual(plan(total, 43), first);
    assert.deepEqual(plan(total, 42), first);
});

test('the lawn stays open until completion and the shed stays accessible', () => {
    for (const seed of seeds) {
        for (const total of [Math.min(...roundSizes), Math.max(...roundSizes), 64]) {
            const answers = plan(total, seed);
            assert.ok(answers.flat().some(p => p.kind === 'pots'));
            for (const [i, patches] of answers.entries()) {
                for (const { bed, x, y, width, kind, pool } of patches) {
                    if (pool || bed === 'bank') assert.equal(i, total - 1);
                    if (bed === 'bank') continue;
                    const outsideLawn = Math.abs(x - GARDEN_WIDTH / 2) > GARDEN_WIDTH * 0.35
                        || Math.abs(y - GARDEN_HEIGHT / 2) > GARDEN_HEIGHT * 0.15;
                    assert.ok(outsideLawn, `${kind} at (${x}, ${y}) in the picture area`);
                    if (bed === 'back' && kind !== 'pots') {
                        assert.ok(x + width / 2 < 935 || x - width / 2 > 995, `${kind} blocks door, seed ${seed}`);
                    }
                }
            }
        }
    }
});

test('fence bays and guest clearings accommodate the mature plants', () => {
    for (const seed of seeds) {
        const patches = plan(35, seed).flat();
        const crowns = patches.filter(p => p.bed === 'back' && ['tree', 'climber', 'arch'].includes(p.kind))
            .sort((a, b) => a.x - b.x);
        for (let i = 1; i < crowns.length; i++) {
            const a = crowns[i - 1], b = crowns[i];
            assert.ok(a.x + a.width / 2 < b.x - b.width / 2);
        }
        const guest = patches.find(p => p.kind === 'visitor');
        for (const p of patches.filter(p => p.kind === 'hive' || p.kind === 'toadstool')) {
            assert.ok(Math.hypot(guest.x - p.x, guest.y - p.y) > 90);
        }
    }
});

test('the four pond layouts fit their banks and arch supports stay on land', () => {
    const designs = new Set();
    for (const seed of seeds) {
        const answers = plan(24, seed);
        const last = answers.at(-1);
        const guest = answers.flat().find(p => p.kind === 'visitor');
        const { x, y, size, design } = last[0].pool;
        designs.add(design);
        assert.ok(x - size * 322 > 165 && x + size * 322 < GARDEN_WIDTH - 165);
        assert.ok(y - size * 135 > 216 && y + size * 135 < 610);
        const bank = last.filter(p => p.bed === 'bank');
        assert.ok(bank.some(p => p.kind === 'meadow'));
        for (const p of bank) {
            assert.ok(p.x - p.width / 2 > 120 && p.x + p.width / 2 < GARDEN_WIDTH - 120);
            assert.ok(Math.abs(guest.x - p.x) >= (p.width + guest.width) / 2 || Math.abs(guest.y - p.y) >= 80);
            if (p.kind === 'arch') assert.ok(Math.abs(p.x - x) - p.width * 0.42 > size * 322);
        }
    }
    assert.deepEqual(designs, new Set(['arbour', 'cove', 'orchard', 'meadow']));
});

test('seed heads and ferns get separate spaces in the foreground, clear of the web', () => {
    for (const seed of seeds) {
        const details = plan(17, seed).flat().filter(p => p.detail);
        assert.deepEqual(details.map(p => p.detail).sort(), ['clock', 'fern', 'fern']);
        for (const p of details) {
            assert.equal(p.bed, 'near');
            assert.ok(!p.web && Math.abs(p.shift) < p.width / 2);
            for (const q of details) {
                if (p !== q) assert.ok(Math.abs(p.x + p.shift - q.x - q.shift) > 134);
            }
        }
    }
});

test('all tree, vine and flower families appear across different seeds', () => {
    const all = seeds.flatMap(seed => plan(24, seed).flat());
    const species = kinds => new Set(all.filter(p => kinds.includes(p.kind)).map(p => p.species));
    assert.deepEqual(species(['tree']), new Set(['apple', 'pear', 'cherry', 'willow', 'cypress', 'magnolia', 'rowan']));
    assert.deepEqual(species(['climber', 'arch', 'bough']),
        new Set(['honey', 'wisteria', 'rose', 'grape', 'clematis', 'sweetPea']));
    assert.deepEqual(species(['flowers']), new Set(['sunflower', 'poppy', 'tulip', 'iris', 'bluebell', 'daisy',
        'foxglove', 'rose', 'allium', 'echo', 'lupin', 'delphinium', 'queenAnne', 'bleedingHeart',
        'cosmos', 'dahlia', 'coneflower', 'columbine', 'fuchsia']));
});
