import test from 'node:test';
import assert from 'node:assert/strict';
import { AVAILABLE_SOUNDS } from './config.js';
import { getRoundPictures, takePicture } from './phonicsRound.js';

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
