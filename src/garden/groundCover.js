// Fern pinnae open in pairs just behind a coiled growing tip. Each frond
// arches a little further out of the crown than the one before it.
export function fern({ range, shoot, stamp, custom, pivot }, x, h) {
    const lean = range(-0.16, 0.16);
    for (const i of [-2, 2, -1, 1, 0]) {
        const side = Math.sign(i || lean) || 1;
        const dx = (i * 0.31 + lean) * h;
        const length = (1.16 - i * i * 0.135) * h * range(0.89, 1.05);
        const from = { x: x + i * 3, y: 0, at: range(0.04, 0.24) };
        pivot(from, length);
        const stem = shoot(from, { x: x + dx * 0.23, y: -length * 0.9 },
            { x: x + dx, y: -length }, 1.65, 0.58);
        const rows = Math.round(range(9, 14));
        for (let j = 0; j < rows; j++) {
            for (const sign of [-1, 1]) {
                const u = 0.24 + 0.74 * (j + 0.19 * sign) / rows;
                const p = stem(u);
                const q = stem(u + 0.01);
                const tilt = Math.atan2(q.x - p.x, p.y - q.y);
                const width = h * (0.06 + 0.16 * Math.sin(u * Math.PI) ** 0.8) * (1.08 - u * 0.44);
                const angle = tilt + sign * (1.43 - u * 0.69);
                stamp('leaf-lance', { ...p, at: p.at + 0.045 }, width,
                    { angle, unfold: angle - tilt, folded: true, width: width * 0.37, duration: 0.13 });
            }
        }
        custom((ctx, t) => {
            const u = (t - from.at) / 0.58;
            if (u <= 0 || u >= 1) return;
            const p = stem(u);
            const q = stem(u + 0.01);
            const radius = Math.min(1, u * 7) * (1 - u) * h * 0.1;
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.atan2(q.x - p.x, p.y - q.y));
            ctx.beginPath();
            for (let j = 0; j <= 34; j++) {
                const r = radius * (1 - j / 39);
                ctx.lineTo(side * (radius - Math.cos(j * 0.31) * r), -Math.sin(j * 0.31) * r);
            }
            ctx.lineWidth = Math.min(radius, 2.4);
            ctx.strokeStyle = '#536737';
            ctx.stroke();
            ctx.lineWidth *= 0.54;
            ctx.strokeStyle = '#b6c565';
            ctx.stroke();
            ctx.restore();
        });
    }
}

// Place each tuft of a dandelion clock on a golden-angle spiral around a
// sphere. The seeds on the far side open first and show through the rest.
export function dandelion({ range, shoot, leaf, custom, pivot }, x, h) {
    const from = { x, y: 0, at: 0.1 };
    for (let i = -3; i <= 3; i++) leaf('oak', from, h * range(0.49, 0.8), i * 0.38);
    const radius = h * range(0.136, 0.174);
    pivot(from, h);
    const p = shoot(from, { x: x + range(-23, 23), y: -h * 0.52 },
        { x, y: -h }, 1.8, 0.46)(1);
    const tufts = [];
    for (let i = 0; i < 68; i++) {
        const z = i / 34 - 1;
        const r = radius * Math.sqrt(1 - z * z) * range(0.91, 1.08);
        const angle = i * 2.39996;
        tufts.push({ x: Math.cos(angle) * r, y: Math.sin(angle) * r,
            at: p.at + i * 0.0023, size: range(1.5, 2.6) });
    }
    custom((ctx, t) => {
        if (t <= p.at) return;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = '#877246';
        ctx.beginPath();
        ctx.arc(0, 0, radius * Math.min(0.28, (t - p.at) * 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#fff9e8aa';
        ctx.lineWidth = 0.86;
        ctx.fillStyle = '#fffef696';
        for (const tuft of tufts) {
            if (t <= tuft.at) continue;
            const f = Math.sin(Math.min(1, (t - tuft.at) / 0.28) * Math.PI / 2);
            const dx = tuft.x * f, dy = tuft.y * f;
            ctx.beginPath();
            ctx.moveTo(dx * 0.18, dy * 0.18);
            ctx.lineTo(dx, dy);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(dx, dy, tuft.size * f, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });
}
