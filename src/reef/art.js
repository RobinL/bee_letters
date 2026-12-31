// The source sheets are split into tightly cropped paintings so a shoal
// shares one fish texture and a patch can reuse one branch many times.
export const artKey = name => 'painting-' + name;
export function paintings(scene) {
    const brushes = scene.registry.get('brushes');
    return name => brushes?.get(artKey(name)) ?? scene.textures.get(artKey(name)).getSourceImage();
}
