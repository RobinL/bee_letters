import { colourWash, makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';

const turn = Math.PI * 2;

// Aim at the free space above a patch. A bent stalk grows to the leaf base
// first, then the blade hinges away from the stem as it unrolls.
function blade(brush, key, from, x, y, breadth, stalk) {
    const dx = x - from.x;
    const dy = y - from.y;
    const root = brush.shoot(from, { x: from.x, y: from.y + dy * stalk * 0.75 },
        { x: from.x + dx * stalk, y: from.y + dy * stalk }, 2.3, 0.09 + stalk * 0.45)(1);
    const angle = Math.atan2(dx, -dy);
    const length = Math.hypot(dx, dy) * (1 - stalk);
    brush.stamp(key, root, length, {
        width: breadth, angle, unfold: angle * 0.68, duration: brush.range(0.26, 0.44)
    });
}

// Stagger two ranks of leaves. The outer pair lie low over the bank.
function tuft(brush, key, width, height, pairs, breadth, at = 0) {
    const { range } = brush;
    const size = Math.min(height, width * 0.69);
    const lean = range(-0.17, 0.17);
    for (let i = 0; i <= pairs; i++) {
        const f = i / pairs;
        for (const side of i ? [-1, 1] : [0]) {
            const x = (side * f * 0.44 + lean * (1 - f) + range(-0.04, 0.04)) * width;
            const h = height * (i ? range(0.85, 1.06) - f * (width > height * 2 ? 0.41 : 0.57) : 1);
            const base = { x: x * 0.08, y: -2, at: at + f * 0.19 + range(0, 0.09) };
            const w = size * breadth * (1 - f * 0.39) * range(0.88, 1.08);
            blade(brush, key, base, x, -h, w, range(0.09, 0.29));
        }
    }
}

function fern(brush, w, h) {
    const { shoot, custom, range, pick } = brush;
    tuft(brush, 'feather', w, h * 0.87, pick([3, 4, 5]), 0.42);
    // New fronds are still rolled into fiddleheads.
    for (const side of [-1, 1]) {
        const x = w * range(0.05, 0.26) * side;
        const y = -h * range(0.74, 0.92);
        const end = shoot({ x: 0, y: 0, at: 0.21 }, { x: x * 0.1, y: y * 0.6 }, { x, y }, 2.3, 0.44)(1);
        const radius = Math.min(w, h) * range(0.036, 0.06);
        custom((ctx, t) => {
            if (t <= end.at) return;
            const turns = Math.min(1, (t - end.at) / 0.29) * turn * 1.58;
            ctx.beginPath();
            for (let a = 0; a <= turns; a += 0.18) {
                const r = radius * (1 - a * 0.09);
                ctx.lineTo(x + side * (radius - r * Math.cos(a)), y - r * Math.sin(a));
            }
            ctx.strokeStyle = '#456022';
            ctx.lineWidth = 2.6;
            ctx.stroke();
            ctx.strokeStyle = '#c5cf59';
            ctx.lineWidth = 1.4;
            ctx.stroke();
        });
    }
    tuft(brush, 'feather', w * 0.8, h * 0.49, 2, 0.52, 0.22);
}

function fruit(brush, crown, size, side, ripe) {
    const { range, shoot, custom } = brush;
    const stalk = shoot(crown, { x: crown.x + side * size * 1.4, y: crown.y },
        { x: crown.x + side * size, y: crown.y + size * 1.1 }, 1.8, 0.19);
    const berries = Array.from({ length: 18 }, (_, i) => {
        const p = stalk(0.67 + i * 0.018);
        return { x: p.x + size * range(-0.46, 0.46), y: p.y + i * size * 0.041,
            r: size * range(0.12, 0.22), at: p.at + i * 0.005 };
    });
    custom((ctx, t) => {
        for (const b of berries) {
            if (t <= b.at) continue;
            const r = b.r * Math.min(1, (t - b.at) / 0.14);
            ctx.beginPath();
            ctx.arc(b.x, b.y, r, 0, turn);
            ctx.fillStyle = ripe ? '#ed7624' : '#473461';
            ctx.fill();
            ctx.strokeStyle = ripe ? '#983b1a' : '#261f3f';
            ctx.lineWidth = 0.65;
            ctx.stroke();
            ctx.fillStyle = ripe ? '#ffe089' : '#beb9ea';
            ctx.fillRect(b.x - r * 0.52, b.y - r * 0.63, r * 0.51, r * 0.42);
        }
    });
}

function palm(brush, w, h, fan) {
    const { shoot, range, pick, custom } = brush;
    const size = Math.min(w, h);
    const thickness = size * range(0.057, 0.09);
    const lean = w * range(-0.09, 0.09);
    const trunk = shoot({ x: 0, y: 0 }, { x: -lean * 1.5, y: -h * 0.37 },
        { x: lean, y: -h * range(0.61, 0.72) }, thickness, 0.36, true);
    // Rings of old leaf scars follow the curve of the trunk.
    const nodes = Math.round(h * 1.36 / thickness);
    for (let i = 0; i < nodes; i++) {
        const p = trunk((i + range(0.2, 0.7)) / nodes);
        const r = thickness * range(0.46, 0.58);
        custom((ctx, t) => {
            if (t < p.at) return;
            ctx.beginPath();
            ctx.moveTo(p.x - r, p.y);
            ctx.quadraticCurveTo(p.x - r * 0.3, p.y + r, p.x + r, p.y - r * 0.2);
            ctx.strokeStyle = '#603c2f';
            ctx.lineWidth = 2.2;
            ctx.stroke();
            ctx.strokeStyle = '#e8ab61';
            ctx.lineWidth = 1;
            ctx.stroke();
        });
    }

    const crown = trunk(1);
    const pairs = fan ? pick([2, 3]) : pick([4, 5]);
    for (let i = 0; i <= pairs; i++) {
        for (const side of i ? [-1, 1] : [0]) {
            const f = i / pairs;
            const x = side * w * Math.sin(f * 1.86) * range(0.38, 0.49);
            const y = -h * Math.cos(f * 1.14) * range(0.87, 0.97);
            const width = size * (fan ? range(0.26, 0.35) : range(0.18, 0.24));
            blade(brush, fan ? 'fan' : 'feather', crown, x, y, width, fan ? 0.23 : 0.09);
        }
    }
    if (brush.random() < 0.78) {
        const ripe = brush.random() < 0.5;
        for (const side of [-1, 1]) fruit(brush, crown, size * range(0.075, 0.13), side, ripe);
    }
    tuft(brush, pick(['heart', 'feather']), w * 0.9, h * range(0.27, 0.46), 2, 0.57);
    brush.stamp('moss', { x: w * range(-0.06, 0.06), y: 5, at: 0.14 }, size * range(0.11, 0.19));
}

function spikes(brush, w, h, bromeliad) {
    const { shoot, range, pick, stamp } = brush;
    const count = w > h * 1.3 ? 3 : pick([1, 2, 3]);
    const first = pick([-1, 1]);
    const size = Math.min(w, h);
    const leaves = bromeliad ? 'calathea' : 'banana';
    tuft(brush, leaves, w, h * (bromeliad ? 0.61 : 0.79), 3, bromeliad ? 0.22 : 0.37);
    for (let i = 0; i < count; i++) {
        const side = i === 0 ? 0 : i === 1 ? first : -first;
        const x = w * (side * range(0.25, 0.36) + range(-0.035, 0.035));
        const height = h * (side ? range(0.57, 0.89) : 1);
        const length = Math.min(size * 0.66, height * range(0.43, 0.64));
        const base = { x: x * 0.18, y: 0, at: i * 0.085 };
        const angle = side * 0.19 + range(-0.13, 0.13);
        const tip = { x: x - Math.sin(angle) * length * 0.72, y: length - height };
        const stalk = shoot(base, { x: base.x, y: tip.y * 0.72 }, tip, 2 + size * 0.012, 0.48);
        stamp(bromeliad ? 'bromeliad' : 'heliconia', stalk(1), length, {
            width: Math.min(length * range(0.49, 0.73), w * 0.3), angle, duration: 0.33
        });
    }
    tuft(brush, leaves, w * 0.82, h * 0.34, bromeliad ? 4 : 2, 0.41, 0.28);
}

// Keep the petals of the matching letter and grow a striped corona around
// its centre. Five pollen-tipped stamens reach beyond the inner ring.
function passionflower(brush, tip, size, angle) {
    brush.stamp('echo', tip, size, { angle, anchorY: 0.5 });
    const spin = brush.range(0, turn);
    brush.custom((ctx, t) => {
        if (t <= tip.at + 0.1) return;
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(spin);
        const d = size * Math.min(1, (t - tip.at - 0.1) / 0.18);
        ctx.scale(d, d);
        for (let i = 0; i < 35; i++) {
            ctx.rotate(turn / 35);
            ctx.fillStyle = '#662573';
            ctx.fillRect(-0.014, -0.28, 0.028, 0.23);
            ctx.fillStyle = '#fff6d8';
            ctx.fillRect(-0.014, -0.23, 0.028, 0.08);
        }
        for (let i = 0; i < 5; i++) {
            ctx.rotate(turn / 5);
            ctx.fillStyle = '#d4d152';
            ctx.fillRect(-0.016, -0.13, 0.032, 0.15);
            ctx.fillStyle = '#ffcd33';
            ctx.fillRect(-0.051, -0.155, 0.102, 0.056);
        }
        ctx.restore();
    });
}

function sprays(brush, w, h, passion) {
    const { shoot, stamp, range, pick } = brush;
    const leaf = passion ? 'heart' : pick(['banana', 'calathea']);
    const size = Math.min(w * 0.39, h * range(0.36, 0.52));
    const lean = w * range(-0.11, 0.11);
    const leader = shoot({ x: 0, y: 0 }, { x: -lean, y: -h * 0.61 },
        { x: lean, y: -h + size * 0.51 }, 2.7, 0.52);
    const flowers = [{ tip: leader(1), size }];
    const trailing = !passion && brush.random() < 0.41;
    const count = trailing ? 3 : Math.min(6, Math.ceil(w / size));
    for (let i = 0; i < count; i++) {
        const side = i % 2 ? -1 : 1;
        const base = leader(0.16 + i / count * 0.65);
        const x = side * w * (trailing ? 0.11 : range(0.22, 0.38));
        const y = base.y - h * range(0.14, 0.23);
        const stem = shoot(base, { x: x * 0.97, y: base.y - h * 0.035 }, { x, y }, 1.8, 0.31);
        const length = Math.min(w, h) * range(0.16, 0.26);
        stamp(leaf, stem(0.28), length, { angle: side * 0.7, width: length * 0.68 });
        if (trailing) {
            const width = Math.min(w * 0.41, h * 0.5);
            stamp('spray', stem(1), width * 0.72, { width, anchorX: 0.035, anchorY: 0.74,
                flip: side < 0, angle: side * range(0.14, 0.42) });
        } else {
            const diameter = size * range(0.52, 0.82);
            const tip = stem(1);
            if (flowers.some(p => Math.hypot(tip.x - p.tip.x, tip.y - p.tip.y) < (diameter + p.size) * 0.39)) {
                // Leave a green bud where two open blooms would obscure one another.
                for (const s of [-1, 1]) stamp(leaf, tip, diameter * 0.47,
                    { width: diameter * 0.19, angle: side * 0.37 + s * 0.17 });
            } else {
                flowers.push({ tip, size: diameter });
            }
        }
    }
    tuft(brush, leaf, w, h * 0.42, 3, 0.51);
    for (const { tip, size } of flowers) {
        const angle = range(-0.38, 0.38);
        if (passion) passionflower(brush, tip, size, angle);
        else stamp('orchid', tip, size, { anchorY: 0.52, angle, unfold: angle * 0.8 });
    }
}

// Keep the grain in the paintings while varying the colour of whole sprays.
// The palette and each plant's geometry have independent random streams.
const colours = {
    orchid: ['#913bda', '#f98772', '#e12b65'],
    heliconia: ['#ffa513', '#ed2149'],
    bromeliad: ['#fba413', '#da185c'],
    feather: ['#29905e', '#63961c', '#046b57'],
    banana: ['#06805d', '#5bae2b'],
    calathea: ['#458f3c', '#3b8b74']
};

export function makePlant({ kind, seed, width, height }, art, bloom) {
    const random = gardenRandom(seed);
    const palette = gardenRandom(seed ^ 0x70e45b93);
    const images = new Map([['echo', bloom]]);
    function image(key) {
        if (images.has(key)) return images.get(key);
        const choices = colours[key];
        const shade = choices?.[Math.floor(palette() * (choices.length + 1))];
        const source = art(key);
        const painted = shade ? colourWash(source, shade, 0.53) : source;
        images.set(key, painted);
        return painted;
    }
    const brush = makeBrush(random, image, 0);
    const { pick } = brush;
    if (kind === 'palm' || kind === 'fanPalm') palm(brush, width, height, kind === 'fanPalm');
    if (kind === 'heliconia' || kind === 'bromeliad') spikes(brush, width, height, kind === 'bromeliad');
    if (kind === 'orchids' || kind === 'passionflower') sprays(brush, width, height, kind === 'passionflower');
    if (kind === 'fern') fern(brush, width, height);
    if (kind === 'broadleaf') {
        tuft(brush, pick(['banana', 'monstera', 'heart']), width, height * 0.97, 2, 0.65);
        tuft(brush, pick(['monstera', 'calathea', 'feather']), width, height * 0.58, 2, 0.61, 0.21);
    }

    return (ctx, t) => {
        if (t <= 0) return;
        const r = width * 0.43 * Math.min(1, t * 3);
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        shade.addColorStop(0, '#44332099');
        shade.addColorStop(1, '#44332000');
        ctx.save();
        ctx.scale(1, 0.09);
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
        brush.paint(ctx, t);
    };
}

// A distant stand of palms advances into the river. Reflect the actual
// silhouette in three broken bands, compressing it towards the waterline.
export function makeSandbar({ seed, width, height }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    const { range, pick, stamp } = brush;
    const lead = range(-0.19, 0.19);
    for (let i = -1; i <= 1; i++) {
        const x = width * (lead + i * 0.23);
        const h = height * (i ? range(0.43, 0.82) : 1);
        const crown = brush.shoot({ x, y: -5 }, { x: x + range(-10, 10), y: -h * 0.55 },
            { x: x + range(-20, 20), y: -h * 0.76 }, h * 0.061, 0.44, true)(1);
        const span = h * range(0.34, 0.47);
        for (let j = -4; j <= 4; j++) {
            const r = Math.cos(j * 0.53);
            blade(brush, 'feather', crown, crown.x + span * Math.sin(j * 0.43),
                crown.y - r * h * 0.29, h * 0.13, 0.12);
        }
    }
    for (let i = -6; i <= 6; i++) {
        const x = i / 15;
        const h = height * (0.47 - Math.abs(x)) * range(0.55, 1.07);
        for (let j = -2; j <= 2; j++) {
            stamp(pick(['heart', 'monstera', 'feather']), { x: width * x, y: -1, at: range(0.03, 0.42) },
                h, { angle: j * 0.56 });
        }
        stamp('moss', { x: width * x, y: range(0, 4), at: 0.06 }, range(7, 18), { width: width * 0.18 });
    }
    return (ctx, t) => {
        ctx.globalAlpha = 0.84;
        brush.paint(ctx, t);
        ctx.save();
        ctx.globalAlpha = 0.16;
        ctx.beginPath();
        for (const y of [5, 10, 16]) ctx.rect(-width, y, width * 2, 3);
        ctx.clip();
        ctx.translate(0, 5);
        ctx.scale(1, -0.27);
        brush.paint(ctx, t);
        ctx.restore();
    };
}
