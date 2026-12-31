import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LETTER_ITEM_VOICES, STANDALONE_VOICES } from './config.js';
import { createVoice, voiceClip } from './voice.js';

function player(missing, webm = true, rejectMarker = false) {
    const started = [], playing = new Set(), completions = [], markers = [];
    const scene = {
        game: { device: { audio: { webm, mp3: true } } },
        cache: { audio: { exists: key => key !== missing } },
        sound: { add: key => ({
            addMarker(marker) { markers.push(marker); return !rejectMarker; },
            play(marker) { started.push(marker ?? key); playing.add(key); return true; },
            once(event, done) { completions.push(done); },
            destroy() { playing.delete(key); }
        }) }
    };
    return { started, playing, markers, voice: createVoice(scene), finish: () => completions.shift()() };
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

test('every playable pronunciation has an individual WebM and a separated MP3 marker', () => {
    const tablet = { game: { device: { audio: { webm: false, mp3: true } } } };
    const browser = { game: { device: { audio: { webm: true, mp3: true } } } };
    const voices = { alphabet: STANDALONE_VOICES, ...LETTER_ITEM_VOICES };
    for (const [group, names] of Object.entries(voices)) {
        let end = 0;
        for (const name of names) {
            const args = group === 'alphabet' ? [name] : [group, name];
            const original = voiceClip(browser, ...args);
            assert.equal(original.url, `assets/voice/${group}/${name}.webm`);
            assert.equal(original.marker, undefined);
            const { key, url, marker } = voiceClip(tablet, ...args);
            assert.equal(key, 'voice_bank_' + group);
            assert.ok(existsSync(new URL('../public/' + url, import.meta.url)));
            assert.equal(marker.name, original.key);
            assert.ok(marker.start > end && marker.duration > 0);
            end = marker.start + marker.duration;
        }
    }
});

test('MP3 markers speak only the requested clips and stop a pending word on the next tap', () => {
    const { started, playing, markers, voice, finish } = player(null, false);
    voice.speak('s', 'sun');
    assert.deepEqual([...playing], ['voice_bank_alphabet']);
    finish();
    assert.deepEqual([...playing], ['voice_bank_s']);
    finish();
    voice.speak('a', 'apple');
    voice.speak('ai', 'rain', true);
    finish();
    finish();
    assert.deepEqual(started, ['voice_letter_s', 'voice_s_sun', 'voice_letter_a', 'voice_ai_rain']);
    assert.deepEqual(started, markers.map(m => m.name));
    assert.equal(playing.size, 0);
});

test('absent banks and unknown or rejected markers never play a whole MP3', () => {
    const { started, voice } = player('voice_bank_alphabet', false);
    voice.speak('a', 'missing', true);
    voice.speak('a', 'apple');
    assert.deepEqual(started, ['voice_a_apple']);
    const rejected = player(null, false, true);
    rejected.voice.speak('a', 'apple');
    assert.deepEqual(rejected.started, []);
});
