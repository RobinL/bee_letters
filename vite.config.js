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

const base = '/bee_letters/';

export default defineConfig({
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
                catalogue: path.resolve(__dirname, 'catalogue/index.html')
            }
        }
    },
    plugins: [
        letterManifestPlugin(),
        VitePWA({
            injectRegister: null,
            registerType: 'autoUpdate',
            // index.html links the manifest in public/ for dev and production.
            manifest: false,
            includeAssets: ['manifest.webmanifest', 'pwa-*.png', 'apple-touch-icon.png'],
            workbox: { globPatterns: ['**/*.{js,css,html,woff2}'] }
        }),
        imagetools({
            defaultDirectives: (url) => {
                // Map art is already encoded at its intended size and quality.
                if (/\/images\/(garden|jungle)\//.test(url.pathname)) return new URLSearchParams();

                // Both the game (130px) and catalogue (84px) draw small
                // pictures. Keep a little over 2x resolution without
                // decoding the full-size originals into the texture cache.
                if (url.pathname.includes('/images/items/')) {
                    return new URLSearchParams({
                        format: 'webp', quality: '79', w: '280', h: '280', fit: 'inside', as: 'url'
                    });
                }

                if (url.pathname.includes('/flower/bloom/')) {
                    return new URLSearchParams({ format: 'webp', quality: '74', as: 'url' });
                }

                return new URLSearchParams({
                    format: 'webp',
                    quality: '60',
                    as: 'url'
                });
            },
        })
    ]
});
