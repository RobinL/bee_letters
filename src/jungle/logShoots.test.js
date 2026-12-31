import assert from 'node:assert/strict';
import test from 'node:test';
import { planLogs } from './logs.js';
import { shootAt } from './logShoots.js';

test('a few seeded shoots grow on the edges and avoid existing flowers and fungi', () => {
    const kinds = new Set();
    const sites = new Set();
    for (let seed = 0; seed < 64; seed++) {
        const logs = planLogs(seed);
        const planted = logs.filter(log => log.shoot);
        assert.ok(planted.length === 2 || planted.length === 3);
        assert.equal(new Set(planted.map(log => log.shoot.kind)).size, planted.length);
        for (const { width, texture, flip, shoot } of planted) {
            kinds.add(shoot.kind);
            sites.add(shoot.texture);
            assert.ok(Math.abs(shoot.x) > 66 && Math.abs(shoot.x) < width / 2);
            if (texture === 'jungle-log-1') assert.equal(shoot.side, flip ? 1 : -1);
            if (texture === 'jungle-log-2') assert.notEqual(shoot.kind, 'shelf');
        }
    }
    assert.equal(sites.size, 5);
    assert.deepEqual(kinds, new Set(['shelf', 'buds', 'fern']));
});

test('shoots bend at the point where they meet the bark and settle after a splash', () => {
    const angle = 0.036;
    for (const { shoot } of planLogs(7)) {
        if (!shoot) continue;
        const still = shootAt(shoot, 0.5, angle, 1);
        const moving = shootAt(shoot, 0.5, angle, 0.1);
        assert.equal(moving.x, still.x);
        assert.equal(moving.y, still.y);
        assert.ok(Math.abs(Math.hypot(moving.x, moving.y) - Math.hypot(shoot.x, shoot.y)) < 1e-9);
        const bend = Math.abs(moving.rotation - still.rotation);
        assert.ok(shoot.kind === 'shelf' ? bend > 0 && bend < 0.06 : bend > 0.2);
        assert.ok(Math.abs(shootAt(shoot, 0.5, angle, 0.99).rotation - still.rotation) < 0.001);
    }
});
