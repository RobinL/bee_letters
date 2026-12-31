import { defineConfig } from 'vite';
import { imagetools } from 'vite-imagetools';
import { VitePWA } from 'vite-plugin-pwa';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function buildLetterManifest() {
    const itemsDir = path.resolve(__dirname, 'src/assets/images/items');
    const voicesDir = path.resolve(__dirname, 'public/assets/voice');
    const outputPath = path.resolve(__dirname, 'src/generated/letterManifest.json');

    const letters = {};
    const itemVoices = {};
    const standaloneVoices = [];

    if (fs.existsSync(itemsDir)) {
        fs.readdirSync(itemsDir, { withFileTypes: true })
            .filter(entry => entry.isDirectory() && /^[a-z]+$/i.test(entry.name))
            .forEach(letterDir => {
                const letter = letterDir.name.toLowerCase();
                const letterPath = path.join(itemsDir, letter);

                const items = fs.readdirSync(letterPath, { withFileTypes: true })
                    .filter(file => file.isFile() && file.name.toLowerCase().endsWith('.png'))
                    .map(file => path.basename(file.name, path.extname(file.name)))
                    .sort();

                if (!items.length) return;

                letters[letter] = items;

                if (fs.existsSync(path.join(voicesDir, 'alphabet', `${letter}.webm`))) {
                    standaloneVoices.push(letter);
                }

                const voicePath = path.join(voicesDir, letter);
                if (fs.existsSync(voicePath)) {
                    const voiceItems = new Set(
                        fs.readdirSync(voicePath, { withFileTypes: true })
                            .filter(file => file.isFile() && file.name.toLowerCase().endsWith('.webm'))
                            .map(file => path.basename(file.name, path.extname(file.name)))
                    );

                    const itemsWithVoices = items.filter(name => voiceItems.has(name)).sort();
                    if (itemsWithVoices.length) {
                        itemVoices[letter] = itemsWithVoices;
                    }
                }
            });
    }

    fs.mkdirSync(path.dirname(outputPath), { recursive: true });
    fs.writeFileSync(outputPath, JSON.stringify({ items: letters, itemVoices, standaloneVoices }, null, 2));
}

function letterManifestPlugin() {
    return {
        name: 'letter-manifest-generator',
        buildStart() {
            buildLetterManifest();
        },
        configureServer() {
            buildLetterManifest();
        }
    };
}

export default defineConfig(({ mode }) => {
    const base = mode === 'next' ? '/bee_letters/next/' : '/bee_letters/';
    return {
        base,
        server: {
            port: 3000,
            open: true
        },
        build: {
            outDir: 'dist',
            rollupOptions: {
                input: {
                    main: path.resolve(__dirname, 'index.html'),
                    demo: path.resolve(__dirname, 'demo/index.html'),
                    catalogue: path.resolve(__dirname, 'catalogue/index.html')
                }
            }
        },
        plugins: [
            letterManifestPlugin(),
            VitePWA({
                injectRegister: null,
                registerType: 'autoUpdate',
                workbox: { navigateFallbackAllowlist: [new RegExp('^' + base + '(?:index[.]html)?(?:[?].*)?$')] },
                manifest: {
                    name: 'Bee Letters',
                    short_name: 'Bee Letters',
                    start_url: base,
                    scope: base,
                    display: 'fullscreen',
                    background_color: '#000000',
                    theme_color: '#000000',
                    orientation: 'landscape',
                    icons: [
                        { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
                        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
                        { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' }
                    ]
                }
            }),
            imagetools({
                defaultDirectives: (url) => {
                    // The garden is already encoded at its intended size and quality.
                    if (url.pathname.includes('/images/garden/')) return new URLSearchParams();

                    if (url.pathname.includes('/flower/bloom/')) {
                        return new URLSearchParams({ format: 'webp', quality: '74', as: 'url' });
                    }

                    return new URLSearchParams({
                        format: 'webp',
                        quality: '60',
                        width: '800',
                        as: 'url'
                    });
                },
            })
        ]
    };
});
