import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../garden/planting.js';
import { planJungle } from './plan.js';
import { seasonFor } from './seasons.js';
import { wetlandPlan } from './wetland.js';
import { flightAt, flightPaths } from './wetlandDragonfly.js';

const seeds = Array.from({ length: 96 }, (_, i) => Math.round(i * 0xffffffff / 95));
const patches = ({ opening, answers }) => [...opening, ...answers.flat()];

test('creek planting keeps every clearing, perch and matched passionflower intact', () => {
    for (const seed of seeds) {
        const bank = planJungle(9, seed, 'creek');
        const copy = structuredClone(bank);
        const creek = wetlandPlan(bank, seed);
        assert.deepEqual(bank, copy);
        assert.deepEqual(creek.skylight, bank.skylight);
        assert.equal(creek.answers[0][0], bank.answers[0][0]);
        assert.deepEqual(creek.answers.map(a => a.length), bank.answers.map(a => a.length));
        const planted = patches(creek);
        for (const [i, original] of patches(bank).entries()) {
            const p = planted[i];
            if (original.guest || ['crown', 'vine', 'branch', 'pool'].includes(original.kind)) {
                assert.equal(p, original);
            } else if (original !== bank.answers[0][0]) {
                assert.deepEqual(p, { ...original, kind: p.kind, wetland: true });
                if (original.kind === 'sandbar') assert.equal(p.kind, 'sandbar');
            }
        }
    }
});

test('the same shore grows in short and long rounds, with different drifts across seeds', () => {
    const species = ['maidenhair', 'pennywort', 'marshMarigold', 'waterHyacinth', 'pickerelweed',
        'reedmace', 'cottonSedge'];
    const beds = (n, seed) => patches(wetlandPlan(planJungle(n, seed, 'creek'), seed))
        .filter(p => p.wetland).sort((a, b) => a.x - b.x);
    const seasonal = new Map();
    // In 207959601 the corner by the family clearing is only 118px high.
    for (const seed of [...seeds, 207959601]) {
        const row = beds(9, seed);
        assert.deepEqual(row, beds(30, seed));
        const types = new Set(row.map(p => p.kind));
        for (const kind of species) assert.ok(types.has(kind), kind);
        const corners = row.filter(p => p.bed === 'near');
        const lead = [corners[0], corners.at(-1)].find(p => p.kind !== 'maidenhair');
        assert.ok(lead);
        const season = seasonFor(seed).name;
        if (seasonal.has(season)) assert.equal(lead.kind, seasonal.get(season));
        seasonal.set(season, lead.kind);
    }
    assert.equal(new Set(seasonal.values()).size, 3);
});

test('a reed in open ground lets the dragonfly launch before the other plants appear', () => {
    for (const seed of seeds) {
        const plan = wetlandPlan(planJungle(9, seed, 'creek'), seed);
        const paths = flightPaths(plan, gardenRandom(seed));
        const reeds = patches(plan).filter(p => p.bed === 'near' && ['reedmace', 'cottonSedge'].includes(p.kind));
        // Sample the centre of the seed head before wind or stem lean.
        const perches = reeds.map(p => () => ({ x: p.x, y: p.y - p.height * 0.96 }));
        const from = perches.find(f => paths.open(f()));
        assert.ok(from, `No open reed for seed ${seed}`);
        const route = paths.depart(from, [from]);
        assert.equal(route.to, from);
        assert.notEqual(route.hover.x, from().x);
    }
});

test('a dragonfly turns back if a later reward will occupy its flight path', () => {
    const from = () => ({ x: 460, y: 713 }), to = () => ({ x: 777, y: 688 });
    const visitor = { guest: 'capybara', x: 640, y: 742, width: 150, height: 126 };
    const empty = flightPaths({ answers: [[]] }, () => 0.99);
    const busy = flightPaths({ answers: [[], [visitor]] }, () => 0.99);
    assert.equal(empty.depart(from, [from, to]).to, to);
    assert.equal(busy.depart(from, [from, to]).to, from);
    assert.equal(busy.open({ x: 640, y: 675 }), false);
});

test('each dart lifts from a moving perch, hovers, then meets the destination stem', () => {
    const start = { x: 372, y: 739 }, hover = { x: 569, y: 629 }, end = { x: 691, y: 659 };
    const at = t => flightAt(start, hover, end, t);
    const near = (p, q) => assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 1e-8);
    near(at(0), start);
    near(at(0.39), hover);
    near(at(0.61), hover);
    end.x += 3;
    near(at(1), end);
    for (let i = 1; i <= 100; i++) {
        const a = at((i - 1) / 100), b = at(i / 100);
        assert.ok(b.y >= 622 && b.y <= 750);
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) < 10);
    }
});
