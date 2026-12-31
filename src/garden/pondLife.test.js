import assert from 'node:assert/strict';
import test from 'node:test';
import { pondFrog, rippleWidth, swim } from './pondLife.js';

const inPond = (x, y) => (x / 282) ** 2 + ((y - 34) / 64) ** 2 <= 1;

test('touches in the grass are ignored and rings fit inside the curved waterline', () => {
    assert.equal(rippleWidth(0, 34), 125);
    assert.equal(rippleWidth(0, -35), 0);
    assert.equal(rippleWidth(0, 110), 0);
    assert.equal(rippleWidth(271, 34), 0);
    assert.ok(rippleWidth(242, 34) < 95 && rippleWidth(242, 34) > 0);
    for (let x = -268; x <= 268; x += 8) {
        for (let y = -30; y <= 100; y += 4) {
            const width = rippleWidth(x, y);
            if (!width) continue;
            for (let i = 0; i < 32; i++) {
                const a = i * Math.PI / 16;
                assert.ok(inPond(x + Math.cos(a) * width / 2, y + Math.sin(a) * width * 0.11));
            }
        }
    }
});

test('the fish surfaces near a ripple, stays in the water and dives on either side', () => {
    const point = {};
    for (const side of [1, -1]) {
        for (const [x, y] of [[1, 36], [102, -16], [119, 80], [236, 20]]) {
            let last = -Infinity;
            for (let i = 0; i <= 100; i++) {
                swim(x * side, y, i / 100, point);
                assert.ok(inPond(point.x, point.y));
                assert.ok(point.x * side > last);
                last = point.x * side;
                if (i === 0 || i === 100) assert.ok(point.alpha < 0.001);
                if (i === 50) {
                    assert.ok(point.alpha > 0.9);
                    if (x < 160) assert.ok(Math.abs(last + 16 - x) < 6);
                }
            }
        }
    }
});

function sprite(x, y) {
    return {
        x, y, visible: true,
        setVisible(value) { this.visible = value; return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setOrigin() { return this; }, setDisplaySize() { return this; }, setFlipX() { return this; },
        setScale() { return this; }, setAlpha() { return this; }
    };
}

test('a tap starts one hop, ripples settle and the frog returns without more input', () => {
    for (const side of [-1, 1]) {
        const children = [];
        const garden = { add(child) { children.push(...[child].flat()); } };
        const actor = pondFrog({ add: { image: sprite } }, garden, sprite, side, false);
        const [ring, drops, frog] = children;
        assert.equal(actor.tap(2, 0, 30), false);
        assert.equal(actor.tap(2, side * 256, -32), true);
        actor.update(2.3);
        assert.ok(frog.y < -23);
        actor.tap(2.4, side * 256, -32);
        actor.update(2.7);
        assert.deepEqual([frog.x, frog.y, frog.rotation], [side * 230, 65, 0]);
        assert.ok(ring.visible && drops.visible);
        actor.update(3.3);
        assert.ok(ring.visible && !drops.visible);
        actor.update(3.8);
        assert.ok(!ring.visible);
        actor.update(7.9);
        assert.ok(ring.visible);
        actor.update(8.1);
        assert.ok(65 - frog.y > 48);
        assert.equal(actor.tap(8.1, side * 230, 48), true);
        assert.equal(actor.tap(8.1, 0, 30), false);
        actor.update(8.6);
        assert.deepEqual([frog.x, frog.y, frog.rotation], [side * 256, -23, 0]);
        assert.equal(actor.tap(8.6, side * 230, 48), false);
    }
});
