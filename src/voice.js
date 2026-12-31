import { LETTER_ITEM_VOICES, STANDALONE_VOICES } from './config.js';
import banks from './generated/voiceBanks.json' with { type: 'json' };

const offline = import.meta.env?.MODE === 'offline';
const games = new WeakMap();
// Phaser probes Vorbis, whereas our WebM files contain Opus.
const opus = typeof document === 'undefined' ? null
    : Boolean(document.createElement('audio').canPlayType?.('audio/webm; codecs="opus"'));

// The optional single-file edition stores individual recordings in the page.
export function recording(path) {
    return offline ? window.beeRecordings[path] : path;
}

function stateFor(scene) {
    const game = scene.game;
    if (!games.has(game)) games.set(game, { files: new Map() });
    return games.get(game);
}

function individual({ mp3, webm }, letter, name) {
    const path = name ? letter + '/' + name : 'alphabet/' + letter;
    const key = name ? 'voice_' + letter + '_' + name : 'voice_letter_' + letter;
    const urls = [];
    if (mp3 || offline) urls.push('assets/voice-mp3/' + path + '.mp3');
    if ((opus ?? webm) && !offline) urls.push('assets/voice/' + path + '.webm');
    return urls.length ? { key, letter, urls } : null;
}

// Three small standalone sounds cost much less than decoding the full
// alphabet. For words, one fetch and decode can serve a whole sound group.
export function voiceClip(scene, letter, name) {
    if (name ? !LETTER_ITEM_VOICES[letter]?.includes(name) : !STANDALONE_VOICES.includes(letter)) return null;
    const single = individual(scene.game.device.audio, letter, name);
    const times = name && banks[letter]?.[name];
    if (offline || !scene.sound.context || !scene.game.device.audio.mp3 ||
        !Array.isArray(times) || !(times[0] >= 0 && times[1] > 0)) return single;
    return {
        key: 'voice_bank_' + letter, letter, urls: ['assets/voice/mp3/' + letter + '.mp3'],
        marker: { name: single.key, start: times[0] / 1000, duration: times[1] / 1000 },
        fallback: single
    };
}

async function decode(context, urls, signal, priority) {
    for (const url of urls) {
        if (signal.aborted) break;
        try {
            const response = await fetch(recording(url), { signal, priority });
            if (!response.ok) continue;
            const data = await response.arrayBuffer();
            // Older WebKit still requires the callback form.
            return await new Promise((resolve, reject) => {
                context.decodeAudioData(data, resolve, reject)?.then?.(resolve, reject);
            });
        } catch {
            // A bad response or unsupported codec can still have a playable alternate.
        }
    }
}

// Each file has a single owner across the preloader and every game scene.
// If a decode outlives a change of sounds it cannot repopulate the cache.
function prepare(scene, clip, priority = 'auto') {
    const { files } = stateFor(scene);
    const { key, letter, urls } = clip;
    const cache = scene.cache.audio;
    if (cache.exists(key)) return true;
    const pending = files.get(key)?.ready;
    if (pending) return pending;

    const controller = new AbortController();
    const file = { letter, controller };
    files.set(key, file);
    // Abort fetches on a sound change, and don't leave a tap waiting for
    // a decode that never finishes on an interrupted mobile connection.
    const timeout = setTimeout(() => controller.abort(), 5000);
    const cancelled = new Promise(resolve => { controller.signal.onabort = () => resolve(null); });
    const decoded = decode(scene.sound.context, urls, controller.signal, priority);
    file.ready = Promise.race([decoded, cancelled]).then(buffer => {
        clearTimeout(timeout);
        file.controller = null;
        if (files.get(key) !== file) return false;
        if (buffer) {
            file.ready = null;
            cache.add(key, buffer);
            return true;
        }
        // Don't retry a broken bank for every word. Individual files can
        // retry on the next tap if connectivity returns.
        if (clip.marker) file.failed = true;
        else files.delete(key);
        return false;
    });
    return file.ready;
}

// Start alongside the artwork without joining Phaser's loading queue.
// Prioritise the small flower sounds. A tap can request its bank sooner.
export function warmVoices(scene, letters) {
    previewSound();
    const state = stateFor(scene);
    state.stop?.();
    state.stop = null;
    const selected = new Set(letters);
    state.selected = selected;
    for (const [key, file] of state.files) {
        if (selected.has(file.letter) && !file.failed) continue;
        file.controller?.abort();
        state.files.delete(key);
        if (scene.cache.audio.exists(key)) scene.cache.audio.remove(key);
    }
    if (!scene.sound.context) return;
    return Promise.all([...selected].map(async letter => {
        const sound = voiceClip(scene, letter);
        if (sound) await prepare(scene, sound, 'low');
        if (state.selected !== selected) return;
        const bank = voiceClip(scene, letter, LETTER_ITEM_VOICES[letter]?.[0]);
        if (bank?.marker) await prepare(scene, bank, 'low');
    }));
}

// Use one HTML audio element on devices without Web Audio. Never seek
// through a bank on those devices, since the next word could leak through.
function playSingle(audio, urls, done) {
    let index = 0, active = true;
    function next() {
        if (!active) return;
        if (index === urls.length) return finish();
        const url = urls[index++];
        const attempt = index;
        const failed = () => { if (attempt === index) next(); };
        audio.onerror = failed;
        audio.src = recording(url);
        audio.play()?.catch(failed);
    }
    function finish() {
        if (active) done();
    }
    audio.onended = finish;
    next();
    return {
        destroy() {
            active = false;
            audio.onended = audio.onerror = null;
            audio.pause();
        }
    };
}

// The picker runs before Phaser has loaded. Reuse the element unlocked by
// the tap on the first button. Calling without a letter stops the preview.
let previewAudio, preview;
export function previewSound(letter) {
    preview?.destroy();
    preview = null;
    if (!STANDALONE_VOICES.includes(letter) || typeof Audio === 'undefined') return;
    previewAudio ??= new Audio();
    const { urls } = individual({ mp3: true, webm: true }, letter);
    preview = playSingle(previewAudio, urls, () => previewSound());
}

// A new press cancels both the playing sound and any pending download
// callbacks from the previous phrase. Already decoded taps start synchronously.
export function createVoice(scene, volume = 1) {
    const state = stateFor(scene);
    let current, audio, phrase = 0;
    function stop() {
        phrase++;
        if (state.stop === stop) state.stop = null;
        const previous = current;
        current = null;
        previous?.destroy();
    }

    function speak(letter, name, wordOnly = false) {
        state.stop?.();
        state.stop = stop;
        const request = ++phrase;
        const clips = [];
        if (!wordOnly) clips.push(voiceClip(scene, letter));
        if (name) clips.push(voiceClip(scene, letter, name));
        const context = scene.sound.context;
        if (context?.state === 'suspended' || context?.state === 'interrupted') context.resume()?.catch(() => {});
        function next() {
            if (request !== phrase) return;
            current?.destroy();
            current = null;
            while (clips.length) {
                const clip = clips.shift();
                if (clip) return play(clip);
            }
            state.stop = null;
        }
        function play(clip) {
            if (!context) {
                audio ??= new Audio();
                audio.volume = volume;
                current = playSingle(audio, clip.urls, next);
                return;
            }
            function start(ready) {
                if (request !== phrase) return;
                const { marker } = clip;
                if (ready && (!marker || marker.start + marker.duration <= scene.cache.audio.get(clip.key).duration)) {
                    const sound = scene.sound.add(clip.key, { volume });
                    // Never fall through to playing a complete bank.
                    if (!marker || sound.addMarker({ ...marker, config: { volume } })) {
                        sound.once('complete', () => { if (current === sound) next(); });
                        if (sound.play(marker?.name)) {
                            current = sound;
                            return;
                        }
                    }
                    sound.destroy();
                }
                if (clip.fallback) play(clip.fallback);
                else next();
            }
            const ready = prepare(scene, clip);
            if (ready === true) start(true);
            else ready.then(start);
        }
        next();
    }
    return { speak, stop };
}
