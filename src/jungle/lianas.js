import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';

const tau = Math.PI * 2;

// Heart leaves hang from the notch between the lobes, whereas the other
// cutouts have the stalk at the bottom. Alternate the twist of the blade.
function leaf(brush, name, p, size, angle) {
    const heart = name === 'heart';
    brush.stamp(name, p, size, {
        width: size * brush.range(0.43, 0.83), angle: heart ? angle : Math.PI + angle,
        anchorY: heart ? 0.22 : 0.98, unfold: angle * 0.68, duration: 0.29, folded: true
    });
}

// A searching tendril ends in a diminishing spiral. Draw progressively
// along the curve so the curl winds up only after the stem reaches it.
function tendril(brush, p, side, h) {
    const r = h * 0.22;
    const centre = brush.shoot(p, { x: p.x + side * r * 2, y: p.y + h * 0.28 },
        { x: p.x + side * r, y: p.y + h * 0.78 }, 1.55, 0.12)(1);
    brush.custom((ctx, t) => {
        if (t <= centre.at) return;
        const n = 46 * Math.min(1, (t - centre.at) / Math.min(0.14, 1 - centre.at));
        ctx.beginPath();
        ctx.moveTo(centre.x, centre.y);
        for (let i = 1; i <= n; i++) {
            const a = i * 0.21;
            const radius = r * (1 - i / 53);
            ctx.lineTo(centre.x + side * (radius * Math.cos(a) - r), centre.y + radius * Math.sin(a));
        }
        ctx.lineWidth = 1.45;
        ctx.strokeStyle = '#60732a';
        ctx.stroke();
    });
}

// The two flowering climbers have very different ways of opening. Queen's
// wreath has broad violet sepals around a tiny dark flower. Flame vine has
// clusters of long orange trumpets with a flared, recurved lip.
function blossom(brush, point, size, angle, trumpet) {
    const turn = brush.range(0, tau);
    const shape = new Path2D(trumpet ?
        'M-.06 0 Q-.09 .65 -.27 .81 Q-.39 1 -.15 .94 Q.03 1.1 .14 .94 Q.4 1 .27 .81 Q.09 .65 .06 0Z' :
        'M0 0 Q-.33 -.27 -.1 -.44 Q.01 -.52 .09 -.47 Q.31 -.35 0 0Z');
    brush.custom((ctx, t) => {
        if (t <= point.at) return;
        const u = Math.min(1, (t - point.at) / Math.min(0.22, 1 - point.at));
        const scale = size * Math.sin(u * Math.PI / 2);
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(angle + (1 - u) * 0.4);
        ctx.scale(scale * (0.23 + 0.77 * u), scale);
        ctx.lineWidth = 0.034;
        if (trumpet) {
            const paint = ctx.createLinearGradient(0, 0, 0, 1);
            paint.addColorStop(0, '#ffd960');
            paint.addColorStop(0.74, '#f65814');
            paint.addColorStop(1, '#ffb820');
            ctx.fillStyle = paint;
            ctx.strokeStyle = '#a93416';
            ctx.fill(shape);
            ctx.stroke(shape);
            ctx.beginPath();
            ctx.moveTo(-0.01, 0.13);
            ctx.quadraticCurveTo(-0.03, 0.69, -0.16, 0.84);
            ctx.strokeStyle = '#fff5ac';
            ctx.stroke();
        } else {
            ctx.rotate(turn);
            for (let k = 0; k < 5; k++) {
                ctx.rotate(tau / 5);
                ctx.fillStyle = k % 2 ? '#cab4fc' : '#ab97ef';
                ctx.strokeStyle = '#6853a2';
                ctx.fill(shape);
                ctx.stroke(shape);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(-0.03, -0.41);
                ctx.strokeStyle = '#f6deff';
                ctx.stroke();
            }
            ctx.fillStyle = '#62288f';
            ctx.beginPath();
            ctx.arc(0, 0, 0.19, 0, tau);
            ctx.fill();
            ctx.fillStyle = '#ffdd80';
            ctx.beginPath();
            ctx.arc(0.03, 0.02, 0.067, 0, tau);
            ctx.fill();
        }
        ctx.restore();
    });
}

function raceme(brush, from, h, kind) {
    const { shoot, range, stamp } = brush;
    const orchid = kind === 'orchid';
    const trumpet = kind === 'flame';
    const lean = range(-0.24, 0.24) * h;
    const curve = shoot(from, { x: from.x + lean * 1.7, y: from.y + h * 0.31 },
        { x: from.x + lean, y: from.y + h * (trumpet ? 0.65 : 0.88) }, 2.4, 0.31);
    const count = orchid ? 4 : Math.max(8, Math.round(h / 8));
    for (let i = 0; i < count; i++) {
        const u = (i + range(0, 0.62)) / count;
        const p = curve(0.12 + u * 0.88);
        const side = i % 2 ? -1 : 1;
        const size = Math.min(95, h) * (orchid ? 0.48 : trumpet ? 0.37 : 0.27) * (1 - u * 0.53) * range(0.83, 1.12);
        const offset = side * size * range(0.19, 0.68) * (1 - u * 0.71);
        const tip = shoot(p, { x: p.x + offset, y: p.y },
            { x: p.x + offset, y: p.y + size * 0.15 }, 1.35, 0.06)(1);
        const angle = -side * (1 - u) * range(0.34, 1.48);
        if (orchid) stamp('orchid', tip, size, { angle, anchorY: 0.46, folded: true });
        else blossom(brush, tip, size, angle, trumpet);
    }
    return curve(trumpet ? 1 : 0.72);
}

function berries(brush, root, h) {
    const { range, shoot } = brush;
    for (let i = -2; i <= 2; i++) {
        const drop = h * (1 - 0.16 * Math.abs(i)) * range(0.86, 1);
        const stalk = shoot(root, { x: root.x + i * h * 0.18, y: root.y + drop * 0.3 },
            { x: root.x + i * h * 0.095, y: root.y + drop }, 1.7, 0.33);
        for (let j = 0; j < 9; j++) {
            const { x, y, at } = stalk(0.24 + j * 0.093);
            const dx = x + (j % 2 ? -1 : 1) * h * 0.035;
            const radius = h * range(0.045, 0.076);
            const shade = brush.pick(['#643767', '#404276', '#642e52']);
            brush.custom((ctx, t) => {
                if (t <= at) return;
                const r = radius * Math.min(1, (t - at) / 0.18);
                ctx.beginPath();
                ctx.arc(dx, y, r, 0, tau);
                const skin = ctx.createRadialGradient(dx - r * 0.32, y - r * 0.37, 0, dx, y, r);
                skin.addColorStop(0, '#b486a8');
                skin.addColorStop(0.41, shade);
                skin.addColorStop(1, '#291940');
                ctx.fillStyle = skin;
                ctx.fill();
                ctx.lineWidth = 0.95;
                ctx.strokeStyle = '#361f3e';
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(dx - 0.32 * r, y - 0.48 * r, 0.14 * r, 0, tau);
                ctx.fillStyle = '#f6d5ffcf';
                ctx.fill();
            });
        }
    }
}

// Paint the pendants last, each about its own hinge. All measurements
// (including nectar perches) stay in the coordinates of the supporting vine.
export function pendants(brush, drops) {
    const nectar = [];
    for (const [i, { root, length, kind, side }] of drops.entries()) {
        brush.pivot(root, -length);
        if (kind === 'runner') {
            const bend = length * brush.range(0.11, 0.34) * side;
            const runner = brush.shoot(root, { x: root.x + bend, y: root.y + length * 0.57 },
                { x: root.x - bend * 0.31, y: root.y + length }, 2.1, 0.28);
            const n = Math.max(4, Math.round(length / 10));
            for (let i = 0; i < n; i++) {
                const u = i / n;
                const angle = (i % 2 ? 1 : -1) * brush.range(0.45, 1.39);
                leaf(brush, 'heart', runner(u), Math.min(41, length * 0.52) * (1 - u * 0.78), angle);
            }
            tendril(brush, runner(0.9), -side, Math.min(30, length * 0.28));
        } else if (kind === 'acai') berries(brush, root, length);
        else if (kind === 'cacao' || kind === 'lobster') {
            brush.stamp(kind, root, length, { anchorY: 0.04, anchorX: kind === 'cacao' ? 0.65 : 0.37,
                angle: brush.range(-0.2, 0.2), unfold: 0.23, duration: 0.46, folded: true });
        } else if (kind === 'spray') {
            brush.stamp('spray', root, length, { width: length, anchorX: 0.02, anchorY: 0.69,
                angle: side * 0.81, flip: side < 0, duration: 0.39 });
        } else {
            nectar[i] = raceme(brush, root, length, kind);
        }
    }
    const stems = brush.takeStems();
    for (const [i, stem] of stems.entries()) {
        stem.bend = -Math.min(0.105, 7.5 / -stem.length);
        if (nectar[i]) stem.nectar = nectar[i];
    }
    return { paint: brush.paint, stems, nectar: stems.find(s => s.nectar)?.nectar };
}

export function makeVine({ seed, width, height, side, form, fruit }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    const { shoot, range, pick } = brush;
    const crown = form === 'crown';
    const bridge = form === 'bridge';
    const garland = form === 'garland';
    const broad = crown || form === 'loop' || garland;
    const half = side * width / 2;
    const sag = height * (bridge ? 0.55 : garland ? 0.48 : range(0.32, 0.49));
    const sway = half * range(-0.39, 0.39);
    const start = { x: -half, y: -9 };
    const end = { x: half, y: -11 };
    const loop = shoot(start, { x: sway, y: sag * 2 + 10 }, end, broad ? 7.4 : 4.5, 0.57, true);
    const twist = shoot(start, { x: -sway, y: sag * range(1.3, 2.7) }, end, 3.1, 0.61);
    const drops = [];
    // Grow fans of large leaves in shadow first. Finer, lighter leaves on
    // the winding stem break up the silhouette against the distant hills.
    const leafSize = Math.min(width * 0.39, height * (crown ? 0.68 : 0.49));
    const foliage = pick(['banana', 'heart', 'monstera']);
    for (const i of garland ? [0, 4] : [0, 1, 2, 3, 4]) {
        const p = loop(i * 0.2 + 0.1);
        const root = { x: p.x, y: -7, at: p.at };
        for (let j = -1; j <= 1; j++) {
            const size = leafSize * range(0.5, 1.24) * (1 - Math.abs(i - 2) * 0.19);
            leaf(brush, foliage, root, size, (j * 0.66 + range(-0.51, 0.51)) * side);
        }
    }
    const leafName = pick(['calathea', 'heart', 'banana']);
    const count = Math.floor(width / (crown ? 16 : 12));
    for (let i = 0; i < count; i++) {
        const u = (i + 0.5) / count;
        const p = i % 3 ? loop(u) : twist(u);
        const dir = (i % 2 ? 1 : -1) * side;
        const size = leafSize * (garland ? range(0.22, 0.6) : range(0.36, 0.79));
        leaf(brush, leafName, p, size, dir * range(0.44, 2.31));
        if (i % 5 === 1) tendril(brush, p, dir, Math.min(41, size * 1.27));
    }
    if (!bridge) {
        const u = range(0.31, 0.57);
        for (const sign of [-1, 1]) {
            const root = loop(u + sign * 0.26);
            drops.push({ root, side: side * sign, kind: 'runner', length: (height - root.y) * range(0.56, 1.07) });
        }
        if (['wreath', 'flame', 'orchid'].includes(fruit) && broad) {
            const root = twist(u + 0.15);
            drops.push({ root, kind: fruit, length: Math.max(34, (height - root.y) * 0.66) });
        }
        const root = loop(u);
        drops.push({ root, kind: fruit, length: Math.max(40, height - root.y) });
    }
    return pendants(brush, drops);
}
