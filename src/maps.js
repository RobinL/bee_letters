import Jungle from './jungle/Jungle.js';
import Garden from './garden/Garden.js';

const artwork = import.meta.glob([
    './assets/images/{garden,jungle}/*.webp',
    '!./assets/images/garden/{ground,shed,greenhouse,gate,birdhouse,trunk,bluetit,robin}.webp'
], { eager: true, import: 'default' });

export const maps = [
    {
        id: 'jungle', title: 'Amazon river', Landscape: Jungle, background: 'river',
        preview: ['river', 'toucan', 'log-0', 'monstera', 'heliconia', 'heart', 'orchid']
    },
    {
        id: 'creek', title: 'Forest creek', Landscape: Jungle, background: 'creek',
        preview: ['creek', 'tree-frog', 'pad', 'lily', 'feather']
    },
    {
        id: 'canopy', title: 'Deep canopy', Landscape: Jungle, background: 'canopy',
        preview: ['canopy', 'capuchin', 'moss', 'calathea']
    },
    {
        id: 'garden', title: 'Garden', Landscape: Garden,
        preview: ['cottage', 'fox', 'leaf-sprig', 'bluebell', 'daisy', 'head-daisy', 'head-poppy', 'fern']
    }
];

const paintings = new Set(maps.map(map => map.background).filter(Boolean));
const aquatic = new Set(['angelfish', 'arapaima', 'caiman', 'capybara', 'discus', 'dolphin', 'egret',
    'lily', 'manatee', 'otter', 'pad', 'spoonbill', 'stingray', 'tetra', 'turtle']);

// The rainforest habitats share a single set of decoded illustrations.
export function loadMap(scene, map, preview = false) {
    for (const [path, url] of Object.entries(artwork)) {
        const [folder, file] = path.split('/').slice(-2);
        if (folder !== (map.background ? 'jungle' : map.id)) continue;
        const name = file.slice(0, -5);
        if (preview && !map.preview.includes(name)) continue;
        if (map.background && paintings.has(name) && map.background !== name) continue;
        if (map.background !== 'river' && name.startsWith('log-')) continue;
        if (map.background === 'canopy' && aquatic.has(name)) continue;
        if (map.background === 'creek' && ['stingray', 'arapaima', 'manatee', 'dolphin'].includes(name)) continue;
        const key = folder + '-' + name;
        if (!scene.textures.exists(key)) scene.load.image(key, url);
    }
}

export function selectedMap(scene) {
    return maps.find(map => map.id === scene.registry.get('map')) ?? maps[0];
}
