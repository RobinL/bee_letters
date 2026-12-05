import { defineConfig } from 'vite';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { audioProcessing } from './audioProcessing.js';

const gameRoot = fileURLToPath(new URL('..', import.meta.url));
const publicDir = join(gameRoot, 'public');

function audioInventory() {
    return {
        name: 'game-audio-inventory',
        resolveId(id) {
            if (id === 'virtual:game-audio') return '\0game-audio';
        },
        load(id) {
            if (id !== '\0game-audio') return;
            const assets = join(publicDir, 'assets');
            const paths = readdirSync(assets, { recursive: true, withFileTypes: true })
                .filter(entry => entry.isFile() && /\.(webm|mp3)$/i.test(entry.name))
                .map(entry => join(entry.parentPath, entry.name).slice(assets.length + 1))
                .sort();
            return `export default ${JSON.stringify(paths)};`;
        }
    };
}

export default defineConfig({
    publicDir,
    server: {
        host: 'localhost',
        port: 3001,
        strictPort: true,
        fs: { allow: [gameRoot] }
    },
    preview: { host: 'localhost', port: 3001, strictPort: true },
    base: './',
    plugins: [audioInventory(), audioProcessing()]
});
