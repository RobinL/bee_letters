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
    for (const { key, url } of BLOOM_TEXTURES) loader.image(key, url);
    for (const [path, url] of Object.entries(gardenArt)) {
        const name = path.split('/').at(-1).replace('.webp', '');
        loader.image('garden-' + name, url);
    }
}
