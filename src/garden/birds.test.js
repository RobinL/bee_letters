import assert from 'node:assert/strict';
import test from 'node:test';
import { birdVisits, flightPath } from './birds.js';
import { gardenRandom } from './planting.js';

test('all five feeder visitors take turns with no repeats between cycles', () => {
    const species = ['blackbird', 'blueTit', 'goldfinch', 'robin', 'sparrow'];
    const visit = birdVisits(gardenRandom(8137));
    let last;
    for (let i = 0; i < 100; i++) {
        const cycle = species.map(() => visit());
        assert.notEqual(last, cycle[0]);
        last = cycle.at(-1);
        assert.deepEqual(cycle.sort(), species);
    }
});

test('both flight paths land on the feeder and avoid the controls and lawn', () => {
    assert.deepEqual(flightPath(0), { x: 788, y: 39 });
    for (const side of [-1, 1]) {
        assert.ok(flightPath(side).y < -45);
        for (let i = 0; i <= 100; i++) {
            const { x, y } = flightPath(side * i / 100);
            assert.ok(x > 40 && x + 40 < 1036);
            assert.ok(y + 40 < 150);
        }
    }
});
