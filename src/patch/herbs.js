// Flowering herbs sit among the vegetables along the near board.
// Dill holds up a compound umbel, each spoke ending in its own little
// yellow starburst. The crown is a single landing site for the bee.
function umbel(brush, node, span, flowers) {
    const { range, shoot, custom } = brush;
    const count = Math.floor(range(8, 13));
    for (let i = 0; i < count; i++) {
        const angle = (i + 0.25) * Math.PI * 2 / count;
        const x = node.x + span * Math.cos(angle) * range(0.72, 1.03);
        const y = node.y - span * (0.69 + Math.sin(angle) * 0.32);
        const branch = shoot(node, { x: x * 0.32 + node.x * 0.68, y: y + 5 }, { x, y }, 0.95, 0.096);
        const tip = branch(1);
        const at = tip.at + range(0.01, 0.088);
        const length = range(3.6, 5.7);
        custom((ctx, t) => {
            if (t <= at) return;
            const p = Math.min(1, (t - at) / 0.145);
            ctx.save();
            ctx.translate(tip.x, tip.y);
            ctx.scale(p, p);
            for (let j = -2; j <= 2; j++) {
                const dx = j * length * 0.47, dy = length * (j * j * 0.13 - 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(dx, dy);
                ctx.lineWidth = 0.8;
                ctx.strokeStyle = '#908035';
                ctx.stroke();
                ctx.beginPath();
                ctx.ellipse(dx, dy, 1.75, 1.28, j * 0.22, 0, 2 * Math.PI);
                ctx.fillStyle = j % 2 ? '#ffdb5d' : '#fee676';
                ctx.fill();
                ctx.strokeStyle = '#a9812c9a';
                ctx.stroke();
            }
            ctx.restore();
        });
    }
    flowers.push({ x: node.x, y: node.y - span * 0.7, open: node.at + 0.24, close: 2 });
}

function spike(brush, stem, flowers) {
    const { custom, range } = brush;
    for (let i = 0; i < 5; i++) {
        const point = stem(0.715 + i * 0.071);
        const at = point.at + 0.12 + i * 0.028;
        const size = range(3.6, 4.5) * (1 - i * 0.086);
        custom((ctx, t) => {
            if (t <= at) return;
            const p = Math.min(1, (t - at) / 0.11);
            ctx.save();
            ctx.translate(point.x, point.y);
            ctx.scale(size * p, size * p);
            for (let j = 0; j < 2; j++) {
                ctx.scale(-1, 1);
                ctx.fillStyle = '#879541';
                ctx.beginPath();
                ctx.ellipse(0.55, 0.07, 0.94, 0.46, -0.2, 0, 2 * Math.PI);
                ctx.fill();
                ctx.fillStyle = '#fffbec';
                ctx.strokeStyle = '#936e508f';
                ctx.lineWidth = 0.17;
                ctx.beginPath();
                ctx.ellipse(0.96, -0.29, 0.84, 0.47, -0.3, 0, 2 * Math.PI);
                ctx.ellipse(0.75, -0.72, 0.39, 0.65, 0.48, 0, 2 * Math.PI);
                ctx.fill();
                ctx.stroke();
            }
            ctx.restore();
        });
    }
    flowers.push({ ...stem(0.87), open: stem(0.82).at + 0.285, close: 2 });
}

export function herb({ species, height, width }, brush) {
    const { range, shoot, stamp } = brush;
    const dill = species === 'dill';
    const flowers = [];
    for (let i = 0; i < 3; i++) {
        const x = (i - 1) * width * range(0.18, 0.31);
        const h = height * (i === 1 ? 1 : range(0.67, 0.86));
        const stem = shoot({ x: x * 0.39, y: 0, at: 0.058 + 0.039 * i },
            { x: x * 0.73 + range(-12, 12), y: -0.65 * h },
            { x, y: -h * (dill ? 0.83 : 1) }, dill ? 2 : 2.8, 0.45);
        const count = dill ? 7 : 5;
        for (let j = 0; j < count; j++) {
            const node = stem(0.12 + j * 0.137);
            const sign = j % 2 ? 1 : -1;
            const size = (dill ? 0.42 : 0.285) * height * (1 - j * 0.083);
            if (dill) {
                const angle = sign * range(0.41, 1.13);
                stamp('carrot-leaf', node, size, { angle, unfold: angle, width: size * 0.55, folded: true });
            } else {
                // Opposite pairs with the next set facing across the stem.
                for (const side of [sign, -sign]) {
                    const angle = side * range(0.93, 1.74);
                    const h = size * (sign > 0 ? 0.73 : 1);
                    stamp('pepper-leaf', node, h, { angle, anchorX: 0.43, unfold: angle, width: h * 0.75,
                        duration: 0.22, folded: true });
                }
            }
        }
        if (dill) umbel(brush, stem(1), h * 0.172, flowers);
        else if (i === 1 || range(0, 1) > 0.42) spike(brush, stem, flowers);
    }
    return { flowers, paint: (ctx, t) => brush.paint(ctx, t) };
}
