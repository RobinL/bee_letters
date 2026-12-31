// One static atlas per family. The joint overlaps the body a little so a
// tail stroke, paddle or turn of the head won't open a gap at the pivot.
export function makeJoint(textures, guest, path, overlap) {
    const key = 'jungle-pose-' + guest;
    const source = textures.get('jungle-' + guest).getSourceImage();
    const { width, height } = source;
    const atlas = textures.createCanvas(key, width * 2, height);
    const ctx = atlas.context;
    for (const [i, name] of ['body', 'joint'].entries()) {
        atlas.add(name, 0, i * width, 0, width, height);
        ctx.save();
        ctx.translate(i * width, 0);
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        ctx.clip();
        const cut = new Path2D(path);
        if (!i) cut.rect(-30, -30, width + 60, height + 60);
        ctx.fill(cut, 'evenodd');
        ctx.lineWidth = overlap;
        ctx.stroke(cut);
        ctx.globalCompositeOperation = 'source-in';
        ctx.drawImage(source, 0, 0);
        ctx.restore();
    }
    atlas.refresh();
    return key;
}
