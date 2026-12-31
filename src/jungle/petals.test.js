import assert from 'node:assert/strict';
import test from 'node:test';
import { drift, createPetalFall } from './petals.js';

test('a petal lands on its ripple, flattens and drifts away', () => {
    const p = { x: 35, y: 74, dx: 224, dy: 299, duration: 1.7, phase: 1, side: 1 };
    const hit = drift(p, p.duration);
    assert.equal(hit.x, p.x + p.dx);
    assert.equal(hit.y, p.y + p.dy);
    const floating = drift(p, 2.2);
    assert.ok(floating.x > hit.x && floating.tilt < hit.tilt);
    assert.equal(drift(p, 4.7).alpha, 0);
    for (let age = 0; age < 4.7; age += 0.04) {
        const now = drift(p, age);
        const next = drift(p, age + 0.04);
        assert.ok(Math.hypot(next.x - now.x, next.y - now.y) < 20);
        assert.ok(now.fold > 0 && now.tilt > 0 && now.alpha >= 0 && now.alpha <= 1);
    }
});

test('only the solved river responds to taps and each fall draws the fish once', () => {
    let active = 0;
    const hits = [];
    const sprite = {
        height: 64, setDepth() { active++; return this; }, destroy() { active--; },
        setAlpha() { return this; }, setRotation() { return this; },
        setScale() { return this; }, setPosition() { return this; }
    };
    const scene = { add: { image: () => sprite, ellipse: () => sprite } };
    const fall = createPetalFall(scene, 448, 3, { disturb: (x, y) => hits.push({ x, y }) });
    fall.touch(350, 80);
    fall.touch(360, 320);
    assert.equal(active, 0);
    assert.deepEqual(hits, []);
    fall.finish(['petal'], { x: 300, y: 56 });
    fall.touch(1190, 37);
    fall.touch(-32, 52);
    fall.touch(677, 324);
    assert.deepEqual(hits, [{ x: 677, y: 324 }]);
    for (let i = 0; i < 12; i++) fall.touch(15, 83);
    assert.equal(active, 6);
    for (let i = 0; i < 600; i++) fall.update(1 / 60);
    assert.equal(active, 0);
    assert.equal(hits.length, 2);
    assert.ok(hits[1].x >= 146 && hits[1].y > 218 && hits[1].y < 582);
});
