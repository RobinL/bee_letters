import assert from 'node:assert/strict';
import test from 'node:test';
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
