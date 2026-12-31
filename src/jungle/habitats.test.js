import test from 'node:test';
import assert from 'node:assert/strict';
import { planJungle } from './plan.js';
import { freshSeed, seasonFor, seasons } from './seasons.js';
import { planClimber } from './climbers.js';
import { forestPlan } from './forest.js';
import { planFernwood } from './fernwood.js';
import { planAir, moteAt } from './glade.js';
import { planRafts } from './rafts.js';
import { planColony } from './backwater.js';
import { planNursery, hatchlingAt, leapAt, nurserySpace } from './tadpoles.js';
import { planFlight, circuit, crawl, portraitAge, roostSites } from './butterflies.js';
import { drift } from './petals.js';
import { skyPosition } from './sky.js';
import { gardenRandom } from '../garden/planting.js';
import { planSwimmers } from './swimmers.js';
import { birdPose, planFlock } from './flock.js';
import { FRAMES } from './plumage.js';

const seeds = Array.from({ length: 128 }, (_, i) => Math.round(i * 0xffffffff / 127));
const patches = plan => [...plan.opening, ...plan.answers.flat()];

test('flocks fly home in formation above the pictures and below the controls', () => {
    const kinds = new Set();
    for (const seed of seeds) {
        for (const map of ['river', 'creek', 'canopy']) {
            const flock = planFlock(seed, map);
            kinds.add(flock.formation);
            for (const [i, bird] of flock.birds.entries()) {
                if (i) assert.ok(bird.behind - flock.birds[i - 1].behind > 55);
                const pose = (t, back) => birdPose(flock, bird, t, back);
                assert.equal(pose(0, false).alpha, 0);
                assert.equal(pose(flock.duration, true).alpha, 0);
                for (let t = 0; t < flock.duration; t += 0.11) {
                    const p = pose(t, false), q = pose(t, true);
                    assert.ok(Math.abs(p.x + q.x - 1344) < 1e-6);
                    assert.equal(p.facing, -q.facing);
                    assert.ok(p.frame >= 0 && p.frame < FRAMES);
                    assert.ok(p.y + bird.span * 42 < 211);
                    for (const point of [p, q]) {
                        if (point.x > 973) assert.ok(point.y - bird.span * 42 > 71);
                    }
                }
            }
        }
    }
    assert.equal(kinds.size, 3);
});

test('replay changes the season and the opening stays in that season’s range', () => {
    const seen = new Set();
    for (const original of seeds) {
        assert.equal(freshSeed(original), original);
        const seed = freshSeed(original, original);
        const season = seasonFor(seed);
        seen.add(season.name);
        assert.notEqual(season, seasonFor(original));
        assert.equal(freshSeed(seed, original), seed);
        assert.deepEqual(planJungle(9, seed), planJungle(9, seed));
        const { width } = planJungle(9, seed).skylight;
        assert.ok(width >= season.opening[0] && width <= season.opening[1]);
    }
    assert.equal(seen.size, seasons.length);
});

test('a climbing shoot thickens towards its root and stays on its own trunk', () => {
    let forks = 0;
    for (const seed of seeds) {
        const clearings = [{ x: 95, y: 218 }, { x: 1222, y: 321 }];
        for (const side of [1, -1]) {
            const vine = planClimber(seed, side, seasonFor(seed), clearings);
            assert.ok(vine.shoots.length >= 2);
            for (const shoot of vine.shoots) {
                assert.equal(shoot[0].weight, shoot.length);
                for (const n of shoot.slice(1)) {
                    assert.ok(Math.abs(Math.hypot(n.x - n.parent.x, n.y - n.parent.y) - 9) < 1e-6);
                    assert.ok(side * n.x > 0 && side * n.x < 136);
                    assert.ok(n.at > n.parent.at && n.at < 0.7);
                    assert.ok(n.weight < n.parent.weight);
                    if (shoot.filter(p => p.parent === n).length > 1) forks++;
                }
            }
        }
    }
    assert.ok(forks > 100);
});

test('creeks have wetland mammals and a shallow-water crossing', () => {
    const seen = new Set();
    for (const seed of seeds) {
        const guests = patches(planJungle(14, seed, 'creek')).map(p => p.guest);
        assert.ok(['tapir', 'otter', 'capybara'].some(name => guests.includes(name)));
        const family = planSwimmers(gardenRandom(seed), true);
        seen.add(family[0].species);
        assert.ok(family.every(member => !member.jump));
    }
    assert.deepEqual(seen, new Set(['turtle', 'caiman']));
});

test('frogbit spreads on short runners and stops at the edges of each pocket', () => {
    for (const seed of seeds) {
        const leaves = planColony(seed);
        for (const [i, p] of leaves.entries()) {
            assert.ok(Math.abs(p.x) + p.radius <= 86 && Math.abs(p.y) + p.radius <= 43);
            if (!i) continue;
            assert.ok(leaves.slice(0, i).includes(p.root));
            assert.ok(Math.abs(Math.hypot(p.x - p.root.x, p.y - p.root.y) - p.radius - p.root.radius) < 1e-6);
            for (const q of leaves.slice(0, i)) {
                assert.ok(Math.hypot(p.x - q.x, p.y - q.y) >= 0.9 * (p.radius + q.radius));
            }
        }
    }
});

test('eggs, tadpoles and froglets stay out of the drifting picture lanes', () => {
    const sites = new Set();
    for (const seed of seeds) {
        const plan = planJungle(9, seed, 'creek');
        const nursery = planNursery(seed, plan);
        const { young, leaves, x, y, type } = nursery;
        sites.add(x);
        assert.deepEqual(nursery, planNursery(seed, plan));
        assert.ok(planRafts(seed, 9).every(p => nurserySpace(p, x, y) > 1));
        assert.ok(!patches(plan).find(p => p.kind === 'pool' && p.y > 580 && p.guest === type));
        for (const p of young) {
            const at = life => hatchlingAt(p, life, 2.4, leaves[p.i]);
            assert.equal(at(0).egg, 1);
            assert.equal(at(4).tadpole, 1);
            assert.equal(at(6.5).legs, 1);
            assert.equal(at(9).length, 0);
            assert.equal(at(9).frog, 1);
            assert.equal(at(9).x, leaves[p.i].x);
            assert.equal(at(9).y, leaves[p.i].y);
        }
    }
    assert.ok(sites.size > 12);
});

test('froglet arcs stay separated even after the frogs have traded places twice', () => {
    for (const seed of seeds.slice(0, 40)) {
        const { leaves } = planNursery(seed, planJungle(9, seed, 'creek'));
        for (let lap = 0; lap < 3; lap++) {
            for (let step = 0; step < 96; step++) {
                const t = lap * 4.36 + step / 80;
                const poses = leaves.map((_, i) => leapAt(t, i, leaves));
                for (const [i, p] of poses.entries()) {
                    const q = poses[(i + 1) % 3];
                    const d = Math.hypot(p.x - q.x, p.y - p.height - q.y + q.height);
                    assert.ok(d > 41, 'landing overlap on lap ' + lap + ' at seed ' + seed);
                    if (step === 95) {
                        assert.equal(p.height, 0);
                        assert.ok(Math.abs(p.x - leaves[(lap + i + 1) % 3].x) < 1e-6);
                    }
                }
            }
        }
    }
});

test('forest keeps every reward and frog but replaces all the aquatic patches', () => {
    const hues = new Set();
    for (const seed of seeds) {
        const river = planJungle(9, seed, 'canopy');
        const before = structuredClone(river);
        const forest = forestPlan(river, seed);
        const all = patches(forest);
        assert.deepEqual(river, before);
        assert.equal(all.length, patches(river).length);
        assert.equal(forest.answers.length, 9);
        assert.ok(forest.answers.every(reward => reward.length));
        assert.ok(!all.some(p => ['wader', 'pool', 'sandbar'].includes(p.kind)));
        assert.ok(!all.some(p => p.guest === 'otter' || p.guest === 'capybara'));
        assert.ok(all.some(p => p.form === 'loop'));
        assert.equal(all.filter(p => p.guest && p.guest.endsWith('frog')).length, 3);
        assert.equal(all.filter(p => p.kind === 'bracket').length, 2);
        for (const p of all) {
            assert.ok(p.width > 0 && p.height > 0);
            if (p.hue) hues.add(p.hue);
        }
        const guests = all.map(p => p.guest).filter(Boolean);
        assert.equal(new Set(guests).size, guests.length);
    }
    assert.equal(hues.size, 5);
});

test('the tree ferns recede along both slopes and leave a path to the light', () => {
    for (const seed of seeds) {
        for (const ridge of [0, 1]) {
            const trees = planFernwood(seed, ridge);
            assert.ok(trees.some(tree => tree.x < 540));
            assert.ok(trees.some(tree => tree.x > 804));
            for (const tree of trees) {
                assert.ok(Math.abs(tree.x - 672) > 76);
                assert.ok(tree.y > 582 && tree.y < 676);
                assert.ok(tree.height > 0 && tree.span > 0);
            }
        }
    }
});

test('forest pollen stays on the painting and a fallen petal comes to rest on land', () => {
    for (const seed of seeds.slice(0, 24)) {
        for (const mote of planAir(seed)) {
            for (const t of [0, 7, 25, 120]) {
                const p = moteAt(mote, t);
                assert.ok(p.y > 55 && p.y < 685 && p.alpha >= 0 && p.alpha <= 1);
            }
        }
    }
    const petal = { forest: true, x: 540, y: 123, dx: 53, dy: 510, phase: 1, side: 1, duration: 2.6 };
    const p = drift(petal, petal.duration + 1.85);
    assert.equal(p.x, 593);
    assert.equal(p.y, 633);
});

test('the new moons sit in their painted gaps and within tapping reach', () => {
    for (const seed of seeds) {
        const { skylight } = planJungle(9, seed);
        for (const [name, a, b] of [['creek', 640, 710], ['canopy', 691, 767]]) {
            const { x, y, radius } = skyPosition(seed, skylight, name);
            assert.ok(x - radius > a && x + radius < b);
            assert.ok(y > radius && y + radius < 84);
        }
    }
});

test('the caterpillar reaches the tip and each butterfly has room in the still portrait', () => {
    assert.equal(crawl(9, 0, 0).scale, 0);
    assert.ok(crawl(9, 4.6, 0).x > crawl(9, 2.3, 0).x);
    assert.ok(crawl(9, 5.84, 0).y > crawl(0, 5.84, 0).y);
    const patterns = new Set();
    for (const seed of seeds) {
        const { butterflies, species } = planFlight(seed);
        patterns.add(species[0].pattern);
        assert.notEqual(species[0], species[1]);
        const age = portraitAge(butterflies);
        const poses = butterflies.map(b => circuit(b, age - b.delay, -1));
        for (const [i, p] of poses.entries()) {
            assert.ok(p.x >= 200 && p.x < 1140 && p.y > 198 && p.y < 570);
            for (let j = 0; j < i; j++) {
                const q = poses[j];
                assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 68 * (butterflies[i].size + butterflies[j].size));
            }
        }
    }
    assert.equal(patterns.size, 4);
});

test('dusk disperses the butterflies even with a single flower in bloom', () => {
    const sites = roostSites([{ x: 386, nectar: true }], 6).filter(Boolean);
    assert.equal(sites.length, 1);
    const full = roostSites(Array.from({ length: 24 }, (_, i) => ({ x: 160 + i * 43 })), 6);
    assert.ok(full.every((s, i) => !i || s.x > full[i - 1].x + 90));
});
