import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { planPatch, greens, roots } from './layout.js';
import { makeCrop } from './crops.js';

const sizes = new Set();
const groups = Object.values(manifest.items);
for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
        for (let k = j + 1; k < groups.length; k++) {
            sizes.add(new Set([...groups[i], ...groups[j], ...groups[k]]).size);
        }
    }
}
const seeds = Array.from({ length: 32 }, (_, i) => Math.round(i * 0xffffffff / 31));

test('every sound combination has a sowing or a harvest on every answer', () => {
    for (const total of sizes) {
        for (const seed of seeds) {
            const { plots, answers } = planPatch(total, seed);
            assert.equal(answers.length, total);
            const age = new Map();
            for (const steps of answers) {
                assert.ok(steps.some(step => !step.plot.companion && (step.sow || step.t === 1)));
                assert.equal(steps[0].plot.companion, undefined);
                assert.equal(new Set(steps.map(p => p.plot)).size, steps.length);
                for (const { plot, t, sow } of steps) {
                    assert.equal(sow, !age.has(plot));
                    if (sow) assert.equal(t, 0.17);
                    assert.ok(t > (age.get(plot) ?? 0) && t <= 1);
                    age.set(plot, t);
                }
            }
            for (const plot of plots) {
                assert.equal(age.get(plot), 1);
                if (!plot.companion) assert.ok(plot.end - plot.start >= 2);
            }
        }
    }
});

test('seeds reproduce both the beds and timing while varying the layout between games', () => {
    const mixes = new Set();
    for (const seed of seeds) {
        const plan = planPatch(23, seed);
        assert.deepEqual(plan, planPatch(23, seed));
        const crops = plan.plots.filter(p => !p.companion);
        assert.equal(crops.length, 28);
        assert.equal(new Set(crops.map(p => p.species)).size, 12);
        mixes.add(crops.map(p => p.species).join(' '));
        assert.equal(plan.slots.length, 5);
        for (const point of plan.slots) {
            assert.ok(point.x > 230 && point.x < 1110 && point.y > 310 && point.y < 480);
            for (const other of plan.slots) {
                if (point !== other) assert.ok(Math.hypot(point.x - other.x, point.y - other.y) > 165);
            }
        }
    }
    assert.ok(mixes.size > 28);
});

test('only fruiting crops blossom and every pick starts within reach of the plant', () => {
    const art = key => ({ key, width: 50, height: 60 });
    for (const seed of seeds) {
        for (const plot of planPatch(19, seed).plots) {
            const { harvest, flowers = [] } = makeCrop(plot, art);
            if (plot.companion) {
                assert.equal(harvest, undefined);
                continue;
            }
            const fruit = !greens.includes(plot.species) && !roots.includes(plot.species);
            assert.equal(flowers.some(f => f.open < f.close && f.open < 0.8), fruit);
            assert.ok(inReach(plot, harvest));
            if (roots.includes(plot.species)) assert.ok(harvest.y > 0);
            else assert.ok(harvest.y < 0);
        }
    }
});

function inReach(plot, harvest) {
    const x = plot.x + harvest.x;
    const y = plot.y + harvest.y;
    return x > 0 && x < 1344 && y >= 62 && y < 768 && harvest.height > 0;
}

// Record the painted plant parts without depending on a browser or WebGL.
function painted(crop, t, picked = false) {
    const parts = [];
    const ctx = {
        save() {}, restore() {}, beginPath() {}, moveTo() {}, lineTo() {}, ellipse() {},
        quadraticCurveTo() {}, bezierCurveTo() {}, fill() {}, stroke() {}, fillRect() {},
        translate() {}, rotate() {}, scale() {},
        drawImage(part) { parts.push(part.key); }
    };
    crop.paint(ctx, t, picked);
    return parts;
}

test('flowers precede fruit, storage roots grow without flowering, and picking removes one crop', () => {
    const art = key => ({ key, width: 50, height: 60 });
    for (const seed of seeds.slice(0, 8)) {
        for (const plot of planPatch(17, seed).plots.filter(p => !p.companion)) {
            const crop = makeCrop(plot, art);
            const { key } = crop.harvest;
            const ripe = painted(crop, 1);
            const picked = painted(crop, 1, true);
            const count = parts => parts.filter(name => name === key).length;
            assert.ok(count(ripe) > 0);
            assert.equal(count(picked), count(ripe) - 1);
            if (roots.includes(plot.species)) {
                assert.equal(count(painted(crop, 0.03)), 0);
                assert.equal(count(painted(crop, 0.52)), 1);
            } else if (crop.flowers?.length) {
                const flower = plot.species + '-flower';
                assert.ok(painted(crop, 0.62).includes(flower));
                assert.equal(count(painted(crop, 0.62)), 0);
                if (['tomato', 'pepper', 'pumpkin'].includes(plot.species)) {
                    assert.ok(painted(crop, 0.8).includes('green-' + plot.species));
                }
            }
        }
    }
});
