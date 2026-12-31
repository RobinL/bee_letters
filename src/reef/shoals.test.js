import test from 'node:test';
import assert from 'node:assert/strict';
import { createShoals } from './shoals.js';
import { createMigrations } from './migrations.js';
import { WIDTH, BUBBLE_RADIUS } from './layout.js';

test('saved fish are immediately visible, then the next match recruits normally', () => {
    const s = createShoals(88);
    for (let i = 1; i <= 9; i++) s.grow(i / 10, [], true);
    assert.ok(s.fish.every(f => f.arrival === 1));
    const count = s.fish.length;
    s.grow(1);
    assert.ok(s.fish.length > count);
    assert.ok(s.fish.slice(count).every(f => f.arrival <= 0));
    for (let i = 0; i < 40; i++) s.update(50);
    assert.ok(s.fish.every(f => f.arrival === 1));
});

test('the same seed gives the same fish and swimming at different frame rates', () => {
    const simulate = (seed, fps) => {
        const shoals = createShoals(seed);
        shoals.grow(0.92);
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
        s.grow([0, 0.2, 0.45, 0.6, 0.9, 1][seed % 6]);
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
    assert.deepEqual(counts, new Set([1, 2, 3, 4, 5]));
});

test('turns travel through the shoal and the group stretches and gathers again', () => {
    const s = createShoals(1);
    s.grow(0.78);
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

test('fish explore the newly empty slots while avoiding the remaining pictures', () => {
    const pictures = [{ x: 458, y: 342 }, { x: 671, y: 388 }, { x: 882, y: 344 }];
    for (let seed = 0; seed < 5; seed++) {
        const s = createShoals(seed);
        const m = createMigrations(seed);
        m.grow(0.9);
        let deep = false;
        for (let i = 0; i < 360; i++) {
            if (i === 0) s.grow(0.7, pictures);
            if (i === 120) s.grow(0.8, pictures.slice(1));
            if (i === 240) s.grow(0.9, pictures.slice(2));
            m.update(50);
            s.update(50, null, null, m.visitors);
            for (const f of s.fish) {
                if (!f.visibility) continue;
                if (f.y > 310) deep = true;
                for (const p of pictures.slice(Math.floor(i / 120))) {
                    const gap = Math.hypot(f.x - p.x, f.y - p.y) - f.width / 2;
                    assert.ok(gap > BUBBLE_RADIUS * 1.05);
                }
            }
        }
        assert.ok(deep);
    }
});

test('the last match opens the channel and the shoal flows around a moving guest', () => {
    const s = createShoals(1);
    s.grow(1);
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

test('every correct match brings new fish and the roster is independent of play speed', () => {
    const seen = new Set();
    for (let seed = 0; seed < 25; seed++) {
        const s = createShoals(seed);
        assert.equal(s.fish.length, 6);
        const answers = seed % 2 ? 35 : 10;
        for (let i = 1; i <= answers; i++) {
            const count = s.fish.length;
            s.grow(i / answers);
            assert.ok(s.fish.length > count);
            assert.ok(s.fish.at(-1).arrival <= 0);
            s.update(100);
        }
        assert.equal(s.fish.length, 54);
        const still = createShoals(seed, true);
        still.grow(1);
        still.grow(0.1);
        const frozen = structuredClone(still.fish);
        still.update(100);
        assert.deepEqual(still.fish, frozen);
        assert.ok(still.fish.every(f => f.arrival === 1));
        const roster = fish => fish.map(({ species, size }) => [species, size]);
        assert.deepEqual(roster(s.fish), roster(still.fish));
        const species = new Set(s.fish.map(f => f.species));
        assert.equal(species.size, 5);
        for (const kind of species) seen.add(kind);
    }
    assert.equal(seen.size, 9);
});

test('a passing reef shark parts the shoal, then the alarm dies down', () => {
    const s = createShoals(36);
    s.grow(0.8);
    const calm = createShoals(36);
    calm.grow(0.8);
    const shark = { species: 'reefShark', width: 273, height: 130, turn: 1, alpha: 0.5, y: 136 };
    let above = 0, below = 0;
    for (let i = 0; i < 240; i++) {
        shark.x = i * 8 - 250;
        s.update(50, null, null, [shark]);
        calm.update(50);
        const startled = s.fish.filter(f => f.alarm > 0.4);
        for (const f of startled) {
            const other = calm.fish[s.fish.indexOf(f)];
            if (f.y < other.y - 15) above++;
            if (f.y > other.y + 15) below++;
        }
    }
    assert.ok(above > 40 && below > 40);
    assert.ok(s.fish.every(f => f.alarm < 0.01));
});
