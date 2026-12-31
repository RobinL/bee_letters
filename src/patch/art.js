const files = import.meta.glob([
    '../assets/images/patch/*.webp',
    '!../assets/images/patch/preview.webp',
    '../assets/images/garden/{grass,sage,primrose,fern,head-daisy,head-allium,leaf-lance,leaf-sword,leaf-round}.webp'
], { eager: true, import: 'default' });

export function loadPatch(scene) {
    for (const [path, url] of Object.entries(files)) {
        const name = path.split('/').at(-1).replace('.webp', '');
        scene.load.image('patch-' + name, url);
    }
}
