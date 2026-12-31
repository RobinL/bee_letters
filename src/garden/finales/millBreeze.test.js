import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../planting.js';
import { windmillLayout } from './windmill.js';
import { turnSails } from './millBreeze.js';

function image(x, y, key) {
    return {
        x, y, key, height: 224, visible: true, scaleX: 1,
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setRotation(angle) { this.rotation = angle; return this; },
        setScale(scale) { this.scaleX = scale; return this; },
        setVisible(show) { this.visible = show; return this; },
        setAlpha(alpha) { this.alpha = alpha; return this; }
    };
}

function mill(reducedMotion = false, seed = 54) {
    const { sails, blooms } = windmillLayout(gardenRandom(seed));
    const cornflowers = blooms.filter(p => !p.poppy);
    const sprites = [];
    const group = { x: 449, y: -2, scaleX: 0.8, scaleY: 0.8, add: item => sprites.push(item) };
    const beam = {};
    const scene = { add: { image }, textures: { addImage(key, source) { assert.equal(source, beam); } } };
    const garden = { scene, seed, textures: [], reducedMotion, breeze: { wind: () => 0 } };
    const { tap, update } = turnSails(garden, group, { ...sails, beam, cornflowers });
    const rotor = sprites[0];
    assert.deepEqual(garden.textures, [rotor.key]);
    return {
        rotor, sprites, cornflowers, update, sails,
        press(dx = 0, dy = 0) {
            return tap(group.x + (sails.x + dx) * group.scaleX, group.y + (sails.y + dy) * group.scaleY);
        },
        step() {
            const before = rotor.rotation;
            update(1000 / 60, 1);
            return (rotor.rotation - before) * 60;
        }
    };
}

test('tapping the field lifts four petals from the open flowers as the sails accelerate', () => {
    const { rotor, sprites, cornflowers, update, press, step } = mill();
    update(100, 0.55);
    assert.equal(press(), false);
    for (let i = 0; i < 300; i++) step();
    assert.equal(rotor.scaleX, 1);
    assert.ok(Math.abs(step() - 0.36) < 0.001);
    assert.equal(press(-424, 67), false);
    assert.equal(press(-200, 160), true);
    update(0, 1);
    const first = sprites[1];
    const source = cornflowers.find(p => p.x === first.x && p.y === first.y);
    assert.ok(source && source.x < rotor.x);
    for (let i = 0; i < 55; i++) step();
    assert.ok(step() > 1.4);
    assert.ok(first.x > source.x && first.y < source.y - 85);
    assert.equal(sprites.filter(p => p.visible).length, 5);
});

test('repeated taps sustain one gust and both sails and petals settle', () => {
    const { sprites, press, step } = mill();
    step();
    for (let i = 0; i < 600; i++) {
        assert.equal(press(), true);
        assert.ok(step() < 3.1);
    }
    assert.equal(sprites.length, 5);
    for (let i = 0; i < 420; i++) step();
    assert.ok(Math.abs(step() - 0.36) < 0.001);
    assert.ok(sprites.slice(1).every(p => !p.visible));
});

test('each field releases petals from the tapped bank, even when mirrored', () => {
    for (let seed = 0; seed < 40; seed++) {
        for (const side of [-1, 1]) {
            const { rotor, sails, press, sprites, cornflowers, update } = mill(false, seed);
            assert.equal(rotor.rotation, sails.angle);
            update(0, 1);
            assert.equal(press(side * 240, 155), true);
            update(0, 1);
            const petal = sprites[1];
            assert.ok((petal.x - rotor.x) * side > 0);
            assert.ok(cornflowers.some(p => p.x === petal.x && p.y === petal.y));
            for (const p of cornflowers) {
                assert.equal(press(p.x - rotor.x, p.y - rotor.y), true);
            }
        }
    }
});

test('reduced motion displays fully spread, still sails and leaves the field untouched', () => {
    const { rotor, sprites, press, step } = mill(true);
    assert.equal(rotor.scaleX, 1);
    assert.equal(step(), 0);
    assert.equal(press(), false);
    assert.equal(step(), 0);
    assert.equal(sprites.length, 1);
});
