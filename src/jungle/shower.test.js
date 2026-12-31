import assert from 'node:assert/strict';
import test from 'node:test';
import { planRain, weather } from './shower.js';

test('the mist rises as the shower passes and the bow catches the returning sun', () => {
    const clear = { shade: 0, mist: 0, bow: 0 };
    assert.deepEqual(weather(-0.6), clear);
    assert.deepEqual(weather(0), clear);
    const rain = weather(2);
    assert.equal(rain.shade, 1);
    assert.ok(rain.mist > 0 && rain.mist < 1);
    assert.equal(rain.bow, 0);
    const clearing = weather(4);
    assert.ok(clearing.shade < 1 && clearing.shade > 0);
    assert.equal(clearing.mist, 1);
    assert.ok(clearing.bow > 0);
    assert.deepEqual(weather(5.5), { shade: 0, mist: 1, bow: 1 });
    assert.equal(weather(7).bow, 1);
    assert.ok(weather(7).mist < 0.5);
    assert.equal(weather(8.5).mist, 0);
    assert.ok(weather(8.5).bow > 0 && weather(8.5).bow < 1);
    assert.deepEqual(weather(10), clear);
});

test('rain moves in either direction and each seeded shower can be replayed exactly', () => {
    const directions = new Set();
    for (let i = 0; i < 16; i++) {
        const seed = Math.round(i * 0xffffffff / 15);
        const shower = planRain(seed);
        assert.deepEqual(shower, planRain(seed));
        directions.add(shower.direction);
    }
    assert.deepEqual(directions, new Set([-1, 1]));
});

test('falling drops and expanding ripples stay clear of the logs and controls', () => {
    for (let i = 0; i < 96; i++) {
        const { sheets, drops } = planRain(Math.round(i * 0xffffffff / 95));
        for (const { x, scale } of sheets) {
            // The larger 164 by 86 sheet tilts in the breeze and drifts
            // by 11.5 pixels either side of its centre.
            const reach = (82 + 43 * 0.144) * scale + 11.5;
            assert.ok(x - reach > 0 && x + reach < 1010);
            assert.ok(157 + (43 + 82 * 0.144) * scale < 218);
        }
        for (const { x, y, start, fall, slope, speed, scale } of drops) {
            assert.ok(fall > 0 && start + fall + 0.72 < 6);
            // Include the entire tilted streak from the instant it appears.
            const reach = fall * speed + 36 * scale;
            const tail = x - reach * slope;
            const left = Math.min(x, tail) - 4 * scale;
            const right = Math.max(x, tail) + 4 * scale;
            const top = y - reach - 1;
            assert.ok(left > 0 && right < 1344);
            assert.ok(right <= 1010 || top >= 71);
            assert.ok(right <= 146 || left >= 1198 || y + 1 <= 218 || top >= 582);
            // A ring expands to 106% of its frame as it disappears.
            const rx = 32 * scale * 1.06;
            const ry = 10 * scale * 1.06;
            assert.ok(x + rx <= 1040 || y + ry <= 654);
            assert.ok(x + rx <= 146 || x - rx >= 1198 || y + ry <= 218 || y - ry >= 582);
        }
    }
});
