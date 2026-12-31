import test from 'node:test';
import assert from 'node:assert/strict';
import { swat } from './cat.js';

test('the seed reaches the moving paw, lifts off and fades as the cat settles', () => {
    const hit = swat(1.15);
    const pawX = 12 - Math.sin(hit.paw) * 46;
    const pawY = -44 + Math.cos(hit.paw) * 46;
    assert.ok(Math.hypot(pawX - hit.x, pawY - (hit.y + 13)) < 4);
    assert.equal(hit.alpha, 1);
    assert.ok(swat(0.95).y < hit.y);
    assert.ok(swat(1.35).y < hit.y - 20);
    for (const time of [0, 3.3]) {
        const pose = swat(time);
        assert.equal(pose.alpha, 0);
        assert.ok(Math.abs(pose.paw) < 1e-6);
        assert.equal(pose.tilt, 0);
    }
});
