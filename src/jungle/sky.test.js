import assert from 'node:assert/strict';
import test from 'node:test';
import { daylight, skyPosition } from './sky.js';
import { planJungle } from './plan.js';

test('daylight waits for a match, then gives the first crossing a full sunset', () => {
    assert.equal(daylight(0, 0), 0);
    assert.equal(daylight(0.5, 90), 0);
    assert.equal(daylight(0.91, 0), daylight(0.91, 3600));
    assert.equal(daylight(1, 5.5), 1);
    assert.ok(daylight(1, 8) > 1 && daylight(1, 8) < 2);
    assert.equal(daylight(1, 12), 2);
    assert.equal(daylight(1, 50, 'day'), 0);
    assert.equal(daylight(1, 0, 'night'), 2);
});

test('the moon stays in the gap in the painted treeline, above the waterfall', () => {
    const positions = new Set();
    for (let i = 0; i < 80; i++) {
        const seed = (i * 0xfca1187d) >>> 0;
        const { skylight } = planJungle(20, seed);
        const { x, y, radius } = skyPosition(seed, skylight);
        assert.ok(x - radius > 590 && x + radius < 749);
        assert.ok(y > radius && y + radius < 60);
        positions.add(Math.round(x));
    }
    assert.ok(positions.size > 25);
});
