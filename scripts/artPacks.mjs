import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

// Group the original transparent drawings by use. Each file starts with
// one line of [texture key, byte length] pairs followed by independent
// WebPs, so no atlas has to fit in a single phone GPU texture.
export async function buildArtPacks(root, letters) {
    const images = path.join(root, 'src/assets/images');
    const output = path.join(root, 'src/generated/packs');
    await fs.mkdir(output, { recursive: true });
    const packs = new Map();
    function add(group, key, file, size, quality) {
        if (!packs.has(group)) packs.set(group, []);
        packs.get(group).push({ key, file: path.join(images, file), size, quality });
    }
    const unused = ['ground', 'shed', 'greenhouse', 'gate', 'birdhouse', 'trunk', 'bluetit', 'robin'];
    const shared = ['leaf-rose', 'daisy', 'poppy'];
    const patch = ['grass', 'sage', 'primrose', 'fern', 'head-daisy', 'head-allium', 'leaf-lance', 'leaf-sword', 'leaf-round',
        'leaf-heart', 'leaf-rose', 'leaf-fern', 'leaf-oak', 'head-poppy'];
    const aquatic = ['angelfish', 'caiman', 'capybara', 'discus', 'egret', 'lily', 'otter', 'pad', 'spoonbill', 'tetra', 'turtle'];
    for (const folder of ['garden', 'patch', 'reef', 'jungle']) {
        for (const file of (await fs.readdir(path.join(images, folder))).sort()) {
            if (!file.endsWith('.webp') || file === 'preview.webp') continue;
            const name = file.slice(0, -5);
            const source = folder + '/' + file;
            let group = folder;
            if (folder === 'garden') {
                if (unused.includes(name)) continue;
                if (shared.includes(name)) group = 'common';
                if (patch.includes(name)) add('patch', 'patch-' + name, source);
            }
            if (folder === 'jungle') {
                if (['river', 'creek', 'canopy'].includes(name)) group = name;
                if (aquatic.includes(name)) group = 'water';
                if (name.startsWith('log-') || ['stingray', 'arapaima', 'manatee', 'dolphin'].includes(name)) group = 'river';
            }
            // Keep the lagoon at its original resolution. The pearl and
            // sidebar sample particular pixels of that painting. Smaller
            // reef paintings never need their full source-sheet size.
            if (folder === 'reef' && !['lagoon', 'mangroves', 'passage'].includes(name)) {
                const size = /Shark|manta|eagleRay|dolphin|turtle/.test(name) ? 390 : 288;
                add(group, 'painting-' + name, source, size, 84);
            } else add(group, (folder === 'reef' ? 'painting' : folder) + '-' + name, source);
        }
    }
    for (const file of (await fs.readdir(path.join(images, 'flower/bloom'))).sort()) {
        if (file.endsWith('.png')) add('common', file.slice(0, -4), 'flower/bloom/' + file, 160, 80);
    }
    // Reefs use shells in place of flower heads and the printed garland.
    for (const group of ['common', 'reef']) {
        add(group, 'bee_1', 'bees/bee_1.png', 132, 84);
        add(group, 'flower_bg', 'background/flower_background.png', 900, 68);
    }
    for (const [letter, words] of Object.entries(letters)) {
        for (const word of words) add('words-' + letter, letter + '_' + word, 'items/' + letter + '/' + word + '.png', 260, 73);
    }

    // Bound peak memory when converting the full catalogue on a clean build.
    for (const [name, entries] of packs) {
        const parts = [];
        for (let i = 0; i < entries.length; i += 6) {
            parts.push(...await Promise.all(entries.slice(i, i + 6).map(({ file, size, quality }) =>
                size ? sharp(file).resize(size, size, { fit: 'inside', withoutEnlargement: true }).webp({ quality }).toBuffer()
                    : fs.readFile(file))));
        }
        const index = entries.map(({ key }, i) => [key, parts[i].length]);
        await fs.writeFile(path.join(output, name + '.pack'), Buffer.concat([Buffer.from(JSON.stringify(index) + '\n'), ...parts]));
    }
}
