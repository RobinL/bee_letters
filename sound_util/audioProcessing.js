import { execFile } from 'node:child_process';

const maxInputBytes = 100 * 1024 * 1024;

function normalise(input, isMusic) {
    const output = isMusic
        ? ['-c:a', 'libmp3lame', '-q:a', '2', '-f', 'mp3']
        : ['-ac', '1', '-c:a', 'libopus', '-b:a', '96k', '-f', 'webm'];
    const filters = [
        ...(!isMusic ? ['aformat=channel_layouts=mono', 'highpass=f=75', 'apad=whole_dur=0.4'] : []),
        'loudnorm=I=-16:TP=-1.5:LRA=7:print_format=json'
    ];

    return new Promise((resolve, reject) => {
        const ffmpeg = execFile('ffmpeg', [
            '-hide_banner', '-nostats', '-i', 'pipe:0', '-map', '0:a:0', '-af', filters.join(','),
            '-ar', isMusic ? '44100' : '48000', ...output, 'pipe:1'
        ], { encoding: 'buffer', timeout: 120_000, maxBuffer: maxInputBytes }, (error, audio, log) => {
            if (error) {
                reject(new Error(error.code === 'ENOENT'
                    ? 'FFmpeg is required on the computer running the studio.'
                    : 'Could not process this audio. Try another take or a supported audio file.'));
            } else if (!audio.length || /"input_i"\s*:\s*"-inf"/.test(log.toString())) {
                reject(new Error('No audible audio was detected. Check your microphone or try another file.'));
            } else {
                resolve(audio);
            }
        });
        ffmpeg.stdin.on('error', () => {}); // The subprocess callback reports early exits.
        ffmpeg.stdin.end(input);
    });
}

export function audioProcessing() {
    function setup(server) {
        server.middlewares.use('/__normalise-audio', async (request, response) => {
            if (request.method !== 'POST' || request.headers['x-bee-studio'] !== '1') {
                response.writeHead(405).end();
                return;
            }

            try {
                const chunks = [];
                let size = 0;
                for await (const chunk of request.iterator({ destroyOnReturn: false })) {
                    size += chunk.length;
                    if (size > maxInputBytes) {
                        request.resume();
                        throw new Error('Choose a recording or file smaller than 100 MB.');
                    }
                    chunks.push(chunk);
                }
                const isMusic = request.url === '/mp3';
                const audio = await normalise(Buffer.concat(chunks), isMusic);
                response.writeHead(200, { 'Content-Type': isMusic ? 'audio/mpeg' : 'audio/webm' }).end(audio);
            } catch (error) {
                response.writeHead(422, { 'Content-Type': 'text/plain; charset=utf-8' }).end(error.message);
            }
        });
    }

    return { name: 'bee-audio-processing', configureServer: setup, configurePreviewServer: setup };
}
