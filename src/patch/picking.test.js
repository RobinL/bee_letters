import assert from 'node:assert/strict';
import test from 'node:test';
import { makeCrop } from './crops.js';
import { planPatch } from './layout.js';
import { harvestFocus, liftPoint, pickingPoints, pickingTarget, sweptFruit } from './picking.js';
import { stamps } from './recordPaint.js';

const art = key => ({ key, width: key.endsWith('potato') ? 93 : 42, height: 60 });

function ediblePlots(seed, target) {
    return planPatch(9, seed, target).plots.filter(p => !p.companion).map(plot => {
        const crop = makeCrop(plot, art);
        const rotation = plot.row || plot.support ? 0 : seed % 2 ? -0.057 : 0.064;
        return { plot, image: { rotation }, crop, points: pickingPoints(crop, art) };
    });
}

test('on a phone the soil either side of a narrow root picks that root', () => {
    for (let seed = 0; seed < 40; seed++) {
        const plants = ediblePlots(seed, 7);
        for (const plant of plants.filter(p => p.crop.harvest.leaf)) {
            const { x, y } = liftPoint(plant, plant.crop.harvest);
            for (const side of [-1, 1]) {
                const target = pickingTarget(plants, x + side * plant.plot.row.pitch * 0.4, y);
                assert.equal(target?.plant, plant, plant.plot.species + ' in garden ' + seed);
            }
        }
    }
});

test('a tap at every ripe centre in the breeze lifts that exact item from its painted position', () => {
    for (let seed = 0; seed < 40; seed++) {
        const plants = ediblePlots(seed);
        for (const plant of plants) {
            const { crop, points } = plant;
            const ripe = stamps(crop, 1);
            assert.equal(points[0].item, crop.harvest);
            for (const { item } of points) {
                const point = liftPoint(plant, item);
                const description = item.key + ' in garden ' + seed;
                assert.ok(point.x > 0 && point.x < 1344 && point.y > 0 && point.y < 768, description);
                const target = pickingTarget(plants, point.x, point.y);
                assert.equal(target?.fruit, item, description);
                assert.ok(ripe.some(p => p.key === item.key && Math.abs(p.x - item.x) < 1e-6
                    && Math.abs(p.y - item.y) < 1e-6 && Math.abs(p.height - item.height) < 1e-6), description);
            }
        }
    }
});

test('each harvest close-up finds an unpicked fruit until only the basket remains', () => {
    for (const seed of [1, 16, 93, 740]) {
        const plants = ediblePlots(seed);
        const total = plants.reduce((sum, plant) => sum + plant.points.length, 0);
        for (let i = 0; i < total; i++) {
            const { x, y } = harvestFocus(plants.values());
            const { plant, fruit } = pickingTarget(plants, x, y);
            assert.ok(!plant.picked?.has(fruit));
            (plant.picked ??= new Set()).add(fruit);
        }
        assert.deepEqual(harvestFocus(plants.values()), { x: 672, y: 408 });
    }
});

test('taking a second fruit, then gathering the rest never collects the same fruit twice', () => {
    for (const plant of ediblePlots(3)) {
        const { points, crop } = plant;
        const key = crop.harvest.key;
        const count = picked => stamps(crop, 1, picked).filter(p => p.key === key).length;
        const full = count();
        const picked = new Set();
        plant.picked = picked;
        for (const { item } of [...points].reverse()) {
            const { x, y } = liftPoint(plant, item);
            assert.equal(pickingTarget([plant], x, y)?.fruit, item);
            picked.add(item);
            assert.notEqual(pickingTarget([plant], x, y)?.fruit, item);
            assert.equal(count(picked), full - picked.size);
        }
        assert.equal(pickingTarget([plant], plant.plot.x, plant.plot.y), undefined);
    }
});

test('small hands can tap root leaves, but empty lawn and flower margins stay clear', () => {
    for (const seed of [1, 16, 93, 740]) {
        const plants = ediblePlots(seed);
        for (const plant of plants.filter(p => p.crop.harvest.leaf)) {
            const { x, y } = plant.plot;
            assert.equal(pickingTarget(plants, x, y - 70)?.plant, plant);
        }
        assert.equal(pickingTarget(plants, 380, 410), undefined);
    }
});

test('sweetcorn ripens one or two ears while at least one husk stays closed', () => {
    const counts = new Set();
    for (let seed = 0; seed < 24; seed++) {
        const crop = makeCrop({ species: 'sweetcorn', width: 165, height: 188, seed }, art);
        const { picks } = crop;
        counts.add(picks.length);
        const cobs = t => stamps(crop, t).filter(part => part.key === 'sweetcorn');
        assert.equal(cobs(0.81).length, 0);
        assert.equal(cobs(1).length, picks.length);
        const rest = stamps(crop, 1, new Set(picks));
        assert.ok(!rest.some(part => part.key === 'sweetcorn'));
        assert.equal(rest.filter(part => part.key === 'corn-husk').length, 3 - picks.length);
    }
    assert.deepEqual(counts, new Set([1, 2]));
});

test('the top trusses keep flowers and developing fruit when the ripe crop is gone', () => {
    for (const species of ['tomato', 'pepper']) {
        const crop = makeCrop({ species, width: 150, height: 150, seed: 574 }, art);
        const remaining = stamps(crop, 1, new Set(crop.picks)).map(p => p.key);
        assert.equal(remaining.filter(key => key === species).length, 0);
        assert.ok(remaining.includes('green-' + species));
        assert.ok(remaining.includes(species + '-flower'));
    }
});

test('neighbouring trusses and paired cucumber stems leave room for each pick', () => {
    const widths = { cucumber: 61, 'pea-pod': 71, 'bean-pod': 60 };
    const image = key => widths[key] ? { key, width: widths[key], height: 192 } : art(key);
    const gaps = { cucumber: 10, pea: 12, bean: 12, tomato: 8, aubergine: 11, pepper: 11 };
    const seen = new Set();
    for (let seed = 230; seed < 410; seed++) {
        for (const plot of planPatch(9, seed).plots) {
            const gap = gaps[plot.species];
            if (!gap) continue;
            seen.add(plot.species);
            const { picks } = makeCrop(plot, image);
            for (const [i, a] of picks.entries()) {
                for (const b of picks.slice(i + 1)) {
                    assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= gap, plot.species + ' in garden ' + seed);
                }
            }
        }
    }
    assert.equal(seen.size, Object.keys(gaps).length);
});

test('a quick sweep collects crossed berries even when there are no intermediate touch events', () => {
    const plant = {
        plot: { x: 10, y: 45 }, image: { rotation: Math.PI / 2 },
        points: [-77, -20, 38, 72].map(y => ({
            width: 10, item: { x: 0, y, key: 'redcurrant', height: 14, angle: 0 }
        }))
    };
    const a = { x: -100, y: 45 }, b = { x: 92, y: 45 };
    const all = plant.points.map(p => p.item);
    assert.deepEqual(sweptFruit(plant, a, b, 12), all);
    plant.picked = new Set(all.slice(1, 3));
    assert.deepEqual(sweptFruit(plant, b, a, 12), [all[0], all[3]]);
    assert.deepEqual(sweptFruit(plant, a, a, 12), []);
    assert.deepEqual(sweptFruit(plant, b, b, 12), [all[0]]);
    assert.deepEqual(sweptFruit(plant, { x: -100, y: 64 }, { x: 92, y: 64 }, 12), []);
});

test('a swipe over a swaying crop reaches the same tilted fruit as a precise tap', () => {
    for (let seed = 0; seed < 16; seed++) {
        for (const plant of ediblePlots(seed)) {
            const fruit = plant.crop.harvest;
            const { x, y } = liftPoint(plant, fruit);
            const taken = sweptFruit(plant, { x: x - 75, y: y + 28 }, { x: x + 75, y: y - 28 }, 12);
            assert.ok(taken.includes(fruit));
            plant.picked = new Set(taken);
            assert.deepEqual(sweptFruit(plant, { x: x + 75, y: y - 28 }, { x: x - 75, y: y + 28 }, 12), []);
        }
    }
});
