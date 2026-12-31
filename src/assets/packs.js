const urls = import.meta.glob('../generated/packs/*.pack', { eager: true, query: '?url', import: 'default' });
const pending = new Map();

async function decode(bytes) {
    const image = new Image();
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/webp' }));
    try {
        image.src = url;
        await image.decode();
        return image;
    } finally {
        URL.revokeObjectURL(url);
    }
}

export async function readPack(id, signal) {
    const url = urls['../generated/packs/' + id + '.pack'];
    if (!url) throw new Error('Unknown picture pack ' + id);
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error('Missing picture pack ' + id);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const end = bytes.indexOf(10);
    if (end < 0) throw new Error('Missing picture index for ' + id);
    const index = JSON.parse(new TextDecoder().decode(bytes.subarray(0, end)));
    if (index.reduce((size, [, length]) => size + length, end + 1) !== bytes.length) {
        throw new Error('Incomplete picture pack ' + id);
    }
    let start = end + 1;
    return Promise.all(index.map(async ([key, length]) => {
        const slice = bytes.subarray(start, start + length);
        start += length;
        return [key, await decode(slice)];
    }));
}

// Start downloading as soon as a choice is made. Reuse in-flight work
// when Start is tapped, and let go of removed sounds and landscapes.
export function preparePictures({ map, background }, letters) {
    const groups = [map, ...letters.map(sound => 'words-' + sound)];
    if (map !== 'reef') groups.unshift('common');
    if (map === 'jungle') {
        groups.push(background);
        if (background !== 'canopy') groups.push('water');
    }
    for (const [id, entry] of pending) {
        if (groups.includes(id)) continue;
        entry.controller.abort();
        pending.delete(id);
    }
    return Promise.all(groups.map(id => {
        if (!pending.has(id)) {
            const controller = new AbortController();
            const ready = readPack(id, controller.signal).catch(error => {
                if (!controller.signal.aborted) pending.delete(id);
                throw error;
            });
            pending.set(id, { controller, ready });
        }
        return pending.get(id).ready;
    })).then(groups => new Map(groups.flat()));
}

export function installPictures(textures, images, previous = []) {
    for (const key of previous) {
        if (!images.has(key) && textures.exists(key)) textures.remove(key);
    }
    for (const [key, image] of images) {
        if (!textures.exists(key)) textures.addImage(key, image);
    }
}
