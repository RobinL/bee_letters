import test from 'node:test';
import assert from 'node:assert/strict';
import { pictureTray, decodeRound, roundMemory } from './roundMemory.js';
import { ENDINGS, endingDeck, gardenRandom } from './garden/planting.js';

function start(letters, seed = 42) {
    return {
        letters, seed, ending: 'windmill', opening: ['daisy', 'flax', 'zinnia'], matches: []
    };
}

function answer(round, tray, index) {
    const { slot, key, targets } = Array.from(tray.slots.values())[index];
    round.matches.push({ slot, key, letter: targets.at(-1), style: 'poppy' });
    tray.deal(slot);
}

test('dealing the same choices after reload restores every slot, including the last picture', () => {
    for (const letters of [['s', 'a', 't'], ['oo', 'sh', 'm'], ['igh', 'ch', 'ear']]) {
        const round = start(letters, 0);
        const tray = pictureTray(round);
        const original = Array.from(tray.slots.values());
        assert.equal(tray.slots.size, 5);
        assert.notDeepEqual(Array.from(pictureTray(start(letters, 1)).slots.values()), original);
        for (let i = 1; i < tray.total; i++) {
            answer(round, tray, (i * 3) % tray.slots.size);
            const restored = decodeRound(JSON.stringify(round));
            assert.equal(restored.total, tray.total);
            assert.deepEqual(pictureTray(restored.round).slots, tray.slots);
        }
        assert.equal(tray.slots.size, 1);
        answer(round, tray, 0);
        assert.equal(decodeRound(JSON.stringify(round)), null);
    }
});

test('missing, malformed and stale saves leave the normal picker available', () => {
    assert.equal(roundMemory(), null);
    for (const input of [null, '', 'null', '{}', 'bad']) assert.equal(decodeRound(input), null);
    const round = start(['s', 'a', 't']);
    assert.equal(decodeRound(JSON.stringify(round)), null);
    answer(round, pictureTray(round), 0);
    for (const bad of [{ letters: ['s', 's', 's'] }, { letters: ['=', 'a', 't'] }, { seed: -1 },
        { opening: [] }, { ending: 'fig' }, { matches: [null] }, { matches: [round.matches[0], round.matches[0]] }]) {
        assert.equal(decodeRound(JSON.stringify({ ...round, ...bad })), null);
    }
    round.matches[0].letter = 'ch';
    assert.equal(decodeRound(JSON.stringify(round)), null);
});

test('a continued garden counts towards seeing all four endings', () => {
    for (const ending of ENDINGS) {
        const next = endingDeck(gardenRandom(5), ending);
        const four = [ending, next(), next(), next()];
        assert.equal(new Set(four).size, 4);
        assert.notEqual(four.at(-1), next());
    }
});

test('each place restores a balanced short round and its matching habitat', () => {
    for (const [map, background] of [['garden'], ['reef'], ['patch'], ['jungle', 'river'], ['jungle', 'creek'], ['jungle', 'canopy']]) {
        const round = { ...start(['s', 'a', 't']), map, background, quick: true, previous: ['apple'] };
        if (map !== 'garden') delete round.ending;
        const tray = pictureTray(round);
        assert.equal(tray.total, 9);
        assert.equal(new Set(Array.from(tray.slots.values(), item => item.letter)).size, 3);
        for (let i = 0; i < 8; i++) {
            answer(round, tray, i % tray.slots.size);
            const restored = decodeRound(JSON.stringify(round));
            assert.equal(restored.round.map, map);
            assert.equal(restored.round.background, background);
            assert.deepEqual(pictureTray(restored.round).slots, tray.slots);
        }
        for (const bad of [{ map: 'unavailable' }, { map: 'jungle', background: 'garden' }, { quick: 'false' }]) {
            assert.equal(decodeRound(JSON.stringify({ ...round, ...bad })), null);
        }
    }
});
