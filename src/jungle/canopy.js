import { bark } from './bark.js';
import { pendants } from './lianas.js';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';

function rosette(brush, root, size, angle) {
    const { range, pick, stamp } = brush;
    const leaf = pick(['monstera', 'banana', 'calathea']);
    for (let i = -2; i <= 2; i++) {
        const tilt = angle + i * range(0.3, 0.53);
        const length = size * range(0.62, 1.05);
        stamp(leaf, root, length, { width: length * range(0.36, 0.59),
            angle: tilt, unfold: i * 0.48, folded: true });
    }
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
    const root = loop(side === 1 ? 0.17 : 0.83);
    rosette(brush, vine(side === 1 ? 0.87 : 0.13), 45, side * 1.4);
    return { ...pendants(brush, [{ root, length: 57, kind: fruit, side }]), perch };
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
    bark(brush, point, u => radius * (1.13 - 0.75 * u) * Math.min(1, 0.09 + 6 * (1 - u)), width);
    const fork = point(long ? 0.8 : 0.88);
    const twig = shoot(fork, { x: side * width * 0.95, y: 5 },
        { x: side * (width + (long ? 12 : 0)), y: long ? -39 : -9 }, 6, 0.18, true);
    rosette(brush, twig(1), long ? range(40, 61) : 26, side * 0.58);
    rosette(brush, point(0.98), long ? 37 : 22, side * 2.1);
    if (long && brush.random() < 0.63) {
        const tip = shoot(point(0.88), { x: width * side, y: 59 },
            { x: (width + 30) * side, y: 16 }, 3, 0.17);
        for (let i = 1; i <= 6; i++) {
            stamp('heart', tip(i / 6), range(12, 23), { angle: Math.PI + range(-1.3, 1.3) });
        }
    }
    rosette(brush, point(0.13), long ? 83 : 55, side * 0.53);
    rosette(brush, point(0.29), long ? 47 : 32, Math.PI - side * 0.5);
    if (long) {
        rosette(brush, point(0.4), 66, -side * 0.46);
        const vine = shoot(point(0.09), { x: width * side * 0.3, y: 78 }, point(0.51), 3, 0.3);
        for (let i = 0; i < 11; i++) {
            stamp('heart', vine(i / 10), range(12, 26), { angle: Math.PI + range(-1.48, 1.48) });
        }
    }
    const drops = [{ root: point(long ? 0.22 : 0.28), kind: fruit, length: long ? 67 : 51, side }];
    if (long) drops.unshift({ root: point(0.13), kind: 'runner', length: range(77, 118), side });
    const surface = dx => {
        const t = knot + side * dx / width;
        return point(t).y - radius * (1.13 - 0.75 * t);
    };
    return { ...pendants(brush, drops), perch: perch.x, surface };
}

// A second storey, high above the perch. Long limbs enter from the tree
// trunks in the painting, disappearing overhead into the hanging vines.
export function makeCrown({ seed, width, height, side }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    const { range, pick, stamp, shoot } = brush;
    const shoulder = range(0.3, 0.75);
    const point = u => ({
        x: width * side * u,
        y: height * ((1 - u) ** 2 - shoulder * u * (1 - u)) + 7 * Math.sin(u * 16) + 15 - 31 * u,
        at: u * 0.54
    });
    bark(brush, point, u => (1 - u) ** 2 * 29 + 13 * (1 - u) + 4, width);
    const foliage = pick(['monstera', 'banana', 'calathea']);
    for (let i = 0; i < 6; i++) {
        const u = (i + range(0.34, 0.9)) / 6;
        const p = point(u);
        const length = (1 - u) * 67 + 56;
        const tip = shoot(p, { x: p.x + side * length * 0.61, y: p.y - 35 },
            { x: p.x + side * length * 0.75, y: -12 }, 4 + (1 - u) * 11, 0.16, true)(1);
        for (let j = -3; j <= 3; j++) {
            const size = length * range(0.44, 0.89);
            stamp(foliage, tip, size, { width: size * range(0.46, 0.8),
                angle: Math.PI + j * range(0.29, 0.47), folded: true, unfold: j * 0.31 });
        }
        if (i % 2) rosette(brush, p, length * 0.57, side * 0.19);
    }
    return brush.paint;
}
