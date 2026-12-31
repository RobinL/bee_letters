import assert from 'node:assert/strict';
import test from 'node:test';
import { border, chooseFlower, contact, flight, pollinatorDeck } from './foraging.js';
import { gardenRandom } from './planting.js';

test('the feeding point follows both the stem hinge and movement of the whole patch', () => {
    const group = { x: 530, y: 700, rotation: 0 };
    const stalk = { x: 7, y: -40, rotation: Math.PI / 2 };
    const p = { x: 7, y: -91, stalk, group };
    assert.deepEqual(contact(p), { x: 588, y: 660 });
    group.rotation = -Math.PI / 2;
    assert.deepEqual(contact(p), { x: 490, y: 642 });
    assert.deepEqual(contact({ x: 0, y: 0, group }), { x: 530, y: 700 });
});

test('flower choice favours fresh blooms, avoids occupied sites and stays off the play area', () => {
    const site = (x, y, bed) => ({ x, y, side: border(x, y, 1344, 768, bed), visits: 0 });
    const home = site(95, 189), taken = site(215, 112), old = site(315, 110);
    const fresh = { ...site(402, 122), fresh: true };
    const bank = site(551, 410, 'bank');
    const places = [home, taken, old, fresh, bank, site(115, 650), site(1132, 179)];
    const active = [{ to: home }, { to: taken }];
    assert.equal(chooseFlower(places, active, () => 0.31, home), fresh);
    assert.equal(chooseFlower(places, active, () => 0.67, null, true), bank);
    assert.equal(chooseFlower([home, taken, bank], active, () => 0.3, home), undefined);
    assert.equal(site(600, 380).side, undefined);
    const centre = site(600, 380, 'finale');
    assert.equal(chooseFlower([centre], [], () => 0.4), centre);
    assert.equal(chooseFlower([centre], [], () => 0.4, null, true), undefined);
    assert.equal(chooseFlower([bank], [], () => 0.4), undefined);
    assert.equal(site(1190, 78).side, undefined);
});

test('one rotation visits every pollinator, and a species never arrives twice at once', () => {
    const next = pollinatorDeck(gardenRandom(51));
    const active = [], seen = new Set();
    for (let i = 0; i < 100; i++) {
        const kind = next(active);
        assert.ok(kind && active.every(v => v.kind !== kind));
        if (i < 6) seen.add(kind);
        active.push({ kind });
        if (active.length > 2) active.shift();
    }
    assert.deepEqual(seen, new Set(['bumblebee', 'bee', 'butterfly', 'peacock', 'hawkmoth', 'hoverfly']));
});

test('each flight lifts off and lands exactly on its moving target', () => {
    const start = { x: 120, y: 87 }, end = { x: 265, y: 110 };
    for (const kind of ['bee', 'butterfly', 'hoverfly', 'dragonfly', 'hawkmoth', 'peacock', 'bumblebee']) {
        assert.deepEqual(flight(kind, start, end, 0, 1, 'top'), { ...start, air: 0 });
        const mid = flight(kind, start, end, 0.5, 1, 'top');
        assert.ok(mid.air === 1 && mid.y < start.y);
        end.x += 2;
        assert.deepEqual(flight(kind, start, end, 1, 1, 'top'), { ...end, air: 0 });
    }
});
