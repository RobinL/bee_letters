import { test } from 'node:test';
import assert from 'node:assert/strict';
import { planReef } from './layout.js';
import { planResidents } from './residents.js';
import { cleaningStation } from './cleaning.js';

test('a nearby resident pauses for the shrimp, then returns to its patrol', () => {
    for (let seed = 0; seed < 128; seed++) {
        const plan = planReef(seed % 2 ? 9 : 35, seed);
        const homes = planResidents(plan, seed ^ 0xab82);
        const visit = cleaningStation(plan, homes);
        assert.ok([...homes.values()].includes(visit.client));
        assert.ok(!['seahorse', 'clown'].includes(visit.client.kind));
        assert.ok(visit.x >= 60 && visit.x <= 1284 && visit.y >= 640 && visit.y < 720);
        const mound = plan.answers.flat().find(p => p.cleaner);
        let served = 0;
        for (let frame = 0; frame < 960; frame++) {
            const before = visit.mix;
            visit.step(1 / 60, true, false);
            assert.ok(Math.abs(visit.mix - before) <= 0.023);
            if (visit.lift > 0) assert.equal(visit.mix, 1);
            if (visit.lift === 1) {
                assert.ok(visit.face * mound.cleaner < -0.99);
                served++;
            }
        }
        assert.ok(served > 240);
        assert.equal(visit.mix, 0);
    }
});

test('the cleaning station waits for both animals and clears after a fright', () => {
    const plan = planReef(9, 1);
    const visit = cleaningStation(plan, planResidents(plan, 7));
    const advance = (n, ready, alarm) => {
        for (let i = 0; i < n; i++) visit.step(0.05, ready, alarm);
    };
    advance(200, false, false);
    assert.equal(visit.mix, 0);
    advance(135, true, false);
    assert.equal(visit.lift, 1);
    advance(35, true, true);
    assert.equal(visit.lift, 0);
    assert.equal(visit.mix, 0);
    advance(100, true, false);
    assert.equal(visit.mix, 0);
});
