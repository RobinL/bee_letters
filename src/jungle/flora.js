import { colourWash, makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { pinnae, powderPuff, torchGinger } from './flowers.js';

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
        width: breadth, angle, unfold: Math.sin(angle) * 0.44, folded: true, duration: brush.range(0.26, 0.44)
    });
}

// Stagger two ranks of leaves. The outer pair lie low over the bank.
function tuft(brush, key, width, height, pairs, breadth, at = 0, sway = false) {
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
            if (sway) brush.pivot(base, h);
            blade(brush, key, base, x, -h, w, range(0.09, 0.29));
        }
    }
}

function fern(brush, w, h) {
    const { shoot, custom, range, pick, pivot } = brush;
    tuft(brush, 'feather', w, h * 0.64, 3, 0.51, 0.12);
    const lean = range(-0.14, 0.14);
    const fronds = h > 84 ? [-2, 2, -1, 1, 0] : [-2, 2, 0];
    for (const i of fronds) {
        const root = { x: i * 2, y: 0, at: range(0.01, 0.22) };
        const height = h * (1 - i * i * range(0.14, 0.19));
        const x = w * (i * 0.236 + lean * (1 - Math.abs(i) / 2));
        pivot(root, height);
        const duration = range(0.48, 0.57);
        const rachis = pinnae(brush, root, { x: x * 0.28, y: -h * 0.94 }, { x, y: -height },
            Math.min(w * 0.128, h * 0.14), pick([9, 10, 11]), duration);
        // The coil unfurls at the growing end, just ahead of the leaflets.
        const radius = Math.min(w, h) * 0.065;
        custom((ctx, t) => {
            const u = (t - root.at) / duration;
            if (u <= 0 || u >= 1) return;
            const p = rachis(u);
            const q = rachis(u + 0.01);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(Math.atan2(q.x - p.x, p.y - q.y));
            coil(ctx, Math.sign(x), radius * Math.min(1, u * 6) * (1 - u), 1);
            ctx.restore();
        });
    }
    // New fronds are still rolled into fiddleheads.
    for (const side of pick([[-1], [1], [-1, 1]])) {
        const x = w * range(0.05, 0.26) * side;
        const y = -h * range(0.74, 0.92);
        const root = { x: 0, y: 0, at: 0.21 };
        pivot(root, -y);
        const end = shoot(root, { x: x * 0.1, y: y * 0.6 }, { x, y }, 2.3, 0.44)(1);
        const radius = Math.min(w, h) * range(0.036, 0.06);
        custom((ctx, t) => {
            if (t <= end.at) return;
            ctx.save();
            ctx.translate(x, y);
            coil(ctx, side, radius, Math.min(1, (t - end.at) / 0.29));
            ctx.restore();
        });
    }
}

function coil(ctx, side, radius, progress) {
    ctx.beginPath();
    for (let a = 0; a <= progress * turn * 1.58; a += 0.18) {
        const r = radius * (1 - a * 0.09);
        ctx.lineTo(side * (radius - r * Math.cos(a)), -r * Math.sin(a));
    }
    ctx.strokeStyle = '#456022';
    ctx.lineWidth = Math.min(2.6, radius * 0.53);
    ctx.stroke();
    ctx.strokeStyle = '#c5cf59';
    ctx.lineWidth *= 0.53;
    ctx.stroke();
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
    tuft(brush, pick(['heart', 'feather']), w * 0.9, h * range(0.27, 0.46), 2, 0.57);
    brush.stamp('moss', { x: w * range(-0.06, 0.06), y: 5, at: 0.14 }, size * range(0.11, 0.19));
    const pairs = fan ? pick([2, 3]) : 3;
    for (let i = 0; i <= pairs; i++) {
        for (const side of i ? [-1, 1] : [0]) {
            const f = i / pairs;
            const x = side * w * Math.sin(f * 1.86) * range(0.39, 0.49);
            const y = -h * Math.cos(f * 1.14) * range(0.87, 0.97);
            const width = size * (fan ? range(0.29, 0.39) : range(0.22, 0.29));
            const joint = { ...crown, at: crown.at + range(0, 0.065) + 0.085 * f };
            brush.pivot(joint, crown.y - y);
            if (fan || i < 2) {
                blade(brush, fan ? 'fan' : 'feather', joint, x, y, width, fan ? 0.13 : 0.04);
            } else {
                const bend = { x: crown.x + x * 0.71, y: Math.min(crown.y, y) - h * range(0.16, 0.23) };
                const rib = shoot(joint, bend, { x, y }, 2, 0.28);
                // Long blades hang beneath the arch. The shorter far rank
                // catches the light above the midrib.
                for (let j = 1; j <= 15; j++) {
                    const u = j / 15;
                    const length = width * (0.21 + 0.48 * Math.sin(u * Math.PI)) * range(0.85, 1.2);
                    const point = rib(u);
                    brush.stamp('banana', point, length * 0.69, { width: width * 0.095,
                        angle: side * (0.76 + u * 1.41), folded: true, duration: 0.13 });
                    brush.stamp('banana', point, length, { width: width * range(0.09, 0.16),
                        angle: side * (2.14 + u * 0.73), unfold: side * 0.41, folded: true, duration: 0.13 });
                }
            }
        }
    }
    if (brush.random() < 0.78) {
        const ripe = brush.random() < 0.5;
        brush.pivot(crown, -size * 0.23);
        for (const side of [-1, 1]) fruit(brush, crown, size * range(0.075, 0.13), side, ripe);
    }
}

function spikes(brush, w, h, bromeliad) {
    const { shoot, range, pick, stamp } = brush;
    const count = w > h * 1.16 ? 3 : pick([1, 2, 3]);
    const first = pick([-1, 1]);
    const size = Math.min(w, h);
    const leaves = bromeliad ? 'calathea' : 'banana';
    tuft(brush, leaves, w, h * (bromeliad ? 0.61 : 0.79), 3, bromeliad ? 0.34 : 0.45);
    tuft(brush, pick(['heart', 'monstera']), w * 0.82, h * 0.41, 3, 0.52, 0.19);
    let nectar;
    for (let i = 0; i < count; i++) {
        const side = i === 0 ? 0 : i === 1 ? first : -first;
        const x = w * (side * range(0.29, 0.355) + range(-0.024, 0.024));
        const height = h * (side ? range(0.67, 0.89) : 1);
        const length = Math.min(size * 0.74, height * range(0.56, 0.71));
        const base = { x: x * 0.18, y: 0, at: i * 0.085 };
        const angle = side * 0.28 + range(-0.13, 0.13);
        const tip = { x: x - Math.sin(angle) * length * 0.72, y: length - height };
        brush.pivot(base, height);
        if (!i) nectar = { x, y: tip.y - Math.cos(angle) * length * 0.72 };
        const stalk = shoot(base, { x: base.x, y: tip.y * 0.72 }, tip, 2 + size * 0.012, 0.48);
        for (const dir of [-1, 1]) {
            stamp(leaves, stalk(0.38), size * range(0.18, 0.32), {
                width: size * 0.12, angle: dir * 0.96, folded: true, unfold: dir * 0.54
            });
        }
        stamp(bromeliad ? 'bromeliad' : 'heliconia', stalk(1), length, {
            width: Math.min(length * (bromeliad ? 0.82 : 0.69), w * (side ? 0.29 : 0.4)),
            angle, duration: 0.33, folded: true
        });
    }
    return nectar;
}

// Smaller companions overlap the feet of the tall stems. In the trees,
// epiphytes grip the bark with dangling aerial roots instead of a mossy bank.
function ground(brush, w, h, epiphyte) {
    const { range, shoot, stamp, pick } = brush;
    const size = Math.min(w, h);
    const leaf = pick(['heart', 'monstera', 'banana']);
    const span = Math.min(w * 0.26, h * 0.33);
    brush.pivot({ x: 0, y: 0 }, span * 0.46);
    if (epiphyte) {
        for (let i = -3; i <= 3; i++) {
            const x = i * span * 0.14;
            shoot({ x, y: -2, at: range(0.02, 0.17) },
                { x: x * 1.75, y: range(8, 15) }, { x: x + range(-7, 7), y: range(11, 26) },
                range(1.1, 2.4), 0.31, true);
        }
    } else {
        for (const side of [-1, 1]) {
            stamp('moss', { x: side * span * 0.52, y: 5, at: 0.04 }, size * range(0.09, 0.17),
                { width: span * 1.54 });
        }
    }
    for (let i = -4; i <= 4; i++) {
        const base = { x: i * span * 0.072, y: 2, at: range(0.06, 0.31) };
        const angle = i * (epiphyte ? 0.58 : 0.37);
        stamp(leaf, base, span * range(0.48, 0.91), {
            width: span * range(0.32, 0.59), angle, folded: true, unfold: angle * 0.29
        });
    }
    if (!epiphyte && brush.random() < 0.41) {
        stamp('spray', { x: span * pick([-0.64, 0.64]), y: 0, at: 0.53 }, span * 0.74);
    }
}

// Keep the petals of the matched letter. The flower's own sepals, petals
// and disc open first. Then the striped filaments spread and the five
// anthers turn outwards, like a tiny second flower within the first.
function passionflower(brush, tip, size, angle) {
    brush.head('echo', tip, size, angle);
    const spin = brush.range(0, turn);
    const count = brush.pick([27, 32, 37]);
    const hue = brush.pick(['#742564', '#5a366e', '#683794']);
    brush.custom((ctx, t) => {
        const p = (t - tip.at) / Math.min(0.44, 1 - tip.at);
        if (p <= 0.47) return;
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(spin);
        const spread = size * Math.sin(Math.min(1, (p - 0.47) / 0.51) * Math.PI / 2);
        ctx.scale(spread, spread);
        ctx.lineWidth = 0.029;
        for (let i = 0; i < count; i++) {
            ctx.rotate(turn / count);
            ctx.strokeStyle = hue;
            ctx.beginPath();
            ctx.moveTo(0, -0.059);
            ctx.quadraticCurveTo(0.024, -0.13, 0, i % 2 ? -0.26 : -0.29);
            ctx.stroke();
            ctx.strokeStyle = '#fff4d6';
            ctx.beginPath();
            ctx.moveTo(0.012, -0.21);
            ctx.lineTo(0.009, -0.165);
            ctx.stroke();
        }
        ctx.fillStyle = '#88a339';
        ctx.beginPath();
        ctx.arc(0, 0, 0.085, 0, turn);
        ctx.fill();
        for (let i = 0; i < 5; i++) {
            ctx.rotate(turn / 5);
            ctx.strokeStyle = '#ddeb76';
            ctx.beginPath();
            ctx.moveTo(0, -0.015);
            ctx.lineTo(0, -0.14);
            ctx.stroke();
            ctx.fillStyle = '#ffd454';
            ctx.beginPath();
            ctx.ellipse(0, -0.13, 0.051, 0.028, -0.26, 0, turn);
            ctx.fill();
        }
        ctx.restore();
    });
}

// A high leader and two lower canes. Orchids form curving trusses, while
// the passionflower sends out tendrils beside each of its solitary blooms.
function sprays(brush, w, h, passion) {
    const { shoot, stamp, range, pick, pivot } = brush;
    const leaf = passion ? 'heart' : pick(['banana', 'calathea']);
    const size = Math.min(w * 0.42, h * range(0.41, 0.54));
    const lean = w * range(-0.11, 0.11);
    const trailing = !passion && brush.random() < 0.38;
    const foliage = Math.min(w, h) * 0.25;
    tuft(brush, leaf, w, h * 0.44, 3, 0.59);
    let nectar;
    for (const side of [0, -1, 1]) {
        const root = { x: side * w * 0.065, y: 0, at: side ? range(0.07, 0.21) : 0 };
        const d = side ? size * range(0.56, 0.72) : size;
        const x = side ? side * w * (trailing ? 0.13 : range(0.27, 0.35)) : lean;
        const height = h * (side ? range(0.56, 0.79) : 1);
        const bend = { x: side ? x * range(-0.13, 0.62) : -lean, y: -height * 0.68 };
        pivot(root, height);
        const cane = shoot(root, bend, { x, y: -height + d * 0.5 }, side ? 2 : 2.8, 0.48);
        for (let i = 0; i < 4; i++) {
            const dir = (side || 1) * (i % 2 ? -1 : 1);
            const length = foliage * range(0.79, 1.14) * (1 - 0.14 * i);
            stamp(leaf, cane(0.19 + i * 0.16), length, {
                angle: dir * range(0.84, 1.47), width: length * 0.72, unfold: dir * 0.64, folded: true
            });
        }
        const tip = cane(1);
        if (!side) nectar = { x, y: tip.y };
        if (passion) {
            const dir = side || (lean > 0 ? -1 : 1);
            const base = cane(range(0.5, 0.76));
            const end = shoot(base, { x: x + w * dir * 0.17, y: base.y + h * 0.06 },
                { x: x + w * dir * 0.125, y: base.y - h * 0.19 }, 1.5, 0.31)(1);
            brush.custom((ctx, t) => {
                if (t <= end.at) return;
                ctx.save();
                ctx.translate(end.x, end.y);
                coil(ctx, -dir, foliage * 0.18, Math.min(1, (t - end.at) / 0.22));
                ctx.restore();
            });
            passionflower(brush, tip, d, range(-0.28, 0.28));
        } else if (side && trailing) {
            const width = Math.min(w * 0.36, h * 0.49);
            stamp('spray', tip, width * 0.78, { width, anchorX: 0.035, anchorY: 0.74,
                flip: side < 0, angle: side * range(0.14, 0.42), folded: true });
        } else {
            const angle = range(-0.36, 0.36);
            if (side) {
                const arc = shoot(tip, { x: x + side * w * 0.16, y: tip.y - h * 0.14 },
                    { x: x + side * w * 0.126, y: tip.y + h * 0.22 }, 1.6, 0.23);
                for (let j = 1; j <= 3; j++) {
                    stamp('orchid', arc(j / 3), d * (1 - j * 0.2), {
                        anchorY: 0.52, angle: side * j * 0.29, unfold: side * 0.61, folded: true
                    });
                }
            }
            stamp('orchid', tip, d, { anchorY: 0.52, angle, unfold: angle * 0.8, folded: true });
        }
    }
    return nectar;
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

export function makePlant({ kind, seed, width, height, bed }, art, bloom, moving) {
    const random = gardenRandom(seed);
    const palette = gardenRandom(seed ^ 0x70e45b93);
    const images = new Map();
    function image(key) {
        if (images.has(key)) return images.get(key);
        const choices = colours[key];
        const shade = choices?.[Math.floor(palette() * (choices.length + 1))];
        const source = art(key);
        const painted = shade ? colourWash(source, shade, 0.53) : source;
        images.set(key, painted);
        return painted;
    }
    const brush = makeBrush(random, image, 0, bloom);
    const { pick } = brush;
    let nectar;
    if (kind === 'palm' || kind === 'fanPalm') palm(brush, width, height, kind === 'fanPalm');
    if (kind === 'heliconia' || kind === 'bromeliad') nectar = spikes(brush, width, height, kind === 'bromeliad');
    if (kind === 'orchids' || kind === 'passionflower') nectar = sprays(brush, width, height, kind === 'passionflower');
    if (kind === 'powderPuff' || kind === 'torchGinger') {
        tuft(brush, pick(['calathea', 'feather', 'heart']), width, height * 0.41, 3, 0.46);
        nectar = kind === 'powderPuff' ? powderPuff(brush, width, height) : torchGinger(brush, width, height);
    }
    if (kind === 'fern') fern(brush, width, height);
    if (kind === 'broadleaf') {
        tuft(brush, pick(['monstera', 'calathea', 'feather']), width, height * 0.58, 2, 0.61, 0.21);
        tuft(brush, pick(['banana', 'monstera', 'heart']), width, height * 0.97, 2, 0.65, 0, true);
    }
    if (bed !== 'near' && kind !== 'palm' && kind !== 'fanPalm') {
        ground(brush, width, height, bed === 'side');
    }

    // The leading cane carries the flower the pollinators can reach. Tiny
    // patches share one layer, so their visitors track the whole plant.
    const stems = moving && height > 72 ? brush.takeStems() : [];
    for (const stem of stems) {
        stem.bend = stem.length < 0 ? -0.05 : Math.min(0.036, 4 / stem.length);
    }
    if (nectar && stems.length) stems[0].nectar = nectar;

    function paint(ctx, t) {
        if (t <= 0) return;
        const r = width * (bed === 'side' ? 0.22 : 0.43) * Math.min(1, t * 3);
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        shade.addColorStop(0, '#44332099');
        shade.addColorStop(1, '#44332000');
        ctx.save();
        ctx.scale(1, 0.09);
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.restore();
        brush.paint(ctx, t);
    }
    return { paint, stems, nectar };
}

// A distant stand of palms advances into the river. Reflect the actual
// silhouette in three broken bands, compressing it towards the waterline.
export function makeSandbar({ seed, width, height }, art) {
    const brush = makeBrush(gardenRandom(seed), art, 0);
    const { range, pick, stamp } = brush;
    const count = pick([2, 3, 4]);
    const tallest = Math.floor(range(0, count));
    const wind = range(-0.15, 0.15);
    for (let i = 0; i < count; i++) {
        const x = width * ((i + range(0.24, 0.76)) / count - 0.5) * 0.72;
        const h = height * (i === tallest ? 1 : range(0.51, 0.82));
        const crown = brush.shoot({ x, y: -5 }, { x: x - h * wind, y: -h * 0.55 },
            { x: x + h * wind, y: -h * 0.74 }, h * 0.057, 0.34, true)(1);
        // A dark fan beneath the feathered edges keeps the crown legible
        // against the distant green hills, even on a small screen.
        for (let j = -3; j <= 3; j++) {
            const angle = j * range(0.54, 0.67) + wind;
            const length = h * (j ? range(0.26, 0.38) : 0.19);
            stamp('fan', crown, length * 0.79, { angle, width: h * 0.132, folded: true });
            stamp('feather', { ...crown, at: 0.48 }, length,
                { angle: angle + 0.05, width: h * 0.19, folded: true, unfold: wind });
        }
    }
    for (let i = -6; i <= 6; i++) {
        const x = i / 15;
        const h = height * (0.43 - Math.abs(x)) * range(0.47, 0.93);
        for (let j = -2; j <= 2; j++) {
            stamp(pick(['heart', 'monstera', 'feather']), { x: width * x, y: -1, at: range(0.03, 0.42) },
                h, { angle: j * 0.56 });
        }
        stamp('moss', { x: width * x, y: range(0, 4), at: 0.06 }, range(7, 18), { width: width * 0.18 });
        if (brush.random() < 0.41) stamp('heliconia', { x: width * x, y: -4, at: 0.56 }, h * 0.81);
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
