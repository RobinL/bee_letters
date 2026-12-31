import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { LETTER_ITEMS, STANDALONE_VOICES } from './config.js';
import { createVoice, previewSound, voiceClip, warmVoices } from './voice.js';

const flush = () => new Promise(resolve => setImmediate(resolve));
const alphabet = letter => 'assets/voice-mp3/alphabet/' + letter + '.mp3';
const bank = letter => 'assets/voice/mp3/' + letter + '.mp3';
const delivered = url => ({ ok: true, arrayBuffer: () => url });

function player(t, options = {}) {
    const requests = [], started = [], playing = new Set(), completions = [], markers = [];
    const stored = new Map();
    t.mock.method(globalThis, 'fetch', (url, { signal }) => {
        requests.push(url);
        return options.request ? options.request(url, signal) : delivered(url);
    });
    const scene = {
        game: { device: { audio: { webm: true, mp3: true } } },
        cache: { audio: {
            exists: key => stored.has(key),
            get: key => stored.get(key),
            remove: key => stored.delete(key),
            add: (key, data) => stored.set(key, data)
        } },
        sound: {
            context: { decodeAudioData(url, success, failure) {
                if (options.decode) options.decode(url, success, failure);
                else success({ duration: 45 });
            } },
            add(key) {
                assert.ok(stored.has(key));
                return {
                    addMarker(marker) { markers.push(marker); return !options.rejectMarker; },
                    play(marker) {
                        if (key.startsWith('voice_bank_')) assert.ok(marker);
                        assert.equal(playing.size, 0, 'speech overlapped');
                        started.push(marker ?? key);
                        playing.add(key);
                        return true;
                    },
                    once(event, done) { completions.push(done); },
                    destroy() { playing.delete(key); }
                };
            }
        }
    };
    return { scene, stored, requests, started, playing, markers, voice: createVoice(scene),
        finish: () => completions.shift()() };
}

test('every playable picture has a word marker, and all recordings have individual fallbacks', t => {
    const { scene } = player(t);
    const exists = path => assert.ok(existsSync(new URL('../public/' + path, import.meta.url)), path);
    for (const [letter, names] of Object.entries(LETTER_ITEMS)) {
        assert.ok(STANDALONE_VOICES.includes(letter));
        const sound = voiceClip(scene, letter);
        assert.equal(sound.key, 'voice_letter_' + letter);
        assert.equal(sound.urls[0], alphabet(letter));
        sound.urls.forEach(exists);
        let end = 0;
        for (const name of names) {
            const { key, urls, marker, fallback } = voiceClip(scene, letter, name);
            assert.equal(key, 'voice_bank_' + letter);
            assert.equal(urls[0], bank(letter));
            urls.forEach(exists);
            assert.equal(marker.name, 'voice_' + letter + '_' + name);
            assert.equal(marker.name, fallback.key);
            assert.ok(marker.start > end && marker.duration > 0);
            end = marker.start + marker.duration;
            fallback.urls.forEach(exists);
        }
    }
});

test('three sounds warm just six files, and map changes reuse the decoded audio', async t => {
    const { scene, requests, stored, started, voice, finish } = player(t);
    stored.set('unrelated', {});
    const loading = warmVoices(scene, ['s', 'a', 't']);
    assert.deepEqual(requests, ['s', 'a', 't'].map(alphabet));
    await loading;
    assert.deepEqual(requests.slice(3), ['s', 'a', 't'].map(bank));
    await warmVoices({ ...scene }, ['a', 's', 't']);
    assert.equal(requests.length, 6);
    voice.speak('a', 'apple');
    finish();
    assert.deepEqual(started, ['voice_letter_a', 'voice_a_apple']);
    await warmVoices(scene, ['a', 'sh', 't']);
    assert.deepEqual(requests.slice(6), [alphabet('sh'), bank('sh')]);
    assert.ok(stored.has('unrelated'));
    assert.equal(stored.size, 7);
    assert.equal(stored.has('voice_bank_s'), false);
    assert.equal(stored.has('voice_letter_s'), false);
});

test('a new press cuts off the previous phrase including the word waiting to play', async t => {
    const { scene, started, playing, voice, finish } = player(t);
    await warmVoices(scene, ['a', 'g']);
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

test('the first tap joins an in-flight decode and only the latest word can start', async t => {
    const pending = new Map();
    const { scene, requests, started, voice, finish } = player(t, {
        decode: (url, done) => pending.set(url, done)
    });
    const loading = warmVoices(scene, ['s']);
    voice.speak('s', 'sun');
    await flush();
    assert.deepEqual(requests, [alphabet('s')]);
    pending.get(alphabet('s'))({ duration: 1 });
    await flush();
    assert.deepEqual(started, ['voice_letter_s']);
    finish();
    voice.speak('s', 'snail', true);
    pending.get(bank('s'))({ duration: 45 });
    await loading;
    assert.deepEqual(requests, [alphabet('s'), bank('s')]);
    assert.deepEqual(started, ['voice_letter_s', 'voice_s_snail']);
});

test('changing sounds cancels stale work even if a decode completes after abort', async t => {
    let complete;
    const { scene, requests, stored, voice, started } = player(t, {
        decode(url, success) {
            if (url === alphabet('g')) complete = success;
            else success({ duration: 45 });
        }
    });
    const old = warmVoices(scene, ['g']);
    voice.speak('g', 'garden');
    await flush();
    await warmVoices(scene, ['a']);
    complete({ duration: 1 });
    await old;
    assert.deepEqual(requests, [alphabet('g'), alphabet('a'), bank('a')]);
    assert.equal(stored.has('voice_letter_g'), false);
    assert.deepEqual(started, []);
});

test('flower taps speak only the sound and pictures with several targets speak only the word', async t => {
    const { scene, started, playing, markers, voice, finish } = player(t);
    await warmVoices(scene, ['igh', 'sh']);
    voice.speak('igh');
    finish();
    voice.speak('sh', 'shell', true);
    finish();
    assert.deepEqual(started, ['voice_letter_igh', 'voice_sh_shell']);
    assert.deepEqual(markers.map(m => m.name), ['voice_sh_shell']);
    assert.equal(playing.size, 0);
});

test('a missing sound cannot block a word, and a broken bank falls back to one clip', async t => {
    const { scene, requests, started, playing, voice, finish } = player(t, {
        request: url => url.includes('/s/snail') ? delivered(url) : { ok: false }
    });
    await warmVoices(scene, ['s']);
    voice.speak('s', 'snail');
    await flush();
    assert.deepEqual(started, ['voice_s_snail']);
    assert.equal(requests.filter(url => url === bank('s')).length, 1);
    assert.equal(requests.at(-1), 'assets/voice-mp3/s/snail.mp3');
    finish();
    assert.equal(playing.size, 0);
});

test('a rejected or truncated marker never plays the whole bank', async t => {
    const { scene, stored, voice, playing, started, markers } = player(t, { rejectMarker: true });
    await warmVoices(scene, ['a']);
    voice.speak('a', 'missing', true);
    voice.speak('a', 'apple', true);
    await flush();
    assert.deepEqual([...playing], ['voice_a_apple']);
    stored.get('voice_bank_a').duration = 0.1;
    voice.speak('a', 'ant', true);
    await flush();
    assert.deepEqual(started, ['voice_a_apple', 'voice_a_ant']);
    assert.equal(markers.length, 1);
});

test('when MP3 decoding fails, Opus can supply both the sound and picture', async t => {
    const { scene, requests, started, voice, finish } = player(t, {
        decode(url, success, failure) {
            if (url.endsWith('.mp3')) failure();
            else success({ duration: 2 });
        }
    });
    await warmVoices(scene, ['a']);
    voice.speak('a', 'apple');
    finish();
    await flush();
    assert.deepEqual(requests.filter(url => url.endsWith('.webm')), [
        'assets/voice/alphabet/a.webm', 'assets/voice/a/apple.webm'
    ]);
    assert.deepEqual(started, ['voice_letter_a', 'voice_a_apple']);
});

test('HTML audio uses individual files and cancels the previous word on a new tap', async t => {
    const { scene, requests, voice } = player(t);
    scene.sound.context = null;
    const played = [];
    let audio;
    globalThis.Audio = class {
        constructor() { audio = this; }
        play() { played.push(this.src); return Promise.resolve(); }
        pause() { this.paused = true; }
    };
    t.after(() => { delete globalThis.Audio; });
    await warmVoices(scene, ['a', 's', 't']);
    assert.deepEqual(requests, []);
    voice.speak('a', 'apple');
    const old = audio.onended;
    voice.speak('s', 'sun');
    old();
    audio.onended();
    assert.deepEqual(played, [alphabet('a'), alphabet('s'), 'assets/voice-mp3/s/sun.mp3']);
    audio.onerror();
    assert.equal(played.at(-1), 'assets/voice/s/sun.webm');
    voice.stop();
    assert.equal(audio.onended, null);
    assert.equal(audio.paused, true);
});

test('a stopped phrase cannot play after its pending bank reaches the cache', async t => {
    const { scene, voice, started } = player(t);
    voice.speak('a', 'apple', true);
    voice.stop();
    await flush();
    assert.deepEqual(started, []);
    voice.speak('a', 'apple', true);
    assert.deepEqual(started, ['voice_a_apple']);
});

test('a menu tap plays immediately on one HTML element and starting a game stops it', async t => {
    const { scene, requests } = player(t);
    const sounds = [];
    let count = 0, paused = 0;
    globalThis.Audio = class {
        constructor() { count++; }
        play() { sounds.push(this.src); return Promise.resolve(); }
        pause() { paused++; }
    };
    t.after(() => { previewSound(); delete globalThis.Audio; });
    previewSound('s');
    previewSound('igh');
    assert.equal(count, 1);
    assert.equal(paused, 1);
    assert.deepEqual(sounds, [alphabet('s'), alphabet('igh')]);
    assert.deepEqual(requests, []);
    await warmVoices(scene, ['s', 'a', 't']);
    assert.equal(paused, 2);
    previewSound('q');
    previewSound();
    assert.equal(paused, 3);
});

test('a mobile gesture resumes interrupted Web Audio before waiting for its first clip', async t => {
    const { scene, voice, requests, started } = player(t);
    scene.game.device.audio.webm = false;
    const context = scene.sound.context;
    context.state = 'interrupted';
    context.resume = () => { context.state = 'running'; return Promise.resolve(); };
    voice.speak('sh', 'shell', true);
    assert.equal(context.state, 'running');
    await flush();
    assert.deepEqual(requests, [bank('sh')]);
    assert.deepEqual(started, ['voice_sh_shell']);
});
