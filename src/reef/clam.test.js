import assert from 'node:assert/strict';
import test from 'node:test';
import { clamForm, clamResponse } from './clam.js';
import { planReef, WIDTH } from './layout.js';

test('the same giant clam has room for both valves on short and long reefs', () => {
    const colours = new Set();
    for (let i = 0; i < 40; i++) {
        const seed = Math.round(i * 0xffffffff / 39);
        let first;
        for (const size of [1, 9, 35, 64]) {
            const { answers, opening } = planReef(size, seed);
            const clams = answers.flat().filter(p => p.species === 'clam');
            assert.equal(clams.length, 1);
            const [p] = clams;
            first ??= p;
            assert.deepEqual(first, p);
            assert.ok(p.x - p.width / 2 > 0 && p.x + p.width / 2 < WIDTH);
            for (const near of [...opening, ...answers.flat()]) {
                if (near !== p && near.y >= p.y) {
                    assert.ok(Math.abs(p.x - near.x) > (p.width + near.width) / 2);
                }
            }
        }
        const { lip, gap, ink } = clamForm(first.seed);
        colours.add(ink[2]);
        for (let i = -32; i <= 32; i++) {
            const u = i / 32;
            assert.ok(lip(u) < 0);
            assert.ok(lip(u) - gap(u) - 10 > -first.height);
            assert.equal(gap(u) === 0, Math.abs(i) === 32);
        }
    }
    assert.equal(colours.size, 4);
});

const patch = { x: 142, y: 755, seed: 121 };
const finger = { x: 148, y: 711 };

test('a moving shadow closes the shell once and the clam slowly opens under a still pointer', () => {
    const clam = clamResponse(patch, false);
    assert.equal(clam.step(1000, { x: 245, y: 724 }), 1);
    assert.equal(clam.step(165, finger), 0);
    assert.equal(clam.step(645, finger), 0);
    const halfway = clam.step(1420, finger);
    assert.ok(halfway > 0 && halfway < 1);
    assert.equal(clam.step(1520, finger), 1);
    assert.equal(clam.step(1000), 1);
    assert.equal(clam.step(165, finger), 0);
});

test('a quick tap between frames restarts the reflex even during reopening', () => {
    const clam = clamResponse(patch, false);
    clam.startle(finger.x, finger.y);
    assert.equal(clam.step(190), 0);
    assert.ok(clam.step(1810) > 0);
    clam.startle(finger.x, finger.y);
    assert.equal(clam.step(160), 0);
    assert.equal(clam.step(3600), 1);
});

test('reduced motion ignores hover and swaps two still paintings only for a direct tap', () => {
    const clam = clamResponse(patch, true);
    assert.equal(clam.step(100, finger), 1);
    clam.startle(68, finger.y);
    assert.equal(clam.step(16), 1);
    clam.startle(finger.x, finger.y);
    assert.equal(clam.step(0), 0);
    assert.equal(clam.step(799), 0);
    assert.equal(clam.step(1), 1);
});
