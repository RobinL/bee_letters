import Jungle from './jungle/Jungle.js';
import Garden from './garden/Garden.js';

const artwork = import.meta.glob([
    './assets/images/{garden,jungle}/*.webp',
    '!./assets/images/garden/{ground,shed,greenhouse,gate,birdhouse,trunk,bluetit,robin}.webp'
], { eager: true, import: 'default' });

export const maps = [
    {
        id: 'jungle', title: 'Amazon jungle', Landscape: Jungle,
        preview: ['river', 'toucan', 'log-0', 'monstera', 'heliconia', 'heart', 'orchid']
    },
    {
        id: 'garden', title: 'Garden', Landscape: Garden,
        preview: ['cottage', 'fox', 'leaf-sprig', 'bluebell', 'daisy', 'head-daisy', 'head-poppy', 'fern']
    }
];

// Reuse the full-size illustrations for the two little habitat previews.
export function loadMap(scene, map, preview = false) {
    for (const [path, url] of Object.entries(artwork)) {
        const [folder, file] = path.split('/').slice(-2);
        if (folder !== map.id) continue;
        const name = file.slice(0, -5);
        if (preview && !map.preview.includes(name)) continue;
        const key = map.id + '-' + name;
        if (!scene.textures.exists(key)) scene.load.image(key, url);
    }
}

export function selectedMap(scene) {
    return maps.find(map => map.id === scene.registry.get('map')) ?? maps[0];
}
