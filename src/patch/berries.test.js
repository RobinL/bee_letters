import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { berries, berryKinds } from './berries.js';
import { stamps } from './recordPaint.js';

const art = key => ({ key, width: key.endsWith('strawberry') ? 150 : 158, height: 192 });
const make = plot => berries(plot, makeBrush(gardenRandom(plot.seed), art, 0), art);
const plots = berryKinds.flatMap(species => Array.from({ length: 32 }, (_, i) => ({
    species, seed: Math.round(i * 0xffffffff / 31), width: i % 2 ? 148 : 179,
    height: i % 4 < 2 ? 118 : 180, pot: Boolean(i % 2), pickSide: [0, 1, -1][i % 3]
})));

test('each soft fruit has an emerging leaf, open blossoms and a later crop from the same seed', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const { species } = plot;
        const at = t => stamps(crop, t).map(image => image.key);
        assert.deepEqual(at(0), []);
        assert.ok(at(0.17).includes(species + '-leaf'));
        assert.ok(!at(0.32).includes(species + '-flower'));
        assert.ok(at(0.62).includes(species + '-flower'));
        assert.ok(!at(0.62).includes(species));
        assert.ok(crop.flowers.some(f => f.open <= 0.62 && f.close > 0.62));
        assert.ok(at(0.71).includes('young-' + species));
        assert.ok(at(0.81).includes('blush-' + species));
        const ripe = stamps(crop, 1);
        assert.ok(ripe.some(p => p.key === species));
        assert.deepEqual(ripe, stamps(make(plot), 1));
        assert.deepEqual(stamps(crop, 0.62), stamps(make(plot), 0.62));
    }
});

test('the same space can yield different numbers of blossoms and ripe berries', () => {
    for (const species of berryKinds) {
        const crops = Array.from({ length: 32 }, (_, seed) => make({ species, seed, width: 160, height: 140 }));
        assert.ok(new Set(crops.map(crop => crop.flowers.length)).size > 1);
        assert.ok(new Set(crops.map(crop => crop.picks.length)).size > 1);
    }
});

test('each ripe berry can be picked separately without losing a neighbour or an unripe berry', () => {
    const matches = (image, pick) => image.key === pick.key && ['x', 'y', 'height', 'angle'].every(
        k => Math.abs(image[k] - pick[k]) < 1e-6);
    for (const plot of plots) {
        const crop = make(plot);
        const { picks } = crop;
        const all = stamps(crop, 1);
        assert.equal(crop.harvest, picks[0]);
        assert.ok(picks.length >= 2);
        assert.equal(picks.length, all.filter(image => image.key === plot.species).length);
        for (const pick of picks) {
            assert.equal(all.filter(image => matches(image, pick)).length, 1);
            assert.ok(Math.abs(pick.x) < plot.width / 2);
            assert.ok(pick.y < 0 && -pick.y < plot.height - 44);
        }
        const pair = [picks[0], picks.at(-1)];
        const remaining = all.filter(image => !pair.some(pick => matches(image, pick)));
        assert.equal(remaining.length, all.length - 2);
        assert.deepEqual(stamps(crop, 1, new Set(pair)), remaining);
        assert.deepEqual(stamps(crop, 1, new Set(make(plot).picks)), all);
    }
});

test('picking removes exactly the berry at the start of the basket flight', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const hanging = stamps(crop, 1);
        const pick = hanging.pop();
        assert.deepEqual(stamps(crop, 1, true), hanging);
        assert.equal(pick.key, plot.species);
        assert.equal(pick.key, crop.harvest.key);
        for (const k of ['x', 'y', 'height', 'angle']) assert.ok(Math.abs(pick[k] - crop.harvest[k]) < 1e-6);
        assert.ok(Math.abs(pick.x) < plot.width * 0.45);
        assert.ok(pick.y < 0 && -pick.y < plot.height - 44);
    }
});

test('only potted strawberry runners form a daughter plant below soil level', () => {
    for (const plot of plots.filter(p => p.species === 'strawberry')) {
        const hangingLeaf = p => p.key === 'strawberry-leaf' && p.y > 6;
        assert.ok(!stamps(make(plot), 0.62).some(hangingLeaf));
        assert.equal(stamps(make(plot), 1).some(hangingLeaf), plot.pot);
    }
});
