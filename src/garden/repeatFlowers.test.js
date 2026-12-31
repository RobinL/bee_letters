import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBrush } from './botany.js';
import { gardenRandom } from './planting.js';
import { repeatSpray } from './repeatFlowers.js';

test('sprays share their parent pivot and offer nectar only on open flowers', () => {
    const root = { x: 12, y: -75, at: 0.35 };
    const art = () => ({ width: 36, height: 36 });
    for (const species of ['dogRose', 'cornflower']) {
        const sizes = new Set();
        for (let i = 0; i < 36; i++) {
            const angle = (i - 18) * Math.PI / 36;
            const tip = { x: root.x + 78 * Math.sin(angle), y: root.y - 78 * Math.cos(angle) };
            const brush = makeBrush(gardenRandom(i * 193491731), art, i / 18 - 1);
            const painted = [];
            const stamp = brush.stamp;
            brush.stamp = (key, point, height, options) => {
                if (key.endsWith('-centre')) {
                    painted.push({ x: point.x, y: point.y });
                    assert.ok(point.at > root.at && point.at < 1);
                }
                stamp(key, point, height, options);
            };
            const flowers = repeatSpray(brush, species, root, tip);
            assert.deepEqual(brush.takeStems(), []);
            // An immature parent should have no visible offshoot at its joint.
            brush.paint({}, root.at);
            assert.deepEqual(flowers, painted);
            assert.deepEqual(flowers[0], tip);
            for (const p of flowers.slice(1)) assert.ok(Math.hypot(p.x - tip.x, p.y - tip.y) > 30);
            sizes.add(flowers.length);
        }
        assert.deepEqual(sizes, new Set([2, 3]));
    }
});
