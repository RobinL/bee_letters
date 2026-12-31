import assert from 'node:assert/strict';
import test from 'node:test';
import { arms, octopusPath } from './octopus.js';

test('an octopus jets and glides with all eight arms at constant length', () => {
    const lengths = arms(0, 0, 0).map(a => a.length);
    assert.equal(lengths.length, 8);
    for (let i = 0; i < 320; i++) {
        const t = i * 0.13;
        const { drift, pulse } = octopusPath(t, 615, 1);
        const limbs = arms(t, pulse, drift);
        for (const [index, { path }] of limbs.entries()) {
            let length = 0;
            for (const [j, p] of path.entries()) {
                assert.ok(Math.abs(p.x) + p.r < 176 && Math.abs(p.y) + p.r < 144);
                if (j) length += Math.hypot(p.x - path[j - 1].x, p.y - path[j - 1].y);
            }
            assert.ok(Math.abs(lengths[index] - length) < 1e-6);
        }
    }
});

test('the octopus stays in the channel and changes colour with depth', () => {
    for (const [centre, direction] of [[560, -1], [790, 1]]) {
        let before = octopusPath(0, centre, direction);
        const colours = new Set();
        for (let j = 1; j <= 2000; j++) {
            const p = octopusPath(j / 60, centre, direction);
            assert.ok(p.x > 270 && p.x < 1074 && p.y > 230 && p.y < 425);
            assert.ok(Math.hypot(p.x - before.x, p.y - before.y) < 3);
            assert.ok(Math.abs(p.colour - before.colour) < 0.02);
            colours.add(p.colour);
            before = p;
        }
        assert.ok(colours.has(0) && colours.has(1));
    }
});
