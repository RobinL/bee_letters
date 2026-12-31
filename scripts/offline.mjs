// npm run build:offline [-- output.html]
// Build the real game page, with a single script and no service worker.
// Keep the standard asset transforms and pack generator from vite.config.js.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, extname } from 'node:path';
import { build } from 'vite';
import config from '../vite.config.js';

const mode = 'offline';
const { plugins } = config({ mode, command: 'build' });
const music = 'assets/music/music.mp3';
const page = {
    name: 'offline-page',
    transformIndexHtml: {
        order: 'pre',
        handler(html) {
            return html
                .replace(/<script\b(?![^>]*type="module")[^>]*>[\s\S]*?<\/script>/gi, '')
                .replace(/<link\b[^>]*rel="(?:manifest|icon|apple-touch-icon)"[^>]*>/gi, '')
                .replace(/<a\b[^>]*class="tour-link"[^>]*>[\s\S]*?<\/a>/gi, '');
        }
    },
    resolveId(id) { if (id === 'virtual:pwa-register') return '\0offline-sw'; },
    load(id) { if (id === '\0offline-sw') return 'export function registerSW() {}'; },
    transform(code, id) {
        if (!id.endsWith('/src/music.js')) return;
        const source = ["'" + music + "'", '"' + music + '"'].find(path => code.includes(path));
        if (!source) this.error('The soundtrack path has changed.');
        return code.replace(source, 'window.beeRecordings[' + source + ']');
    }
};

const { output } = await build({
    configFile: false,
    mode,
    base: '/',
    publicDir: false,
    plugins: [...plugins.flat().filter(p => !p.name.startsWith('vite-plugin-pwa')), page],
    build: {
        write: false,
        modulePreload: false,
        cssCodeSplit: false,
        // Keep large binary strings out of the JS minifier. Inline them
        // below, including files emitted directly by vite-imagetools.
        assetsInlineLimit: 0,
        rollupOptions: { input: 'index.html', output: { inlineDynamicImports: true } }
    }
});

const types = {
    '.pack': 'application/octet-stream',
    '.webp': 'image/webp', '.png': 'image/png',
    '.woff2': 'font/woff2', '.woff': 'font/woff'
};
const assets = new Map();
for (const file of output) {
    const type = types[extname(file.fileName)];
    if (type) assets.set('/' + file.fileName, 'data:' + type + ';base64,' + Buffer.from(file.source).toString('base64'));
}
function inline(text) {
    return text.replace(/\/assets\/[\w.-]+\.(?:pack|webp|png|woff2?)/g, path => {
        if (!assets.has(path)) throw new Error('Missing offline asset ' + path);
        return assets.get(path);
    });
}

// With no network round trips, the individual files are enough. Using one
// recording per word avoids a second copy of every pronunciation in banks.
const sounds = {};
function include(path) {
    sounds[path] = 'data:audio/mpeg;base64,' + readFileSync('public/' + path, 'base64');
}
const manifest = JSON.parse(readFileSync('src/generated/letterManifest.json'));
include(music);
for (const [letter, names] of Object.entries({ ...manifest.itemVoices, alphabet: manifest.standaloneVoices })) {
    for (const name of names) include('assets/voice-mp3/' + letter + '/' + name + '.mp3');
}

const chunks = output.filter(file => file.type === 'chunk');
// Rolldown lists an inlined dynamic module as a reference to its own
// output file. Only an import left in the generated code needs a fetch.
if (chunks.length !== 1 || chunks[0].imports.length || /\bimport\s*\(/.test(chunks[0].code)) {
    throw new Error('The offline game must contain exactly one independent script.');
}
const js = inline(chunks[0].code).replace(/<\/script/gi, '<\\/script');
const css = inline(output.find(file => file.fileName.endsWith('.css')).source.toString());
const notices = readFileSync('public/third-party-notices.txt', 'utf8');
const markup = inline(output.find(file => file.fileName === 'index.html').source.toString())
    .replace(/<link\b[^>]*rel="stylesheet"[^>]*>/gi, '')
    .replace(/<script\b[^>]*src="[^"]+\.js"[^>]*><\/script>/gi, '');
if (/<(?:link|script)\b|\b(?:src|href)="(?!data:|#)|googletagmanager/i.test(markup) ||
    /url\(["']?(?!data:)[^"')]/i.test(css)) {
    throw new Error('The offline page still references an external asset.');
}
const html = markup
    .replace('</head>', () => '<style>' + css + '</style>\n<script type="text/plain" id="licences">\n' + notices + '</script>\n</head>')
    .replace('</body>', () => '<script type="module">window.beeRecordings=' + JSON.stringify(sounds) + ';\n' + js + '</script>\n</body>');

const destination = process.argv[2] ?? 'dist/bee-letters.html';
mkdirSync(dirname(destination), { recursive: true });
writeFileSync(destination, html);
console.log('Saved ' + destination);
