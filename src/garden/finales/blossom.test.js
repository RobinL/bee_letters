import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../planting.js';
import { cherrySkeleton } from './blossomWood.js';
import { orderBuds } from './blossomPetals.js';

const plan = seed => cherrySkeleton(gardenRandom(seed));
const joint = ({ x, y, at }) => [x, y, at].join(',');

test('replaying the cherry keeps its crown, bark and nest', () => {
    const tree = plan(153);
    assert.deepEqual(plan(153), tree);
    assert.notDeepEqual(plan(154).sprays, tree.sprays);
});

test('a distant bud can settle early while overlapping petals keep their depth order', () => {
    const west = { x: 12, y: 32, radius: 8, ready: 0.4 };
    const east = { x: 83, y: 32, radius: 10, ready: 0.9 };
    const early = { x: 18, y: 32, radius: 6, ready: 0.6, folded: true };
    const inner = { x: 110, y: 32, radius: 24, ready: 0.7, folded: true };
    const outer = { x: 140, y: 32, radius: 10, ready: 0.8, folded: true };
    const crown = [west, east, early, inner, outer];
    orderBuds(crown, 0, 0, 150, 64);
    assert.deepEqual(crown, [west, early, east, inner, outer]);
    assert.deepEqual(crown.map(p => p.ready), [0.4, 0.6, 0.9, 0.9, 0.9]);
});

test('forks start on the parent, with time for every tip to flower', () => {
    const habits = new Set();
    for (let seed = 0; seed < 48; seed++) {
        const { wood, sprays, nest, habit } = plan(seed * 362841907);
        habits.add(habit);
        const hanging = sprays.filter(s => s.hanging).length;
        if (habit === 'weeping') assert.ok(hanging >= 4);
        if (habit === 'vase') assert.ok(hanging <= 3);
        const points = new Set();
        for (const branch of wood) {
            if (branch !== wood[0]) assert.ok(points.has(joint(branch[0])));
            for (const [i, p] of branch.entries()) {
                if (i) assert.ok(p.at >= branch[i - 1].at);
                assert.ok(p.r > 0 && Number.isFinite(p.dx) && Number.isFinite(p.dy));
                assert.ok(p.x > 230 && p.x < 1050 && p.y > 98 && p.y < 550);
                assert.ok(p.x < 823 || p.y > 216);
                points.add(joint(p));
            }
        }
        assert.ok(points.has(joint(nest)));
        for (const spray of sprays) {
            assert.ok(points.has(joint(spray)));
            assert.ok(spray.at < 0.81);
        }
    }
    assert.deepEqual(habits, new Set(['spreading', 'weeping', 'vase']));
});
