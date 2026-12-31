import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bubbleSlots, planReef, WIDTH } from './layout.js';
import { planResidents } from './residents.js';
import { clownfish } from './clownfish.js';

function host(plan) {
    return [...planResidents(plan, plan.seed ^ 0xab82).values()].find(h => h.kind === 'clown');
}

test('most reefs have a pair that trades places clear of the pictures and the cleaning station', () => {
    let hosts = 0;
    for (let seed = 0; seed < 64; seed++) {
        const plan = planReef(seed % 2 ? 9 : 35, seed);
        const home = host(plan);
        if (!home) continue;
        hosts++;
        const { patch } = home;
        assert.equal(patch.species, 'anemone');
        const station = plan.answers.flat().find(p => p.cleaner);
        if (patch.y > 700) assert.ok(Math.abs(station.x + station.cleaner * 119 - patch.x) >= 80);
        const slots = bubbleSlots(seed);
        const { pair, step } = clownfish(home, null, false, true);
        const [adult, young] = pair;
        let over = false, under = false;
        for (let i = 0; i < 120; i++) {
            step(0.1);
            if (adult.y < young.y && young.cover > 1) over = true;
            if (adult.y > young.y && adult.cover > 1) under = true;
            assert.ok(young.width < adult.width * 0.6);
            for (const fish of pair) {
                assert.ok(fish.x - fish.width / 2 >= 0 && fish.x + fish.width / 2 <= WIDTH);
                for (const p of slots) {
                    assert.ok(Math.hypot(p.x - fish.x, p.y - fish.y) > p.radius * 1.05 + fish.width / 2);
                }
            }
        }
        assert.ok(over && under);
    }
    assert.ok(hosts > 52);
});

test('a startled pair dives, the juvenile investigates first and both return to their orbit', () => {
    const home = host(planReef(9, 8));
    const { patch } = home;
    const { pair: [adult, young], step } = clownfish(home, null, false, true);
    const pointer = { x: patch.x + 10, y: patch.y - patch.height };
    for (let i = 0; i < 24; i++) step(1 / 60, pointer);
    for (const fish of [adult, young]) assert.ok(fish.cover > fish.width * 0.54);
    for (let i = 0; i < 24; i++) step(1 / 60, pointer);
    assert.ok(young.cover < young.width * 0.3 && adult.cover > adult.width * 0.54);
    for (let i = 0; i < 100; i++) step(1 / 60, pointer);
    assert.ok(young.y < adult.y && adult.x < young.x);
    for (let i = 0; i < 120; i++) step(1 / 60);
    assert.ok(adult.hide < 0.03 && young.hide < 0.03);
    const shark = { species: 'reefShark', x: patch.x - 80, y: pointer.y - 20, width: 200, height: 105, alpha: 0.5, turn: 1 };
    for (let i = 0; i < 18; i++) step(1 / 60, null, null, [shark]);
    assert.ok(adult.dive > 0.9 && young.dive > 0.9);
});

test('reduced motion presents both fish in clear water on the first match of the phone round', () => {
    const plan = planReef(9, 14);
    const home = planResidents(plan, plan.seed ^ 0xab82).get(plan.answers[0][0]);
    assert.equal(home.kind, 'clown');
    const { pair, step } = clownfish(home, null, true);
    const before = structuredClone(pair);
    step(1, { x: home.x, y: home.y }, true);
    assert.deepEqual(pair, before);
    assert.ok(pair.every(fish => fish.alpha === 1 && fish.cover === 0));
    assert.ok(Math.abs(pair[0].x - pair[1].x) > pair[0].width);
});
