import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../garden/planting.js';
import { planSwimmers, swimAt } from './swimmers.js';
import { planVictoria } from './victoria.js';

const seeds = Array.from({ length: 96 }, (_, i) => Math.round(i * 0xffffffff / 95));

test('different river families cross in both directions and all fit the still scene', () => {
    const visits = new Set();
    for (const seed of seeds) {
        const family = planSwimmers(gardenRandom(seed));
        assert.deepEqual(family, planSwimmers(gardenRandom(seed)));
        const { side, species, period } = family[0];
        visits.add(species + side);
        // The reduced-motion illustration catches the leader in midstream.
        for (const animal of family) {
            const pose = swimAt(animal, period * 0.38);
            assert.equal(pose.alpha, 1);
            assert.equal(pose.dir, side);
            assert.equal(animal.species, species);
            assert.ok(pose.x - animal.width / 2 > 340 && pose.x + animal.width / 2 < 1004);
            assert.ok(animal === family[0] || animal.width < family[0].width);
        }
    }
    assert.equal(visits.size, 8);
});

test('swimmers dive to turn and leave space for their young through the entire crossing', () => {
    for (const seed of seeds) {
        const family = planSwimmers(gardenRandom(seed));
        const { period } = family[0];
        for (let i = 0; i < 360; i++) {
            const t = i * period / 150;
            const poses = family.map(animal => swimAt(animal, t));
            for (const [j, pose] of poses.entries()) {
                const width = family[j].width;
                const before = swimAt(family[j], t - 0.05);
                if (before.dir !== pose.dir) assert.equal(before.alpha + pose.alpha, 0);
                assert.ok(pose.x - width / 2 > 146 && pose.x + width / 2 < 1198);
                assert.ok(pose.y > 218 && pose.y < 565);
                if (pose.alpha < 0.84) continue;
                for (let k = 0; k < j; k++) {
                    const other = poses[k];
                    if (other.alpha < 0.84) continue;
                    const gap = Math.hypot(pose.x - other.x, 1.8 * (pose.y - other.y));
                    assert.ok(gap > 0.45 * (width + family[k].width));
                }
            }
        }
    }
});

test('dolphins pitch into the leap, clear the water and nose down on re-entry', () => {
    for (const seed of seeds) {
        for (const animal of planSwimmers(gardenRandom(seed))) {
            const apex = (0.38 + animal.lag) * animal.period;
            const high = swimAt(animal, apex);
            if (animal.species !== 'dolphin') {
                assert.equal(high.arc, 0);
                continue;
            }
            const takeoff = swimAt(animal, apex - animal.jump);
            const returnToWater = swimAt(animal, apex + animal.jump);
            assert.ok(high.y + 0.36 * animal.width < animal.line);
            assert.equal(high.wake, 0);
            assert.ok(takeoff.pitch * animal.side < 0);
            assert.ok(returnToWater.pitch * animal.side > 0);
            assert.ok(takeoff.wake > 0.98 && returnToWater.wake > 0.98);
        }
    }
});

test('one giant lily and its young pads stay clear of the frogs and the midstream channel', () => {
    const designs = new Set();
    for (const seed of seeds) {
        const { pads, side, blush } = planVictoria(gardenRandom(seed));
        designs.add([pads.length, side, blush].join());
        for (const { x, y, width } of pads) {
            const edge = side === 1 ? x : 1344 - x;
            assert.ok(edge - width / 2 >= 160 && edge + width / 2 < 354);
            assert.ok(edge - width / 2 > 190 || y + width * 0.2 < 450);
        }
    }
    assert.equal(designs.size, 8);
});
