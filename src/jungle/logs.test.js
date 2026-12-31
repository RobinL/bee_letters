import assert from 'node:assert/strict';
import test from 'node:test';
import { planLogs, floatAt } from './logs.js';

test('a seeded flotilla uses every trunk and alternates the nearer and farther logs', () => {
    const front = new Set();
    for (let i = 0; i < 64; i++) {
        const seed = Math.round(i * 0xffffffff / 63);
        const logs = planLogs(seed);
        assert.deepEqual(logs, planLogs(seed));
        assert.equal(logs.length, 5);
        assert.equal(new Set(logs.map(p => p.texture)).size, 4);
        front.add(logs[0].y > 450);
        for (let n = 1; n < logs.length; n++) assert.ok(Math.abs(logs[n].y - logs[n - 1].y) > 100);
    }
    assert.equal(front.size, 2);
});

test('the full drift leaves room for pictures, fingers, and the waterline', () => {
    for (let i = 0; i < 64; i++) {
        const logs = planLogs(Math.round(i * 0xffffffff / 63));
        for (let t = 0; t < 120; t += 0.125) {
            let right = 0;
            for (const log of logs) {
                const { x, y, angle } = floatAt(log, t);
                assert.ok(x - log.width / 2 > 146 && x + log.width / 2 < 1198);
                assert.ok(y - 132 > 218 && y + 39 < 582);
                assert.ok(Math.abs(angle) < 0.04);
                // Half a touch target plus the small lateral swing at its top.
                assert.ok(x - 81 > right);
                right = x + 81;
            }
        }
    }
});
