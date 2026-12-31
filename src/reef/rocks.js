import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

// The shelves sit just behind the feet of the colonies. Assemble them
// directly from the watercolour stones, with the long axis along the ledge.
export function paintShelf(ctx, { x, y, width, height, seed, arch }, art) {
    const random = randomStream(seed);
    const range = (lo, hi) => lo + random() * (hi - lo);
    function stone(name, cx, top, w, h, slope = 0) {
        ctx.save();
        ctx.translate(cx, top);
        ctx.rotate(slope);
        if (random() < 0.5) ctx.scale(-1, 1);
        ctx.drawImage(art(name), -w / 2, 0, w, h);
        ctx.restore();
    }

    if (arch) {
        // The feet reach right into the sand. Lean two shoulders towards
        // each other beneath a broad, shallow cap, leaving the water open.
        for (const side of [-1, 1]) {
            const foot = x + side * width * range(0.381, 0.403);
            const rise = range(46, 60);
            const run = 0.36 * width;
            stone('pillar', foot - side * run, y + 23, width * range(0.245, 0.261),
                Math.hypot(run, 94), -side * Math.atan2(run, 94));
            stone('pillar', foot, y + rise, width * range(0.316, 0.342),
                height - rise, -side * range(0.01, 0.065));
            const size = range(64, 89);
            stone('rock', foot + side * 8, y + height - size, 1.9 * size, size);
        }
        stone('boulder', x, y - 24, width * range(0.34, 0.43), height * range(0.215, 0.24));
        // The cap and two shoulders are one continuous, irregular sill.
        for (const side of [-1, 1]) {
            const slope = side * range(0.24, 0.53);
            stone(random() < 0.5 ? 'rock' : 'boulder', x + side * width * 0.268,
                y + 24, width * range(0.24, 0.29), height * 0.205, slope);
            stone('rock', x + side * width * 0.409, y + 99, width * 0.2, 54, slope * 0.22);
        }
        return;
    }

    if (Math.min(x, WIDTH - x) < 24) {
        // The two painted walls end below the highest shelves. Back the
        // overhanging stone with a limestone pillar down to the next ledge.
        const direction = x < WIDTH / 2 ? 1 : -1;
        const reach = width / 2;
        if (y < 425) {
            stone('pillar', x + direction * 14, y + 6, reach * range(1.2, 1.44), height + 30,
                direction * range(-0.14, 0.02));
        }
        if (y < 575) {
            const name = y < 301 || random() < 0.25 ? 'boulder' : 'rock';
            // Turn the flat cut edge into the cliff. Only the weathered
            // face shows above the next ledge.
            const rise = range(76, 109);
            stone(name, x + direction * (reach - 8), y + rise * 0.29, rise, reach + 39,
                direction * range(1.41, 1.66));
        }
        return;
    }

    if (y > 650) {
        // The root of the large coral always has stone under it. Pebbles
        // collect along the low edge, some partly buried under the sand.
        const w = width * range(0.34, 0.49);
        const h = w * range(0.38, 0.53);
        const dx = range(-0.08, 0.08) * width;
        shade(ctx, x, y + 8, w * 0.87, 15);
        stone(random() < 0.66 ? 'rock' : 'boulder', x + dx, y - h * 0.45, w, h, range(-0.11, 0.11));
        for (let i = 0; i < 3; i++) {
            const piece = range(15, 34);
            stone(i === 2 ? 'rock' : 'boulder', x + width * range(-0.32, 0.32), y + range(4, 19),
                piece, piece * range(0.4, 0.68), range(-0.23, 0.21));
        }
        return;
    }

    // Finale rocks are painted in local texture coordinates. Their base
    // must meet the sand even on the tallest, most distant pinnacle.
    const tall = width > 230;
    const h = height * (tall ? range(0.78, 0.93) : range(0.53, 0.71));
    const name = tall ? 'pillar' : random() < 0.53 ? 'boulder' : 'rock';
    shade(ctx, x, y + h - 30, width * 0.56, h * 0.16);
    stone(name, x, y - 23, tall ? h * range(0.83, 0.98) : width * range(0.71, 0.96), h, range(-0.07, 0.07));
    stone('rock', x + width * 0.21, y + 32, width * 0.44, h * 0.33, range(-0.11, 0.15));
}

function shade(ctx, x, y, width, height) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, height);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#6e49396b');
    shadow.addColorStop(1, '#81584600');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// On the pale sand only. Clumps grow along the cracks in the reef edge
// and thin out in the channel. A few empty shells settle by their roots.
export function sand(ctx, { seed, shelves, channel }) {
    const random = randomStream(seed ^ 0x7deedcbb);
    const range = (lo, hi) => lo + random() * (hi - lo);
    const lean = range(-0.23, 0.23);
    for (const { x, y, width } of shelves) {
        if (x < 24 || x > WIDTH - 24) continue;
        const bank = Math.abs(x - channel) > 176;
        const centre = x + (random() < 0.5 ? 1 : -1) * width * 0.22;
        const base = y + range(-12, 4);
        shade(ctx, centre, base, 55, 9);
        const leanHere = lean + 0.18 * Math.sin(x / 80);
        for (let i = 0; i < (bank ? 4 : 1); i++) {
            const cx = centre + range(-39, 39);
            const size = range(19, Math.min(55, base - 618));
            for (let j = 0; j < 6; j++) {
                const offset = leanHere + (j / 5 - 0.5) * 1.43;
                const h = size * range(0.47, 1.1) * Math.cos(offset);
                const tip = cx + h * offset;
                const bend = cx + h * (offset * range(0.13, 0.37) + leanHere);
                const bulge = range(1.8, 4.1);
                ctx.beginPath();
                ctx.moveTo(cx, base);
                ctx.quadraticCurveTo(bend - bulge, base - h * 0.69, tip, base - h);
                ctx.quadraticCurveTo(bend + bulge, base - h * 0.69, cx + 1.9, base);
                ctx.fillStyle = ['#708255bb', '#93a95fb5', '#c3ad68d6'][j % 3];
                ctx.fill();
                ctx.lineWidth = 0.59;
                ctx.strokeStyle = '#6376538c';
                ctx.stroke();
            }
        }
        // Sand ripples trail away from the clump. Paint a dark speck
        // then a short pale stroke just above to catch the light.
        for (let i = 0; i < 33; i++) {
            const px = centre + range(-58, 58), py = base + range(-5, 29);
            const w = range(0.6, 3.1);
            ctx.fillStyle = '#91683e63';
            ctx.fillRect(px, py, w, w * 0.55);
            ctx.fillStyle = '#fff7d8c9';
            ctx.fillRect(px, py - 0.8, w * 0.88, w * 0.3);
        }
        if (random() < 0.59) {
            const shell = x + width * range(-0.3, 0.3);
            const h = range(10, 18);
            shade(ctx, shell, base + 26, h * 1.42, 5);
            ctx.save();
            ctx.translate(shell, base + 26);
            ctx.rotate(range(-0.37, 0.37));
            const rose = random() < 0.5;
            ctx.lineCap = 'round';
            for (let i = -5; i <= 5; i++) {
                const a = i * 0.19;
                const dx = h * Math.sin(a), dy = -0.8 * h * Math.cos(a);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(dx, dy);
                ctx.strokeStyle = rose ? '#bb7866' : '#bd925c';
                ctx.lineWidth = h * 0.28;
                ctx.stroke();
                ctx.strokeStyle = rose ? '#ffcab1' : '#ffeece';
                ctx.lineWidth = h * 0.19;
                ctx.stroke();
            }
            ctx.restore();
        }
    }
}
