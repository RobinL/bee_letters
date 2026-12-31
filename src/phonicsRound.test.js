import test from 'node:test';
import assert from 'node:assert/strict';
import { AVAILABLE_SOUNDS } from './config.js';
import { getRoundPictures, quickPictures, takePicture } from './phonicsRound.js';

test('the short game deals three examples for each sound and varies the next round', () => {
    const sounds = ['s', 'a', 't'];
    const pool = getRoundPictures(sounds);
    const first = quickPictures(pool);
    const next = quickPictures(pool, first.map(item => item.name));
    for (const round of [first, next]) {
        assert.equal(round.length, 9);
        for (const sound of sounds) assert.equal(round.filter(item => item.targets.includes(sound)).length, 3);
    }
    assert.equal(new Set([...first, ...next].map(item => item.name)).size, 18);
    assert.equal(pool.length, 30);
});

test('every nine-picture round covers all three sounds, even with shared pictures', () => {
    for (const [a, first] of AVAILABLE_SOUNDS.entries()) {
        for (let b = a + 1; b < AVAILABLE_SOUNDS.length; b++) {
            for (const third of AVAILABLE_SOUNDS.slice(b + 1)) {
                const sounds = [first, AVAILABLE_SOUNDS[b], third];
                const round = quickPictures(getRoundPictures(sounds));
                assert.equal(new Set(round.map(item => item.name)).size, 9);
                assert.equal(new Set(round.flatMap(item => item.targets)).size, 3);
            }
        }
    }
});

test('each flower has a visible match in all three-sound opening deals', () => {
    const sounds = AVAILABLE_SOUNDS;
    for (let a = 0; a < sounds.length; a++) {
        for (let b = a + 1; b < sounds.length; b++) {
            for (let c = b + 1; c < sounds.length; c++) {
                const letters = [sounds[a], sounds[b], sounds[c]];
                const pool = getRoundPictures(letters);
                const visible = [];
                for (let i = 0; i < 5 && pool.length; i++) visible.push(takePicture(pool, visible));
                const targets = visible.flatMap(item => item.targets);
                assert.ok(letters.every(l => targets.includes(l)), letters.join(', '));
            }
        }
    }
});

test('after a match, keep a choice for every remaining sound and never repeat a picture', () => {
    for (const sounds of [['s', 'a', 't'], ['s', 'sh', 'oo'], ['igh', 'x', 'k'], ['ar', 'c', 'ch']]) {
        const pool = getRoundPictures(sounds);
        const expected = pool.length;
        const visible = [], seen = new Set();
        for (let i = 0; i < expected; i++) {
            while (visible.length < 5 && pool.length) visible.push(takePicture(pool, visible));
            const targets = visible.flatMap(item => item.targets);
            assert.ok(pool.every(item => item.targets.every(t => targets.includes(t))));
            const [answer] = visible.splice(i % visible.length, 1);
            assert.ok(answer.targets.length > 0);
            seen.add(answer.name);
        }
        assert.equal(seen.size, expected);
    }
});
