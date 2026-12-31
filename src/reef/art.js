// The source sheets are split into tightly cropped paintings so a shoal
// shares one fish texture and a patch can reuse one branch many times.
export const artKey = name => 'painting-' + name;
export const paintings = scene => name => scene.textures.get(artKey(name)).getSourceImage();
