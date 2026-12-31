import test from 'node:test';
import assert from 'node:assert/strict';
import { createShoals } from './shoals.js';
import { WIDTH } from './layout.js';

test('the same seed gives the same fish and swimming at different frame rates', () => {
    const simulate = (seed, fps) => {
        const shoals = createShoals(seed);
        for (let i = 0; i < fps * 4; i++) shoals.update(1000 / fps);
        return shoals.fish;
    };
    assert.deepEqual(simulate(17, 24), simulate(17, 120));
    assert.notDeepEqual(simulate(17, 60), simulate(19, 60));
});

test('schools leave the controls and pictures clear, even during a drag', () => {
    const counts = new Set();
    for (let seed = 0; seed < 12; seed++) {
        const s = createShoals(seed);
        counts.add(new Set(s.fish.map(f => f.group)).size);
        for (let i = 0; i < 380; i++) {
            s.update(50, { x: WIDTH / 2 + 592 * Math.cos(i / 27), y: 130 + 86 * Math.sin(i / 17) });
            for (const f of s.fish) {
                const r = 0.5 * f.width;
                assert.ok(f.x >= r && f.x <= WIDTH - r);
                assert.ok(f.y >= r && f.y + r < 225);
                assert.ok(f.x + r < 1020 || f.y - r > 68);
                assert.ok(f.depth >= 0 && f.depth <= 1);
                assert.ok(Math.abs(f.pitch) < 0.7);
            }
        }
    }
    assert.deepEqual(counts, new Set([1, 2]));
});

test('turns travel through the shoal and the group stretches and gathers again', () => {
    const s = createShoals(1);
    const school = s.fish.filter(f => !f.group);
    const facing = school.map(f => f.turn);
    let broad = false, gathered = false, turning = false, left = false, right = false;
    for (let i = 0; i < 1800; i++) {
        s.update(1000 / 60);
        const x = school.map(f => f.x);
        const span = Math.max(...x) - Math.min(...x);
        if (span > 320) broad = true;
        if (broad && span < 230) gathered = true;
        const east = school.filter(f => f.turn > 0.4).length;
        const west = school.filter(f => f.turn < -0.4).length;
        if (east === school.length) right = true;
        if (west === school.length) left = true;
        if (east >= 3 && west >= 3) turning = true;
        school.forEach((f, j) => {
            assert.ok(Math.abs(f.turn - facing[j]) < 0.33);
            facing[j] = f.turn;
        });
    }
    assert.ok(gathered && left && right && turning);
});

test('a finger passing between frames startles the fish, then they settle', () => {
    const s = createShoals(15);
    const still = createShoals(15);
    const { x, y } = s.fish[0];
    for (const offset of [-210, 210]) {
        s.update(1000 / 60, { x: x + offset, y: y - 17 });
        still.update(1000 / 60);
    }
    assert.ok(s.fish[0].alarm > 0.7);
    for (let i = 0; i < 30; i++) {
        s.update(1000 / 60);
        still.update(1000 / 60);
    }
    assert.ok(s.fish[0].y > still.fish[0].y + 6);
    for (let i = 0; i < 60; i++) s.update(50);
    assert.ok(s.fish.every(f => f.alarm < 0.01));
});

test('the last match opens the channel and the shoal flows around a moving guest', () => {
    const s = createShoals(1);
    s.finish();
    let channel = 0, crossing = 0;
    for (let i = 0; i < 600; i++) {
        const guest = { x: 672 + 321 * Math.sin(i * 0.01), y: 348 + 39 * Math.sin(i * 0.024) };
        s.update(50, null, guest);
        for (const { x, y } of s.fish) {
            if (y > 255) channel++;
            if (Math.hypot((x - guest.x) / 180, (y - guest.y) / 100) < 1) crossing++;
        }
    }
    assert.ok(channel > s.fish.length * 120);
    assert.ok(crossing < channel * 0.1);
});
