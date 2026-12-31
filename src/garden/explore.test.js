import test from 'node:test';
import assert from 'node:assert/strict';
import { closeView } from './explore.js';

test('the detail view pans all the way to each painted edge on phones and tablets', () => {
    for (const aspect of [0.45, 0.5, 0.8, 1, 1.75, 7/3, 3.2]) {
        const a = closeView(aspect, -10000, -4000);
        const b = closeView(aspect, 4000, 10000);
        assert.ok(a.width <= 1344 && a.height <= 768);
        assert.equal(a.x - a.width / 2, 0);
        assert.equal(a.y - a.height / 2, 0);
        assert.equal(b.x + b.width / 2, 1344);
        assert.equal(b.y + b.height / 2, 768);
        assert.ok(Math.abs(b.width / b.height - aspect) < 1e-6);
    }
});
