import { randomStream } from './random.js';

const turn = 2 * Math.PI;

function wash(gradient, ...colors) {
    colors.forEach((c, i) => gradient.addColorStop(i / (colors.length - 1), c));
    return gradient;
}

function spot(ctx, color, x, y, r, ry = r) {
    ctx.beginPath();
    ctx.ellipse(x, y, r, ry, 0, 0, turn);
    ctx.fillStyle = color;
    ctx.fill();
}

function line(ctx, color, weight) {
    ctx.lineWidth = weight;
    ctx.strokeStyle = color;
    ctx.stroke();
}

// Plan the individual strokes once. Work in a 100 × 100 box with the foot
// at (0, 0), so the planner can give each colony a different silhouette.
export function makeCoral({ species, width, height, seed, colors }) {
    const random = randomStream(seed);
    const range = (a, b) => a + (b - a) * random();
    const strokes = [];
    function unfold(start, duration, paint) {
        strokes.push((ctx, t) => {
            if (t > start) paint(ctx, Math.min(1, (t - start) / duration));
        });
    }
    function grow(x, y, start, duration, paint) {
        unfold(start, duration, (ctx, p) => {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(p, p);
            paint(ctx, p);
            ctx.restore();
        });
    }
    const forms = { staghorn, fan, plate, table, brain, sponge, anemone, finger };
    forms[species]({ range, grow, colors, unfold });
    return (ctx, t) => {
        ctx.save();
        ctx.scale(width / 100, height / 100);
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const stroke of strokes) stroke(ctx, t);
        ctx.restore();
    };
}

// At each joint trace a pair of tapering curves towards the light.
// The two handles can also bend a soft tentacle into the current.
function arm({ grow, range, colors }, [x, y], [tx, ty], r, start, duration, tip = 0, curl = 0) {
    const [dark, mid, light, gleam] = colors;
    const dx = tx - x, dy = ty - y;
    const c1 = curl || dx * range(0.4, 1.1);
    const c2 = dx - curl + range(-1.8, 1.8);
    const end = r * (curl ? 0.66 : 0.77);
    // Offset perpendicular to the tangent so sideways branches don't pinch.
    const left = [], right = [], shine = [], pores = [];
    const tangent = t => Math.atan2(3 * (c1 * (1 - t) ** 2 + 2 * (c2 - c1) * (1 - t) * t
        + (dx - c2) * t * t), -dy);
    const n = curl ? 16 : 9;
    for (let i = 0; i <= n; i++) {
        const t = i / n, u = 1 - t;
        const a = tangent(t);
        const width = r * u + end * t;
        const px = 3 * u * t * (u * c1 + t * c2) + t ** 3 * dx;
        const at = f => [px + Math.cos(a) * width * f, t * dy + Math.sin(a) * width * f];
        left.push(at(-1));
        right.push(at(1));
        shine.push(at(-0.54));
        if (!curl && i && i < n) pores.push([...at(range(-1, 1)), width * range(0.15, 0.42)]);
    }
    right.reverse();
    grow(x, y, start, duration, ctx => {
        const foot = y > -8;
        ctx.beginPath();
        for (const point of left) ctx.lineTo(...point);
        ctx.arc(dx, dy, end, Math.PI + tangent(1), turn + tangent(1));
        for (const point of right) ctx.lineTo(...point);
        ctx.arc(0, 0, r, tangent(0), Math.PI + tangent(0));
        line(ctx, dark + '95', r * 0.29);
        ctx.fillStyle = wash(ctx.createLinearGradient(0, 0, dx, dy),
            foot ? dark : mid, mid, mid, tip ? light : mid);
        ctx.fill();
        ctx.beginPath();
        for (const point of shine) ctx.lineTo(...point);
        line(ctx, light + '87', r * 0.52);
        for (const [a, b, size] of pores) {
            spot(ctx, mid, a, b, size);
            spot(ctx, light, a - 0.16 * size, b - 0.43 * size, size * 0.8);
        }
        if (tip) {
            spot(ctx, light, dx, dy, tip);
            spot(ctx, gleam, dx - 0.25 * tip, dy - 0.32 * tip, 0.65 * tip);
            spot(ctx, '#fffcedb8', dx - 0.41 * tip, dy - 0.54 * tip, 0.3 * tip);
        }
    });
}

function staghorn(brush) {
    const { range } = brush;
    const count = Math.floor(range(13, 25));
    const slope = range(0.005, 0.014);
    const lean = range(-11, 11);
    const tips = Array.from({ length: count }, (_, i) => {
        const x = -47 + 94 * i / (count - 1);
        return [x, -98 + (x - lean) ** 2 * slope + range(0, 15)];
    });
    // Split the crown into uneven groups. Stop competing for space as
    // soon as a branch has only one growing tip left.
    function fork(base, crown, at) {
        const n = crown.length;
        if (n === 1) {
            arm(brush, base, crown[0], range(1.45, 2.15), at, 1 - at, range(1.22, 1.94));
            return;
        }
        const x = (crown[0][0] + crown.at(-1)[0]) * 0.5;
        const y = Math.max(...crown.map(p => p[1]));
        const knot = [x * 0.71 + base[0] * 0.29 + range(-2, 2),
            base[1] + (y - base[1]) * range(0.23, 0.42)];
        const duration = (1 - at) / (1 + Math.log2(n));
        arm(brush, base, knot, 1.53 + Math.sqrt(n) * 0.91, at, duration);
        if (n >= 4) {
            const bud = [knot[0] * 0.88 + range(-4, 4), knot[1] - range(6, 18)];
            arm(brush, knot, bud, range(2.1, 3.3), at + duration, 0.22, 2.18);
        }
        const cut = Math.round(n * range(0.34, 0.66));
        fork(knot, crown.slice(0, cut), at + duration);
        fork(knot, crown.slice(cut), at + duration);
    }
    const foot = [range(-4, 4), -5.5];
    fork(foot, tips, 0);
    // A shorter spray fills the hollow between the two main antlers.
    const middle = [range(-5, 5), -35];
    arm(brush, foot, middle, 4.6, 0.12, 0.3);
    fork(middle, [-10, -3, 4, 11].map(x => [x, range(-83, -64)]), 0.42);
    for (const sign of [-1, 1]) {
        const shoulder = [sign * range(20, 29), range(-29, -19)];
        arm(brush, foot, shoulder, 4.2, 0.1, 0.26);
        for (let i = 0; i < 3; i++) {
            const tip = [sign * (24 + i * 10), range(-57, -44) + i * 5];
            arm(brush, shoulder, tip, range(2.1, 3.2), 0.36, range(0.24, 0.51), 2.35);
        }
    }
}

// A sea fan grows a mesh. Each band inherits the spokes of the last.
// Short cross-links join neighbouring families, leaving small windows.
function fan(brush) {
    const { range, unfold, colors: [dark, mid, light, gleam] } = brush;
    const lean = range(-9, 9);
    const foot = [lean * -0.35, -14];
    const shoulder = range(21, 43);
    const spread = range(3.1, 3.6);
    arm(brush, [0, -2], foot, 2.9, 0, 0.13);
    let previous = [foot];
    const bands = Math.floor(range(13, 17));
    const phase = range(0, turn);
    for (let i = 1; i <= bands; i++) {
        const count = Math.round(3 + 33 * i / bands);
        const ring = [];
        const edges = [];
        const links = [];
        for (let j = 0; j < count; j++) {
            const u = (j + range(-0.33, 0.33)) / (count - 1);
            const a = (u - 0.5) * spread;
            const r = (i + range(-0.44, 0.32)) / bands;
            const x = foot[0] * (1 - r) + r * 47 * Math.sin(a) + r * lean * Math.cos(a) ** 2;
            const y = foot[1] - r * (shoulder + (80 - shoulder) * Math.cos(a) + 4 * Math.sin(6 * a + phase));
            const point = [x, y];
            const parent = previous[Math.round(u * (previous.length - 1))];
            edges.push([parent, point]);
            if (j && range(0, 1) < 0.73) links.push([ring[j - 1], point]);
            ring.push(point);
        }
        previous = ring;
        const at = 0.13 + (i - 1) * 0.8 / bands;
        const weight = 0.96 + (1 - i / bands) ** 3 * 2.14;
        unfold(at, 0.8 / bands, (ctx, p) => {
            // Keep the inner ring still while extending only the outer edge.
            ctx.beginPath();
            for (const [[x, y], [u, v]] of edges) {
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(x + p * (u - x) * 0.81, y + p * (v - y) * 0.32,
                    x + p * (u - x), y + p * (v - y));
            }
            line(ctx, dark, weight + 0.52);
            line(ctx, i > bands * 0.73 ? light : mid, weight);
            if (p < 1) return;
            ctx.beginPath();
            for (const [[x, y], [u, v]] of links) {
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo((x + u) / 2, (y + v) / 2 - 1.2, u, v);
            }
            line(ctx, i > bands * 0.75 ? light : mid, 0.86);
            for (const [x, y] of ring) spot(ctx, i === bands ? gleam : light, x, y, i === bands ? 1.17 : 0.72);
        });
    }
}

function anemone(brush) {
    const { range } = brush;
    const drift = range(-10, 10);
    const tentacles = Math.floor(range(10, 16));
    const fall = range(23, 46);
    for (let row = 0; row < 3; row++) {
        const count = tentacles - row * 2;
        for (let i = 0; i < count; i++) {
            const d = i / (count - 1) * 2 - 1;
            const x = d * (43.7 - 3 * row) + drift * (1 - d * d) + range(-1.4, 1.4);
            const y = (-96 + fall * d ** 2) * (1 - row * 0.22) + range(0, 10);
            const r = Math.min(4.1, range(33, 49) / tentacles);
            arm(brush, [d * 18, -4], [x, y], r, row * 0.16 + range(0, 0.12),
                0.55, r * range(0.99, 1.36), drift + range(-11, 11));
        }
    }
}

// Small flower-like clusters on the blunt ends of the fingers.
function finger(brush) {
    const { grow, range, colors: [dark, mid, light, gleam] } = brush;
    const bulbs = Array.from({ length: 22 }, (_, i) => {
        const row = Math.floor(i / 6);
        const d = (i % 6) / (row === 3 ? 3 : 5) * 2 - 1;
        const x = d * (35 - row * 4) + range(-3, 3);
        const y = -86 + d * d * (22 - row * 4) + row * 18 + range(-2, 4);
        return [x, y, range(8, 11.5), row * 0.11 + range(0, 0.08)];
    });
    for (const [x, y, r, start] of bulbs) {
        arm(brush, [x * 0.49, -10.2], [x, y], r * 0.92, start, 0.35, r * 0.9);
        const knobs = Array.from({ length: 18 }, (_, i) => {
            const angle = i * 2.4;
            const d = Math.sqrt(18 - i) * r * 0.195;
            return [d * Math.cos(angle), d * Math.sin(angle), r * range(0.21, 0.39)];
        });
        grow(x, y, start + 0.35, 0.24, ctx => {
            for (const [u, v, size] of knobs) {
                spot(ctx, dark + '89', u, v, size);
                spot(ctx, v > 3 ? mid : light, u, v - size * 0.25, size * 0.92);
                spot(ctx, v > 3 ? light : gleam, u - size * 0.32, v - size * 0.55, size * 0.41);
            }
        });
    }
}

function sponge({ grow, range, colors: [dark, mid, light, gleam] }) {
    const count = Math.floor(range(4, 7));
    const tallest = Math.floor(range(1, count - 1));
    const spacing = 2 * (49 - 60 / count) / (count - 1);
    for (let i = 0; i < count * 2 - 2; i++) {
        const front = i >= count;
        const position = front ? i - count - (count - 3) / 2 : i - (count - 1) / 2;
        const x = position * spacing * (front ? 1.24 : 1) + range(-1.2, 1.2);
        const h = front ? range(27, 52) : i === tallest ? 93 : range(47, 84);
        const r = range(43, 57) / count;
        const bow = range(-3, 3);
        // Pinch the middle of the tube and fan the rim open.
        const pores = Array.from({ length: Math.round(h * 0.71) }, () =>
            [range(-0.66, 0.66) * r, range(-h + 6, -3), range(0.24, 1.25)]);
        grow(x * 0.55, -2, range(0, 0.18) + (front ? 0.31 : 0), front ? 0.5 : 0.77, ctx => {
            ctx.transform(1, 0, -x * 0.45 / h, 1, 0, 0);
            ctx.beginPath();
            ctx.moveTo(-r, -h);
            ctx.bezierCurveTo(-0.71 * r + bow, -h * 0.7, -r + bow, -h * 0.42, -0.78 * r, 0);
            ctx.quadraticCurveTo(0, 4, 0.7 * r, 0);
            ctx.bezierCurveTo(0.78 * r + bow, -h * 0.47, 0.72 * r + bow, -h * 0.79, r, -h);
            ctx.closePath();
            ctx.fillStyle = wash(ctx.createLinearGradient(-r, 0, r, 0), mid, light, mid, mid, dark);
            ctx.fill();
            ctx.fillStyle = wash(ctx.createLinearGradient(0, -h, 0, 0), light + '66', mid + '00', dark);
            ctx.fill();
            ctx.save();
            ctx.clip();
            for (const [u, v, size] of pores) {
                spot(ctx, gleam + '93', u, v + 0.65, size);
                spot(ctx, dark + 'ad', u, v, size);
            }
            ctx.restore();
            spot(ctx, light, 0, -h, r * 1.06, r * 0.44);
            spot(ctx, gleam, -0.11 * r, -h, r * 0.91, r * 0.39);
            spot(ctx, wash(ctx.createLinearGradient(0, -h - r * 0.3, 0, -h + r * 0.15), mid, dark),
                0, -h, r * 0.78, r * 0.29);
        });
    }
}

// Broad, flat crowns of Acropora. Build the scaffold first, then a
// carpet of tightly packed little upward-pointing branchlets.
function table(brush) {
    const { grow, range, colors: [dark, mid, light, gleam] } = brush;
    const side = range(0, 1) < 0.5 ? 1 : -1;
    const high = [range(-7, 7), -48];
    const foot = [0, -4];
    arm(brush, foot, high, 5.1, 0, 0.32);
    function shelf(base, x, y, r, start) {
        const fork = [x, y + 14];
        arm(brush, base, fork, 3.9, start, 0.17);
        for (let i = -3; i <= 3; i++) {
            arm(brush, fork, [x + i * r * 0.26, y], range(1.5, 2.7), start + 0.17, 0.13);
        }
        const sprouts = [];
        for (let row = -2; row <= 2; row++) {
            const extent = r * (1 - row ** 2 * 0.088);
            for (let u = -extent; u <= extent; u += range(1.7, 3.1)) {
                const scallop = 3.1 * (u / r) ** 2 + Math.sin(u * 0.23);
                sprouts.push([u, row * 2 + range(-1, 1) + scallop, range(2.8, 7.1), range(1.1, 1.65)]);
            }
        }
        grow(x, y, start + 0.3, 0.31, ctx => {
            spot(ctx, dark, 0, 0, r, 5.9);
            for (const [u, v, length, size] of sprouts) {
                ctx.beginPath();
                ctx.moveTo(u, v);
                ctx.lineTo(u * 1.03, v - length);
                line(ctx, v < 1 ? mid : dark, size * 2);
                spot(ctx, light, u * 1.03, v - length, size, size * 1.62);
                spot(ctx, gleam, u * 1.03, v - length - size, size * 0.81);
            }
        });
    }
    const top = range(30, 44);
    const low = range(19, 29);
    const middle = range(21, 31);
    shelf(high, side * (46 - top), -86, top, 0.32);
    shelf(foot, side * (46 - low), range(-39, -30), low, 0.1);
    shelf(foot, side * (middle - 46), range(-65, -52), middle, 0.23);
}

// Cabbage coral forms concentric scrolls. Give each plate a scalloped
// edge with a thinner, sunlit line following every fold.
function plate({ grow, range, colors: [dark, mid, light, gleam] }) {
    const sign = range(0, 1) < 0.5 ? 1 : -1;
    const whorls = range(0, 1) < 0.5
        ? [[0, -67, 35], [sign * 20, -45, 25], [-sign * 16, -33, 29], [sign * 9, -21, 26]]
        : [[sign * 7, -67, 36], [-sign * 17, -41, 28], [sign * 10, -26, 32]];
    for (const [i, [x, y, radius]] of whorls.entries()) {
        const phase = range(0, turn);
        const lobes = Math.floor(range(6, 11));
        const tilt = range(-0.19, 0.19);
        const count = Math.floor(range(3, 5));
        for (let layer = 0; layer < count; layer++) {
            const r = radius * (1 - layer / count);
            const seeds = Array.from({ length: Math.floor(r * 2.6) }, () => {
                const a = range(0, turn);
                const d = range(0.69, 0.92);
                return [d * Math.cos(a), d * Math.sin(a), range(0.01, 0.034)];
            });
            const rim = Array.from({ length: 120 }, (_, j) => {
                const a = j * turn / 120;
                const d = 0.94 + 0.077 * Math.cos(a * lobes + phase + layer)
                    + 0.054 * Math.cos(a * 3 - phase) + 0.034 * Math.sin(a * 17);
                return [Math.cos(a) * d, Math.sin(a) * d];
            });
            grow(0, 0, 0, 0.9 - i * 0.06, (ctx, p) => {
                ctx.translate(x, y - layer * 1.65);
                ctx.rotate(tilt);
                const open = layer ? r * Math.min(1, (p - layer * 0.13) / 0.59) : r;
                if (open <= 0) return;
                ctx.scale(open, open * 0.77);
                ctx.beginPath();
                for (const point of rim) ctx.lineTo(...point);
                ctx.closePath();
                ctx.fillStyle = wash(ctx.createRadialGradient(0, 0.12, 0.18, 0, 0, 1.03),
                    dark, dark, mid, mid, light);
                ctx.fill();
                line(ctx, dark, 0.105);
                line(ctx, light, 0.082);
                line(ctx, gleam, 0.036);
                for (const [u, v, size] of seeds) spot(ctx, gleam + '98', u, v, size);
            });
        }
    }
}

// Two quarter-turns per tile join seamlessly into sinuous channels.
// Warp the grid and wrap it over a dome so the pattern narrows at the rim.
function brain({ grow, range, colors: [dark, mid, light, gleam] }) {
    const size = Math.floor(range(6, 10));
    const cell = 100 / size;
    const phase = range(0, turn);
    function project(x, y) {
        const d = Math.hypot(x, y) / 50;
        const k = 1.18 - Math.min(d, 1) ** 2 * 0.18;
        return [x * k + 1.73 * Math.cos(phase + y * 0.15), y * k + 2.1 * Math.sin(x * 0.19)];
    }
    const arcs = [];
    for (let j = -1; j <= size; j++) {
        for (let i = -1; i <= size; i++) {
            const flip = range(0, 1) < 0.5;
            for (const corner of flip ? [0, 2] : [1, 3]) {
                const x = (i + (corner === 1 || corner === 2 ? 1 : 0)) * cell - 50;
                const y = (j + (corner > 1 ? 1 : 0)) * cell - 50;
                const arc = [];
                for (let k = 0; k <= 8; k++) {
                    const a = (corner + k / 8) * turn / 4;
                    arc.push(project(x + Math.cos(a) * cell / 2, y + Math.sin(a) * cell / 2));
                }
                arcs.push(arc);
            }
        }
    }
    grow(0, 0, 0, 1, (ctx, p) => {
        ctx.translate(0, -50);
        const shade = wash(ctx.createRadialGradient(-15, -23, 5, -11, -15, 63), mid, dark, dark);
        spot(ctx, shade, 0, 0, 50);
        ctx.clip();
        ctx.beginPath();
        for (const arc of arcs) {
            ctx.moveTo(...arc[0]);
            for (let i = 1; i < arc.length; i++) ctx.lineTo(...arc[i]);
        }
        const ridges = wash(ctx.createRadialGradient(-11, -21, 8, -7, -14, 64), light, mid, mid, dark);
        const highlight = wash(ctx.createLinearGradient(-24, -38, 15, 52), gleam, light, mid);
        line(ctx, ridges, cell * 0.71 * p);
        line(ctx, highlight, cell * 0.27 * p);
        for (const arc of arcs) {
            for (let i = 1; i < 8; i += 3) {
                const [x, y] = arc[i];
                spot(ctx, dark + '98', x, y, cell * 0.075 * p);
            }
        }
    });
}
