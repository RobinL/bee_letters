import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';

const TAU = 2 * Math.PI;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Grow towards scattered pockets of sunlight on one side of a tree.
// Each pocket attracts its closest node. Two pockets pulling the same way
// extend one shoot until the directions diverge enough for it to fork.
export function branchTowards(light, origin) {
    const nodes = [{ ...origin, weight: 1 }];
    let remaining = light;
    for (let step = 0; step < 22 && remaining.length; step++) {
        const pulls = new Map();
        remaining = remaining.filter(p => {
            let nearest = nodes[0], length = Infinity;
            for (const n of nodes) {
                const d = distance(n, p);
                if (d < length) {
                    nearest = n;
                    length = d;
                }
            }
            if (length < 10) return false;
            const pull = pulls.get(nearest) ?? { dx: 0, dy: 0, count: 0 };
            pull.dx += (p.x - nearest.x) / length;
            pull.dy += (p.y - nearest.y) / length;
            pull.count++;
            pulls.set(nearest, pull);
            return true;
        });
        for (const [parent, { dx, dy, count }] of pulls) {
            const span = Math.hypot(dx, dy);
            if (span < 0.09) continue;
            const p = { x: parent.x + 9 * dx / span, y: parent.y + 9 * dy / span,
                at: parent.at + 0.027, parent, weight: 1, leaves: count };
            if (nodes.some(n => distance(n, p) < 5)) continue;
            parent.hasChild = true;
            nodes.push(p);
        }
    }
    // The stem thickens under the combined demand of its tips.
    for (let i = nodes.length - 1; i > 0; i--) nodes[i].parent.weight += nodes[i].weight;
    return nodes;
}

// Lay the runners behind the existing perches. Score potential flowering
// sites against animal faces, not against the trunks they live on.
export function planClimber(seed, side, season, clearings) {
    const random = gardenRandom(seed ^ (side === 1 ? 0x9631c0 : 0x535381));
    const edge = side === 1 ? 0 : 1344;
    const angle = random() * TAU;
    const height = 164 + 43 * random();
    const roll = 0.014 + 0.005 * random();
    const trunk = y => 14 + 8 * Math.sin(roll * y + angle) + 3 * Math.cos(y * 0.049)
        + 41 * ((y - 363) / 347) ** 2;
    const choices = [];
    for (let i = 0; i < 50; i++) {
        const y = height + random() * (597 - height);
        const x = 50 + random() * 54;
        const site = { x: edge + x * side, y };
        const room = Math.min(131, ...clearings.map(p => distance(p, site)));
        if (room > 66) choices.push({ x, y, score: room * (0.7 + 0.3 * random()) });
    }
    choices.sort((a, b) => b.score - a.score);
    const clusters = [];
    const amount = season.name === 'mist' ? 4 : 3;
    for (const site of choices) {
        if (clusters.some(p => distance(p, site) < 104)) continue;
        clusters.push(site);
        if (clusters.length >= amount) break;
    }
    const points = [];
    for (let i = 0; i < 8; i++) {
        const y = 635 - 75 * i;
        points.push({ x: side * trunk(y), y, at: 0, bend: side * (random() * 26 - 13) });
    }
    const light = clusters.map(({ x, y }) =>
        Array.from({ length: 12 }, () => ({
            x: side * (x + 38 * (random() - 0.5)), y: y + 72 * (random() - 0.5)
        })));
    return { side, edge, seed: Math.floor(random() * 2 ** 32), season: season.name, points,
        shoots: light.map((pockets, i) => {
            const site = clusters[i];
            const y = Math.min(633, site.y + 39);
            const j = Math.floor((635 - y) / 75);
            const a = points[j], b = points[j + 1], t = (a.y - y) / 75;
            const root = { x: a.x * (1 - t * t) + 2 * t * (1 - t) * a.bend + b.x * t * t, y, at: 0 };
            return branchTowards(pockets, root);
        }) };
}

function oval(ctx, x, y, rx, ry, fill, stroke = null, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.lineWidth = 0.85;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}

// Pleated, star-shaped vanilla orchids and masses of golden trumpet
// flowers use the same radial construction, with different petal whorls.
function flower(brush, p, vanilla) {
    const { range, custom } = brush;
    const r = range(8.5, 15.5);
    const angle = range(-0.52, 0.52);
    const hue = vanilla ? '#ffeb9f' : '#ffc440';
    const length = Array.from({ length: 5 }, () => r * range(0.73, 1.05));
    custom((ctx, t) => {
        const u = smooth(p.at + 0.1, 0.97, t);
        if (!u) return;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle + 0.4 * (1 - u));
        ctx.scale(u * u, u);
        for (const d of length) {
            ctx.rotate(TAU / 5);
            const pigment = ctx.createLinearGradient(0, 0, 0, -d);
            pigment.addColorStop(0, vanilla ? '#c79929' : '#b63412');
            pigment.addColorStop(0.53, hue);
            pigment.addColorStop(1, vanilla ? '#fffce1' : '#ffe877');
            const width = d * (vanilla ? 0.28 : 0.42);
            oval(ctx, 0, -d * 0.55, width, d * 0.61, pigment, '#8f54298a');
            oval(ctx, -d * 0.08, -d * 0.54, 0.52, d * 0.43, '#fff8c8c7', -0.15);
        }
        if (vanilla) {
            oval(ctx, 0, r * 0.24, r * 0.46, r * 0.41, '#fffef3', '#bcb365');
            oval(ctx, 0, r * 0.27, r * 0.34, r * 0.32, '#ffbd35', '#c68742');
            oval(ctx, 0, r * 0.24, r * 0.21, r * 0.2, '#be4814');
        } else oval(ctx, 0, 0, r * 0.29, r * 0.31, '#a03913', '#e26b1e');
        oval(ctx, 0, 0, r * 0.12, r * 0.12, '#fffad2');
        ctx.restore();
    });
}

function berries(brush, p) {
    const { custom, range, pick } = brush;
    const berries = Array.from({ length: 4 }, (_, i) => ({
        x: i % 2 * 10 - 6 + range(-2, 2), y: Math.floor(i / 2) * 9 + range(-2, 2),
        r: range(5, 7), skin: pick(['#c54419', '#ec7629', '#af3349', '#eba532'])
    }));
    custom((ctx, t) => {
        const u = smooth(p.at + 0.1, 1, t);
        if (!u) return;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(u, u);
        for (const { x, y, r, skin } of berries) {
            const paint = ctx.createRadialGradient(x - 2, y - 3, 0, x, y, r);
            paint.addColorStop(0, '#fff3a2');
            paint.addColorStop(0.33, '#fbb238');
            paint.addColorStop(0.71, skin);
            paint.addColorStop(1, '#792838');
            oval(ctx, x, y, r * 0.92, r, paint, '#5b342c');
            oval(ctx, x - r * 0.39, y - r * 0.48, 1.44, 0.69, '#fff1dc', null, -0.42);
            oval(ctx, x, y + 0.79 * r, 1.73, 0.89, '#693627');
        }
        ctx.restore();
    });
}

// Fine silver epiphytes split into narrower threads as they descend.
function moss(brush, p) {
    const { range, pick, custom } = brush;
    for (let i = 0; i < 15; i++) {
        const size = range(23, 82);
        const x = p.x + range(-9, 9);
        const twist = range(0, TAU);
        const colour = pick(['#445733', '#a6bc78', '#c7cb98', '#3e6140', '#789563']);
        custom((ctx, t) => {
            const u = smooth(p.at, 1, t);
            ctx.beginPath();
            for (let j = 0; j <= u * 20; j++) {
                const y = size * j / 20;
                const dx = 2.6 * Math.sin(twist + y * 0.3) + 2 * Math.sin(y * 0.082);
                ctx.lineTo(x + dx, p.y + y);
            }
            ctx.lineWidth = i % 3 ? 1.14 : 1.91;
            ctx.strokeStyle = colour;
            ctx.stroke();
        });
    }
}

function paintRunner(plan, art) {
    const brush = makeBrush(gardenRandom(plan.seed), art, 0);
    const { shoot, stamp, range, pick } = brush;
    const leaf = plan.season === 'mist' ? 'feather' : pick(['heart', 'calathea']);
    for (let i = 1; i < plan.points.length; i++) {
        const p = plan.points[i - 1], q = plan.points[i];
        const stem = shoot(p, { x: p.x + p.bend, y: p.y - 37.5 }, q, 5.6, 0.42, true);
        for (let n = 0; n < 4; n++) {
            const sign = n % 2 ? 1 : -1;
            stamp(leaf, stem((n + 0.25) / 4), range(29, 54), {
                angle: sign * range(0.62, 1.31), anchorY: leaf === 'heart' ? 0.2 : 1
            });
        }
    }
    return brush.paint;
}

function paintCluster(nodes, plan, art, index) {
    const root = nodes[0];
    const brush = makeBrush(gardenRandom(plan.seed ^ (index + 1) * 0x251ca), art, 0);
    const { shoot, range, stamp } = brush;
    const tips = [];
    const point = p => ({ x: p.x - root.x, y: p.y - root.y, at: p.at });
    for (const n of nodes.slice(1)) {
        const p = point(n), from = point(n.parent);
        shoot(from, { x: (from.x + p.x) / 2 + range(-2, 2), y: (from.y + p.y) / 2 }, p,
            Math.min(5, Math.sqrt(n.weight) * 0.95 + 0.62), 0.047);
        if (!n.hasChild) tips.push(p);
        if (n.hasChild && brush.random() > 0.29) continue;
        const dir = n.x > n.parent.x ? 1 : -1;
        const angle = dir * range(0.61, 1.92);
        const length = range(15, 31);
        stamp(plan.season === 'fruit' ? 'calathea' : 'banana', p, length,
            { angle, width: length * 0.51, folded: true, unfold: dir * 0.63 });
    }
    for (const p of tips) {
        if (plan.season === 'mist') moss(brush, p);
        else if (plan.season === 'fruit') berries(brush, p);
        else flower(brush, p, plan.season === 'orchids');
    }
    return brush.paint;
}

// The runner is already rooted at the start. New lateral shoots open in
// the gaps left by the visitors and sway about their own attachment point.
export function createClimbers(landscape, season, clearings, total) {
    const { scene, offsetX, seed, reducedMotion } = landscape;
    const art = name => scene.textures.get('jungle-' + name).getSourceImage();
    const stages = [];
    for (const side of [1, -1]) {
        const plan = planClimber(seed, side, season, clearings);
        const group = scene.add.container(offsetX + plan.edge, 0).setDepth(-5.38);
        const left = side === 1 ? 0 : -157;
        landscape.layer(group, { x: 0, y: 0, paint: paintRunner(plan, art),
            bounds: { left, top: 42, width: 157, height: 655 } }).render(1);
        plan.shoots.forEach((nodes, i) => {
            const { x, y } = nodes[0];
            const stem = scene.add.container(offsetX + plan.edge + x, y).setDepth(-5.36);
            const layer = landscape.layer(stem, { x: 0, y: 0, paint: paintCluster(nodes, plan, art, i),
                bounds: { left: left - x, top: -136, width: 157, height: 261 } });
            landscape.breeze?.hinge(stem, { x: plan.edge + x, y, seed: plan.seed },
                { length: season.name === 'mist' ? -74 : 74, bend: 0.037 });
            if (!i) layer.render(1);
            else stages.push(layer);
        });
    }
    return function grow(answered, instant) {
        stages.forEach((layer, i) => {
            if (answered !== Math.ceil(total * (i + 0.68) / (stages.length + 0.5))) return;
            if (reducedMotion || instant) layer.render(1);
            else landscape.growing.push({ render: layer.render, elapsed: -280, duration: 2370, untilPaint: 0 });
        });
    };
}
