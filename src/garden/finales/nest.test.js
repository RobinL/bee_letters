import assert from 'node:assert/strict';
import test from 'node:test';
import { nestPose } from './nest.js';

test('the three chicks hatch in turn and settle into their own places', () => {
    const turns = new Set();
    for (const i of [-1, 0, 1]) {
        const egg = nestPose(i, 0, true);
        assert.equal(egg.emerged, 0);
        assert.equal(egg.cap, 0);
        let last = egg;
        for (let tick = 1; tick <= 500; tick++) {
            const pose = nestPose(i, tick * 0.01, true);
            assert.ok(pose.emerged >= last.emerged && pose.cap >= last.cap);
            assert.ok(pose.y > -52 && pose.y < -12);
            if (last.emerged === 0 && pose.emerged > 0) turns.add(tick);
            last = pose;
        }
        assert.equal(last.emerged, 1);
        assert.equal(last.x, 18 * i);
        assert.equal(last.open, 0);
        assert.deepEqual(nestPose(i, 0, false), last);
        assert.equal(nestPose(i, 2, false).cap, 1);
    }
    assert.equal(turns.size, 3);
});
