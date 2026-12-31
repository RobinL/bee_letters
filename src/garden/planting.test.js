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

test('the picture area and painted shed door stay clear, with flowers in the pots', () => {
    for (const seed of seeds) {
        const patches = plan(Math.min(...roundSizes), seed).flat();
        assert.ok(patches.some(p => p.kind === 'pots'));
        for (const { bed, x, y, width, kind } of patches) {
            assert.ok(!['shed', 'gate', 'greenhouse'].includes(kind));
            const outsideLawn = Math.abs(x - GARDEN_WIDTH / 2) > GARDEN_WIDTH * 0.35
                || Math.abs(y - GARDEN_HEIGHT / 2) > GARDEN_HEIGHT * 0.15;
            assert.ok(outsideLawn, `${kind} at (${x}, ${y}) in the picture area`);
            if (bed === 'back' && kind !== 'pots') {
                assert.ok(x + width / 2 < 935 || x - width / 2 > 995, `${kind} blocks door, seed ${seed}`);
            }
        }
    }
});

test('different gardens grow all four kinds of tree', () => {
    const trees = new Set();
    for (const seed of seeds) {
        for (const patch of plan(Math.max(...roundSizes), seed).flat()) {
            if (patch.kind === 'tree') trees.add(patch.species);
        }
    }
    for (const species of ['apple', 'pear', 'willow', 'cherry']) {
        assert.ok(trees.has(species), `No ${species} trees in any garden`);
    }
});
