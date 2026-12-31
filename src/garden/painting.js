// These canvases are only ever painted and displayed. A Phaser CanvasTexture
// also reads every pixel into an ImageData buffer for sampling. A regular
// Texture backed by a canvas needs no duplicate buffer or initial readback.
export function painting(manager, key, width, height, scale = 1) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    const context = canvas.getContext('2d');
    context.scale(scale, scale);
    const texture = manager.addImage(key, canvas);
    return {
        key, context, width, height, texture,
        refresh() { texture.source[0].update(); }
    };
}

export function releasePainting(manager, key) {
    const canvas = manager.get(key).getSourceImage();
    manager.remove(key);
    // Safari can keep a detached canvas's backing store until the next GC.
    canvas.width = canvas.height = 1;
}
