import assert from 'node:assert/strict';
import test from 'node:test';
import { AVAILABLE_SOUNDS } from '../config.js';
import { examples } from './postcard.js';
import { getRoundPictures } from '../phonicsRound.js';

test('the three printed words use the pictures and spelling of the completed round', () => {
    for (const [i, sound] of AVAILABLE_SOUNDS.entries()) {
        const letters = [sound, ...[1, 2].map(n => AVAILABLE_SOUNDS[(i + n) % AVAILABLE_SOUNDS.length])];
        const pictures = getRoundPictures(letters);
        const matches = pictures.map(({ key, targets }) => ({ key, letter: targets[0] }));
        const words = examples({ letters, matches });
        assert.equal(new Set(words.map(w => w.key)).size, 3);
        for (const [j, word] of words.entries()) {
            assert.ok(word.name.includes(letters[j]));
            assert.equal(word.sound, letters[j]);
            assert.ok(pictures.find(pic => pic.key === word.key).targets.includes(word.sound));
        }
    }
});

test('a shared picture goes to the sound the player chose', () => {
    const letters = ['ar', 'c', 't'];
    const matches = getRoundPictures(letters).map(({ key, targets }) =>
        ({ key, letter: key === 'c_car' ? 'ar' : targets[0] }));
    assert.notEqual(examples({ letters, matches })[1].key, 'c_car');
    matches.find(word => word.key === 'c_car').letter = 'c';
    assert.equal(examples({ letters, matches })[1].key, 'c_car');
});
