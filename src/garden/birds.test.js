import assert from 'node:assert/strict';
import test from 'node:test';
import { bathPath, birdVisits, flightPath } from './birds.js';
import { gardenRandom } from './planting.js';

test('all thirteen British garden birds take turns with no repeats between cycles', () => {
    const species = ['blackbird', 'blueTit', 'bullfinch', 'chaffinch', 'coalTit', 'goldfinch',
        'greatSpottedWoodpecker', 'greatTit', 'greenfinch', 'houseSparrow', 'longTailedTit', 'nuthatch', 'robin'];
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

test('birds land on the rim facing the water and stay within their side bed', () => {
    for (const direction of [1, -1]) {
        assert.deepEqual(bathPath(0, direction), { x: -24 * direction, y: -89 });
        for (let i = -100; i <= 100; i++) {
            const { x, y } = bathPath(i / 100, direction);
            assert.ok(x * direction >= -64 && x * direction < 39);
            assert.ok(y <= -88);
        }
    }
});
