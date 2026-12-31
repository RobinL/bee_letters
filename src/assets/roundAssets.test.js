import assert from 'node:assert/strict';
import test from 'node:test';
import { loadRoundAssets } from './roundAssets.js';

function cache(...keys) {
    const stored = new Set(keys);
    const loaded = [];
    return {
        stored, loaded,
        exists: key => stored.has(key),
        remove: key => stored.delete(key),
        load(key, url) {
            loaded.push(url);
            stored.add(key);
        }
    };
}

function round(...keys) {
    return {
        images: new Map(keys.map(k => [k, k + '.webp'])),
        voices: new Map(keys.map(k => ['voice_' + k, k + '.webm']))
    };
}

test('round changes release only unneeded assets and keep shared words and garden textures', () => {
    const images = cache('garden-cottage', 'a_apple', 'b_bee');
    const voices = cache('voice_a_apple', 'voice_b_bee', 'voice_letter_b');
    const loader = {
        textureManager: images, cacheManager: { audio: voices },
        image: images.load.bind(images), audio: voices.load.bind(voices)
    };
    const before = round('a_apple', 'b_bee');
    before.voices.set('voice_letter_b', 'alphabet/b.webm');
    const after = round('a_apple', 's_star');
    after.voices.set('voice_letter_s', 'alphabet/s.webm');

    loadRoundAssets(loader, before, after);
    assert.deepEqual([...images.stored], ['garden-cottage', 'a_apple', 's_star']);
    assert.deepEqual([...voices.stored], ['voice_a_apple', 'voice_s_star', 'voice_letter_s']);
    assert.deepEqual(images.loaded, ['s_star.webp']);
    assert.deepEqual(voices.loaded, ['s_star.webm', 'alphabet/s.webm']);

    // Retry missing pictures and clips without reloading the whole round.
    images.remove('s_star');
    voices.remove('voice_s_star');
    loadRoundAssets(loader, after, after);
    assert.deepEqual(images.loaded, ['s_star.webp', 's_star.webp']);
    assert.deepEqual(voices.loaded, ['s_star.webm', 'alphabet/s.webm', 's_star.webm']);
});
