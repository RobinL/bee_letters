import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { ENDINGS, GARDEN_HEIGHT, GARDEN_WIDTH, endingDeck, gardenRandom, planGarden } from './planting.js';
import { makeBrush, flowerGroup } from './botany.js';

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
const plan = (total, seed) => planGarden(total, seed);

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

test('later answers open real buds on established stems, at most one plant per answer', () => {
    const art = () => ({ width: 32, height: 32 });
    const bloom = { petals: [], centre: art(), disk: 0.25 };
    const repeated = new Set();
    const secondCrop = new Set();
    for (const seed of seeds) {
        for (const total of [1, 2, 3, 12, 25, 64]) {
            const answers = plan(total, seed);
            const returns = new Set();
            if (total > 1) assert.deepEqual(answers[0][0].again, [Math.min(3, total)]);
            for (const [i, group] of answers.entries()) {
                for (const p of group.filter(p => p.again)) {
                    if (p.again.length > 1) repeated.add(p.species);
                    let previous = i + 1;
                    for (const answer of p.again) {
                        assert.ok(answer > previous && answer <= total && !returns.has(answer));
                        returns.add(answer);
                        previous = answer;
                    }
                    if (p.kind === 'tree') {
                        secondCrop.add(p.species);
                        assert.equal(p.again.length, 1);
                        continue;
                    }
                    if (p.kind === 'creeper') continue;
                    const brush = makeBrush(gardenRandom(p.seed), art, 0, bloom);
                    flowerGroup(brush, p.species, p.width, p.height);
                    const stems = brush.takeStems();
                    for (const [index, answer] of p.again.entries()) {
                        const { stem, grow } = brush.buds[index];
                        const next = makeBrush(gardenRandom(answer), art, 0, bloom);
                        grow(next);
                        assert.ok(stems[stem]);
                        assert.ok(next.flowers.length && next.flowers.every(p => Number.isFinite(p.x + p.y)));
                    }
                }
            }
            if (total >= 12) assert.ok(returns.size >= 4);
        }
    }
    assert.deepEqual(repeated, new Set(['cornflower', 'dogRose', 'passionflower', 'tigerLily']));
    assert.deepEqual(secondCrop, new Set(['apple', 'pear', 'magnolia', 'rowan', 'cherry']));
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
        for (const p of patches.filter(p => p.kind === 'ornament')) {
            assert.ok(Math.hypot(guest.x - p.x, guest.y - p.y) > 90);
        }
    }
});

test('the four pond layouts fit their banks and arch supports stay on land', () => {
    const designs = new Set();
    for (const seed of seeds) {
        const answers = planGarden(24, seed, 'pond');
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

test('each group of four rounds shows all endings with no consecutive repeats', () => {
    const next = endingDeck(gardenRandom(142));
    let last;
    for (let i = 0; i < 100; i++) {
        const run = Array.from({ length: 4 }, next);
        assert.notEqual(run[0], last);
        assert.deepEqual(new Set(run), new Set(['pond', 'orchard', 'windmill', 'blossom']));
        last = run.at(-1);
    }
});

test('switching the finale preserves the entire border and only the pond gets a bank', () => {
    for (const seed of seeds) {
        let borders;
        for (const ending of ENDINGS) {
            const answers = planGarden(30, seed, ending);
            const last = answers.at(-1)[0];
            assert.equal(last.ending, ending);
            assert.equal(!!last.pool, ending === 'pond');
            assert.equal(answers.at(-1).some(p => p.bed === 'bank'), ending === 'pond');
            assert.ok(answers.slice(0, -1).flat().every(p => !p.ending && p.bed !== 'bank'));
            const patches = answers.map(group => group.filter(p => p.bed !== 'bank')
                .map(({ ending, pool, ...patch }) => patch));
            borders ??= patches;
            assert.deepEqual(patches, borders);
        }
    }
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
        'cosmos', 'dahlia', 'coneflower', 'columbine', 'fuchsia', 'hollyhock', 'fritillary', 'daffodil', 'pansy', 'hydrangea', 'redHotPoker',
        'cornflower', 'dogRose', 'passionflower', 'tigerLily']));
});

test('vines get the fence first and train along their own stretch of boards', () => {
    const species = new Set();
    for (const seed of seeds) {
        for (const total of [1, 7, 20, 37, 64]) {
            const answers = plan(total, seed);
            const vines = answers.flat().filter(p => p.kind === 'creeper');
            assert.ok(answers[0].includes(vines[0]));
            assert.ok(vines.length === 3 || vines.length === 4);
            assert.equal(vines.filter(p => p.x > 1000).length, 1);
            const lastVine = answers.findLastIndex(group => group.some(p => p.kind === 'creeper'));
            assert.ok(lastVine <= Math.floor(total / 5));
            for (const group of answers.slice(0, lastVine)) {
                assert.ok(!group.some(p => ['climber', 'arch', 'tree'].includes(p.kind)));
            }
            let previous = 0;
            for (const p of vines.sort((a, b) => a.x - b.x)) {
                species.add(p.species);
                assert.equal(p.bed, 'fence');
                assert.ok([110, 299, 444, 606, 1137, 1274].includes(p.x));
                assert.ok(p.y - p.height >= 79 && p.y - p.height <= 101);
                assert.ok(p.x - p.west > previous && p.x + p.east < GARDEN_WIDTH);
                assert.ok(p.x + p.east <= 733 || p.x - p.west >= 1065);
                previous = p.x + p.east;
            }
        }
    }
    assert.deepEqual(species, new Set(['morningGlory', 'nasturtium', 'jasmine']));
});
