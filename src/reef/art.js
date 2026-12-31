// The source sheets are split into tightly cropped paintings so a shoal
// shares one fish texture and a patch can reuse one branch many times.
const files = import.meta.glob('../assets/images/reef/*.webp', { eager: true, import: 'default' });
const images = Object.entries(files).map(([path, url]) => [path.split('/').at(-1).slice(0, -5), url]);
const preview = new Set(['lagoon', 'turtle', 'clown', 'staghorn', 'fan', 'table', 'brain', 'sponge', 'ribbons']);

export const artKey = name => 'painting-' + name;
export const paintings = scene => name => scene.textures.get(artKey(name)).getSourceImage();

export function loadReefArt(scene, menu = false) {
    for (const [name, url] of images) {
        if ((!menu || preview.has(name)) && !scene.textures.exists(artKey(name))) {
            scene.load.image(artKey(name), url);
        }
    }
}
