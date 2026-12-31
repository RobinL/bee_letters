import test from 'node:test';
import assert from 'node:assert/strict';
import { createMigrations } from './migrations.js';

const visible = migration => migration.visitors.filter(v => v.alpha > 0.15);

test('even an 18 second round introduces the reef shark and eagle ray before the finale', () => {
    for (let seed = 0; seed < 32; seed++) {
        const migration = createMigrations(seed, false);
        const seen = new Set();
        for (let tick = 0; tick < 180; tick++) {
            if (tick % 18 === 0) migration.grow(tick / 180);
            migration.update(100);
            for (const v of visible(migration)) seen.add(v.species);
            if (tick < 36) assert.equal(seen.size, 0);
            if (tick === 46) assert.deepEqual([...seen], ['reefShark']);
        }
        assert.deepEqual([...seen], ['reefShark', 'eagleRay']);
    }
});

test('a quick finish makes room for the final guest, then resumes unseen species and return visits', () => {
    const m = createMigrations(19, false);
    m.grow(0.2);
    m.update(3000);
    assert.equal(visible(m)[0].species, 'reefShark');
    m.grow(1);
    for (let i = 0; i < 50; i++) {
        m.update(100);
        if (i >= 10) assert.ok(m.visitors.every(v => v.alpha === 0));
    }
    const later = new Set();
    for (let i = 0; i < 1600; i++) {
        m.update(100);
        for (const v of visible(m)) later.add(v.species);
    }
    assert.equal([...later][0], 'eagleRay');
    assert.deepEqual(later, new Set(['reefShark', 'eagleRay', 'manta', 'leopardShark', 'dolphin']));
});

test('seeded passes use fixed slots, with occasional paired rays, dives and banking turns', () => {
    let pair = false, dive = false, bank = false;
    for (let seed = 0; seed < 6; seed++) {
        const m = createMigrations(seed, false);
        const slots = [...m.visitors];
        m.grow(0.9);
        for (let i = 0; i < 3000; i++) {
            m.update(50);
            const current = m.visitors.filter(v => v.alpha > 0);
            if (current.length > 1) {
                assert.deepEqual(current.map(v => v.species), ['eagleRay', 'eagleRay']);
                pair = true;
            }
            for (const v of current) {
                assert.ok(v.width >= 120 && v.width < 325 && v.height > 0);
                assert.ok(v.alpha < 0.55 && Math.abs(v.turn) <= 1);
                assert.ok(Math.abs(v.pitch) < 0.65 && Number.isFinite(v.beat));
                if (Math.abs(v.turn) < 0.2) bank = true;
                if (v.x > 335 && v.x < 1000 && v.y > 300 && v.y < 410) {
                    dive = true;
                    assert.ok(v.alpha < 0.26);
                }
            }
        }
        assert.equal(slots.length, m.visitors.length);
        slots.forEach((slot, i) => assert.equal(slot, m.visitors[i]));
    }
    assert.ok(pair && dive && bank);
});

test('reduced motion rewards each new unlock with a still visitor', () => {
    const m = createMigrations(314, true);
    const seen = new Set();
    for (const progress of [0.2, 0.4, 0.6, 0.8, 1]) {
        m.grow(progress);
        const still = structuredClone(m.visitors);
        m.update(12000);
        assert.deepEqual(m.visitors, still);
        assert.equal(visible(m).length, 1);
        seen.add(visible(m)[0].species);
    }
    assert.equal(seen.size, 5);
});
