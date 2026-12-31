const ink = '#392f2c';
const clamp = t => Math.max(0, Math.min(1, t));

function oval(ctx, x, y, rx, ry, colour) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
}

function paintBug(ctx, spider) {
    ctx.lineWidth = 1.25;
    ctx.strokeStyle = ink;
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ctx.stroke(new Path2D(spider
            ? 'M3 -4 Q8 -12 13 -8 M3 -2 Q12 -7 15 -2 M3 1 Q12 -1 14 5 M3 4 Q11 6 10 12'
            : 'M2 -7 Q4 -14 7 -11 M4 -3 L9 -6 11 -4 M5 0 L10 0 11 2 M5 4 L8 7 8 9'));
        ctx.restore();
    }
    oval(ctx, 0, -5, 4.8, 4.6, ink);
    oval(ctx, 0, 2, 7, 8.1, ink);
    oval(ctx, 0, 2, 6, 7.1, spider ? '#554942' : '#da422d');
    if (spider) {
        for (const x of [-1.9, 1.9]) {
            oval(ctx, x, -5.5, 1.45, 1.7, '#fffbe9');
            oval(ctx, x + 0.25, -5.8, 0.8, 1, ink);
        }
    } else {
        ctx.stroke(new Path2D('M0 -5 Q-0.6 4 0 9'));
        for (const x of [-1, 1]) {
            oval(ctx, x * 2.7, -1.7, 1.3, 1.3, ink);
            oval(ctx, x * 4, 2, 1.3, 1.3, ink);
            oval(ctx, x * 2.6, 5.6, 1.2, 1.2, ink);
        }
    }
    oval(ctx, -3.1, 0, 1.3, 2.25, '#fff5d77a');
}

export function makeWeb(random, width, height) {
    const cx = 47 + random() * 11;
    const cy = 47 + random() * 15;
    const spokes = 8 + Math.floor(random() * 3);
    const angle = random() * 0.7;
    const tips = Array.from({ length: spokes }, (_, i) => {
        const a = angle + i * Math.PI * 2 / spokes + random() * 0.18;
        const x = Math.cos(a), y = Math.sin(a);
        const r = (0.84 + random() * 0.15) / Math.max(x / (103 - cx), -x / cx, y / (110 - cy), -y / cy);
        return { x: x * r, y: y * r };
    });
    // Wrap a single thread inwards. Each little arc bows towards the hub.
    const count = spokes * (random() < 0.35 ? 4 : 5);
    const silk = Array.from({ length: count + 1 }, (_, i) => {
        const r = 0.96 - i / count * 0.83 + random() * 0.035;
        const { x, y } = tips[i % spokes];
        return { x: x * r, y: y * r, dew: random() < 0.17 ? 1 + random() : 0 };
    });
    const bugs = [
        [cx, cy, random() - 0.5, 1],
        [109 + random() * 5, 18 + random() * 18, random() * 1.5 - 0.5, 0.95]
    ];
    if (random() < 0.68) bugs.push([114, 69 + random() * 19, -0.7, 0.76]);

    return (ctx, t) => {
        if (t <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, -height, width, height);
        ctx.clip();
        ctx.translate(0, -height);
        ctx.scale(width / 130, height / 110);
        ctx.translate(cx, cy);
        ctx.lineCap = 'round';
        ctx.beginPath();
        tips.forEach(({ x, y }, i) => {
            const reach = clamp(t * 7 - i * 0.1);
            ctx.moveTo(0, 0);
            ctx.lineTo(x * reach, y * reach);
        });
        const spun = count * clamp((t - 0.24) / 0.64);
        ctx.moveTo(silk[0].x, silk[0].y);
        for (let i = 0; i < spun; i++) {
            const a = silk[i], b = silk[i + 1], f = Math.min(1, spun - i);
            const u = (a.x + b.x) * 0.39, v = (a.y + b.y) * 0.39;
            const x = a.x * (1 - f) + u * f, y = a.y * (1 - f) + v * f;
            ctx.quadraticCurveTo(x, y, x * (1 - f) + f * (u * (1 - f) + b.x * f),
                y * (1 - f) + f * (v * (1 - f) + b.y * f));
        }
        ctx.strokeStyle = '#45533951';
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.strokeStyle = '#fffef2eb';
        ctx.lineWidth = 1.05;
        ctx.stroke();
        for (const { x, y, dew } of silk) {
            const r = dew * clamp((t - 0.86) * 8);
            if (!r) continue;
            oval(ctx, x, y + r * 0.7, r, r * 1.2, '#417476a8');
            oval(ctx, x, y + r * 0.4, r, r * 1.2, '#dcffffdb');
            oval(ctx, x - 0.5, y, r * 0.58, r * 0.58, '#ffffff');
        }
        bugs.forEach(([x, y, rotation, size], i) => {
            const s = size * clamp((t - (i ? 0.54 + i * 0.09 : 0.8)) * 5);
            if (!s) return;
            ctx.save();
            ctx.translate(x - cx, y - cy);
            ctx.rotate(rotation);
            ctx.scale(s, s);
            paintBug(ctx, i === 0);
            ctx.restore();
        });
        ctx.restore();
    };
}
