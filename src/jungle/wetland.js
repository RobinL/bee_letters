import { makeBrush } from '../garden/botany.js';
import { gardenRandom, GARDEN_HEIGHT } from '../garden/planting.js';
import { seasonFor } from './seasons.js';
import { wetlandArt } from './wetlandArt.js';

const turn = Math.PI * 2;
const drifts = {
    orchids: ['waterHyacinth', 'cottonSedge'],
    fruit: ['waterHyacinth', 'reedmace'],
    mist: ['pickerelweed', 'cottonSedge'],
    sun: ['marshMarigold', 'reedmace']
};

// Replant the existing clearings in drifts along the shore. Choose by
// location, so a short round and a long one grow the same community.
export function wetlandPlan(plan, seed) {
    const random = gardenRandom(Math.imul(seed ^ 0x83e5d401, 0x9e3779b1));
    const pick = list => list[Math.floor(random() * list.length)];
    const echo = plan.answers[0]?.[0];
    const flowers = ['waterHyacinth', 'marshMarigold', 'pickerelweed'];
    const [lead, reeds] = drifts[seasonFor(seed).name];
    const companions = flowers.filter(kind => kind !== lead);
    const [second, third] = random() < 0.5 ? companions : companions.reverse();
    const rush = reeds === 'reedmace' ? 'cottonSedge' : 'reedmace';
    const bank = [second, lead, rush, third, lead, 'maidenhair', reeds, lead, second];
    const rightFirst = random() < 0.5;
    const patches = [...plan.opening, ...plan.answers.flat()].sort((a, b) => rightFirst ? b.x - a.x : a.x - b.x);
    // Give the dragonfly a tall reed in the widest open stretch of bank,
    // even if all the other sedges grow close to visitors.
    const clearings = patches.filter(p => p.kind === 'clearing');
    const room = p => Math.min(...clearings.map(q => Math.abs(q.x - p.x) - q.width * 0.5));
    const perch = patches.filter(p => p.bed === 'near' && p.x > 292 && p.x < 954)
        .sort((a, b) => room(b) - room(a))[0];
    const planting = new Map();
    let index = 0, low = 0;
    for (const p of patches) {
        if (p === echo || p.guest || ['branch', 'vine', 'pool', 'crown'].includes(p.kind)) continue;
        const leading = (p.x > 672) === rightFirst;
        let kind;
        if (p.kind === 'sandbar') kind = 'sandbar';
        else if (p.bed === 'side') kind = p.y < 400 ? 'maidenhair' : leading ? reeds : rush;
        else if (p.bed === 'front') kind = bank[index++ % bank.length];
        else if (p.bed === 'near') {
            if (plan.opening.includes(p)) kind = leading ? lead : 'maidenhair';
            else if (p === perch) kind = reeds;
            else if (p.height < 56) kind = low++ > 0 && random() < 0.34 ? 'maidenhair' : 'pennywort';
            else kind = pick(['pennywort', lead, 'maidenhair', reeds, second]);
        }
        if (kind) planting.set(p, { ...p, wetland: true, kind });
    }
    const replace = p => planting.get(p) ?? p;
    return { ...plan, opening: plan.opening.map(replace), answers: plan.answers.map(row => row.map(replace)) };
}

// A rush leaf is a curved ribbon. Grow both edges along the same midrib,
// bringing them together at the moving tip. The lit fold faces the sky.
function blade(brush, root, x, y, width, duration) {
    const { range, pick } = brush;
    const bend = {
        x: root.x + (x - root.x) * range(-0.11, 0.28),
        y: y * range(0.68, 0.94) - Math.min(Math.abs(x - root.x) * 0.53, -y * 0.61)
    };
    const [base, edge, seam] = pick([
        ['#254e3b', '#689851', '#bdd15d'], ['#156455', '#449167', '#a2c85c'],
        ['#305434', '#91ae43', '#f7da60'], ['#163e38', '#4a8461', '#85b76f']
    ]);
    brush.custom((ctx, t) => {
        if (t <= root.at) return;
        const p = Math.min(1, (t - root.at) / duration);
        const u = 1 - p;
        const bx = root.x * u + bend.x * p, by = root.y * u + bend.y * p;
        const tx = bx * u + p * (bend.x * u + x * p);
        const ty = by * u + p * (bend.y * u + y * p);
        const spread = width * Math.sqrt(p);
        const ink = ctx.createLinearGradient(root.x, root.y, tx, ty);
        ink.addColorStop(0, base);
        ink.addColorStop(0.78, edge);
        ink.addColorStop(1, seam);
        ctx.beginPath();
        ctx.moveTo(root.x - spread * 0.32, root.y);
        ctx.quadraticCurveTo(bx - spread * 0.78, by, tx, ty);
        ctx.quadraticCurveTo(bx + spread * 0.78, by, root.x + spread * 0.32, root.y);
        ctx.fillStyle = ink;
        ctx.fill();
        ctx.lineWidth = 0.75;
        ctx.strokeStyle = base + 'bc';
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(root.x, root.y);
        ctx.quadraticCurveTo(bx + spread * 0.26, by, tx, ty);
        ctx.strokeStyle = seam + 'cc';
        ctx.lineWidth = spread * 0.14;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(root.x - spread * 0.21, root.y);
        ctx.quadraticCurveTo(bx - spread * 0.34, by, tx, ty);
        ctx.strokeStyle = base + '7c';
        ctx.lineWidth = spread * 0.19;
        ctx.stroke();
    });
}

function grass(brush, w, h, count, centre = 0) {
    const { range } = brush;
    const lean = range(-0.15, 0.15);
    for (let i = 0; i < count; i++) {
        const a = (i + range(0.2, 0.8)) / count - 0.5;
        const spread = 1 - Math.abs(a) * 1.2;
        const x = w * (a + lean * spread * spread);
        const height = h * range(0.59, 1) * spread;
        const root = { x: centre + x * range(0.16, 0.58), y: range(-1.7, 2), at: range(0, 0.27) };
        blade(brush, root, centre + x, -height, Math.min(10, w * range(0.029, 0.061)), range(0.31, 0.56));
    }
}

// Pad-like blades on the mud, larger fans above them. Water hyacinth
// carries each leaf on a visibly inflated, buoyant petiole.
function rosette(brush, w, h, kind) {
    const { shoot, range, stamp } = brush;
    const spear = kind === 'pickerelweed';
    const count = kind === 'pennywort' ? 11 : 8;
    for (let i = 0; i < count; i++) {
        const a = i % 2 ? -1 : 1;
        const x = a * w * ((i % 5) * 0.081 + range(0.024, 0.074));
        const d = Math.min(w * range(0.21, 0.34), h * range(0.44, 0.74));
        const y = -h * (i < 5 ? range(0.45, 0.64) : range(0.1, 0.3));
        const root = { x: x * range(0.21, 0.65), y: 0, at: range(0, 0.18) };
        const petiole = shoot(root, { x: root.x, y: y * 0.64 }, { x, y }, 2.4, 0.32);
        if (kind === 'waterHyacinth') {
            const start = petiole(0.08);
            const dx = x - start.x, dy = y - start.y;
            stamp('float', start, Math.hypot(dx, dy) * 0.98, {
                width: d * 0.44, angle: Math.atan2(dx, -dy), folded: true
            });
        }
        const angle = (x / w) * range(1.4, 2.8);
        stamp(spear ? 'arrow' : 'coin', petiole(1), spear ? d * 1.31 : d * 0.84, {
            width: d, anchorY: spear ? 0.66 : 0.75, angle,
            unfold: angle * 0.88, folded: true, duration: range(0.21, 0.41)
        });
    }
}

// A central cane and lower side shoots. Paint their bases first, so that
// separating the final stems onto their own hinges preserves draw order.
function clump(brush, w, h, count, crown) {
    const { range, pick, pivot } = brush;
    const side = pick([-1, 1]);
    const lean = w * range(-0.11, 0.11);
    let leader;
    for (let i = 0; i < count; i++) {
        const sign = i % 2 ? side : -side;
        const spread = Math.ceil(i / 2) / Math.floor(count / 2);
        const height = i ? h * (range(0.72, 0.99) - spread * 0.19) : h;
        const x = i ? sign * w * spread * range(0.24, 0.38) : lean;
        const root = { x: x * range(0.17, 0.52), y: 0, at: range(0, 0.16) };
        pivot(root, height);
        const centre = crown(root, x, height, i);
        if (!i) leader = centre;
    }
    return leader;
}

function reeds(brush, w, h, cotton) {
    const { range, shoot, stamp } = brush;
    grass(brush, w, h * 0.81, brush.pick([17, 19, 23]));
    return clump(brush, w, h, brush.pick(cotton ? [4, 5, 6] : [3, 4, 5]), (root, x, height, i) => {
        const lean = (x - root.x) / height;
        const head = height * (cotton ? 0.17 : range(0.22, 0.32));
        const base = { x, y: -height + head + height * 0.08 };
        const stalk = shoot(root, { x: root.x, y: -height * 0.45 }, base, 2.4, 0.43);
        const tip = stalk(1);
        if (cotton) {
            // The outer stalks bow under the weight of the silky tufts.
            for (const side of [0, -1, 1]) {
                const dx = side * head * 0.78;
                const y = base.y - head * (side ? range(-0.21, 0.33) : 0.82);
                const end = shoot(tip, { x: x + dx * 0.82, y: base.y - head },
                    { x: x + dx, y }, 1.1, 0.17)(1);
                stamp('floss', end, head * (side ? 0.96 : 1.26), {
                    width: head * (side ? 0.77 : 1.06), angle: side * 0.42, anchorY: 0.43, folded: true
                });
            }
            return { x, y: base.y - head * 1.24 };
        } else {
            const angle = Math.atan(lean * 1.54);
            const peak = { x: x + Math.sin(angle) * head, y: base.y - Math.cos(angle) * head };
            const bristle = { x: peak.x + height * 0.07 * Math.sin(angle), y: peak.y - height * 0.07 };
            shoot(tip, peak, bristle, 1.35, 0.31, true);
            stamp('velvet', tip, head, { angle, width: head * 0.31, anchorY: 0.94, folded: true });
            if (i && brush.random() < 0.46) {
                stamp('floss', { ...peak, at: tip.at + 0.17 }, head * 0.47,
                    { width: head * 0.36, angle, anchorY: 0.26 });
            }
            return peak;
        }
    });
}

function spikes(brush, w, h, pickerel) {
    const { range, shoot, stamp } = brush;
    return clump(brush, w, h, w < 128 ? 2 : 3, (root, x, height) => {
        const d = Math.min(w * (pickerel ? 0.14 : 0.24), height * (pickerel ? 0.14 : 0.26));
        const stem = shoot(root, { x: root.x - x * 0.18, y: -height * 0.62 },
            { x, y: -height + d * 0.29 }, Math.max(2.5, d * 0.16), 0.59);
        const count = pickerel ? 17 : 8;
        const phase = range(0, turn);
        let nectar;
        for (let i = 0; i < count; i++) {
            const u = i / (count - 1);
            const joint = stem(0.5 + 0.5 * u);
            const sign = Math.sin(phase + i * 2.4);
            const size = d * (1 - u * u * 0.55) * range(0.88, 1.05);
            const dx = size * sign * (pickerel ? 0.47 : 0.58);
            const centre = shoot(joint, { x: joint.x + dx * 0.85, y: joint.y },
                { x: joint.x + dx, y: joint.y - size * 0.16 }, 1.4, 0.07)(1);
            stamp('floret', centre, size, {
                width: size * (1 - 0.33 * Math.abs(sign)), angle: sign * 0.55,
                anchorY: 0.5, folded: true, unfold: sign * 0.38, duration: 0.26
            });
            if (i === Math.floor(count * 0.44)) nectar = { x: centre.x, y: centre.y };
        }
        return nectar;
    });
}

function marigold(brush, w, h) {
    const { range, shoot, stamp } = brush;
    const bud = brush.pick([1, 2, null, null]);
    return clump(brush, w, h, w > h * 1.5 ? 5 : 3, (root, x, height, j) => {
        const r = Math.min(height * range(0.17, 0.22), w * 0.16);
        const centre = shoot(root, { x: root.x - x * 0.16, y: -height * 0.74 },
            { x, y: -height + r }, 2.2, 0.43)(1);
        if (j === bud) {
            for (const angle of [-0.31, 0.31, 0]) {
                stamp('golden', centre, r * 1.07, { width: r * 0.64, angle: x / w + angle, folded: true });
                stamp('arrow', centre, r * 0.57, { width: r * 0.42, angle: x / w + angle * 2, anchorY: 0.75 });
            }
            return;
        }
        const count = brush.pick([5, 6, 7]);
        const angle = range(0, turn);
        // A nodding flower shows less of its disc. Project the entire ring
        // of petals into the same ellipse, leaving the front petals wider.
        const pitch = range(j ? 0.67 : 0.83, 1);
        for (let i = 0; i < count; i++) {
            const a = angle + i * turn / count + range(-0.09, 0.09);
            const reach = Math.hypot(Math.sin(a), pitch * Math.cos(a));
            stamp('golden', { ...centre, at: centre.at + i * 0.021 }, reach * r * range(1, 1.15), {
                width: pitch / reach * r * range(0.92, 1.26), anchorY: 0.95,
                angle: Math.atan2(Math.sin(a), pitch * Math.cos(a)),
                unfold: Math.sin(a) * 0.88, folded: true, duration: 0.24
            });
        }
        stamp('pollen', { ...centre, at: centre.at + 0.15 }, pitch * r * 0.75, { width: r * 0.75, anchorY: 0.5 });
        return { x, y: centre.y };
    });
}

function crozier(ctx, point, radius, sign, curl) {
    ctx.beginPath();
    ctx.moveTo(point.x, point.y);
    for (let i = 1; i <= 36 * curl; i++) {
        const a = i * 0.28, r = radius * (1 - i / 41);
        ctx.lineTo(point.x + sign * (radius - r * Math.cos(a)), point.y - r * Math.sin(a));
    }
    ctx.strokeStyle = '#424a2c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#dae069';
    ctx.lineWidth = 1.2;
    ctx.stroke();
}

// The crozier rides the growing end of a frond. Fan-shaped leaflets open
// in alternating pairs on fine dark branches behind the unrolling tip.
function maidenhair(brush, w, h) {
    const { range, shoot, stamp } = brush;
    const count = h < 80 ? 3 : 5;
    const leaf = Math.min(w * 0.129, h * 0.18);
    for (const s of [-1, 1]) {
        const x = w * s * range(0.06, 0.19);
        const tip = shoot({ x: 0, y: 0, at: 0.19 }, { x, y: -h * 0.58 },
            { x, y: -h * range(0.67, 0.83) }, 1.8, 0.53)(1);
        brush.custom((ctx, t) => {
            if (t > tip.at) crozier(ctx, tip, leaf * 0.41, s, Math.min(1, (t - tip.at) * 7));
        });
    }
    return clump(brush, w, h - leaf, count, (root, x, height) => {
        const curve = shoot(root, { x: x * 0.36, y: -height * 1.14 }, { x, y: -height }, 1.65, 0.62, true);
        const pairs = Math.max(4, Math.round(height / leaf * 0.98));
        for (let j = 0; j < pairs * 2; j++) {
            const u = 0.26 + j / (2 * pairs) * 0.75;
            const from = curve(u);
            const side = j % 2 ? 1 : -1;
            const d = leaf * range(0.67, 0.95) * (1 - 0.44 * u * u);
            const branch = shoot(from, { x: from.x + side * d * 0.44, y: from.y },
                { x: from.x + side * d * 0.7, y: from.y - d * 0.32 }, 1.1, 0.073, true)(1);
            stamp('maidenhair', branch, d, { angle: side * range(0.38, 1.18), folded: true,
                unfold: side * 0.67, duration: 0.16, anchorY: 0.94 });
        }
        stamp('maidenhair', curve(1), leaf, { angle: x / w, folded: true, duration: 0.19 });
        brush.custom((ctx, t) => {
            const p = (t - root.at) / 0.62;
            if (p <= 0 || p >= 1) return;
            crozier(ctx, curve(p), leaf * 0.52 * Math.sin(p * Math.PI), x < 0 ? -1 : 1, 1);
        });
        return { x, y: -height - leaf * 0.7 };
    });
}

function pennywort(brush, w, h) {
    const { range, shoot, custom } = brush;
    let roost;
    for (let i = -2; i <= 2; i++) {
        const x = (i * 0.17 + range(-0.07, 0.07)) * w;
        const tip = shoot({ x: x * 0.8, y: 0, at: range(0.19, 0.36) }, { x, y: -h * 0.58 },
            { x, y: -h * range(0.69, 0.9) }, 1.35, 0.41)(1);
        const r = range(2.8, 5.1);
        if (i === 0) roost = { x, y: tip.y - r };
        custom((ctx, t) => {
            if (t <= tip.at) return;
            const d = r * Math.min(1, (t - tip.at) * 6);
            for (let j = 0; j < 6; j++) {
                ctx.beginPath();
                ctx.arc(x + d * Math.sin(j * 1.25), tip.y + d * Math.cos(j * 1.25) * 0.6,
                    d * 0.56, 0, turn);
                ctx.fillStyle = j % 2 ? '#fff6bd' : '#fbdb6e';
                ctx.fill();
            }
        });
    }
    return roost;
}

// Let the foreground leaves spill over the roots. On the higher trunk
// pockets, trailing fronds grow back down the bark beside the perch.
function fringe(brush, { bed, x, y, width: w }) {
    const { shoot, stamp, range } = brush;
    const hanging = bed === 'side' && y < 400;
    brush.pivot({ x: 0, y: 0 }, hanging ? -35 : 23);
    if (hanging) {
        for (let i = -1; i <= 1; i++) {
            const side = x < 672 ? 1 : -1;
            const dx = side * i * 15;
            const stem = shoot({ x: dx * 0.4, y: -4, at: range(0.18, 0.27) },
                { x: dx * 1.34, y: 9 }, { x: dx - 6 * side, y: range(21, 41) }, 1.5, 0.52, true);
            for (let j = 1; j <= 7; j++) {
                stamp('maidenhair', stem(j / 7), range(9, 14) - j * 0.65, {
                    angle: (j % 2 ? -1 : 1) * range(1.81, 2.58), folded: true
                });
            }
        }
    }
    for (let i = -4; i <= 4; i++) {
        const dx = w * i * 0.07;
        const point = { x: dx * 0.69, y: range(-3, 3), at: range(0.03, 0.24) };
        const d = w * range(0.086, 0.16);
        stamp('coin', point, 0.77 * d, {
            width: d, angle: i * 0.44 + range(-0.28, 0.28), anchorY: 0.66, folded: true
        });
    }
}

// A little reed island in the distant shallows. Reflect only the strips
// of the painting that catch the light between wavelets.
function shoal(brush, w, h) {
    for (const side of [-1, 1]) {
        grass(brush, w * 0.42, h * brush.range(0.23, 0.54), 16, side * w * 0.25);
    }
    reeds(brush, w * 0.59, h * 0.8, false);
    for (let i = -4; i <= 4; i++) {
        const radius = 1 - Math.abs(i) * 0.11;
        brush.stamp('moss', { x: i * w * 0.095, y: brush.range(1, 5), at: 0.04 },
            brush.range(6, 16) * radius, { width: w * 0.35 * radius });
    }
    return (ctx, t) => {
        ctx.save();
        ctx.globalAlpha = 0.86;
        brush.paint(ctx, t);
        ctx.globalAlpha = 0.21;
        ctx.beginPath();
        for (const y of [5, 9, 15]) ctx.rect(-w / 2, y, w, 2);
        ctx.clip();
        ctx.translate(0, 5);
        ctx.scale(1, -0.23);
        brush.paint(ctx, t);
        ctx.restore();
    };
}

export function makeWetlandPlant(patch, art, bloom, moving) {
    const { kind, seed, width: w, height: h, bed } = patch;
    const brush = makeBrush(gardenRandom(seed), wetlandArt(patch, art), 0, bloom);
    if (kind === 'sandbar') return { paint: shoal(brush, w, h), stems: [] };
    if (bed === 'front') {
        for (const side of [-1, 1]) brush.stamp('moss', { x: side * w * 0.13, y: 4, at: 0.04 },
            Math.min(17, h * 0.16), { width: w * 0.29 });
    }
    let nectar, roost;
    if (kind === 'reedmace' || kind === 'cottonSedge') {
        roost = reeds(brush, w, h, kind === 'cottonSedge');
    } else if (kind === 'maidenhair') {
        grass(brush, w, h * 0.56, 12);
        roost = maidenhair(brush, w, h);
    } else {
        rosette(brush, w, h * (kind === 'pennywort' ? 0.97 : 0.67), kind);
        if (kind === 'pennywort') roost = pennywort(brush, w, h);
        else if (kind === 'marshMarigold') nectar = marigold(brush, w, h);
        else nectar = spikes(brush, w, h, kind === 'pickerelweed');
    }
    if (patch.y < GARDEN_HEIGHT && h > 69) fringe(brush, patch);
    const stems = moving && h > 69 ? brush.takeStems() : [];
    for (const stem of stems) stem.bend = Math.sign(stem.length) * Math.min(0.049, 5.1 / Math.abs(stem.length));
    if (stems.length && nectar) stems[0].nectar = nectar;
    if (stems.length && roost) stems[0].roost = roost;
    function paint(ctx, t) {
        if (t <= 0) return;
        const r = w * 0.44 * Math.min(1, 4 * t);
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
        shade.addColorStop(0, '#39391fb5');
        shade.addColorStop(1, '#36391800');
        ctx.save();
        ctx.scale(1, 0.1);
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, 2 * r, 2 * r);
        ctx.restore();
        brush.paint(ctx, t);
    }
    return { paint, stems, nectar, roost };
}
