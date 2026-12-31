import assert from 'node:assert/strict';
import test from 'node:test';
import { planRafts, raftAt } from './rafts.js';
import { footprint, platformHitArea } from './logs.js';

test('the creek grows a repeatable stand of distinct leaves, flowers and bends', () => {
    const bends = new Set();
    for (let seed = 0; seed < 64; seed++) {
        const plans = planRafts(seed, 9);
        assert.deepEqual(plans, planRafts(seed, 30));
        assert.equal(plans.length, 5);
        assert.equal(new Set(plans.map(p => p.seed)).size, 5);
        assert.equal(new Set(plans.map(p => p.colour)).size, 5);
        assert.equal(new Set(plans.map(p => p.palette)).size, 3);
        assert.equal(new Set(plans.map(p => p.opening)).size, 5);
        assert.equal(plans[0].side, 1);
        assert.equal(plans[4].side, -1);
        bends.add(plans.map(p => p.y > 435 ? 'near' : 'far').join(','));
    }
    assert.ok(bends.size >= 5);
    for (let n = 0; n <= 5; n++) assert.equal(planRafts(29, n).length, n);
});

test('drifting rafts clear the banks, adjacent fingers, pictures and other pads', () => {
    for (let i = 0; i < 48; i++) {
        const seed = Math.round(i * 0xffffffff / 47);
        for (let count = 1; count <= 5; count++) {
            const plans = planRafts(seed, count);
            for (let t = 0; t < 120; t += 0.25) {
                let previous;
                for (const pad of plans) {
                    const { x, y, angle } = raftAt(pad, t);
                    assert.ok(x > 235 && x < 1109);
                    assert.ok(y - 132 > 218 && y + pad.width * pad.roundness / 2 + 14 < 582);
                    assert.ok(Math.abs(angle) < 0.025);
                    if (previous) {
                        const dx = x - previous.x;
                        // Two 160-wide targets plus room for their top corners to roll.
                        assert.ok(dx > 176);
                        assert.ok(Math.hypot(dx / ((previous.width + pad.width) / 2), (y - previous.y) / 66) > 1.12);
                    }
                    previous = { x, y, width: pad.width };
                }
            }
        }
    }
});

test('an asymmetric picture rests on its lowest solid pixels, ignoring faint outlines', () => {
    const pixels = new Uint8ClampedArray(100 * 70 * 4);
    const mark = (x, y, alpha = 255) => { pixels[(y * 100 + x) * 4 + 3] = alpha; };
    mark(8, 60);
    mark(28, 53);
    mark(81, 52);
    mark(91, 67, 46);
    assert.deepEqual(footprint(pixels, 100, 70), { x: -31.5, foot: 26, width: 30 });
    // A thin tail still gets a little contact shadow.
    mark(14, 69);
    assert.deepEqual(footprint(pixels, 100, 70), { x: -35.5, foot: 35, width: 19 });
});

test('the hit area follows a thin passenger and extends to the near rim', () => {
    const sprite = { x: 430, y: 216 };
    const contains = platformHitArea(sprite, 14, 160, 36);
    assert.equal(contains(350, 108), true);
    assert.equal(contains(510, 266), true);
    assert.equal(contains(510, 267), false);
    sprite.x += 8;
    assert.equal(contains(350, 108), false);
    assert.equal(contains(518, 266), true);
});
