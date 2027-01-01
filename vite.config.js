import { buildArtPacks } from './scripts/artPacks.mjs';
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
    return letters;
}

function letterManifestPlugin() {
    return {
        name: 'letter-manifest-generator',
        async buildStart() {
            await buildArtPacks(__dirname, buildLetterManifest());
        }
    };
}

export default defineConfig(({ mode, command }) => {
    const base = mode === 'next' ? '/bee_letters/next/' : '/bee_letters/';
    return {
        // One build runs at either /next/ or /bee_letters/next/. Relative
        // module and manifest URLs keep both installations self-contained.
        base: command === 'build' && mode === 'next' ? './' : base,
        server: {
            port: 3000,
            open: true
        },
        build: {
            outDir: 'dist',
            rollupOptions: {
                input: {
                    main: path.resolve(__dirname, 'index.html'),
                    maths: path.resolve(__dirname, 'maths/index.html'),
                    demo: path.resolve(__dirname, 'demo/index.html'),
                    catalogue: path.resolve(__dirname, 'catalogue/index.html')
                }
            }
        },
        plugins: [
            letterManifestPlugin(),
            {
                name: 'shared-game-controls',
                transformIndexHtml: {
                    order: 'pre',
                    handler(html) {
                        return html.replace(/<!-- (places|controls) -->/g, (_, name) =>
                            fs.readFileSync(path.resolve(__dirname, 'src', name + '.html'), 'utf8'));
                    }
                }
            },
            // Older installations serve their cached picker for /?play=…
            // until the next worker activates. Give shared links a fresh
            // entry document with the same hashed game assets.
            {
                name: 'quick-play-entry',
                apply: (_, env) => env.command === 'build' && env.mode !== 'offline',
                generateBundle: {
                    order: 'post',
                    handler(_, bundle) {
                        this.emitFile({ type: 'asset', fileName: 'play.html', source: bundle['index.html'].source });
                    }
                }
            },
            VitePWA({
                injectRegister: null,
                registerType: 'autoUpdate',
                // public/manifest.webmanifest is the single source of truth.
                manifest: false,
                includeAssets: ['manifest.webmanifest', 'pwa-*.png', 'apple-touch-icon.png'],
                workbox: {
                    globPatterns: ['**/*.{html,js,css,woff2}', 'assets/*.png', 'assets/{garden,reef,patch,jungle}-*.webp'],
                    // Every tour design opens the same cached document.
                    ignoreURLParametersMatching: [/^utm_/, /^fbclid$/, /^(seed|ending|variant)$/],
                    navigateFallbackAllowlist: mode === 'next'
                        ? [/^\/(?:bee_letters\/)?next\/(?:index\.html)?(?:\?.*)?$/]
                        : [/^\/bee_letters\/(?:index\.html)?(?:\?.*)?$/],
                    // Cache only assets a player has used, not every word
                    // and recording on the first visit to the menu.
                    runtimeCaching: [
                        {
                            urlPattern: /\/assets\/[^/]+\.(?:webp|pack)$/,
                            handler: 'CacheFirst',
                            options: {
                                cacheName: `bee-letters-${mode}-pictures`,
                                expiration: { maxEntries: 430 }
                            }
                        },
                        {
                            urlPattern: /\/assets\/voice(?:-mp3)?\/[^/]+\/[^/]+\.(?:webm|mp3)$/,
                            handler: 'StaleWhileRevalidate',
                            options: { rangeRequests: true }
                        },
                        {
                            urlPattern: /\/assets\/music\/music\.mp3$/,
                            handler: 'CacheFirst',
                            options: {
                                rangeRequests: true,
                                // Audio elements often request bytes=0-. A
                                // complete response is safe to cache as 200,
                                // but a single seek or probe is never enough.
                                plugins: [{
                                    cacheWillUpdate: ({ response }) => {
                                        if (response.status === 200) return response;
                                        if (response.status !== 206) return null;
                                        const range = response.headers.get('Content-Range');
                                        const full = /^bytes 0-(\d+)\/(\d+)$/.exec(range);
                                        if (!full || Number(full[1]) + 1 !== Number(full[2])) return null;
                                        const headers = new Headers(response.headers);
                                        headers.delete('Content-Range');
                                        return new Response(response.body, { headers });
                                    }
                                }]
                            }
                        }
                    ]
                }
            }),
            imagetools({
                defaultDirectives: (url) => {
                    // Map artwork is already encoded at its intended size and quality.
                    if (url.pathname.endsWith('.webp')) return new URLSearchParams();

                    // Render at up to twice the in-game size. The shorter
                    // dimension follows the picture's original proportions.
                    const webp = (size, quality) => new URLSearchParams({
                        format: 'webp', quality, w: size, h: size, fit: 'inside', as: 'url'
                    });
                    return webp('900', '68');
                },
            })
        ]
    };
});
