import assert from 'node:assert/strict';
import test from 'node:test';
import { armPaths, colourAt, cuttlefishPath } from './cuttlefish.js';

test('all eight arms spread in a display without stretching or leaving the painting', () => {
    function length(path) {
        return path.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - path[i].x, p.y - path[i].y), 0);
    }
    const lengths = armPaths(0, 0).map(length);
    assert.equal(lengths.length, 8);
    const spread = [0, 0];
    for (let i = 0; i < 240; i++) {
        for (const flare of [0, 1]) {
            const arms = armPaths(i * 0.17, flare);
            for (const [index, path] of arms.entries()) {
                assert.ok(Math.abs(length(path) - lengths[index]) < 1e-6);
                for (const p of path) {
                    assert.ok(Math.abs(p.x) + p.r < 167);
                    assert.ok((Math.abs(p.y) + p.r) * 1.023 < 87);
                }
                spread[flare] += Math.abs(path.at(-1).y);
            }
        }
    }
    assert.ok(spread[1] > spread[0] * 1.3);
});

test('the passing cloud of colour travels from eye to tail faster than the resting change', () => {
    for (let i = 0; i < 4; i++) {
        const distance = i / 4, time = i / 2;
        assert.equal(colourAt(time, distance, 1), 1);
        assert.equal(colourAt(time + 0.5, distance, 1), 0);
        assert.ok(Math.abs(colourAt(time, distance, 0) - colourAt(time + 0.5, distance, 0)) < 0.25);
    }
    for (let i = 0; i < 240; i++) {
        const t = i * 0.09, distance = (i % 16) / 16;
        const idle = colourAt(t, distance, 0), display = colourAt(t, distance, 1);
        assert.ok(idle >= 0 && idle <= 1 && display >= 0 && display <= 1);
        assert.ok(Math.abs(colourAt(t, distance, 0.5) - (idle + display) / 2) < 1e-9);
    }
});

test('the cuttlefish swims in both directions and reverses smoothly within the open channel', () => {
    for (const [channel, direction] of [[425, -1], [920, 1]]) {
        let before = cuttlefishPath(0, channel, direction), forward = false, backward = false;
        for (let i = 1; i < 2100; i++) {
            const p = cuttlefishPath(i / 60, channel, direction);
            assert.ok(p.x > 270 && p.x < 1074 && p.y > 230 && p.y < 425);
            assert.ok(Math.hypot(p.x - before.x, p.y - before.y) < 1.8);
            assert.ok(Math.abs(p.pitch - before.pitch) < 0.002);
            if (p.x > before.x) forward = true;
            if (p.x < before.x) backward = true;
            before = p;
        }
        assert.ok(forward && backward);
    }
});
