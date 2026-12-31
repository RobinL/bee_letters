import test from 'node:test';
import assert from 'node:assert/strict';
import { skeleton, spires } from './spires.js';
import { createInvertebrates } from './worms.js';
import { planReef, WIDTH } from './layout.js';

test('a coral cannot branch before growth reaches its bud, and the longest tip opens last', () => {
    for (const species of spires) {
        for (const seed of [0, 121, 5976, 0xffffffff]) {
            const patch = { seed, species, width: 148, height: 126 };
            const arms = skeleton(patch);
            assert.deepEqual(arms, skeleton(patch));
            assert.notDeepEqual(arms, skeleton({ ...patch, seed: seed + 1 }));
            assert.ok(arms.length >= 24 && arms.length < 180);
            assert.equal(arms[0].delay, 0);
            const last = Math.max(...arms.map(a => a.delay + a.duration));
            assert.ok(Math.abs(last - 1) < 1e-9);
            for (const [i, a] of arms.entries()) {
                assert.ok(a.duration > 0 && a.width > 0);
                if (!a.delay) continue;
                // Every branch begins on its parent's path at exactly the
                // time the parent reaches that point, including side buds.
                assert.ok(arms.slice(0, i).some(b => {
                    const t = (a.delay - b.delay) / b.duration;
                    if (t < 0 || t > 1 + 1e-9) return false;
                    const x = b.x + Math.sin(b.angle) * b.length * t;
                    const y = b.y - Math.cos(b.angle) * b.length * t;
                    return Math.hypot(x - a.x, y - a.y) < 1e-8;
                }));
            }
        }
    }
});

test('a mature branch fits its own canvas including its feather and polyp brushes', () => {
    for (let seed = 0; seed < 48; seed++) {
        const { opening, answers, finale } = planReef(9, seed);
        for (const p of [...opening, ...answers.flat(), ...finale]) {
            if (!spires.has(p.species)) continue;
            for (const a of skeleton(p)) {
                const cos = Math.cos(a.angle), sin = Math.sin(a.angle);
                function check(x, y) {
                    const dx = a.x + x * cos - y * sin;
                    const dy = a.y + x * sin + y * cos;
                    assert.ok(Math.abs(dx) < p.width / 2 + 10);
                    assert.ok(dy < 10 && dy > -p.height - 10);
                }
                for (const side of [-1, 1]) {
                    const x = side * a.width * (a.feather ? 2.1 : 0.665);
                    check(x, -a.length - 0.41 * a.width);
                    check(x, 0.44 * a.width);
                    if (a.tip && p.species === 'carnation') {
                        const r = a.width * 1.56;
                        check(side * r, -a.length - r);
                        check(side * r, -a.length + r);
                    }
                }
            }
        }
    }
});

function residents(reducedMotion, activePointer) {
    const reef = {
        reducedMotion, paintScale: 1, offsetX: 448,
        canvas: () => ({ texture: { add() {} } }),
        scene: { input: { activePointer }, add: { ellipse() { return this.image(); }, image: () => ({
            setOrigin() { return this; }, setDepth() { return this; }, setFrame() { return this; },
            setVisible() { return this; }, setScale() { return this; }, setFlipX() { return this; },
            setPosition() { return this; }, setRotation() { return this; }, setAlpha() { return this; }
        }) } }
    };
    const animals = createInvertebrates(reef);
    const { answers } = planReef(35, 122);
    answers.flat().forEach(animals.settle);
    assert.equal(animals.residents.length, 3);
    return animals;
}

test('both plumes disappear into their tube before slowly opening again', () => {
    const a = residents(false);
    a.update(1550);
    const [near, far] = a.residents.filter(r => r.species === 'worm');
    assert.equal(near.open, 1);
    a.update(120, near);
    assert.equal(near.open, 0);
    assert.equal(far.open, 1);
    for (let i = 0; i < 90; i++) a.update(16);
    assert.ok(near.open > 0 && near.open < 1);
    for (let i = 0; i < 60; i++) a.update(16);
    assert.equal(near.open, 1);
});

test('a cleaner shrimp walks out, darts back under its coral and waits for a clear path', () => {
    const a = residents(false);
    const shrimp = a.residents.find(r => r.species === 'shrimp');
    const home = shrimp.x;
    a.update(1650);
    assert.ok(shrimp.visible);
    const finger = { x: shrimp.x, y: shrimp.y };
    assert.ok(Math.abs(shrimp.x - home) > 65);
    for (let i = 0; i < 140; i++) a.update(20, finger);
    assert.equal(shrimp.x, home);
    assert.ok(!shrimp.visible);
    for (let i = 0; i < 180; i++) a.update(20);
    assert.ok(shrimp.visible && shrimp.x > 64 && shrimp.x < WIDTH - 64);
});

test('reduced motion shows all three animals immediately and keeps them still', () => {
    const a = residents(true);
    const snapshot = () => a.residents.map(r => [r.x, r.y, r.visible]);
    const start = snapshot();
    for (const animal of a.residents) {
        assert.ok(animal.visible);
        a.update(1600, animal);
    }
    assert.deepEqual(snapshot(), start);
});

test('a mouse can point at an animal before clicking to open the guide', () => {
    const mouse = { isDown: false, wasTouch: false };
    const a = residents(false, mouse);
    a.update(1600);
    const worm = a.residents.find(r => r.species === 'worm');
    a.update(180, worm);
    assert.equal(worm.open, 1);
    mouse.isDown = true;
    a.update(180, worm);
    assert.equal(worm.open, 0);
});
