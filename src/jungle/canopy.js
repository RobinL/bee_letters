import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';

function rosette(brush, root, size, angle) {
    const { range, pick, stamp } = brush;
    const leaf = pick(['heart', 'monstera', 'banana', 'calathea', 'feather']);
    for (let i = -2; i <= 2; i++) {
        const tilt = angle + i * range(0.3, 0.53);
        stamp(leaf, root, size * range(0.6, 1.05), { angle: tilt, unfold: i * 0.48 });
    }
}

function pendant(brush, from, kind, height) {
    const { stamp, range, shoot } = brush;
    if (kind === 'spray' || kind === 'orchid') {
        const sign = range(-1, 1) < 0 ? -1 : 1;
        const stem = shoot(from, { x: from.x + sign * 13, y: from.y + 6 },
            { x: from.x + sign * 6, y: from.y + height * 0.71 }, 2, 0.15);
        for (let i = 0; i < 4; i++) {
            const at = stem(0.19 + i * 0.26);
            const scale = height * (0.47 - i * 0.065);
            stamp(kind, at, scale, { angle: sign * (i - 1) * 0.37, anchorY: 0.47 });
        }
    } else if (kind) {
        stamp(kind, from, height, { anchorY: 0.04, anchorX: kind === 'cacao' ? 0.65 : 0.37,
            angle: range(-0.24, 0.24), unfold: 0.36, duration: 0.34 });
    }
}

// Span the tops of neighbouring trees with loose festoons. A second vine
// winds around the first, rooted above the canvas at both ends.
export function makeVine({ seed, width, height, fruit }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    const { stamp, range, shoot, pick } = brush;
    const w = width / 2;
    const fall = range(0.62, 1.2) * height;
    const sway = range(-0.3, 0.3) * w;
    const leaf = pick(['heart', 'calathea', 'banana']);
    const loop = shoot({ x: -w, y: -9 }, { x: sway, y: fall }, { x: w, y: -9 }, 5, 0.54, true);
    shoot({ x: -w, y: -12 }, { x: -sway, y: fall * 1.2 }, { x: w, y: -31 }, 2, 0.56);
    for (let i = 0; i <= 9; i++) {
        const base = loop(i / 10);
        const sign = i % 2 ? -1 : 1;
        const length = height * range(0.2, 0.4);
        stamp(leaf, base, length, { angle: Math.PI + sign * range(0.47, 1.36), unfold: sign * 0.62 });
        if (i % 3 === 0) rosette(brush, { x: base.x, y: -3, at: base.at }, height * 0.48, Math.PI + sway / w);
    }
    pendant(brush, loop(range(0.27, 0.73)), fruit, height * 0.6);
    const start = loop(pick([0.16, 0.83]));
    const tip = { x: start.x + sway, y: height * range(0.72, 1.14) };
    const runner = shoot(start, { x: start.x - sway, y: height * 0.6 }, tip, 1.8, 0.29);
    for (let i = 1; i <= 7; i++) {
        stamp('heart', runner(i / 7), height * (0.235 - i * 0.019),
            { angle: Math.PI + (i % 2 ? 0.92 : -0.92), unfold: 0.6 });
    }
    return brush.paint;
}

// Two lianas curl around each other to form a suspended perch. The quadratic
// reaches its lowest point halfway across, exactly below the animal's feet.
function swing(brush, width, side, y, fruit) {
    const { shoot, stamp, range, pick } = brush;
    const perch = width * 0.68 * side;
    const radius = range(119, 162);
    const top = -y - 22;
    const vine = shoot({ x: perch - radius, y: top }, { x: perch, y: 12 - top },
        { x: perch + radius, y: top }, 12, 0.61, true);
    const loop = shoot({ x: perch - radius * 0.75, y: top }, { x: perch + side * 12, y: 39 - top },
        { x: perch + radius * 0.89, y: top }, 5, 0.58);
    const leaf = pick(['heart', 'calathea']);
    for (let i = 1; i <= 31; i++) {
        const t = i / 32;
        const dir = t < 0.5 ? -1 : 1;
        const size = Math.abs(t - 0.5) * 83;
        if (size < 19) continue;
        stamp(leaf, i % 2 ? vine(t) : loop(t), size * range(0.57, 1.1),
            { angle: dir * (i % 3 === 0 ? 0.95 : 2.18), unfold: dir * 0.39 });
    }
    pendant(brush, loop(side === 1 ? 0.24 : 0.76), fruit, 64);
    rosette(brush, vine(side === 1 ? 0.87 : 0.13), 45, side * 1.4);
    return { paint: brush.paint, perch };
}

// A tapered, crooked limb with longitudinal bark ridges. Its height is zero
// at the perch, so the animal's feet follow the growing branch precisely.
export function makeBranch({ seed, width, side, bed, fruit, swing: hanging, y }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    if (hanging) return swing(brush, width, side, y, fruit);
    const { range, stamp, shoot } = brush;
    const long = bed === 'back';
    const radius = long ? range(16, 23) : range(14, 19);
    const rise = range(-17, 38);
    const bend = range(-9, 11);
    const curve = t => rise * (1 - t) ** 2 + bend * Math.sin(t * 7) + 3 * Math.sin(t * 13);
    const knot = long ? 0.68 : 0.6;
    const point = t => ({
        x: side * width * t,
        y: curve(t) - curve(knot) + radius * (1.13 - knot * 0.75),
        at: t * 0.6
    });
    const perch = point(knot);
    const ridges = Array.from({ length: 62 }, () => ({
        t: range(0, 0.98), offset: range(-0.84, 0.84), length: range(0.03, 0.2),
        ink: brush.pick(['#fff7ae66', '#6b3e2a8a', '#52332080', '#acc6539e'])
    }));
    brush.custom((ctx, t) => {
        const progress = Math.min(1, t / 0.6);
        const trace = (start, end, offset, thickness, ink) => {
            const stop = Math.min(progress, end);
            ctx.strokeStyle = ink;
            for (let u = start; u < stop; u += 0.025) {
                const a = point(u);
                const b = point(Math.min(u + 0.027, stop));
                const r = radius * (1.13 - 0.75 * u) * Math.min(1, 0.22 + 5 * (1 - u));
                ctx.beginPath();
                ctx.moveTo(a.x, a.y + r * offset);
                ctx.lineTo(b.x, b.y + r * offset);
                ctx.lineWidth = thickness * r;
                ctx.stroke();
            }
        };
        trace(-0.05, 1, 0, 2, '#543e2e');
        trace(-0.05, 1, -0.08, 1.62, '#926038');
        trace(-0.05, 1, -0.44, 0.83, '#ba8350');
        trace(-0.05, 1, -0.9, 0.23, '#839138');
        for (const r of ridges) trace(r.t, r.t + r.length, r.offset, 0.106, r.ink);
    });
    const fork = point(long ? 0.8 : 0.88);
    const twig = shoot(fork, { x: side * width * 0.95, y: 5 },
        { x: side * (width + (long ? 12 : 0)), y: long ? -31 : -9 }, 6, 0.18, true);
    rosette(brush, twig(1), long ? range(32, 58) : 26, side * 0.58);
    rosette(brush, point(0.98), long ? 37 : 22, side * 2.1);
    if (long && brush.random() < 0.63) {
        const tip = shoot(point(0.88), { x: width * side, y: 59 },
            { x: (width + 30) * side, y: 16 }, 3, 0.17);
        for (let i = 1; i <= 6; i++) {
            stamp('heart', tip(i / 6), range(12, 23), { angle: Math.PI + range(-1.3, 1.3) });
        }
    }
    rosette(brush, point(0.13), long ? 102 : 65, side * 0.53);
    rosette(brush, point(0.29), long ? 58 : 32, Math.PI - side * 0.5);
    if (long) {
        rosette(brush, point(0.4), 66, -side * 0.46);
        const vine = shoot(point(0.09), { x: width * side * 0.3, y: 101 }, point(0.51), 3, 0.3);
        for (let i = 0; i < 11; i++) {
            stamp('heart', vine(i / 10), range(12, 26), { angle: Math.PI + range(-1.48, 1.48) });
        }
    }
    pendant(brush, point(long ? 0.34 : 0.41), fruit, long ? 71 : 54);
    const surface = dx => {
        const t = knot + side * dx / width;
        return point(t).y - radius * (1.13 - 0.75 * t);
    };
    return { paint: brush.paint, perch: perch.x, surface };
}
