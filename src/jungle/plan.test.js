import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { planJungle } from './plan.js';

// Mixed sounds can share pictures, so test every size up to the three largest groups.
const sizes = Object.values(manifest.items).map(items => items.length).sort((a, b) => b - a);
const longest = sizes[0] + sizes[1] + sizes[2];
const seeds = Array.from({ length: 64 }, (_, i) => Math.round(i * 0xffffffff / 63));
const patches = ({ opening, answers }) => opening.concat(answers.flat());

test('each match earns growth, starting with a passionflower', () => {
    assert.deepEqual(planJungle(0, 42).answers, []);
    for (let total = 1; total <= longest; total++) {
        for (const seed of seeds) {
            const { answers } = planJungle(total, seed);
            assert.equal(answers.length, total);
            assert.equal(answers[0][0].kind, 'passionflower');
            answers.forEach((reward, i) => {
                assert.ok(reward.length, `Missing reward ${i + 1} of ${total}, seed ${seed}`);
            });
        }
    }
});

test('a seed reproduces the whole jungle with independent seeds for each patch', () => {
    const first = planJungle(longest, 42);
    const layout = plan => patches(plan).map(({ kind, x, y }) => [kind, x, y]);
    assert.notDeepEqual(layout(planJungle(longest, 43)), layout(first));
    assert.deepEqual(planJungle(longest, 42), first);
    for (const seed of seeds) {
        const keys = patches(planJungle(longest, seed)).map(p => p.seed);
        assert.ok(keys.every(Number.isInteger));
        assert.equal(new Set(keys).size, keys.length);
    }
});

test('branches, vines and bank anchors leave the falls, controls and picture area open', () => {
    for (const seed of seeds) {
        for (const { kind, bed, x, y, width, height, side } of patches(planJungle(longest, seed))) {
            const where = `${kind} at (${x}, ${y}), seed ${seed}`;
            // The central water covers all five spawn positions plus a rotated picture radius.
            assert.ok(x <= 146 || x >= 1198 || y <= 218 || y >= 582, where);
            if (kind === 'branch') {
                const tip = x + width * side;
                const [left, right] = bed === 'side' ? [146, 1198] : [646, 706];
                assert.ok(side === 1 ? tip <= left : tip >= right, where);
                if (x > 1000) assert.ok(y - height > 55, where);
            }
            if (kind === 'vine' && x + width / 2 > 646 && x - width / 2 < 706) {
                assert.ok(y + height < 124, where);
            }
        }
    }
});

test('families have space and different species visit each habitat', () => {
    const habitats = { branch: new Set(), pool: new Set(), clearing: new Set(), wader: new Set() };
    for (const seed of seeds) {
        const residents = patches(planJungle(longest, seed)).filter(p => p.guest);
        assert.equal(residents.filter(p => p.family).length, 1);
        assert.equal(new Set(residents.map(p => p.guest)).size, residents.length);
        assert.deepEqual(new Set(residents.map(p => p.kind)), new Set(Object.keys(habitats)));
        for (const [i, a] of residents.entries()) {
            habitats[a.kind].add(a.guest);
            for (const b of residents.slice(i + 1)) {
                assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 80, `${a.guest} near ${b.guest}, seed ${seed}`);
            }
        }
    }
    assert.deepEqual(habitats.branch, new Set(['toucan', 'macaw', 'parrot', 'blue-macaw', 'capuchin', 'monkey', 'sloth']));
    assert.deepEqual(habitats.pool, new Set(['blue-frog', 'red-frog', 'tree-frog']));
    assert.deepEqual(habitats.wader, new Set(['egret', 'spoonbill']));
    assert.deepEqual(habitats.clearing,
        new Set(['capybara', 'tapir', 'armadillo', 'coati', 'anteater', 'jaguar', 'otter', 'fawn', 'iguana']));
});

test('lily rafts keep their own stretches of river and the canopy changes silhouette', () => {
    const banks = new Set();
    const swings = new Set();
    for (const seed of seeds) {
        const scene = patches(planJungle(30, seed));
        const lilies = scene.filter(p => p.kind === 'pool' && p.y > 580).sort((a, b) => a.x - b.x);
        assert.equal(lilies.filter(p => p.guest).length, 1);
        for (let i = 1; i < lilies.length; i++) {
            assert.ok(lilies[i].x - lilies[i - 1].x >= 180);
        }
        banks.add(scene.filter(p => p.kind === 'sandbar').length);
        swings.add(scene.find(p => p.swing)?.side ?? 0);
    }
    assert.deepEqual(banks, new Set([0, 1, 2]));
    assert.deepEqual(swings, new Set([-1, 0, 1]));
});

test('light, perches and garlands follow the canopy opening', () => {
    const profiles = new Set();
    const pendants = new Set();
    for (const seed of seeds) {
        const plan = planJungle(longest, seed);
        const { x, width } = plan.skylight;
        const all = patches(plan);
        const vines = all.filter(p => p.kind === 'vine');
        assert.ok(x - width / 2 < 672 && x + width / 2 > 672);
        const bridge = vines.find(p => p.form === 'garland');
        if (bridge) {
            assert.equal(bridge.x, x);
            assert.ok(bridge.width > width && bridge.height < 100);
        }
        profiles.add(!!bridge);
        for (const p of vines) if (p.fruit) pendants.add(p.fruit);
        for (const side of [1, -1]) {
            const pieces = vines.filter(p => p.side === side && p !== bridge);
            const edge = side === 1 ? 0 : 1344;
            const reach = Math.max(...pieces.map(p => side * (p.x - edge) + p.width / 2));
            assert.ok(Math.abs(edge + reach * side - (x - side * width / 2)) < 1e-6);
            assert.ok(pieces.some(p => p.form === 'loop'));
        }
        const trail = all.filter(p => p.ants);
        assert.equal(trail.length, 1);
        assert.equal(trail[0].kind, 'branch');
        assert.equal(trail[0].bed, 'back');
        assert.ok(!trail[0].swing);
    }
    assert.equal(profiles.size, 2);
    assert.deepEqual(pendants, new Set(['flame', 'wreath', 'acai', 'orchid', 'lobster', 'cacao']));
});

test('the matched flower has its own clearing away from both frog landings', () => {
    for (const seed of seeds) {
        const plan = planJungle(longest, seed);
        const echo = plan.answers[0][0];
        const all = patches(plan);
        for (const p of all) {
            if (p.kind === 'clearing') assert.ok(Math.abs(p.x - echo.x) > 120);
            if (p.kind === 'pool' && p.guest) assert.ok(Math.abs(p.x - echo.x) > 147);
        }
        const kinds = ['powderPuff', 'torchGinger', 'orchids', 'heliconia', 'bromeliad', 'passionflower'];
        assert.ok(kinds.filter(kind => all.some(p => p.kind === kind)).length >= 3);
        const mature = count => patches(planJungle(count, seed)).map(p => p.seed).sort();
        assert.deepEqual(mature(6), mature(longest));
    }
});

test('the near frog can land and jump clear of the plants and the animals behind them', () => {
    for (const seed of [3, 301, 3861905407, ...seeds]) {
        const scene = patches(planJungle(30, seed));
        const frog = scene.find(p => p.kind === 'pool' && p.guest && p.y > 580);
        const near = frog.x - frog.side * frog.width * 0.19;
        const far = frog.x + frog.side * frog.width * 0.49;
        // Half the actual frog sprite plus a little drift on the water.
        const radius = frog.width * 0.145 + 2;
        const left = Math.min(near, far) - radius;
        const right = Math.max(near, far) + radius;
        for (const p of scene) {
            if (p.y < 600 || p.kind === 'pool') continue;
            const x = p.family ? p.x - p.side * p.width * 0.16 : p.x;
            const width = p.family ? p.width * 0.68 : p.width;
            if (x + width / 2 < left || x - width / 2 > right) continue;
            assert.ok(p.y - p.height >= frog.y + 15, `${p.guest ?? p.kind} at seed ${seed}`);
        }
    }
});

test('the foreground stays planted but dips in front of visitors, especially their young', () => {
    for (const seed of [3, 301, 2606347675, ...seeds]) {
        const scene = patches(planJungle(30, seed));
        const plants = scene.filter(p => p.bed === 'near');
        assert.ok(plants.length >= 10);
        assert.ok(plants.every(p => p.height >= 35 && p.width >= 120));
        for (const visitor of scene.filter(p => p.kind === 'clearing' || p.kind === 'wader')) {
            for (const plant of plants) {
                const dx = (plant.x - visitor.x) * visitor.side;
                if (Math.abs(dx) > visitor.width / 2) continue;
                const cover = visitor.y - (plant.y - plant.height);
                const rock = visitor.kind === 'wader' || visitor.guest === 'iguana';
                assert.ok(cover <= (rock ? 32 : 18), `${visitor.guest} at seed ${seed}`);
                if (visitor.family && dx > 0) assert.ok(cover <= 6);
            }
        }
    }
});
