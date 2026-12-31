// Paint little islands of clover and grass along the lip of a bed. A curved
// centreline and patches of bare ground soften the seam with the painted lawn.
export function meadow(brush, width, height, centreY = 0) {
    const { range, pick, leaf, head, stamp, shoot } = brush;
    const wave = range(0, 6.28);
    const type = pick(['daisy', 'daisy', 'poppy', 'echo']);
    const leafType = pick(['lance', 'round', 'sword']);
    const count = Math.ceil(width / 27);
    for (let i = 0; i < count; i++) {
        const u = 2 * ((i + range(0.19, 0.81)) / count) - 1;
        const x = u * width * 0.5;
        const y = centreY - u * u * height * 0.31 + Math.sin(u * 6 + wave) * 5;
        const h = height * (1 - u * u * 0.6);
        const at = range(0.05, 0.41);
        stamp(pick(['grass', 'primrose', 'sage', 'fern']), { x, y, at }, h * range(0.58, 0.92),
            { width: h * range(0.75, 1.43), duration: 0.45 });
        for (let j = -2; j <= 2; j++) {
            const base = { x: x + range(-14, 14), y: y + range(1, 12), at: at + 0.13 };
            leaf(leafType, base, h * range(0.27, 0.56), j * range(0.27, 0.57));
            if (range(0, 1) < 0.55) continue;
            const tip = { x: base.x + range(-12, 12), y: base.y - h * range(0.27, 0.77) };
            const stem = shoot(base, { x: base.x, y: tip.y + 3 }, tip, 0.98, 0.23);
            head(type, stem(1), range(6, 12), range(-0.6, 0.6));
        }
    }
}

// The fence line in cottage.webp, including the caps on the four posts.
// Clip the soft, more distant foliage just above that line as it grows.
const fenceTop = [[0, 70], [103, 78], [103, 71], [121, 71], [121, 80],
    [269, 88], [269, 83], [285, 83], [285, 90], [436, 96], [436, 89],
    [452, 89], [452, 96], [594, 99], [594, 91], [610, 91], [610, 99], [757, 99]];

export function grove(brush, { x, y, width, height }) {
    const { range, stamp, pick, custom } = brush;
    const path = new Path2D();
    path.moveTo(-x, -y);
    for (const [px, py] of fenceTop) path.lineTo(px - x, py - y);
    path.lineTo(757 - x, -y);
    path.closePath();
    custom(ctx => {
        ctx.save();
        ctx.clip(path);
        ctx.globalAlpha = 0.64;
    });
    const crown = range(-0.35, 0.35);
    const colour = pick(['lime', 'hawthorn', 'sage']);
    for (let i = -3; i <= 3; i++) {
        const t = i / 3;
        const px = t * width * 0.39;
        const h = height * (1.13 - Math.abs(t - crown) * 0.55) * range(0.78, 1.1);
        stamp(i % 2 ? colour : 'lime', { x: px, y: 15, at: range(0.13, 0.43) },
            h + 10, { width: Math.min(width * 0.29, h * 1.7), duration: 0.52 });
    }
    custom(ctx => ctx.restore());
}
