import { BLOOM_TEXTURES } from '../flowerBloom.js';

const gardenArt = import.meta.glob([
    '../assets/images/garden/*.webp',
    '!../assets/images/garden/{ground,shed,greenhouse,gate,birdhouse,trunk,bluetit,robin}.webp'
], {
    eager: true,
    import: 'default'
});

// Shared by the game and the garden tour. The tour needs no item images,
// recordings, fonts or audio permissions.
export function loadGardenArt(loader) {
    // Decode at the original URL, avoiding an XHR blob and a second
    // object URL per sprite. Keep Android's lower default when present.
    loader.imageLoadType = 'HTMLImageElement';
    loader.maxParallelDownloads = Math.min(10, loader.maxParallelDownloads);

    const add = (key, url) => {
        if (!loader.textureManager.exists(key)) loader.image(key, url);
    };
    for (const { key, url } of BLOOM_TEXTURES) add(key, url);
    for (const [path, url] of Object.entries(gardenArt)) {
        const name = path.split('/').at(-1).replace('.webp', '');
        add('garden-' + name, url);
    }
}
