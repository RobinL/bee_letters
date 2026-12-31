import { colourWash } from '../garden/botany.js';

// A wash over the same outline preserves the pencil marks and registration
// as the skin goes from green to blush to its final colour. Keep only the
// stages this round actually needs and share them across fruit on a truss.
const berry = ['#8cbb38', 1, '#f7ffad8b'];
const washes = {
    'young-pattypan': ['#7a8833', 1, '#d7de6455'],
    'young-butternut': ['#628839', 1, '#91b74b66'],
    'young-cherry': berry, 'blush-cherry': ['#ef883c', 0.77, '#ffcc6044'],
    'young-redcurrant': berry, 'blush-redcurrant': ['#fb8674', 0.84, '#ffedad6d'],
    'young-potato': ['#7c5d3c', 1, '#76461d54'],
    'young-red-potato': ['#7c5d3c', 1, '#76461d54'],
    'young-grape': ['#749c36', 1, '#d8f06870'],
    'young-green-grape': ['#689f35', 1, '#5f9b4569'],
    'young-apple': ['#91ba3f', 1, '#bae36142'],
    'young-pear': ['#78a933', 1, '#6b9f3d5b'],
    'young-plum': ['#89b542', 1, '#b9dc5b66'],
    'blush-apple': ['#efad47', 0.76, '#ffdd722a'],
    'blush-pear': ['#a5bb3d', 0.64, '#b3ca4233'],
    'blush-plum': ['#d16090', 0.8, '#f5989a47'],
    'young-strawberry': berry, 'young-raspberry': berry, 'young-blueberry': ['#549363', 1, '#f2ffaf6f'],
    'blush-strawberry': ['#ffcda5', 1, '#fffcef97'],
    'blush-raspberry': ['#fd7588', 0.45, '#ffc6b86b'],
    'blush-blueberry': ['#f185a4', 0.91, '#ff9cad3d'],
    'young-roma-tomato': ['#8ab33d', 1, '#e0f58742'],
    'young-orange-pepper': ['#439438', 1, '#26812844'],
    'young-watermelon': ['#6fa83d', 0.82, '#aacd4d36'],
    'young-cucumber': ['#89af40', 0.86, '#cdf68531'],
    'young-green-courgette': ['#79a43e', 1, '#c7ef7f40'],
    'young-courgette': ['#cedb38', 0.86, '#f1f89e34'],
    'leek-leaf': ['#3e845f', 0.65]
};

export function patchArt(textures) {
    const cache = new Map();
    return function art(key) {
        if (!cache.has(key)) {
            const image = washes[key]
                ? colourWash(art(key === 'leek-leaf' ? 'corn-leaf' : key.slice(6)), ...washes[key])
                : textures.get(key.startsWith('bloom-') ? key : 'patch-' + key).getSourceImage();
            cache.set(key, image);
        }
        return cache.get(key);
    };
}
