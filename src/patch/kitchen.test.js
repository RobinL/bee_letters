import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { alliums, kitchen, kitchenKinds } from './kitchen.js';
import { stamps } from './recordPaint.js';

const art = key => ({ key, width: key === 'leek' ? 48 : 60, height: 60 });
const grow = plot => kitchen(plot, makeBrush(gardenRandom(plot.seed), art, 0), art);
const plots = [...kitchenKinds, 'red-onion'].flatMap(cultivar => {
    const species = cultivar === 'red-onion' ? 'onion' : cultivar;
    return Array.from({ length: 16 }, (_, i) => ({
        species, cultivar, seed: i * 0x11111111,
        width: alliums.includes(species) ? 49 + i / 2 : 71 + i,
        height: (species === 'leek' ? 98 : 80) + i
    }));
});

test('leek shanks lengthen and onion bulbs swell before the whole plant is lifted', () => {
    for (const plot of plots.filter(p => alliums.includes(p.species))) {
        const crop = grow(plot);
        const at = t => stamps(crop, t).find(part => part.key === plot.cultivar);
        assert.equal(at(0.17), undefined);
        const young = at(0.32), filling = at(0.61), ripe = at(1);
        assert.ok(young.height < filling.height && filling.height < ripe.height);
        assert.ok(young.width < filling.width && filling.width < ripe.width);
        if (plot.species === 'onion') {
            assert.ok(ripe.y > 0 && ripe.y < ripe.height * 0.5);
            assert.ok(young.width / young.height < 0.25 * ripe.width / ripe.height);
        } else {
            assert.ok(ripe.y < 0 && ripe.y + ripe.height * 0.5 > 0);
            assert.ok(stamps(crop, 1).some(part => part.key === 'leek-leaf'));
        }
        assert.deepEqual(stamps(crop, 1, true), []);
    }
});

test('leafy crops grow true leaves before forming a head and keep the rosette after cutting', () => {
    for (const plot of plots.filter(p => !alliums.includes(p.species))) {
        const crop = grow(plot);
        const leaf = part => part.key === plot.species + '-leaf';
        const head = part => part.key === plot.species;
        const young = stamps(crop, 0.32);
        assert.ok(young.some(leaf));
        assert.ok(!young.some(head));
        const ready = stamps(crop, 1);
        assert.ok(ready.filter(leaf).length > young.filter(leaf).length);
        assert.deepEqual(stamps(crop, 1, true), ready.filter(leaf));
        assert.ok(stamps(crop, 0.71).find(head).width < ready.find(head).width);
    }
});

test('instant and animated growth end on the exact same single pick', () => {
    for (const plot of plots) {
        const crop = grow(plot);
        for (const t of [0, 0.17, 0.48, 0.81]) stamps(crop, t);
        const ripe = stamps(crop, 1);
        assert.deepEqual(ripe, stamps(grow(plot), 1));
        assert.notDeepEqual(ripe, stamps(grow({ ...plot, seed: plot.seed ^ 0x1843 }), 1));
        const picked = ripe.filter(part => part.key === plot.cultivar);
        assert.equal(picked.length, 1);
        assert.equal(crop.harvest.key, plot.cultivar);
        for (const k of ['x', 'y', 'angle', 'height']) {
            assert.ok(Math.abs(picked[0][k] - crop.harvest[k]) < 1e-6);
        }
    }
});
