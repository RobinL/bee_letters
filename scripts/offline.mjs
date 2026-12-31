// Optional single-file edition for a device with no connection. Reuse the
// normal Vite image transforms, but omit the service worker and analytics.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { build } from 'vite';
import config from '../vite.config.js';

const bundle = await build({
    configFile: false,
    mode: 'offline',
    publicDir: false,
    plugins: [
        ...config.plugins.flat().filter(p => !p.name.startsWith('vite-plugin-pwa')),
        {
            name: 'offline-page',
            resolveId(id) { if (id === 'virtual:pwa-register') return '\0offline'; },
            load(id) { if (id === '\0offline') return 'export function registerSW() {}'; }
        }
    ],
    build: {
        write: false,
        assetsInlineLimit: Number.MAX_SAFE_INTEGER,
        cssCodeSplit: false,
        rollupOptions: { input: 'src/main.js', output: { inlineDynamicImports: true } }
    }
});

// vite-imagetools emits assets explicitly, even with a high inline limit.
const images = new Map();
for (const entry of bundle.output) {
    if (entry.fileName.endsWith('.webp')) {
        images.set('/' + entry.fileName, 'data:image/webp;base64,' + Buffer.from(entry.source).toString('base64'));
    }
}
const js = bundle.output.find(entry => entry.type === 'chunk').code
    .replace(/\/assets\/[\w-]+\.webp/g, path => images.get(path) ?? path);
const css = bundle.output.find(entry => entry.fileName.endsWith('.css')).source;
const sounds = {};
function include(path) {
    const mime = path.endsWith('.mp3') ? 'audio/mpeg' : 'audio/webm';
    sounds[path] = 'data:' + mime + ';base64,' + readFileSync('public/' + path, 'base64');
}

const { itemVoices, standaloneVoices } = JSON.parse(readFileSync('src/generated/letterManifest.json'));
include('assets/music/music.mp3');
for (const [letter, names] of Object.entries({ ...itemVoices, alphabet: standaloneVoices })) {
    for (const name of names) include(`assets/voice/${letter}/${name}.webm`);
    include(`assets/voice/mp3/${letter}.mp3`);
}

const notices = readFileSync('public/third-party-notices.txt', 'utf8');
const html = readFileSync('index.html', 'utf8')
    .replace(/<link [^>]*>/g, '')
    .replace(/<script(?! type="module")[^>]*>[\s\S]*?<\/script>/g, '')
    .replace('</head>', () => '<style>' + css + '</style>\n<script type="text/plain" id="licences">\n' + notices + '</script>\n</head>')
    .replace('<script type="module" src="/src/main.js"></script>', () =>
        '<script type="module">window.beeRecordings=' + JSON.stringify(sounds) + ';\n'
        + js.replace(/<\/script/gi, '<\\/script') + '</script>');

mkdirSync('dist', { recursive: true });
writeFileSync('dist/bee-letters.html', html);
console.log('Saved dist/bee-letters.html');
