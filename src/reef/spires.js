import { randomStream } from './random.js';
import { coralBrushes } from './polyps.js';

export const spires = new Set(['harp', 'candelabra', 'antler', 'carnation']);

// Each nub is measured along a growing arm. Buds on the side open just
// as the parent tip passes them. Age is distance along that route, so a
// short offshoot can finish growing while a long one is still reaching up.
export function skeleton({ species, seed, width, height }) {
    const random = randomStream(seed);
    const range = (a, b) => a + (b - a) * random();
    const sign = () => random() < 0.5 ? -1 : 1;
    const root = { x: 0, y: 0, at: 0 };
    const arms = [];

    function arm(start, angle, length, radius, tip = false) {
        angle = Math.max(-1.4, Math.min(1.4, angle));
        const dx = length * Math.sin(angle), dy = -length * Math.cos(angle);
        const at = start.at + length;
        const end = { x: start.x + dx, y: start.y + dy, at };
        arms.push({ start, end, radius, tip, side: sign() });
        return end;
    }
    function along(a, b, t) {
        return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), at: a.at + t * (b.at - a.at) };
    }

    // A stony coral forks several times. Side buds turn back towards the
    // light, leaving a thicket of small windows for young fish.
    function antler() {
        const trunk = arm(root, range(-0.2, 0.2), 11, 10);
        function fork(a, angle, length, radius, depth, side) {
            const b = arm(a, angle, length, radius, !depth);
            if (depth === 1 && random() < 0.57) {
                arm(along(a, b, range(0.26, 0.69)), angle * 0.68 - side * range(0.61, 1.05),
                    length * range(0.4, 0.82), radius * 0.68, true);
            }
            if (!depth) return;
            fork(b, angle * 0.58 - side * range(0.11, 0.42),
                length * range(0.72, 0.98), radius * 0.82, depth - 1, -side);
            const bud = along(a, b, range(0.43, 0.96));
            fork(bud, angle * 0.65 + side * range(0.48, 1.17),
                length * range(0.68, 0.99), radius * 0.79, depth - 1, -side);
        }
        for (const i of [-1, 1, 0]) {
            const start = i ? along(root, trunk, range(0.52, 0.99)) : trunk;
            fork(start, i * range(1.14, 1.39) + range(-0.09, 0.09),
                i ? range(19, 25) : range(14, 18), range(6.8, 8.3), i && random() < 0.4 ? 3 : 4, i || sign());
        }
    }

    // Two sea rod habits. The candelabrum sprouts rows of upright fingers
    // from a pair of horizontal arms. The harp opens into narrow bowed
    // whips, all swept in one direction by the current.
    function rods(harp) {
        const trunk = arm(root, range(-0.15, 0.15), 9, harp ? 2.8 : 4.5);
        const lean = range(-0.31, 0.31);
        for (const side of [-1, 1]) {
            const count = Math.floor(harp ? range(5, 8) : range(4, 6));
            let foot = trunk;
            const span = range(0.79, 1.17);
            for (let i = 0; i < count; i++) {
                const u = (i + 0.5) / count;
                const radius = (harp ? 1.34 : 3.39) * range(0.8, 1.27);
                const length = (1 - u * u * 0.39) * span * range(12, 19);
                const fork = random() < 0.72;
                const wave = range(0, 6.28);
                let node = foot;
                for (let j = 0; j < 5; j++) {
                    const sweep = harp ? side * u * (1.21 - 0.2 * j) : (0.41 - j * 0.13) * side;
                    const angle = sweep + lean * j / 3 + Math.sin(j + wave) * 0.18;
                    const next = arm(node, angle, length, radius * (1 - j * 0.08), j === 4);
                    if (fork && j === 2) {
                        const bud = arm(node, angle + side * range(0.52, 0.94), length * 0.56, radius * 0.68);
                        arm(bud, angle, length * range(0.84, 1.53), radius * 0.61, true);
                    }
                    node = next;
                }
                if (i + 1 < count) foot = arm(foot, side * range(1.23 - u * 0.42, 1.45 - u * 0.24), harp ? 2.5 : 12, radius * 1.34);
            }
        }
    }

    // Carnation corals carry small clusters of feather-like polyps at the
    // ends of fleshy stalks. Higher stalks point towards the open water.
    function carnation() {
        let foot = root;
        for (let i = 0; i < 4; i++) {
            foot = arm(foot, range(-0.34, 0.34), range(11, 17), 11 - i * 1.24);
            for (const side of [-1, 1]) {
                const angle = side * (1.14 - i * 0.31 + range(-0.4, 0.35));
                const joint = arm(foot, angle, range(11, 24), range(5, 8));
                const fingers = random() < 0.7 ? 3 : 4;
                for (let j = 0; j < fingers; j++) {
                    const tilt = angle * 0.59 + (j - (fingers - 1) / 2) * 0.67;
                    arm(joint, tilt, range(9, 23), range(3.5, 5), true);
                }
            }
        }
    }
    if (species === 'antler') antler();
    else if (species === 'carnation') carnation();
    else rods(species === 'harp');

    // Fit the actual outer tips rather than guessing the width from the
    // trunk. Leave space for the soft heads and the rounded foot.
    let reach = 0, rise = 0, age = 0;
    for (const { end, radius, tip } of arms) {
        const tuft = species === 'harp' || (tip && species === 'carnation');
        const r = radius * (tuft ? 4.5 : 1.6);
        reach = Math.max(reach, Math.abs(end.x) + r);
        rise = Math.max(rise, -end.y + r);
        age = Math.max(age, end.at);
    }
    const x = width / (2 * reach), y = (height - 5) / rise;
    const sx = Math.min(x, y * 1.56), sy = Math.min(y, x * 1.62);
    for (const a of arms) {
        const dx = sx * (a.end.x - a.start.x), dy = sy * (a.end.y - a.start.y);
        a.x = a.start.x * sx;
        a.y = a.start.y * sy - 4;
        a.angle = Math.atan2(dx, -dy);
        a.length = Math.hypot(dx, dy);
        a.width = a.radius * Math.min(2 * sx, 2 * sy);
        a.feather = species === 'harp' && a.length > a.width * 3;
        // Bound the low corners of the rounded stem and the flower heads
        // independently. Nothing can protrude beneath its texture.
        a.sin = Math.sin(a.angle);
        a.cos = Math.cos(a.angle);
        const sin = Math.abs(a.sin), cos = a.cos;
        a.width = Math.min(a.width, (9 - a.y) / ((a.feather ? 2.1 : 0.665) * sin + 0.44 * cos));
        if (species === 'carnation' && a.tip) {
            a.width = Math.min(a.width, (9 - a.y - dy) / (1.56 * (cos + sin)));
        }
        a.delay = a.start.at / age;
        a.duration = (a.end.at - a.start.at) / age;
    }
    return arms;
}

export function makeSpires(patch) {
    const arms = skeleton(patch);
    const { stem, top, tuft, brush, plates } = coralBrushes(patch);
    const fluffy = patch.species === 'carnation';
    return (ctx, t) => {
        for (const a of arms) {
            const p = Math.min(1, (t - a.delay) / a.duration);
            if (p <= 0) continue;
            const w = Math.sqrt(p) * a.width;
            ctx.save();
            ctx.transform(a.cos * a.side, a.sin * a.side, -a.sin, a.cos, a.x, a.y);
            const h = p * a.length;
            const small = a.length < a.width * 1.64;
            const image = a.feather ? brush : a.tip && !fluffy ? top : small ? plates : stem;
            const span = w * (a.feather ? 4.2 : 1.33);
            ctx.drawImage(image, -span / 2, -h - w * 0.41, span, h + w * 0.85);
            if (fluffy && a.tip && p > 0.6) {
                const d = w * 3.12 * (p - 0.6) / 0.4;
                ctx.drawImage(tuft, -d / 2, -h - d / 2, d, d);
            }
            ctx.restore();
        }
    };
}
