// Follow the same centre line for the bark, grain, moss and all of the
// branch's attachment points. Coordinates are fractions along and across
// the wood so even the finest marks follow its taper around a bend.
export function bark(brush, point, radius, length) {
    const { range, pick } = brush;
    const end = point(1);
    const side = Math.sign(end.x);
    const at = (u, across) => {
        const p = point(u);
        return { x: p.x, y: p.y + radius(u) * across };
    };
    const marks = [];
    function ribbon(start, span, offset, size, colour, rough) {
        const n = Math.max(4, Math.ceil(length * span / 5));
        const edges = [[], []];
        const wave = range(0, 6);
        for (let i = 0; i <= n; i++) {
            const t = i / n;
            const u = Math.min(1, start + span * t);
            const wobble = rough * (Math.sin(t * 8 + wave) + range(-0.32, 0.32));
            const r = size * (rough ? Math.sin(t * Math.PI) * range(0.74, 1.22) : 1);
            edges[0].push(at(u, offset + wobble - r));
            edges[1].push(at(u, offset + wobble + r));
        }
        const path = new Path2D();
        for (const { x, y } of edges[0].concat(edges[1].reverse())) path.lineTo(x, y);
        path.closePath();
        marks.push({ path, colour });
    }

    ribbon(-0.05, 1.05, 0, 1, '#51392d', 0);
    ribbon(-0.05, 1.05, -0.02, 0.89, '#825034', 0);
    ribbon(-0.05, 1.05, -0.21, 0.68, '#ab7144', 0);
    ribbon(-0.05, 1.05, -0.51, 0.29, '#cd9056', 0);
    for (let i = 0; i < length * 0.68; i++) {
        const offset = range(-0.82, 0.84);
        const light = pick(['#ffdb9288', '#efb771ba', '#ffebb981']);
        const shade = pick(['#4f291e70', '#6639259a', '#60312c6e']);
        ribbon(range(-0.08, 1), range(0.025, 0.24), offset, range(0.025, 0.15),
            brush.random() > 0.48 + offset * 0.29 ? light : shade, range(0.022, 0.083));
    }
    // Scattered colonies of lichen, built from tiny overlapping scales.
    for (let i = 0; i < length / 29; i++) {
        const start = range(0, 0.96);
        const level = i % 3 ? range(-0.97, -0.78) : range(-0.67, 0.5);
        for (let j = 0; j < 23; j++) {
            const u = start + range(-0.04, 0.04);
            const p = at(u, level + range(-0.13, 0.13));
            const r = radius(u) * range(0.034, 0.15);
            const path = new Path2D();
            path.ellipse(p.x, p.y, r * 1.33, r, 0, 0, Math.PI * 2);
            const colour = pick(j < 12 ? ['#364931a1', '#4d622a99'] : ['#d3db658e', '#c0cf5088', '#69a541b0']);
            marks.push({ path, colour });
        }
    }
    brush.custom((ctx, t) => {
        if (t === 0) return;
        ctx.save();
        if (t < end.at) {
            // The growing tip is rounded. Older bark stays still as it extends.
            const tip = t / end.at;
            const { x, y } = point(tip);
            const r = radius(tip);
            ctx.beginPath();
            ctx.rect(x, -400, -side * (length + 64), 800);
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2, side === 1);
            ctx.clip();
        }
        for (const { path, colour } of marks) {
            ctx.fillStyle = colour;
            ctx.fill(path);
        }
        ctx.restore();
    });
}
