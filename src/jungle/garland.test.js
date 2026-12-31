import assert from 'node:assert/strict';
import test from 'node:test';
import { nearestBloom } from './memories.js';
import { garlandNodes } from './garland.js';

test('the last answer reaches the same tip and every bloom has room on its side', () => {
    for (let count = 3; count <= 36; count++) {
        const nodes = garlandNodes(count, 301);
        assert.equal(nodes.length, count + 1);
        assert.equal(nodes.at(-1).y, 43);
        for (let i = 1; i < nodes.length; i++) {
            assert.equal(nodes[i].side, -nodes[i - 1].side);
            assert.ok(nodes[i].size <= 40);
            if (i > 1) assert.ok(nodes[i].size < nodes[i - 2].y - nodes[i].y);
        }
    }
});

test('a tap picks the closest blossom, a swipe can visit them all in order', () => {
    const flowers = [{ x: 395, y: 51 }, { x: 425, y: 74 }, { x: 395, y: 97 }];
    assert.equal(nearestBloom(flowers, 395, 66, false), flowers[0]);
    assert.equal(nearestBloom(flowers, 425, 60, false), flowers[1]);
    for (const flower of flowers) {
        assert.equal(nearestBloom(flowers, 391, flower.y, true), flower);
        assert.equal(nearestBloom(flowers, 435, flower.y, true), flower);
    }
});
