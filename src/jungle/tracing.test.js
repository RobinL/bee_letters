import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { traceSound, pointAt } from './letters.js';
import { createTrace } from './tracing.js';

test('all sounds can be traced with a wobbly finger and a lift between strokes', () => {
    for (const sound of Object.keys(manifest.items)) {
        const { lights, paths } = traceSound(sound);
        const trace = createTrace(lights);
        assert.equal(trace.near(214, 400), false);
        for (const path of paths) {
            let from;
            const steps = Math.ceil(path.length / 25);
            for (let i = 0; i <= steps; i++) {
                const p = pointAt(path, i * path.length / (steps || 1));
                const x = p.x + Math.cos(i) * 16, y = p.y + Math.sin(i) * 16;
                assert.ok(trace.near(x, y));
                trace.mark(x, y, from);
                from = { x, y };
            }
        }
        assert.ok(trace.complete, sound);
    }
});

test('little fingers may tap in any order, but a lone tap never fills a sound', () => {
    for (const sound of Object.keys(manifest.items)) {
        const { lights } = traceSound(sound);
        const trace = createTrace(lights);
        for (const [i, p] of lights.reverse().entries()) {
            trace.mark(p.x, p.y);
            if (i === 0) assert.equal(trace.complete, false, sound);
        }
        assert.ok(trace.complete);
    }
});

test('joining samples paints the stem, but a pen lift never paints across a gap', () => {
    const { lights, paths } = traceSound('igh');
    const trace = createTrace(lights);
    const dot = lights.find(p => p.dot);
    const first = paths[0].points[0], next = pointAt(paths[0], 89);
    trace.mark(next.x, next.y, first);
    assert.ok(trace.lit.size > 5);
    for (const p of lights) if (p !== dot) trace.mark(p.x, p.y);
    assert.equal(trace.complete, false);
    trace.mark(dot.x, dot.y);
    assert.ok(trace.complete);
});
