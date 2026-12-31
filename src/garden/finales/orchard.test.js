import test from 'node:test';
import assert from 'node:assert/strict';
import { gardenRandom } from '../planting.js';
import { orchardLayout, windfall } from './orchard.js';

test('orchard crowns frame the clearing and keep the shed and front border free', () => {
    const sides = new Set();
    for (let i = 0; i < 256; i++) {
        const seed = i * 16843009;
        const layout = orchardLayout(gardenRandom(seed));
        const [pear, plum, apple] = layout;
        assert.deepEqual(orchardLayout(gardenRandom(seed)), layout);
        assert.deepEqual(layout.map(tree => tree.species), ['pear', 'plum', 'apple']);
        assert.ok(pear.y < plum.y && plum.y < apple.y);
        assert.ok(Math.abs(pear.x - apple.x) > 190 && plum.x - apple.x > 290);
        assert.equal(apple.basketSide, Math.sign(pear.x - apple.x));
        sides.add(apple.basketSide);
        for (const { x, y, width, height } of layout) {
            assert.ok(x - width / 2 >= 190 && x + width / 2 <= 1090);
            assert.ok(y - height >= 118 && y + 60 <= 570);
            assert.ok(x + width / 2 < 823 || y - height > 216);
        }
    }
    assert.deepEqual(sides, new Set([-1, 1]));
});

test('windfalls accelerate, rebound once and settle in the grass or basket', () => {
    for (const basket of [true, false]) {
        const fruit = { x: 115, y: -134, turn: 0.2, drop: 0.81, ground: basket ? -2 : 28,
            land: basket ? 136 : 93, size: 1, basket };
        const position = u => windfall(fruit, fruit.drop + 0.15 * u);
        const start = position(0), contact = position(0.61), rest = position(1);
        assert.deepEqual(start, { x: 115, y: -131, angle: 0.2 });
        assert.ok(position(0.2).y - start.y < position(0.4).y - position(0.2).y);
        assert.ok(Math.abs(contact.y - rest.y) < 1e-6);
        assert.ok(position(0.8).y < rest.y);
        assert.equal(rest.y, fruit.ground - 9.5);
        assert.equal(rest.x, fruit.land);
        assert.deepEqual(windfall(fruit, 1), rest);
        if (basket) assert.ok(Math.abs(contact.x - rest.x) < 1e-6);
        else assert.ok(rest.x < contact.x);
    }
});
