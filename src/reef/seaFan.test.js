import test from 'node:test';
import assert from 'node:assert/strict';
import { fanSkeleton } from './seaFan.js';

test('sea fans grow reproducible forks and a mesh of connected twigs', () => {
    assert.deepEqual(fanSkeleton(156), fanSkeleton(156));
    const crowns = new Set();
    for (let seed = 0; seed < 80; seed++) {
        const { branches, tips } = fanSkeleton(seed);
        const fromRoot = new Set([branches[0].p]);
        let bridges = 0;
        for (const { p, q, w, link } of branches) {
            assert.ok(fromRoot.has(p));
            assert.ok(w > 0 && Math.abs(q.x) < 110 && q.y <= 0 && q.y > -210);
            if (link) {
                bridges++;
                assert.ok(fromRoot.has(q));
                assert.ok(Math.hypot(p.x - q.x, p.y - q.y) < 8.4);
            } else {
                assert.ok(q.r > p.r);
                fromRoot.add(q);
            }
        }
        assert.ok(bridges > tips.length);
        assert.ok(tips.length >= 40);
        assert.ok(tips.every(p => fromRoot.has(p) && p.r === 1));
        crowns.add(tips[0].x);
    }
    assert.equal(crowns.size, 80);
});
