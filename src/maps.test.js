import { test } from 'node:test';
import assert from 'node:assert/strict';
import { directPlay, maps } from './maps.js';

test('the four places start with Garden, and direct links respect jungle habitats', () => {
    assert.deepEqual(Object.keys(maps), ['garden', 'reef', 'patch', 'jungle']);
    assert.equal(directPlay(''), undefined);
    assert.equal(directPlay('?play=unknown'), undefined);
    assert.equal(directPlay('?play=__proto__'), undefined);
    for (const map of Object.keys(maps)) assert.equal(directPlay('?play=' + map).map, map);
    assert.equal(directPlay('?play=jungle').background, 'river');
    assert.equal(directPlay('?play=veg').map, 'patch');
    assert.equal(directPlay('?play=coral').map, 'reef');
    for (const background of ['river', 'creek', 'canopy']) {
        assert.deepEqual(directPlay('?play=' + background), { map: 'jungle', background });
    }
});
