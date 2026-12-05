// Find the active region in 10 ms windows using the loudest channel in each window.
export function audibleRange(buffer) {
    const framesPerWindow = Math.ceil(buffer.sampleRate * 0.01);
    const levels = new Float32Array(Math.ceil(buffer.length / framesPerWindow));
    let loudest = 0;

    for (let channel = 0; channel < buffer.numberOfChannels; channel++) {
        const samples = buffer.getChannelData(channel);
        for (let window = 0; window < levels.length; window++) {
            const first = window * framesPerWindow;
            const end = Math.min(first + framesPerWindow, samples.length);
            let squares = 0;
            for (let frame = first; frame < end; frame++) squares += samples[frame] ** 2;
            const rms = Math.sqrt(squares / (end - first));
            levels[window] = Math.max(levels[window], rms);
            loudest = Math.max(loudest, rms);
        }
    }

    const threshold = Math.min(0.025, Math.max(0.001, loudest * 0.025));
    const firstSound = levels.findIndex(level => level >= threshold);
    if (firstSound === -1) return { firstFrame: 0, endFrame: buffer.length };

    let lastSound = levels.length - 1;
    while (levels[lastSound] < threshold) lastSound--;
    const padding = Math.round(buffer.sampleRate * 0.025);
    return {
        firstFrame: Math.max(0, firstSound * framesPerWindow - padding),
        endFrame: Math.min(buffer.length, (lastSound + 1) * framesPerWindow + padding)
    };
}
