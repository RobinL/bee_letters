import banks from './generated/voiceBanks.json' with { type: 'json' };

// The optional single-file build includes the recordings in the page.
export function recording(path) {
    return import.meta.env?.MODE === 'offline' ? window.beeRecordings[path] : path;
}

// Use the same codec decision as Phaser's loader. On older tablets each
// selected sound needs just one MP3 of words plus the shared alphabet.
export function voiceClip(scene, letter, name) {
    const { webm, mp3 } = scene.game.device.audio;
    const group = name ? letter : 'alphabet';
    const file = name ?? letter;
    const key = name ? `voice_${letter}_${name}` : `voice_letter_${letter}`;
    if (webm) return { key, url: `assets/voice/${group}/${file}.webm` };
    const times = banks[group]?.[file];
    if (!mp3 || !Array.isArray(times)) return null;
    const [start, duration] = times;
    if (!(start >= 0 && duration > 0)) return null;
    return {
        key: 'voice_bank_' + group,
        url: `assets/voice/mp3/${group}.mp3`,
        marker: { name: key, start: start / 1000, duration: duration / 1000 }
    };
}

// A press speaks one short phrase. An earlier word must never start playing
// halfway through the next sound, even when a child taps rapidly.
export function createVoice(scene, volume = 1) {
    let current;
    function stop() {
        const previous = current;
        current = null;
        previous?.destroy();
    }

    function speak(letter, name, wordOnly = false) {
        const clips = [];
        if (!wordOnly) clips.push(voiceClip(scene, letter));
        if (name) clips.push(voiceClip(scene, letter, name));
        stop();

        function next() {
            while (clips.length) {
                const clip = clips.shift();
                if (!clip || !scene.cache.audio.exists(clip.key)) continue;
                const sound = scene.sound.add(clip.key, { volume });
                // Never fall through to playing a whole bank on marker failure.
                if (clip.marker && !sound.addMarker({ ...clip.marker, config: { volume } })) {
                    sound.destroy();
                    continue;
                }
                current = sound;
                sound.once('complete', () => {
                    if (current !== sound) return;
                    stop();
                    next();
                });
                if (sound.play(clip.marker?.name)) break;
                stop();
            }
        }
        next();
    }
    return { speak, stop };
}
