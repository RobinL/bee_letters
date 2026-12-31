import { randomStream } from './random.js';

// In a sea fan the outgrowing branches can fuse. Start with a forked
// holdfast, divide the space available to each tip, and let neighbouring
// twigs bridge the gaps. Everything is in a 200 × 200 drawing.
export function fanSkeleton(seed) {
    const random = randomStream(seed ^ 0xe471);
    const range = (lo, hi) => lo + random() * (hi - lo);
    const a = range(-3, 3), b = range(-3, 3), c = range(-3, 3);
    const bend = range(-0.23, 0.23);
    const flare = range(1.26, 1.63);
    const lobes = Math.floor(range(5, 10));
    const branches = [], tips = [];
    const grid = new Map();
    function point(u, r) {
        const wave = Math.sin(u * lobes + a);
        const end = 0.903 + 0.056 * wave + 0.037 * Math.cos(u * 20 + b)
            + 0.025 * Math.sin(u * 48 + c) - 0.085 * Math.max(0, -wave) ** 9;
        const angle = u * flare * (1.07 - 0.07 * r) + bend * Math.sin(r * 3) +
            0.075 * Math.cos(7 * u + a) * r + 0.048 * Math.sin(r * 17 + b + u * 5);
        const x = 104 * Math.sin(angle) * r * end + range(-1.1, 1.1);
        const y = -10 - 63 * r ** 0.8 - 125 * Math.cos(angle) * r * end + range(-1.4, 1.4);
        return { x, y, r };
    }
    function vein(p, q, w, link = false) {
        const curl = range(-0.29, 0.29);
        const cx = (p.x + q.x) / 2 - (p.y - q.y) * curl;
        const cy = (p.y + q.y) / 2 + (p.x - q.x) * curl;
        branches.push({ p, q, cx, cy, w, link });
    }
    function connect(q) {
        const col = Math.floor(q.x / 10), row = Math.floor(q.y / 10);
        let nearest, dist = 69;
        for (let x = col - 1; x <= col + 1; x++) for (let y = row - 1; y <= row + 1; y++) {
            const cell = grid.get(x + 40 * y);
            if (!cell) continue;
            for (const p of cell) {
                const d = (p.x - q.x) ** 2 + (p.y - q.y) ** 2;
                if (d < 8 || d > dist || Math.abs(p.r - q.r) > 0.035) continue;
                nearest = p;
                dist = d;
            }
        }
        if (nearest && random() < 0.57) vein(nearest, q, range(0.43, 0.98), true);
        const key = col + 40 * row;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(q);
    }
    function shoot(p, lo, hi, u, width) {
        const r = Math.min(1, p.r + range(0.032, 0.069));
        const span = hi - lo;
        const q = point(u, r);
        const w = width + (1 - r) ** 2 * (width > 1.05 ? 1.7 : 0.36);
        vein(p, q, w);
        if (r > 0.16) connect(q);
        if (r === 1) return tips.push(q);
        const room = span * (r + 0.034) * 137;
        if (room > range(3.5, 11.3)) {
            const mid = lo + span * range(0.35, 0.65);
            const left = random() < 0.5;
            const thick = Math.max(0.94, width * range(0.87, 0.98));
            const fine = Math.max(range(0.56, 1.13), width * range(0.45, 0.7));
            shoot(q, lo, mid, lo + (mid - lo) * range(0.37, 0.78), left ? thick : fine);
            shoot(q, mid, hi, mid + (hi - mid) * range(0.24, 0.68), left ? fine : thick);
        } else {
            const next = 0.59 * u + 0.41 * (lo + span * range(0.1, 0.9));
            shoot(q, lo, hi, next, Math.max(0.52, width * range(0.85, 0.98)));
        }
    }
    const root = { x: 0, y: -9, r: 0 };
    shoot(root, -1, 1, range(-0.14, 0.14), 6.4);
    return { branches, tips };
}

const colours = {
    gold: ['#774743', '#ae5444', '#df794c', '#efad58', '#ffe89d', '#fff5c5'],
    rose: ['#663449', '#a34656', '#d35d68', '#f18774', '#ffbea0', '#ffeac8'],
    violet: ['#4c3158', '#744472', '#98508a', '#bb73ae', '#efb0c6', '#fff1cf'],
    lilac: ['#413564', '#5b508f', '#7869bd', '#b18fce', '#e4beef', '#fff5da']
};

function palette({ seed, shade }) {
    if (['plum', 'lilac', 'sky', 'opal'].includes(shade)) return seed % 2 ? colours.violet : colours.lilac;
    return shade === 'honey' ? colours.gold : colours.rose;
}

function wash(relief, width, start, end, shades, data, random) {
    for (let i = start; i < end; i++) {
        const d = relief[i];
        if (!d) continue;
        const slope = d - (relief[i - 1] + relief[i - width]) * 0.5;
        const tone = Math.min(1, d * 0.44) + 1.3 * (1 - i / relief.length) +
            1.52 * slope + (random() - 0.5) * 1.93;
        const ink = shades[Math.min(5, Math.max(0, Math.round(tone)))];
        data[4 * i] = ink >> 16;
        data[4 * i + 1] = (ink >> 8) & 255;
        data[4 * i + 2] = ink & 255;
        data[4 * i + 3] = 255 * Math.min(1, d);
    }
}

// Lay down a relief of the branches with a round brush. The highest
// stroke wins where two branches fuse. A single wash over the result
// leaves no dark seams at the junctions, even on the finest twigs.
function* lace(ctx, patch) {
    const random = randomStream(patch.seed ^ 0x445d);
    const { branches, tips } = fanSkeleton(patch.seed);
    const colour = palette(patch);
    const { width, height } = ctx.canvas;
    const sx = width / 220, sy = height / 210;
    const relief = new Float32Array(width * height);
    yield;

    function dab(x, y, r) {
        x = x * sx + width / 2;
        y = y * sy + height;
        r = r * (sx + sy) * 0.5 + 0.5;
        const left = Math.max(0, Math.ceil(x - r)), right = Math.min(width - 1, x + r);
        const top = Math.max(0, Math.ceil(y - r)), bottom = Math.min(height - 1, y + r);
        for (let j = top; j <= bottom; j++) {
            const dy = (j - y) ** 2;
            let at = j * width + left;
            for (let i = left; i <= right; i++, at++) {
                const dx = i - x;
                const d = r - Math.sqrt(dx * dx + dy);
                if (relief[at] < d) relief[at] = d;
            }
        }
    }
    const polyps = [];
    for (let i = 0; i <= 18; i++) dab(Math.sin(i / 5), -12 + i * 0.7, 4 + 4.8 * (i / 18) ** 6);
    function branch({ p, q, w, cx, cy, link }) {
        const steps = Math.ceil(Math.hypot(p.x - q.x, p.y - q.y) * 2.9 / (1.18 + w));
        for (let i = 0; i <= steps; i++) {
            const t = i / steps, s = 1 - t;
            const x = p.x * s * s + 2 * cx * t * s + q.x * t * t;
            const y = p.y * s * s + 2 * cy * t * s + q.y * t * t;
            const radius = (w + 1.23) * (0.44 + random() * 0.12);
            dab(x, y, radius);
            if (random() < 0.21) dab(x + (2 * random() - 1) * radius, y - radius * 0.93, 0.51);
        }
        if (!link && q.r > 0.45 && random() < 0.074) polyps.push(q);
    }
    for (let i = 0; i < branches.length; i++) {
        if (i && i % 240 === 0) yield;
        branch(branches[i]);
    }
    yield;
    const shades = colour.map(hex => parseInt(hex.slice(1), 16));
    const pixels = ctx.createImageData(width, height);
    const { data } = pixels;
    for (let at = 0; at < relief.length; at += 95000) {
        wash(relief, width, at, Math.min(at + 95000, relief.length), shades, data, random);
        yield;
    }
    ctx.putImageData(pixels, 0, 0);
    // A pale growing tip, and eight tentacles on an open polyp.
    ctx.lineCap = 'round';
    ctx.fillStyle = colour[4];
    for (const q of tips) {
        ctx.beginPath();
        ctx.arc(q.x, q.y, 0.83, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.strokeStyle = colour[5];
    ctx.lineWidth = 0.58;
    ctx.beginPath();
    for (const q of polyps) {
        const size = 1.3 + random() * 1.39, a = random() * Math.PI;
        for (let j = 0; j < 8; j++) {
            const d = a + j * Math.PI / 4;
            const x = Math.cos(d) * size, y = Math.sin(d) * size;
            ctx.moveTo(q.x, q.y);
            ctx.quadraticCurveTo(q.x + 0.6 * x - 0.17 * y, q.y + 0.6 * y + 0.17 * x, q.x + x, q.y + y);
        }
    }
    ctx.stroke();
}

// Keep one close-up master, like the original coral brushes. Prepare the
// separate washes during the pearl's flight. Neither growth nor zoom needs
// to trace a thousand individual veins again.
export function makeSeaFan(patch) {
    const { width, height } = patch;
    const master = document.createElement('canvas');
    const scale = Math.min(3, 540 / Math.max(width, height));
    master.width = Math.ceil(width * scale);
    master.height = Math.ceil(height * scale);
    const pen = master.getContext('2d');
    pen.translate(master.width / 2, master.height);
    pen.scale(master.width / 220, master.height / 210);
    let layers = lace(pen, patch);
    function prepare() {
        if (layers?.next().done) layers = null;
        return !layers;
    }
    function draw(ctx, t) {
        // A saved or still game may go straight to its mature painting.
        while (layers) prepare();
        ctx.save();
        if (t < 1) {
            ctx.scale(0.52 + t * 0.48, 0.6 + t * 0.4);
            const r = t * 1.14;
            ctx.beginPath();
            ctx.ellipse(0, 0, width * r * 0.65, height * r, 0, 0, Math.PI * 2);
            ctx.clip();
        }
        ctx.drawImage(master, -width / 2, -height, width, height);
        ctx.restore();
    }
    draw.prepare = prepare;
    return draw;
}
