import assert from 'node:assert/strict';
import test from 'node:test';
import { rootSystem } from './roots.js';
import { greens } from './rows.js';
import { makeCrop } from './crops.js';
import { stamps } from './recordPaint.js';

function branches(draw, age) {
    let origin;
    const curves = [];
    draw({
        beginPath() {}, stroke() {}, save() {}, restore() {}, rotate() {},
        moveTo(x, y) { origin = { x, y }; },
        quadraticCurveTo(a, b, x, y) { curves.push({ origin, a, b, x, y }); }
    }, age);
    return curves;
}

// All these roots run downwards. Bisect the parent curve at the depth
// where a branch starts and check the two actually meet.
function connected({ x, y }, parent) {
    const { origin, a, b } = parent;
    if (y < origin.y || y > parent.y) return false;
    const at = (t, start, mid, end) => (1 - t) ** 2 * start + 2 * (1 - t) * t * mid + t * t * end;
    let lo = 0, hi = 1;
    for (let i = 0; i < 21; i++) {
        const t = (lo + hi) * 0.5;
        if (at(t, origin.y, b, parent.y) < y) lo = t;
        else hi = t;
    }
    return Math.abs(at(lo, origin.x, a, parent.x) - x) < 0.0001;
}

test('fine roots branch only from a growing parent and stay inside the cutaway', () => {
    for (const species of greens) {
        for (let seed = 0; seed < 8; seed++) {
            const plot = { species, seed, width: 76 };
            const draw = rootSystem(plot);
            assert.deepEqual(branches(draw, 0), []);
            assert.equal(branches(draw, 0.06).length, 1);
            for (const t of [0.17, 0.32, 0.61, 0.81, 1]) {
                const parts = branches(draw, t);
                for (const [i, { x, y, origin }] of parts.entries()) {
                    assert.ok(y > origin.y && y < 64 && Math.abs(x) < plot.width / 2);
                    if (i) assert.ok(parts.slice(0, i).some(parent => connected(origin, parent)));
                }
            }
            assert.deepEqual(branches(draw, 1), branches(rootSystem(plot), 1));
        }
    }
});

const art = key => ({ key, width: 55, height: 68 });
test('cutting a lettuce or cabbage heart leaves its four outer leaves on the stump', () => {
    for (const species of ['cabbage', 'purple', 'lettuce']) {
        const crop = makeCrop({ species, seed: 487, width: 77, height: 97 }, art);
        const head = part => part.key === species;
        assert.ok(!stamps(crop, 0.32).some(head));
        assert.ok(stamps(crop, 1).some(head));
        const cut = stamps(crop, 1, true);
        assert.equal(cut.length, 4);
        assert.ok(cut.every(p => p.key === species + '-leaf'));
    }
});
