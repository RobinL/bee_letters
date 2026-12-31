import { randomStream } from './random.js';

// Rounded, eroded contours. Use different points around the upper and
// lower halves so that the projections aren't mirrored at the waterline.
function limestone(ctx, rand, x, y, w, h, warm) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((rand() - 0.5) * 0.43);
    ctx.translate(-x, -y);
    const edge = [];
    for (let i = 0; i < 32; i++) {
        const a = i * Math.PI / 16;
        const radius = 0.87 + 0.23 * rand();
        const point = value => Math.sign(value) * Math.abs(value) ** 0.78 * radius;
        edge.push([x + w * point(Math.cos(a)), y + h * point(Math.sin(a))]);
    }
    ctx.beginPath();
    for (let i = 0; i <= edge.length; i++) {
        const [ax, ay] = edge[i % edge.length];
        const [bx, by] = edge[(i + 1) % edge.length];
        ctx.quadraticCurveTo(ax, ay, (ax + bx) / 2, (ay + by) / 2);
    }
    ctx.closePath();
    const g = ctx.createLinearGradient(x - w * 0.15, y - h, x + w * 0.13, y + h);
    g.addColorStop(0, warm ? '#a39aa7' : '#5ba89e');
    g.addColorStop(0.26, warm ? '#70638b' : '#276988');
    g.addColorStop(0.75, warm ? '#3e386b' : '#193e69');
    g.addColorStop(1, '#10284e');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.clip();

    // Sunlit shelf, green crust, then pits in the vertical face.
    const dot = (u, v, rx, ry, color) => {
        ctx.beginPath();
        ctx.ellipse(u, v, rx, ry, -0.13, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
    };
    dot(x - w * 0.09, y - h * 0.99, w * 1.11, h * 0.46, '#ceffc742');
    for (let i = 0; i < (w > 20 ? 47 : 6); i++) {
        const u = x + w * (rand() * 2 - 1);
        const v = y - h + h * rand() * 0.6;
        const r = w * rand() ** 2 * 0.2;
        dot(u, v, r, r * 0.46, i % 2 ? '#ecffb732' : '#56ffd62e');
    }
    for (let i = 0; i < (w > 20 ? 60 : 8); i++) {
        const u = x + w * (rand() * 2 - 1);
        const v = y + h * (rand() * 2 - 1);
        const r = 0.4 + w * rand() ** 4 * 0.08;
        dot(u, v + r * 0.35, r, r * 0.75, '#a3f9ff35');
        dot(u, v, r, r * 0.75, '#091d4a65');
    }
    ctx.restore();
}

// Span the gap with progressively smaller chunks of limestone. The support
// stacks lean in so that only a narrow crest needs to carry the top corals.
function arch(ctx, rand, x, y, width, height) {
    for (const side of [-1, 1]) {
        const foot = x + side * 0.385 * width;
        limestone(ctx, rand, foot, y + 0.76 * height, width * 0.147, height * 0.48, false);
        for (let i = 0; i < 5; i++) {
            const u = x + side * (0.405 - i * 0.077) * width;
            const v = y + 53 + 111 * (1 - i / 5) ** 2;
            limestone(ctx, rand, u, v, 78, 67 - 5 * i, i % 3 === 1);
            for (let j = 0; j < 5; j++) {
                const r = 8 + rand() * 14;
                limestone(ctx, rand, u + rand() * 63 - 31, v - 56 + 4 * i, r * 1.3, r, rand() < 0.35);
            }
        }
    }
    limestone(ctx, rand, x, y + 43, 67, 47, true);
}

export function paintShelf(ctx, { x, y, width, height, seed, arch: bridge }) {
    const rand = randomStream(seed);
    if (bridge) return arch(ctx, rand, x, y, width, height);
    const w = width / 2;
    // Interlock several stones above an unbroken foundation.
    limestone(ctx, rand, x, y + height * 0.79, w * 0.92, height * 0.75, false);
    for (let i = 0; i < 4; i++) {
        const h = (0.24 + 0.31 * rand()) * height;
        limestone(ctx, rand, x + (i - 1.5) * w * 0.43, y + h + rand() * 20 - 12, w * (0.37 + rand() * 0.26), h, rand() < 0.4);
    }
    for (let i = 0; i < 11; i++) {
        const u = x + w * (rand() * 1.96 - 0.98);
        const v = y + rand() * 18 - 5;
        const r = 3 + rand() * 11;
        limestone(ctx, rand, u, v, r, r * 0.73, rand() < 0.4);
    }
}
