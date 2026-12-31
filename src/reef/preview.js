// A fixed diorama in the map picker, made of the same watercolours
// as the live scene. The swimming turtle is typical of a finished reef.
export function paintPreview(ctx, width, height, art) {
    ctx.drawImage(art('lagoon'), 0, 0, width, height);
    const stamp = (name, x, y, w) => {
        const image = art(name);
        ctx.drawImage(image, x, y, w, w * image.height / image.width);
    };
    stamp('fan', -43, 156, 158);
    stamp('staghorn', 39, 220, 165);
    stamp('brain', -13, 264, 142);
    stamp('ribbons', 141, 281, 63);
    stamp('sponge', 576, 183, 171);
    stamp('table', 469, 245, 202);
    stamp('turtle', 158, 47, 284);
    ctx.save();
    ctx.translate(561, 140);
    ctx.scale(-1, 1);
    stamp('clown', 0, 0, 111);
    ctx.restore();
}
