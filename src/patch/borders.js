// Sow the margins with low herbs and flowering chives. The drifts follow
// the raised boards, leaving gaps for the greenhouse door and picture lawn.
export function border({ width, height, species }, brush) {
    const { pick, leaf, stamp, shoot, head, range } = brush;
    const flowers = [];
    const chives = species === 'chives';
    const base = pick(['grass', 'sage', 'primrose', 'fern']);
    const count = Math.ceil(width / 24);
    const wave = range(-1, 1);
    for (let i = 0; i < count; i++) {
        const u = (i + range(0.23, 0.77)) / count - 0.5;
        const x = u * width;
        const y = Math.sin(9 * u + wave) * height * 0.14;
        const h = height * (1 - 2.7 * u * u);
        const at = range(0.07, 0.29);
        stamp(i % 3 ? base : 'grass', { x, y, at }, h * range(0.63, 1),
            { width: h * range(0.85, 1.42), duration: 0.53 });
        for (let j = -2; j <= 2; j++) {
            const start = { x: x + range(-9, 9), y: y + range(-2, 7), at: at + 0.08 };
            const angle = j * range(0.2, 0.62);
            if (chives) {
                leaf('sword', start, h * range(0.65, 1.2), angle * 0.47);
            } else if (species === 'nasturtium') {
                const tip = shoot(start, { x, y: y - 8 },
                    { x: x + 19 * angle, y: y - h * range(0.16, 0.61) }, 1.35, 0.18)(1);
                stamp('round-leaf', tip, h * range(0.35, 0.63), { angle, anchorY: 0.55, folded: true });
            } else {
                leaf('lance', start, h * range(0.35, 0.82), angle);
            }
            if (range(0, 1) < (chives ? 0.76 : 0.58)) continue;
            const length = h * (chives ? range(1.1, 1.8) : range(0.55, 1.12));
            const tip = shoot(start, { x: start.x, y: y - length * 0.7 },
                { x: x + angle * 17, y: y - length }, 1.23, 0.26)(1);
            if (chives) head('allium', tip, height <= 21 ? range(11, 16) : range(14, 25));
            else if (species === 'nasturtium') {
                stamp('bloom-geranium-petal-1', tip, range(9, 14), { angle, anchorY: 0.7 });
                for (let k = 0; k < 5; k++) {
                    stamp('bloom-coreopsis-petal-1', tip, range(7, 12),
                        { angle: angle + k * Math.PI * 0.4, width: 9 });
                }
                stamp('bloom-daisy-centre', tip, 6, { anchorY: 0.5 });
            } else head('daisy', tip, range(6, 14), angle);
            flowers.push({ ...tip, open: tip.at + 0.17, close: 2 });
        }
    }
    return { flowers, paint: (ctx, t) => brush.paint(ctx, t) };
}
