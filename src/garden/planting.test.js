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

const seeds = [0, 42, 1613, 20260219, 0x7fffffff, 0xffffffff];

test('every correct answer plants something for every available round size', () => {
    for (const total of roundSizes) {
        for (const seed of seeds) {
            const plan = planGarden(total, gardenRandom(seed));
            assert.equal(plan.length, total);
            for (const [i, patches] of plan.entries()) {
                assert.ok(patches.length, `No planting on answer ${i + 1} of ${total}, seed ${seed}`);
            }
        }
    }
});

test('the seed determines the planting layout', () => {
    const total = Math.max(...roundSizes);
    const plan = seed => planGarden(total, gardenRandom(seed));
    assert.deepEqual(plan(42), plan(42));
    assert.notDeepEqual(plan(42), plan(43));
});

test('plants stay outside the picture spawn area and trees leave room for the landmark', () => {
    for (const seed of seeds) {
        const patches = planGarden(Math.min(...roundSizes), gardenRandom(seed)).flat();
        const landmarks = patches.filter(p => ['shed', 'gate', 'greenhouse'].includes(p.kind));
        assert.equal(landmarks.length, 1);
        for (const { x, y, kind } of patches) {
            const outsideLawn = Math.abs(x - GARDEN_WIDTH / 2) > GARDEN_WIDTH * 0.35
                || Math.abs(y - GARDEN_HEIGHT / 2) > GARDEN_HEIGHT * 0.15;
            assert.ok(outsideLawn, `${kind} at (${x}, ${y}) in the picture area`);
            if (kind === 'tree') {
                // Allow leafy crowns to overhang, keeping trunks clear of the building.
                assert.ok(Math.abs(x - landmarks[0].x) >= 150, `Tree crowds landmark, seed ${seed}`);
            }
        }
    }
});
