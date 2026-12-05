export function createPlayer(onChange, onError) {
    const audio = new Audio();
    let playing = '';
    let timer;
    let version = 0;

    function stop() {
        version++;
        clearTimeout(timer);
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

        function start(current, next) {
            if (playVersion !== version) return;
            playing = current.kind;
            audio.src = current.url;
            audio.onended = () => {
                if (next) {
                    playing = 'gap';
                    onChange(playing);
                    timer = setTimeout(() => start(next), 300);
                } else {
                    stop();
                }
            };
            onChange(playing);
            audio.play().catch(() => {
                if (playVersion !== version) return;
                stop();
                onError(`Could not play the ${current.kind === 'original' ? 'original' : 'new take'}.`);
            });
        }

        start(clip, following);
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

let audioContext;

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
            audioContext ??= new AudioContext();
            const buffer = await audioContext.decodeAudioData(bytes);
            if (controller.signal.aborted) return;
            duration.textContent = buffer.duration < 60
                ? `${buffer.duration.toFixed(2)} s`
                : `${Math.floor(buffer.duration / 60)}:${String(Math.floor(buffer.duration % 60)).padStart(2, '0')}`;
            const samples = buffer.getChannelData(0);
            peaks = Array.from({ length: 256 }, (_, index) => {
                const start = Math.floor(index * samples.length / 256);
                const end = Math.floor((index + 1) * samples.length / 256);
                let peak = 0;
                for (let i = start; i < end; i++) peak = Math.max(peak, Math.abs(samples[i]));
                return peak;
            });
            draw();
        } catch {
            // Playback is still available when the browser cannot decode a waveform.
        }
    };
}
