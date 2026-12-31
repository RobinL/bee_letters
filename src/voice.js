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
        if (!wordOnly) clips.push('voice_letter_' + letter);
        if (name) clips.push('voice_' + letter + '_' + name);
        stop();

        function next() {
            while (clips.length) {
                const key = clips.shift();
                if (!scene.cache.audio.exists(key)) continue;
                const sound = scene.sound.add(key, { volume });
                current = sound;
                sound.once('complete', () => {
                    if (current !== sound) return;
                    stop();
                    next();
                });
                if (sound.play()) break;
                stop();
            }
        }
        next();
    }
    return { speak, stop };
}
