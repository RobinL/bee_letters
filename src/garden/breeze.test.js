import assert from 'node:assert/strict';
import test from 'node:test';
import { Breeze } from './breeze.js';
import { makeBrush } from './botany.js';

const patch = { x: 672, y: 716, height: 160, kind: 'flowers', species: 'poppy', seed: 123456 };
const input = () => ({ isOver: true, activePointer: { x: 1120, y: 384 } });

function advance(breeze, pointer, frames) {
    for (let i = 0; i < frames; i++) breeze.update(1000 / 60, pointer);
}

test('the nearest leaves move furthest and touch release returns every plane to rest', () => {
    const breeze = new Breeze(448, 12);
    const pointer = input();
    const object = () => ({ x: 800, y: 430, setPosition(x, y) { this.x = x; this.y = y; } });
    const near = breeze.plane(object(), { bed: 'near' });
    const pond = breeze.plane(object(), { bed: 'bank' });
    const pots = breeze.plane(object(), { bed: 'back', kind: 'pots' });
    Object.assign(pointer.activePointer, { x: 1792, y: 768, wasTouch: true, isDown: true });
    advance(breeze, pointer, 90);
    assert.ok(near.dx < -3 && near.dx >= -3.2);
    assert.ok(near.dy < pond.dy && near.dx < pond.dx && pond.dx < 0);
    assert.equal(pots.object.x, 800);
    assert.equal(pots.object.y, 430);
    pointer.activePointer.isDown = false;
    advance(breeze, pointer, 210);
    for (const plane of [near, pond]) {
        assert.ok(Math.abs(plane.object.x - 800) < 0.001);
        assert.ok(Math.abs(plane.object.y - 430) < 0.001);
    }
});

test('the same gust bends upright and hanging stems downwind, with less travel in wood', () => {
    const breeze = new Breeze(448, 55);
    const pointer = input();
    breeze.wind = () => 0.75;
    const bloom = { rotation: 0 }, tree = { rotation: 0 }, cluster = { rotation: 0 };
    breeze.hinge(bloom, patch);
    breeze.hinge(tree, { ...patch, kind: 'tree' });
    breeze.hinge(cluster, { ...patch, kind: 'bough' }, { length: -85 });
    advance(breeze, pointer, 90);
    assert.ok(bloom.rotation > tree.rotation && tree.rotation > 0);
    assert.ok(cluster.rotation < 0);
    const previous = bloom.rotation;
    breeze.update(15000, pointer);
    assert.ok(Math.abs(previous - bloom.rotation) < 0.01);
});

test('a later branch stays attached to its moving parent through each gust', () => {
    const breeze = new Breeze(448, 55);
    const parent = { rotation: 0 }, flower = { rotation: 0 };
    breeze.hinge(parent, patch);
    advance(breeze, input(), 180);
    assert.notEqual(parent.rotation, 0);
    breeze.follow(parent, flower);
    for (let i = 0; i < 360; i++) {
        breeze.update(1000 / 60, input());
        assert.equal(parent.rotation, flower.rotation);
    }
});

test('brushing a flower only disturbs nearby stems and the effect fades', () => {
    const breeze = new Breeze(448, 17);
    const pointer = input();
    const near = { rotation: 0 }, far = { rotation: 0 };
    breeze.hinge(near, patch);
    breeze.hinge(far, { ...patch, x: 1130 });
    breeze.wind = () => 0;
    Object.assign(pointer.activePointer, { x: 1010, y: 585 });
    advance(breeze, pointer, 60);
    pointer.activePointer.x += 110;
    advance(breeze, pointer, 11);
    assert.ok(near.rotation > far.rotation + 0.002);
    pointer.isOver = false;
    advance(breeze, pointer, 120);
    assert.ok(Math.abs(near.rotation - far.rotation) < 0.0001);
});

test('even the tallest front stems stay within five pixels and low ground cover stays rooted', () => {
    const breeze = new Breeze(448, 741);
    const pointer = input();
    const bloom = { rotation: 0 }, leaves = { rotation: 0 };
    const tall = { ...patch, height: 235, bed: 'front' };
    breeze.hinge(bloom, tall);
    breeze.hinge(leaves, { ...tall, kind: 'understory', bed: 'near' });
    let peak = 0;
    for (let i = 0; i < 1800; i++) {
        pointer.activePointer.x = 1120 + 160 * Math.sin(i / 23);
        breeze.update(1000 / 60, pointer);
        peak = Math.max(peak, Math.abs(Math.sin(bloom.rotation) * tall.height));
    }
    assert.ok(peak > 1 && peak < 5);
    assert.equal(leaves.rotation, 0);
});

test('individual fronds and the dandelion move less than two pixels around fixed roots', () => {
    const breeze = new Breeze(448, 741);
    const pointer = input();
    const fern = { ...patch, kind: 'understory', bed: 'near', detail: 'fern', height: 110 };
    const left = { rotation: 0 }, right = { rotation: 0 }, seed = { rotation: 0 };
    breeze.hinge(left, fern, { x: -3, length: 116 });
    breeze.hinge(right, fern, { x: 3, length: 92 });
    breeze.hinge(seed, { ...fern, detail: 'clock' });
    let peak = 0, separation = 0;
    for (let i = 0; i < 1800; i++) {
        pointer.activePointer.x = 1120 + 160 * Math.sin(i / 17);
        breeze.update(1000 / 60, pointer);
        peak = Math.max(peak, Math.abs(left.rotation * 116), Math.abs(right.rotation * 92),
            Math.abs(seed.rotation * 110));
        separation = Math.max(separation, Math.abs(left.rotation - right.rotation));
    }
    assert.ok(peak > 1 && peak < 2);
    assert.ok(separation > 0.001);
});

test('each joint keeps its own brush strokes and leaves the undergrowth separate', () => {
    const brush = makeBrush(() => 0.5, null, 0);
    const painted = [];
    brush.custom(() => painted.push('branch'));
    for (const x of [24, 68]) {
        brush.pivot({ x, y: 17 }, -50);
        brush.custom(() => painted.push(x));
        brush.custom(() => painted.push(x + 1));
    }
    const stems = brush.takeStems();
    brush.custom(() => painted.push('leaves'));
    brush.paint({}, 1);
    assert.deepEqual(painted, ['branch', 'leaves']);
    for (const stem of stems) stem.paint({}, 1);
    assert.deepEqual(painted.slice(2), [24, 25, 68, 69]);
});

test('fence shoots stay attached while loose tips move', () => {
    const breeze = new Breeze(448, 50);
    const vine = { ...patch, bed: 'fence', kind: 'creeper', species: 'jasmine' };
    const post = { x: 299, y: 220, rotation: 0 };
    const end = { rotation: 0 };
    breeze.plane(post, vine);
    breeze.hinge(post, vine);
    breeze.hinge(end, vine, { length: -48, x: 64, y: -132 });
    const pointer = input();
    pointer.activePointer.x = 1712;
    advance(breeze, pointer, 150);
    assert.deepEqual(post, { x: 299, y: 220, rotation: 0 });
    assert.notEqual(end.rotation, 0);
});
