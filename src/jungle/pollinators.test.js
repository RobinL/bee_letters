import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../garden/planting.js';
import { butterflies, damselflies, hummingbirds } from './pollinatorArt.js';
import { hover, landing, visits, withinBorder } from './pollinators.js';

test('each family visits in shuffled cycles without a repeat at the changeover', () => {
    for (const species of [hummingbirds, butterflies, damselflies]) {
        const next = visits(species, gardenRandom(89743));
        let last;
        for (let i = 0; i < 100; i++) {
            const cycle = species.map(next);
            assert.notEqual(last, cycle[0]);
            assert.deepEqual(new Set(cycle), new Set(species));
            last = cycle.at(-1);
        }
    }
});

test('nectar follows the matching stem, its parent and the camera', () => {
    const nectar = { x: 17, y: 80 };
    const habitat = { nectar, stems: [{}, { nectar }] };
    const patch = { kind: 'vine', x: 451, y: 0 };
    const group = { x: 899, y: 0, rotation: 0 };
    const stem = { x: 17, y: 30, rotation: 0 };
    const spot = landing(patch, group, habitat, [{}, {}, { image: stem }]);
    assert.deepEqual(spot.position(), { x: 916, y: 80 });
    stem.rotation = Math.PI / 2;
    group.rotation = -Math.PI / 2;
    group.x += 3;
    const point = spot.position();
    assert.ok(Math.abs(point.x - 932) < 1e-8);
    assert.ok(Math.abs(point.y - 33) < 1e-8);
});

test('insects rest inside foliage growing down from either corner', () => {
    for (const side of [-1, 1]) {
        const patch = { kind: 'crown', side, width: 390, height: 125, x: side === 1 ? 0 : 1344, y: 0 };
        const spot = landing(patch, patch, {}, []);
        assert.equal(spot.side, 'top');
        assert.ok(spot.x > 44 && spot.x < 1300);
        assert.ok(spot.y > 44 && spot.y < patch.height);
    }
});

test('the tip of the bill meets the moving flower from either side and draws back between sips', () => {
    for (const facing of [-1, 1]) {
        for (const scale of [0.86, 1]) {
            for (const pitch of [-0.56, -0.31, 0, 0.47]) {
                for (let t = 0; t < 6; t += 0.1) {
                    const flower = { x: 412 + 6 * Math.sin(t), y: 640 + 2 * Math.cos(t) };
                    for (const sip of [0, 1]) {
                        const { x, y, angle } = hover(flower, facing, pitch, sip, t, scale);
                        // Apply the sprite's transform to its drawn bill tip.
                        const a = 37 * facing * scale, b = -4 * scale;
                        const tipX = x + a * Math.cos(angle) - b * Math.sin(angle);
                        const tipY = y + a * Math.sin(angle) + b * Math.cos(angle);
                        const gap = Math.hypot(tipX - flower.x, tipY - flower.y);
                        assert.ok(sip ? gap < 1e-8 : gap > 10);
                    }
                }
            }
        }
    }
});

test('flight corridors reserve a full wing radius round the controls and play area', () => {
    for (const side of ['left', 'right', 'top', 'bottom']) {
        for (let dx = -100; dx < 1444; dx += 9) {
            for (let dy = -70; dy < 838; dy += 17) {
                const { x, y } = withinBorder(side, dx, dy);
                assert.ok(x >= 44 && y >= 44 && x <= 1300 && y <= 724);
                assert.ok(x + 44 <= 1036 || y - 44 >= 55);
                assert.ok(x + 44 <= 146 || x - 44 >= 1198 || y + 44 <= 218 || y - 44 >= 582);
            }
        }
    }
});
