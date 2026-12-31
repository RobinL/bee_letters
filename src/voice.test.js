import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoice } from './voice.js';

function player(missing) {
    const started = [], playing = new Set(), completions = [];
    const scene = {
        cache: { audio: { exists: key => key !== missing } },
        sound: { add: key => ({
            play() { started.push(key); playing.add(key); return true; },
            once(event, done) { completions.push(done); },
            destroy() { playing.delete(key); }
        }) }
    };
    return { started, playing, voice: createVoice(scene), finish: () => completions.shift()() };
}

test('a new press cuts off the previous phrase including the word waiting to play', () => {
    const { started, playing, voice, finish } = player();
    voice.speak('a', 'apple');
    voice.speak('g', 'garden');
    assert.deepEqual([...playing], ['voice_letter_g']);
    finish();
    finish();
    assert.deepEqual(started, ['voice_letter_a', 'voice_letter_g', 'voice_g_garden']);
    voice.stop();
    finish();
    assert.equal(playing.size, 0);
});

test('flower taps speak only the sound and pictures with several targets speak only the word', () => {
    const { started, playing, voice, finish } = player();
    voice.speak('igh');
    finish();
    voice.speak('sh', 'shell', true);
    finish();
    assert.deepEqual(started, ['voice_letter_igh', 'voice_sh_shell']);
    assert.equal(playing.size, 0);
});

test('a missing recording cannot prevent the next one from playing', () => {
    const { started, playing, voice, finish } = player('voice_letter_s');
    voice.speak('s', 'snail');
    assert.deepEqual(started, ['voice_s_snail']);
    finish();
    assert.equal(playing.size, 0);
});
