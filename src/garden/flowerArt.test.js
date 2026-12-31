import assert from 'node:assert/strict';
import test from 'node:test';
import { flowerGroup, makeBrush } from './botany.js';
import { gardenRandom } from './planting.js';

const species = ['daffodil', 'pansy', 'hydrangea', 'redHotPoker', 'tigerLily', 'passionflower'];
const art = () => ({ width: 32, height: 64 });
const sizes = [[31, 51], [52, 84], [96, 142], [161, 211]];
const seeds = Array.from({ length: 16 }, (_, i) => Math.round(i * 0xffffffff / 15));

test('changing the palette preserves seeded nectar positions and stem pivots in pots and beds', () => {
    function design(name, seed, width, height, tint) {
        const brush = makeBrush(gardenRandom(seed), art, tint);
        const tip = flowerGroup(brush, name, width, height, -36, -24);
        const roots = brush.takeStems().map(({ x, y, length, paint }) => {
            // Growth starts with an empty frame. No canvas is needed to plan the painting.
            paint({}, 0);
            return { x, y, length };
        });
        return { roots, tip, nectar: brush.flowers };
    }
    for (const name of species) {
        for (const [width, height] of sizes) {
            for (const seed of seeds) {
                const result = design(name, seed, width, height, -0.86);
                assert.deepEqual(design(name, seed, width, height, 0.86), result);
                const { roots, tip, nectar } = result;
                assert.equal(Math.max(...roots.map(p => p.length)), height);
                assert.ok(tip.y < -24 - height / 2 && tip.y >= -24 - height);
                assert.equal(new Set(nectar.map(p => p.stem)).size, roots.length);
                for (const p of nectar) {
                    const base = roots[p.stem];
                    assert.ok(base && base.y === -24 && p.y < base.y && p.y >= base.y - height);
                    assert.ok(Math.abs(p.x + 36) < width * 0.75);
                }
            }
        }
    }
});

test('each return opens a separate lily or passionflower bud on its original pivot', () => {
    for (const name of ['tigerLily', 'passionflower']) {
        for (const seed of seeds) {
            const random = gardenRandom(seed);
            let finished = false;
            const brush = makeBrush(() => {
                assert.ok(!finished);
                return random();
            }, art, 0);
            // Other stems can precede this plant in a single planting.
            brush.pivot({ x: 0, y: 0 }, 65);
            flowerGroup(brush, name, 110, 185);
            const stems = brush.takeStems();
            finished = true;
            assert.equal(stems.length, 2);
            assert.equal(brush.buds.length, 2);
            assert.equal(brush.flowers.length, 2);
            const sites = [...brush.flowers];
            for (const { stem, grow } of brush.buds) {
                assert.equal(stem, 1);
                const branch = makeBrush(gardenRandom(seed + 1), art, 0);
                grow(branch);
                branch.paint({}, 0);
                assert.deepEqual(branch.takeStems(), []);
                assert.equal(branch.flowers.length, 1);
                const [p] = branch.flowers;
                assert.ok(sites.every(q => Math.hypot(q.x - p.x, q.y - p.y) > 30));
                sites.push(p);
            }
        }
    }
});
