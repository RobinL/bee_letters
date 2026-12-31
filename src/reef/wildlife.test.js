import test from 'node:test';
import assert from 'node:assert/strict';
import { planReef, bubbleSlots, WIDTH } from './layout.js';
import { createShoals } from './shoals.js';
import { createMigrations, passage } from './migrations.js';
import { planResidents } from './residents.js';
import { dangerAt, escape } from './escape.js';
import { nearestAnimal } from './wildlife.js';

test('a reef shark aims, accelerates and returns to its regular course', () => {
    const shark = createMigrations(77), cruising = createMigrations(77);
    const fish = [360, 395, 435, 465, 814, 865, 925, 974].map(x => ({
        x, y: 70, vx: 0, vy: 0, arrival: 1, visibility: 1
    }));
    for (const pass of [shark, cruising]) pass.grow(0.25);
    let slow = false, fast = false, high = false;
    for (let i = 0; i < 140; i++) {
        shark.update(50, fish);
        cruising.update(50);
        const a = shark.visitors[0], b = cruising.visitors[0];
        if ((a.x - b.x) * a.turn < -22) slow = true;
        if (slow && (a.x - b.x) * a.turn > 39) fast = true;
        if (a.y < b.y - 25) high = true;
        assert.ok(Math.abs(a.pitch) < 0.65);
    }
    assert.ok(slow && fast && high);
    assert.equal(shark.visitors[0].x, cruising.visitors[0].x);
    assert.equal(shark.visitors[0].y, cruising.visitors[0].y);
});

test('a moving school splits ahead of the shark, then rallies once it passes', () => {
    const m = createMigrations(7);
    const s = createShoals(81, false, m);
    m.grow(0.25);
    s.grow(0.64);
    const early = new Set(), up = new Set(), down = new Set(), regrouping = new Set();
    for (let i = 0; i < 720; i++) {
        s.update(1000 / 60);
        const v = m.visitors[0];
        for (const f of s.fish) {
            if (f.flight > 0.9) {
                if ((f.x - v.x) * v.turn > 0.43 * v.width) early.add(f);
                (f.flightY < 0 ? up : down).add(f);
            }
            if (f.rally && !f.flight) regrouping.add(f);
        }
    }
    assert.ok(early.size > 5 && up.size && down.size);
    for (const f of early) assert.ok(regrouping.has(f));
    assert.ok(s.fish.every(f => !f.flight && f.alarm < 0.02));
});

test('predator and shoal interactions use the same clock on fast and slow displays', () => {
    function pass(fps) {
        const m = createMigrations(5);
        const s = createShoals(13, false, m);
        m.grow(0.3);
        s.grow(0.3);
        for (let i = 0; i < 4 * fps; i++) s.update(1000 / fps);
        return [s.fish, m.visitors];
    }
    assert.deepEqual(pass(24), pass(120));
});

test('a small fish heads for shelter, a runner accelerates ahead, and rays only disturb the water', () => {
    const v = { x: 300, y: 140, width: 260, height: 112, turn: 1, alpha: 0.45 };
    const fish = { x: 415, y: 123, lag: 0 };
    assert.ok(dangerAt(fish.x, fish.y, { ...v, species: 'reefShark' }) > 0.9);
    assert.ok(dangerAt(fish.x, fish.y, { ...v, species: 'dolphin' }) > 0.9);
    assert.ok(dangerAt(fish.x, fish.y, { ...v, species: 'manta' }) < 0.2);
    const shelters = [{ x: 500, y: 208 }, { x: 450, y: 53 }];
    escape(fish, { runner: false }, v, 40, 204, shelters);
    assert.equal(fish.flightY, -2 * fish.flightX);
    escape(fish, { runner: true }, v, 40, 204, shelters);
    assert.ok(fish.flightX > Math.abs(fish.flightY));
});

test('the still finale spreads fish through the channel without touching the guest', () => {
    const guest = { x: 672, y: 359, width: 370, height: 234 };
    for (let seed = 0; seed < 16; seed++) {
        const m = createMigrations(seed, true);
        const s = createShoals(seed, true, m);
        m.grow(1);
        s.grow(1);
        s.finish(guest);
        assert.ok(s.fish.filter(f => f.y > 240).length > 20);
        for (const f of s.fish) {
            const x = (f.x - guest.x) / (guest.width / 2);
            const y = (f.y - guest.y) / (guest.height / 2);
            assert.ok(x * x + y * y >= 1);
        }
        const still = structuredClone(s.fish);
        s.update(18000);
        assert.deepEqual(s.fish, still);
    }
});

test('territories follow actual grown colonies, with anemones for clownfish and space between patrols', () => {
    const kinds = new Set();
    for (let seed = 0; seed < 32; seed++) {
        const plan = planReef(seed % 2 ? 35 : 9, seed);
        const homes = planResidents(plan, seed);
        assert.deepEqual(homes, planResidents(plan, seed));
        const grown = new Set(plan.opening);
        assert.ok(homes.size >= 5);
        const neighbours = [];
        for (const group of plan.answers) {
            for (const p of group) grown.add(p);
            const home = homes.get(group[0]);
            if (!home) continue;
            kinds.add(home.kind);
            assert.ok(grown.has(home.patch));
            if (home.kind === 'clown') assert.equal(home.patch.species, 'anemone');
            if (home.kind === 'seahorse') assert.ok(home.side);
            for (const n of neighbours) assert.ok(Math.hypot(n.x - home.x, n.y - home.y) >= 170);
            neighbours.push(home);
        }
    }
    assert.equal(kinds.size, 6);
});

test('touch selects a visible individual and follows the same fish until it leaves', () => {
    const fish = { key: 'wrasse', x: 432, y: 215, width: 32, height: 16, alpha: 0.7 };
    const neighbour = { ...fish, x: 469 };
    const hidden = { ...fish, key: 'reefShark', width: 200, height: 134, alpha: 0 };
    const all = [neighbour, hidden, fish];
    assert.equal(nearestAnimal(all, 434, 235), null);
    const first = nearestAnimal(all, 434, 220, 40);
    assert.equal(first.key, 'wrasse');
    fish.x = 498;
    assert.equal(first.follow().x, 498);
    fish.x = WIDTH + 1;
    assert.equal(first.follow(), null);
});

test('water opens during close inspection and protects bubble slots on return before the next tick', () => {
    const slots = bubbleSlots(6);
    for (const still of [true, false]) {
        const s = createShoals(6, still);
        s.grow(0.47);
        const bank = s.fish.map(f => [f.x, f.y]);
        s.channel(true, slots);
        for (let i = 0; i < 70; i++) s.update(100);
        assert.ok(s.fish.some(f => f.y > 296));
        s.channel(false, slots);
        const clear = () => {
            for (const f of s.fish) if (f.visibility) for (const p of slots) {
                assert.ok(Math.hypot(f.x - p.x, f.y - p.y) > p.radius * 1.05 + f.width / 2);
            }
        };
        clear();
        for (let i = 0; i < 26; i++) {
            s.update(100);
            clear();
        }
        assert.ok(s.fish.every(f => f.y + f.width / 2 < 225));
        if (still) assert.deepEqual(s.fish.map(f => [f.x, f.y]), bank);
    }
});

test('four fish investigate drifting plankton and bites land only within reach', () => {
    const s = createShoals(89);
    s.grow(1);
    s.finish();
    const cloud = {
        x: 425, y: 352, life: 1, bites: 0,
        bite(x, y) {
            this.bites++;
            assert.ok(Math.hypot(x - this.x, y - this.y) < 27);
        }
    };
    s.feed(cloud);
    assert.equal(s.fish.filter(f => f.food).length, 4);
    for (let i = 0; i < 120; i++) {
        cloud.x += 0.3;
        cloud.life = 1 - i / 120;
        s.update(50);
    }
    assert.ok(cloud.bites > 0);
    s.feed(null);
    assert.ok(s.fish.every(f => !f.food));
    const still = createShoals(89, true);
    still.grow(1);
    still.finish();
    const before = still.fish.map(f => [f.x, f.y, f.turn]);
    still.feed({ x: 735, y: 125, life: 1 });
    assert.ok(still.fish.some(f => f.food?.home));
    still.feed(null);
    assert.deepEqual(still.fish.map(f => [f.x, f.y, f.turn]), before);
});

test('each guest follows a continuous route inside the open channel', () => {
    const spans = new Set();
    for (const kind of ['whaleShark', 'manta', 'turtle']) {
        const path = passage(kind, 900, -1);
        let previous = path(0);
        assert.equal(previous.x, 672);
        assert.equal(previous.y, 359);
        let high = 768, low = 0;
        for (let i = 1; i <= 900; i++) {
            const pose = path(i / 20);
            assert.ok(pose.x > 200 && pose.x < WIDTH - 200);
            assert.ok(pose.y > 180 && pose.y < 460);
            assert.ok(Math.abs(pose.turn) <= 1 && Math.abs(pose.pitch) < 0.53);
            assert.ok(Math.hypot(pose.x - previous.x, pose.y - previous.y) < 7);
            high = Math.min(high, pose.y);
            low = Math.max(low, pose.y);
            previous = pose;
        }
        spans.add(Math.round(low - high));
    }
    assert.equal(spans.size, 3);
});
