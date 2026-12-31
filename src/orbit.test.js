import test from 'node:test';
import assert from 'node:assert/strict';
import { spreadOrbit } from './orbit.js';

const turn = Math.PI * 2;
const picture = angle => ({ angle, settled: 0 });

test('a stack of pictures separates evenly and makes room for a new arrival', () => {
    const ring = Array.from({ length: 9 }, () => picture(-1));
    for (const count of [9, 10]) {
        for (let i = 0; i < 180; i++) spreadOrbit(ring, 16);
        for (const [i, p] of ring.entries()) {
            const next = ring[(i + 1) % count];
            const gap = (turn + next.angle - p.angle) % turn;
            assert.ok(Math.abs(gap - turn / count) < 0.0001);
        }
        ring.push(picture(ring[4].angle));
    }
});

test('easing stays continuous across the top of a turn and independent of frame rate', () => {
    const run = dt => {
        const a = picture(-0.11), b = picture(0.13);
        for (let t = 0; t < 4000; t += dt) spreadOrbit([a, b], dt);
        return [a.angle, b.angle];
    };
    const [a, b] = run(10);
    const [c, d] = run(40);
    assert.ok(Math.abs(a - c) < 1e-8 && Math.abs(b - d) < 1e-8);
    assert.ok(Math.abs(Math.abs(a - b) - Math.PI) < 0.0001);
});
