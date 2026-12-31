import assert from 'node:assert/strict';
import test from 'node:test';
import { Breeze } from './breeze.js';
import { gardenRandom } from './planting.js';
import { seedDrift } from './seeds.js';

test('seed flights vary without repeating, stay above the lawn and leave quiet gaps', () => {
    for (let i = 1; i <= 12; i++) {
        const breeze = new Breeze(448, i * 313373);
        const flights = [];
        const sprite = {
            setFrame(name) {
                const last = flights.at(-1);
                if (last) {
                    assert.notEqual(last.name, name);
                    assert.ok(breeze.time - last.end >= 1.99);
                }
                flights.push({ name });
                return this;
            },
            setPosition(x, y) {
                assert.ok(x > 448 && x < 1190 && y < 210);
                flights.at(-1).end = breeze.time;
                return this;
            },
            setScale() { return this; },
            setVisible() { return this; },
            setRotation() { return this; },
            setAlpha() { return this; }
        };
        const drift = seedDrift(sprite, 448, breeze, gardenRandom(i * 178390421));
        for (; breeze.time < 120; breeze.time += 0.1) drift();
        for (let j = 0; j < 6; j += 3) {
            assert.deepEqual(flights.slice(j, j + 3).map(f => f.name).sort(), ['dandelion', 'sycamore', 'thistle']);
        }
    }
});
