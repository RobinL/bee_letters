import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { orchard, orchardKinds } from './orchard.js';
import { stamps } from './recordPaint.js';

const art = key => {
    const fruit = { apple: 175, pear: 131, plum: 124, cherry: 100 }[key.replace(/^(young|blush)-/, '')];
    return { key, width: fruit ?? (key.endsWith('-leaf') ? 129 : 206), height: 192 };
};
const make = plot => orchard(plot, makeBrush(gardenRandom(plot.seed), art, 0), art);
const plots = orchardKinds.flatMap(species => Array.from({ length: 24 }, (_, i) => ({
    species, seed: Math.round(i * 0xffffffff / 23), pickSide: i % 3 - 1,
    width: i % 2 ? 175 : 230, height: i % 4 < 2 ? 145 : 203
})));

test('trained wood is present before bud break, and new shoots and flowering follow the species', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const lines = [];
        crop.paint({
            beginPath() {}, stroke() {}, fill() {}, save() {}, restore() {}, moveTo() {}, ellipse() {},
            fillRect() {}, translate() {}, rotate() {}, quadraticCurveTo() {},
            lineTo(x, y) { lines.push({ x, y }); }
        }, 0);
        assert.ok(lines.some(p => -p.y > 0.7 * plot.height));
        assert.ok(lines.some(p => Math.abs(p.x) > 0.25 * plot.width));
        const { species } = plot;
        const spring = stamps(crop, 0.26).map(p => p.key);
        assert.equal(spring.includes(species + '-leaf'), !['plum', 'cherry'].includes(species));
        assert.equal(spring.includes(species + '-flower'), ['plum', 'cherry'].includes(species));
        const bloom = stamps(crop, 0.62);
        assert.ok(!bloom.some(p => p.key === species || p.key === 'young-' + species));
        const open = crop.flowers.filter(f => f.open <= 0.62 && f.close >= 0.62);
        assert.ok(open.length);
        for (const f of open) {
            assert.ok(bloom.some(p => p.key === species + '-flower' && Math.hypot(p.x - f.x, p.y - f.y) < 1e-6));
        }
    }
});

test('the young, blushing and ripe crop grows from the same spurs', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const fruit = (t, stage) => stamps(crop, t).filter(p => p.key === stage + plot.species);
        const young = fruit(0.8, 'young-');
        const blush = fruit(0.875, 'blush-');
        const ripe = fruit(1, '');
        assert.ok(ripe.length >= 4);
        assert.equal(young.length, ripe.length);
        assert.equal(blush.length, ripe.length);
        ripe.forEach((f, i) => {
            assert.ok(young[i].height < blush[i].height && blush[i].height < f.height);
            // Recover the fixed stalk end from two different sizes.
            const u = young[i].height / f.height;
            const x = (young[i].x - u * f.x) / (1 - u), y = (young[i].y - u * f.y) / (1 - u);
            assert.ok(crop.flowers.some(p => Math.abs(p.x - x) < 1e-6 && Math.abs(p.y - y) < 6));
            for (const other of ripe.slice(0, i)) {
                assert.ok(Math.hypot((f.x - other.x) / (f.width + other.width),
                    (f.y - other.y) / (f.height + other.height)) > 0.5);
            }
        });
    }
});

test('replay keeps the canopy in its plot and picking lifts exactly the front fruit', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const ripe = stamps(crop, 1);
        assert.deepEqual(ripe, stamps(make(plot), 1));
        for (const p of [...stamps(crop, 0.48), ...ripe]) {
            const c = Math.abs(Math.cos(p.angle)), s = Math.abs(Math.sin(p.angle));
            assert.ok(Math.abs(p.x) + (c * p.width + s * p.height) / 2 <= plot.width * 0.51);
            assert.ok(-p.y + (s * p.width + c * p.height) / 2 <= plot.height + 6);
        }
        const picked = ripe.pop();
        assert.deepEqual(stamps(crop, 1, true), ripe);
        assert.equal(picked.key, plot.species);
        for (const field of ['x', 'y', 'height', 'angle']) {
            assert.ok(Math.abs(crop.harvest[field] - picked[field]) < 1e-6);
        }
        assert.ok(picked.y < -60 && picked.y >= 42 - plot.height);
    }
});

test('each orchard pick removes only its own fruit, preserving the leaves above it', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const { picks } = crop;
        const ripe = stamps(crop, 1);
        const fruit = ripe.filter(p => p.key === plot.species);
        assert.equal(picks[0], crop.harvest);
        assert.equal(picks.length, fruit.length);
        const front = ripe.slice(ripe.indexOf(fruit[0])).filter(p => p.key === plot.species + '-leaf');
        const matches = (p, f) => p.key === f.key && Math.hypot(p.x - f.x, p.y - f.y) < 1e-6;
        for (const pick of picks) {
            const image = fruit.find(p => matches(p, pick));
            assert.ok(image);
            assert.ok(pick.y >= 42 - plot.height);
            assert.ok(front.every(p => Math.hypot(p.x - pick.x, p.y - pick.y) > image.width * 0.4));
            assert.ok(Math.abs(image.height - pick.height) < 1e-6 && Math.abs(image.angle - pick.angle) < 1e-6);
        }
        const pair = [picks[1], picks.at(-1)];
        const remaining = ripe.filter(p => !pair.some(f => matches(p, f)));
        assert.deepEqual(stamps(crop, 1, new Set(pair)), remaining);
        assert.deepEqual(stamps(crop, 1, new Set(picks)), ripe.filter(p => p.key !== plot.species));
    }
});
