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

test('wheel and pinch keep their anchor under the pointer until an edge is reached', () => {
    for (const aspect of [0.46, 1.1, 1.75, 2.3]) {
        for (const zoom of [1, 1.25, 2.6, 3.6, 12]) {
            const { width, height } = closeView(aspect, 672, 384, zoom);
            for (const [u, v] of [[0.25, 0.2], [0.72, 0.94], [0.5, 0.5]]) {
                const x = 672 + (u - 0.5) * width;
                const y = 384 + (v - 0.5) * height;
                const view = closeView(aspect, x, y, zoom, u, v);
                assert.ok(Math.abs(view.x - 672) < 0.000001);
                assert.ok(Math.abs(view.y - 384) < 0.000001);
                assert.ok(view.zoom <= 3.6 && view.zoom >= 1);
                const edge = closeView(aspect, 4000, -480, zoom, u, v);
                assert.ok(edge.x + width / 2 <= 1344.000001);
                assert.equal(edge.y, height / 2);
            }
        }
    }
});
