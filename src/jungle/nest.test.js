import assert from 'node:assert/strict';
import test from 'node:test';
import { planJungle } from './plan.js';
import { feedingPoint, nestStage, nestVisits, parentPose, planNest } from './nest.js';
import { tanagers } from './nestArt.js';

test('a seeded nest sits between perches, clear of pictures and the ant trail', () => {
    const sides = new Set(), species = new Set();
    for (let i = 0; i < 256; i++) {
        const seed = Math.round(i * 0xffffffff / 255);
        const plan = planJungle(1 + i % 20, seed);
        const site = planNest(seed, plan);
        const { x, y, side } = site;
        const limbs = plan.opening.concat(plan.answers.flat())
            .filter(p => p.kind === 'branch' && p.side === side);
        const top = limbs.find(p => p.bed === 'back');
        const bottom = limbs.find(p => p.bed === 'side');
        assert.deepEqual(planNest(seed, plan), site);
        assert.equal(top.ants, false);
        assert.ok(x + 44 <= 146 || x - 44 >= 1198);
        assert.ok(Math.abs(x - top.x) + 40 <= top.width * 0.68 - 32 - 65 + 1e-8);
        assert.ok(y > top.y && y >= 193 && y <= 224);
        const jumper = ['capuchin', 'monkey'].includes(bottom.guest);
        assert.ok(bottom.y - y >= (jumper ? 171 : 162));
        sides.add(side);
        species.add(site.species);
    }
    assert.deepEqual(sides, new Set([-1, 1]));
    assert.deepEqual(species, new Set(tanagers));
});

test('short and long rounds reach the same final brood without reversing growth', () => {
    assert.equal(nestStage(0, 0), 0);
    const end = nestStage(1, 1);
    for (let total = 1; total <= 40; total++) {
        const stages = Array.from({ length: total + 1 }, (_, i) => nestStage(i, total));
        assert.equal(stages[0], 0);
        assert.deepEqual(stages, [...stages].sort((a, b) => a - b));
        assert.ok(stages.at(-2) < end);
        assert.equal(stages.at(-1), end);
        if (total >= 12) assert.equal(new Set(stages).size, 9);
    }
});

test('a parent arrives and leaves on the same side and turns on the twig', () => {
    for (const n of [0, 1]) {
        let previous = parentPose(0, n, 1);
        assert.ok(previous.x + 102 + 45 < 0 && previous.yaw === 1);
        for (let i = 1; i <= 584; i++) {
            const pose = parentPose(i / 100, n, 1);
            const { x, y, flying } = pose;
            assert.ok(x + 102 + 45 < 146 && y + 193 - 45 > 71);
            assert.ok(Math.hypot(x - previous.x, y - previous.y) < 2.2);
            if (i >= 125 && i <= 470) assert.ok(!flying && x === previous.x);
            previous = pose;
        }
        assert.ok(previous.x + 102 + 45 < 0 && previous.yaw === -1);
    }
});

test('visits alternate between hatched chicks and wait for a call at night', () => {
    const visits = nestVisits(() => 0);
    function advance(seconds, answered, dusk = 0) {
        const stage = nestStage(answered, 20);
        for (let i = 0; i < seconds * 50; i++) visits.update(0.02, stage, dusk);
    }
    advance(30, 8);
    assert.equal(visits.age, -1);
    advance(1, 10);
    assert.ok(visits.age >= 0);
    advance(19, 10);
    assert.equal(visits.age, -1);
    assert.equal(visits.chosen, 0);
    advance(2, 20);
    assert.ok(visits.age >= 0);
    advance(30, 20, 1);
    assert.equal(visits.age, -1);
    assert.equal(visits.rest, 1);
    visits.call();
    advance(1, 20, 1);
    assert.equal(visits.chosen, 1);
    assert.equal(visits.rest, 0);
    visits.call();
    advance(1, 20, 1);
    assert.ok(visits.age > 1);
    advance(5, 20, 1);
    assert.ok(visits.age >= 0);
    assert.equal(visits.chosen, 0);
    advance(8, 20, 1);
    assert.equal(visits.rest, 1);
});

test('the berry stays within reach of either chick as it grows', () => {
    for (const n of [0, 1]) {
        const low = feedingPoint(n, 0), high = feedingPoint(n, 1);
        assert.ok(low.y > high.y + 4);
        for (const growth of [0, 0.5, 1]) {
            const target = feedingPoint(n, growth);
            const headX = target.x + 10 * (0.71 + 0.29 * growth);
            assert.ok(Math.abs(headX - (n ? 11.5 : -11.5)) < 4);
            for (const age of [2.6, 2.73, 3.02]) {
                const { x, y, angle, head } = parentPose(age, n, growth);
                // Transform the berry into body coordinates about the neck,
                // then into the coordinate system of the fork.
                const dx = 11 + 22 * Math.cos(head) - Math.sin(head);
                const dy = -10 + 22 * Math.sin(head) + Math.cos(head);
                const tipX = x + dx * Math.cos(angle) - dy * Math.sin(angle);
                const tipY = y + dx * Math.sin(angle) + dy * Math.cos(angle);
                assert.ok(Math.hypot(tipX - target.x, tipY - target.y) < 1e-8);
            }
        }
    }
});
