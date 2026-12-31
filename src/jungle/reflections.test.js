import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from '../garden/planting.js';
import { bobAt } from './logs.js';
import { reflectionAt } from './reflections.js';
import { rippleAt } from './river.js';
import { crossings, planSwimmers, swimAt, waterContact } from './swimmers.js';

test('logs rise when unloaded, dip on landing and settle at the same rate on slow displays', () => {
    const light = bobAt(0, -26, true, 1);
    assert.ok(Math.abs(light.height + 4.5) < 0.01);
    const dip = bobAt(light.height, 42, false, 0.17);
    assert.ok(dip.height > 0 && dip.height < 3);
    for (const rate of [12, 30, 60, 120]) {
        let state = { height: light.height, velocity: 42 };
        for (let frame = 1; frame <= rate * 2; frame++) {
            state = bobAt(state.height, state.velocity, false, 1 / rate);
            const expected = bobAt(light.height, 42, false, frame / rate);
            assert.ok(Math.abs(state.height - expected.height) < 1e-10);
            assert.ok(Math.abs(state.velocity - expected.velocity) < 1e-10);
        }
        assert.ok(Math.abs(state.height) < 0.001);
    }
});

test('the mirror stays close at the waterline and fades towards the viewer, including after a splash', () => {
    for (let phase = 0; phase < 14; phase += 0.07) {
        const contact = reflectionAt(0, phase, 0);
        assert.ok(Math.abs(contact.x) < 2 && Math.abs(contact.y) < 0.4);
        for (const impulse of [0, 0.5, 1]) {
            for (let height = -70; height < 200; height += 5) {
                const row = reflectionAt(height, phase, impulse);
                assert.ok(row.stretch > 0.75 && row.stretch < 1.25);
                assert.ok(row.thickness > 0 && row.thickness < 1.2);
                assert.ok(row.alpha >= 0 && row.alpha <= 1);
                if (height >= 120) assert.ok(row.alpha < contact.alpha);
            }
            assert.equal(reflectionAt(200, phase, impulse).alpha, 0);
        }
    }
});

test('a passing ring lifts both axes of a floating pad, then drops away', () => {
    for (const [dx, dy] of [[53.25, 0], [-53.25, 0], [0, 17.04], [0, -17.04]]) {
        assert.equal(rippleAt(dx, dy, -0.1), 0);
        assert.equal(rippleAt(dx, dy, 0.1), 0);
        assert.ok(rippleAt(dx, dy, 0.675) > 0.4);
        assert.ok(rippleAt(dx, dy, 0.9) < 0);
        assert.equal(rippleAt(dx, dy, 1.5), 0);
    }
});

test('the bright edge of a wake follows the immersed body and disappears in midair', () => {
    for (const species of ['dolphin', 'caiman', 'manatee', 'turtle']) {
        const animal = { species, line: 380, width: 180 };
        for (let i = -16; i < 17; i++) {
            const pitch = i / 10;
            const pose = { x: 600, y: 360, pitch, dir: 1 };
            const right = waterContact(animal, pose);
            const left = waterContact(animal, { ...pose, pitch: -pitch, dir: -1 });
            assert.ok(right.span >= 0 && right.span <= animal.width);
            assert.equal(right.span, left.span);
            assert.ok(Math.abs((right.x + left.x) / 2 - pose.x) < 1e-10);
            assert.equal(waterContact(animal, { ...pose, y: 210 }).span, 0);
            assert.equal(waterContact(animal, { ...pose, y: 550 }).span, 0);
        }
    }
});

test('leaping dolphins leave spray at the tail and re-enter at the nose on both crossings', () => {
    const random = gardenRandom(534);
    for (let i = 0; i < 60; i++) {
        for (const animal of planSwimmers(random)) {
            if (!animal.jump) continue;
            for (const lap of [0, 1]) {
                const [out, back] = crossings(animal, lap);
                const exit = swimAt(animal, out.time);
                const entry = swimAt(animal, back.time);
                assert.ok(out.time < back.time);
                assert.ok((out.x - exit.x) * exit.dir < 0);
                assert.ok((back.x - entry.x) * entry.dir > 0);
                for (const hit of [out, back]) {
                    const contact = waterContact(animal, swimAt(animal, hit.time));
                    assert.equal(contact.x, hit.x);
                    assert.ok(contact.span > 0);
                    const air = hit.time + (hit === out ? 0.01 : -0.01);
                    assert.equal(waterContact(animal, swimAt(animal, air)).span, 0);
                }
            }
        }
    }
});
