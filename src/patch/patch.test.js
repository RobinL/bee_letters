import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { patchDeck, planPatch, greens, roots } from './layout.js';
import { frontTarget } from './rows.js';
import { GARDEN_WIDTH, gardenRandom } from '../garden/planting.js';
import { playLayout } from '../playLayout.js';
import { surface } from '../display.js';
import { makeCrop } from './crops.js';
import { alliums } from './kitchen.js';
import { orchardKinds } from './orchard.js';
import { berryKinds } from './berries.js';
import { stamps } from './recordPaint.js';
import { feederPath } from './feeders.js';

const sizes = new Set([9]); // Quick play as well as every three-sound combination.
const groups = Object.values(manifest.items);
for (let i = 0; i < groups.length; i++) {
    for (let j = i + 1; j < groups.length; j++) {
        for (let k = j + 1; k < groups.length; k++) {
            sizes.add(new Set([...groups[i], ...groups[j], ...groups[k]]).size);
        }
    }
}
const seeds = Array.from({ length: 32 }, (_, i) => Math.round(i * 0xffffffff / 31));

test('replays cycle through every planting and favour unfamiliar crops, including after a resume', () => {
    for (const seed of seeds.slice(0, 12)) {
        const deal = patchDeck(gardenRandom(seed), seed);
        let previous;
        const views = [];
        for (let cycle = 0; cycle < 2; cycle++) {
            const types = new Set(), plantings = new Set();
            for (let i = 0; i < 4; i++) {
                const id = !cycle && !i ? seed : deal();
                assert.equal(id, id >>> 0);
                const { plots, planting, setting } = planPatch(9, id);
                assert.ok(!views.slice(-2).includes(setting));
                views.push(setting);
                assert.notEqual(planting, previous);
                previous = planting;
                plantings.add(planting);
                for (const p of plots) if (!p.companion) types.add(p.species);
            }
            assert.equal(plantings.size, 4);
            assert.ok(types.size >= 27);
        }
    }
});

test('each dozen rounds pairs every plan with every setting and prioritises undiscovered varieties', () => {
    for (const seed of seeds.slice(0, 10)) {
        const resume = seed % 2 === 0 ? seed : null;
        const deal = patchDeck(gardenRandom(seed), resume);
        let previous;
        for (let cycle = 0; cycle < 2; cycle++) {
            const pairs = new Set(), foods = new Set();
            for (let i = 0; i < 12; i++) {
                const id = !cycle && !i && resume != null ? resume : deal();
                const { setting, planting, plots } = planPatch(9, id);
                pairs.add(setting + '/' + planting);
                for (const p of plots) if (!p.companion) foods.add(p.cultivar);
                assert.notEqual(planting, previous);
                previous = planting;
            }
            assert.equal(pairs.size, 12);
            assert.ok(foods.size >= 46);
        }
    }
});

for (const target of [7, 12]) test(`every answer sows or ripens a crop with a target of ${target} front plants`, () => {
    for (const total of sizes) {
        for (const seed of seeds) {
            const { plots, answers } = planPatch(total, seed, target);
            assert.equal(answers.length, total);
            const age = new Map();
            for (const steps of answers) {
                assert.ok(steps.some(step => !step.plot.companion && (step.sow || step.t === 1)));
                assert.ok(steps[0].sow || steps[0].t === 1);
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
    const mixes = new Set(), schemes = new Set(), species = new Set(), varieties = new Set();
    for (const seed of seeds) {
        const plan = planPatch(23, seed);
        assert.deepEqual(plan, planPatch(23, seed));
        const crops = plan.plots.filter(p => !p.companion);
        const kinds = new Set(crops.map(p => p.species));
        assert.equal(crops.filter(p => !p.row).length, 12);
        assert.ok(kinds.size >= 15);
        assert.ok(orchardKinds.some(s => kinds.has(s)));
        assert.ok(berryKinds.some(s => kinds.has(s)));
        assert.ok(['pea', 'bean', 'cucumber'].some(s => kinds.has(s)));
        assert.equal(crops.filter(p => p.pot).length, 2);
        assert.equal(crops.filter(p => ['pumpkin', 'watermelon', 'courgette'].includes(p.species)).length, 2);
        mixes.add([...kinds].sort().join(' '));
        schemes.add(plan.planting);
        for (const p of crops) {
            species.add(p.species);
            varieties.add(p.cultivar);
        }
        assert.equal(plan.slots.length, 5);
        for (const point of plan.slots) {
            assert.ok(point.x > 260 && point.x < 1084 && point.y > 327 && point.y < 457);
            for (const other of plan.slots) {
                if (point !== other) assert.ok(Math.hypot(point.x - other.x, point.y - other.y) >= 185);
            }
        }
    }
    assert.ok(mixes.size > 28);
    assert.equal(schemes.size, 4);
    assert.equal(species.size, 34);
    for (const key of ['purple-carrot', 'green-courgette', 'red-onion', 'orange-pepper', 'roma-tomato']) {
        assert.ok(varieties.has(key), key);
    }
});

test('planting uses the visible garden width and stays fixed for a saved round', () => {
    function target(width, height, dpr, saved) {
        const box = { width, height };
        const layout = playLayout(box);
        const { fit } = surface(layout.width, layout.height, box, dpr);
        return frontTarget(GARDEN_WIDTH * fit, saved);
    }
    const phone = target(390, 791, 3);
    const landscape = target(844, 345, 2);
    const tablet = target(768, 976, 2);
    const desktop = target(1920, 1030, 1);
    assert.ok(phone < landscape && landscape < tablet && tablet < desktop);
    assert.equal(target(390, 791, 1), phone);
    assert.equal(target(1920, 345, 1), landscape);
    assert.equal(target(844, 345, 2, phone), phone);
    for (const invalid of [0, -1, 9.5, '12', 1000]) assert.equal(target(390, 791, 3, invalid), phone);
});

test('a small garden loses repeats but keeps all varieties, the first root and all five picture slots', () => {
    for (const seed of seeds) {
        const small = planPatch(9, seed, 7);
        const crops = p => p.rows.map(r => [r.species, r.cultivar]);
        let previous = 0;
        for (let target = 7; target <= 12; target++) {
            const plan = planPatch(9, seed, target);
            assert.deepEqual(crops(plan), crops(small));
            assert.deepEqual(plan.slots, small.slots);
            assert.equal(plan.setting, small.setting);
            assert.ok(plan.rows.find(r => roots.includes(r.species)).count >= 2);
            const count = plan.plots.filter(p => p.row).length;
            assert.ok(count >= previous);
            if (target === 7) assert.ok(count >= 7 && count <= 8);
            if (target === 12) assert.ok(count >= 10 && count <= 12);
            previous = count;
        }
    }
});

test('the front bed fills the same soil in both round lengths and leaves clear gaps between crops', () => {
    for (const seed of seeds) {
        for (const target of [7, 10, 12]) {
            const quick = planPatch(9, seed, target), full = planPatch(35, seed, target);
            const layout = p => p.plots.map(({ start, end, ...bed }) => bed);
            assert.deepEqual(layout(quick), layout(full));
            assert.deepEqual(quick.slots, full.slots);
            assert.ok(quick.rows.length >= 5 && quick.rows.length <= 7);
            let left = 240, previous;
            for (const row of quick.rows) {
                const plants = quick.plots.filter(p => p.row === row);
                assert.equal(plants.length, row.count);
                assert.ok(row.count >= 1);
                assert.ok(Math.abs(row.x - row.pitch * row.count / 2 - left) < 1e-6);
                if (row.species === 'potato') assert.ok(row.width >= 88 && row.width <= 104);
                else assert.ok(greens.includes(row.species) ? row.width >= 71 : row.width <= 68);
                for (const p of plants) {
                    assert.equal(p.cultivar, row.cultivar);
                    assert.equal(p.start, plants[0].start);
                    if (previous) {
                        const gap = p.x - previous.x - (p.width + previous.width) / 2;
                        assert.ok(gap >= (previous.row === row ? 11 : 21));
                    }
                    previous = p;
                }
                left += row.pitch * row.count + 10;
            }
            assert.ok(Math.abs(left - 10 - 1104) < 1e-6);
        }
    }
});

test('each root keeps its leaf tips inside its own planting space', () => {
    const art = key => ({ key, width: 55, height: 68 });
    for (const seed of seeds) {
        for (const target of [7, 10, 12]) {
            const { plots } = planPatch(9, seed, target);
            for (const plot of plots.filter(p => roots.includes(p.species))) {
                const leaves = stamps(makeCrop(plot, art), 1).filter(p => p.key.endsWith('-leaf'));
                assert.ok(leaves.length);
                for (const leaf of leaves) {
                    // Project both ends of the midrib, including the leaf's rotation.
                    const reach = Math.abs(leaf.x) + Math.abs(Math.sin(leaf.angle)) * leaf.height / 2;
                    assert.ok(reach < plot.row.pitch / 2, plot.species + ' in garden ' + seed);
                }
            }
        }
    }
});

test('only insect-visited crops offer nectar and every pick starts within reach of the plant', () => {
    const art = key => ({ key, width: 50, height: 60 });
    for (const seed of seeds) {
        for (const plot of planPatch(19, seed).plots) {
            const { harvest, flowers = [] } = makeCrop(plot, art);
            if (plot.companion) {
                assert.equal(harvest, undefined);
                continue;
            }
            const fruit = ![...greens, ...roots, ...alliums, 'sweetcorn', 'grape'].includes(plot.species);
            assert.equal(flowers.some(f => f.open < f.close && f.open < 0.8), fruit);
            assert.ok(inReach(plot, harvest));
            if ([...roots, 'onion', 'garlic', 'potato'].includes(plot.species)) assert.ok(harvest.y > 0);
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
    return stamps(crop, t, picked).map(part => part.key);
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
            } else if (plot.species === 'potato') {
                assert.ok(painted(crop, 0.62).includes('potato-flower'));
                assert.ok(crop.picks.length >= 3);
            } else if (plot.species === 'grape') {
                assert.equal(count(painted(crop, 0.62)), 0);
                assert.ok(painted(crop, 0.8).includes('young-' + key));
            } else if (crop.flowers?.length) {
                const flower = plot.species + '-flower';
                assert.ok(painted(crop, 0.62).includes(flower));
                assert.equal(count(painted(crop, 0.62)), 0);
                if (['roma-tomato', 'orange-pepper', 'butternut'].includes(key)) {
                    assert.ok(painted(crop, 0.8).includes('young-' + key));
                } else if (['tomato', 'pepper', 'pumpkin'].includes(plot.species)) {
                    assert.ok(painted(crop, 0.8).includes('green-' + plot.species));
                }
            } else if (key === 'sweetcorn') {
                assert.ok(painted(crop, 0.62).includes('corn-husk'));
                assert.equal(count(painted(crop, 0.8)), 0);
            }
        }
    }
});

test('visiting birds reach every windowsill without flying through the picture lawn', () => {
    for (const seed of [0, 4, 8]) {
        const path = feederPath(planPatch(9, seed).setting);
        const perch = path(0);
        assert.ok(perch.x > 620 && perch.x < 715 && perch.y > 145 && perch.y < 180);
        for (const direction of [-1, 1]) {
            assert.ok(path(direction).y < -48);
            for (let i = 0; i <= 100; i++) {
                const { x, y } = path(i * direction / 100);
                assert.ok(x >= 40 && x <= 1304 && y < 205);
            }
        }
    }
});
