import test from 'node:test';
import assert from 'node:assert/strict';
import { lanternSchool } from './flashlights.js';

test('a night visit has a reproducible, staggered shoal and one larger guide fish', () => {
    const first = lanternSchool(412);
    assert.equal(first.row.length, 7);
    assert.deepEqual(first.row, lanternSchool(412).row);
    assert.notDeepEqual(first.row, lanternSchool(413).row);
    assert.equal(first.row[3].width, Math.max(...first.row.map(f => f.width)));
    const still = first.row.map(fish => ({ ...fish }));
    first.advance(0);
    assert.deepEqual(first.row, still);
});

test('every fish blinks, but their lights never all go out together', () => {
    const { row, advance } = lanternSchool(9);
    const blinked = new Set();
    for (let i = 0; i < 120; i++) {
        advance(1 / 60);
        assert.ok(row.some(fish => fish.lamp === 1));
        for (const fish of row) if (!fish.lamp) blinked.add(fish);
    }
    assert.equal(blinked.size, row.length);
});

test('flashlight fish follow a stroke of light, then return to the upper water', () => {
    for (const seed of [2, 91, 232, 5109]) {
        const { row, advance } = lanternSchool(seed);
        const centre = row[3];
        for (const light of [{ x: 921, y: 430 }, { x: 376, y: 365 }, null]) {
            for (let i = 0; i < 110; i++) {
                const dt = i % 4 ? 1 / 30 : 0.1;
                const x = centre.x, y = centre.y;
                advance(dt, light);
                assert.ok(Math.hypot(centre.x - x, centre.y - y) <= dt * 221);
                for (const f of row) {
                    assert.ok(Math.abs(f.turn) <= 1 && Math.abs(f.angle) <= 0.52);
                    assert.ok(f.x >= 0 && f.x <= 1344 && f.y >= 0 && f.y < 650);
                }
            }
            if (light) assert.ok(Math.hypot(centre.x - light.x, centre.y - light.y) < 85);
            else assert.ok(centre.y < 245);
        }
    }
});

test('a flashlight fish goes dark and darts across a shark’s path, then lights up again', () => {
    const school = lanternSchool(37);
    const fish = school.row[3];
    const { x, y } = fish;
    const shark = { species: 'reefShark', x: x - 100, y: y - 30, width: 250, height: 71, turn: 1, alpha: 1 };
    const quiet = lanternSchool(37);
    quiet.advance(0.05, null, [{ ...shark, species: 'manta' }, { ...shark, alpha: 0 }]);
    assert.equal(quiet.row[3].flight, 0);
    school.advance(0.05, null, [shark]);
    assert.equal(fish.lamp, 0);
    assert.ok(fish.y > y);
    for (let i = 0; i < 8; i++) school.advance(0.05, null, [shark]);
    assert.equal(fish.lamp, 1);
    assert.ok(fish.y > y + 70);
    for (let i = 0; i < 95; i++) school.advance(0.05);
    assert.equal(fish.flight, 0);
    assert.ok(fish.y < 235);
});
