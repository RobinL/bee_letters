import { audibleRange } from './trim.js';

let audioContext;

function getAudioContext() {
    audioContext ??= new AudioContext();
    return audioContext;
}

export function createPlayer(onChange, onError) {
    const audio = new Audio();
    let source;
    let playing = '';
    let timer;
    let version = 0;

    function stop() {
        version++;
        clearTimeout(timer);
        if (source) {
            source.onended = null;
            source.stop();
            source.disconnect();
            source = undefined;
        }
        playing = '';
        audio.onended = null;
        audio.pause();
        onChange(playing);
    }

    function play(clip, following) {
        const shouldStop = playing === clip.kind && !following;
        stop();
        if (shouldStop) return;
        const playVersion = version;
        // Resume in the click or key handler, before waiting for audio to decode.
        let contextReady;
        try {
            contextReady = getAudioContext().resume().then(() => true, () => false);
        } catch {
            contextReady = Promise.resolve(false);
        }

        async function start(current, next) {
            playing = current.kind;
            onChange(playing);
            const preview = await current.preview;
            const canPlayTrimmed = preview && await contextReady;
            if (playVersion !== version) return;

            function ended() {
                if (source) {
                    source.disconnect();
                    source = undefined;
                }
                if (next) {
                    playing = 'gap';
                    onChange(playing);
                    timer = setTimeout(() => void start(next), 240);
                } else {
                    stop();
                }
            }

            try {
                if (canPlayTrimmed) {
                    const { buffer, firstFrame, endFrame } = preview;
                    const node = audioContext.createBufferSource();
                    node.buffer = buffer;
                    node.connect(audioContext.destination);
                    node.onended = ended;
                    node.start(0, firstFrame / buffer.sampleRate, (endFrame - firstFrame) / buffer.sampleRate);
                    source = node;
                } else {
                    audio.src = current.url;
                    audio.onended = ended;
                    await audio.play();
                }
            } catch {
                if (playVersion !== version) return;
                stop();
                onError(`Could not play the ${current.kind === 'original' ? 'original' : 'new take'}.`);
            }
        }

        void start(clip, following);
    }

    return {
        stop,
        play,
        clear() {
            stop();
            audio.removeAttribute('src');
            audio.load();
        }
    };
}

export function createWave(canvas, duration, color) {
    let peaks;
    let loading;
    const context = canvas.getContext('2d');

    function draw() {
        const { clientWidth, clientHeight } = canvas;
        if (!clientWidth) return;
        const scale = window.devicePixelRatio || 1;
        canvas.width = clientWidth * scale;
        canvas.height = clientHeight * scale;
        context.scale(scale, scale);
        context.fillStyle = color;
        const bars = Math.floor(clientWidth / 4);
        for (let index = 0; index < bars; index++) {
            const peak = peaks?.[Math.floor(index * peaks.length / bars)] ?? 0;
            const height = Math.max(2, Math.min(1, peak) * (clientHeight - 6));
            context.fillRect(index * 4, (clientHeight - height) / 2, 2, height);
        }
    }

    new ResizeObserver(draw).observe(canvas);

    return async (url, blob) => {
        loading?.abort();
        peaks = undefined;
        duration.textContent = '';
        draw();
        if (!url) return;
        const controller = new AbortController();
        loading = controller;

        try {
            const bytes = blob ? await blob.arrayBuffer() : await fetch(url, { signal: controller.signal }).then(response => {
                if (!response.ok) throw new Error('Missing audio');
                return response.arrayBuffer();
            });
            if (controller.signal.aborted) return;
            const buffer = await getAudioContext().decodeAudioData(bytes);
            if (controller.signal.aborted) return;

            const { firstFrame, endFrame } = audibleRange(buffer);
            const frameCount = endFrame - firstFrame;
            const seconds = frameCount / buffer.sampleRate;
            duration.textContent = seconds < 60
                ? `${seconds.toFixed(2)} s`
                : `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
            const samples = buffer.getChannelData(0);
            peaks = Array.from({ length: 256 }, (_, index) => {
                const start = firstFrame + Math.floor(index * frameCount / 256);
                const end = firstFrame + Math.floor((index + 1) * frameCount / 256);
                let peak = 0;
                for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
                return peak;
            });
            draw();
            return { buffer, firstFrame, endFrame };
        } catch {
            // The player can still try direct audio playback if decoding fails.
        }
    };
}
