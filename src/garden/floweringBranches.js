import { dab, ease, paintedPart, trace, unfold, variety, wash } from './flowerArt.js';

// The pale keel of a lily rises out of the throat. Raised freckles are
// concentrated at the base, underneath the curl of the pointed tip.
function lily(brush) {
    const [ink, colour, edge, gold] = variety(brush, [
        ['#973350', '#ec4c5f', '#ff906f', '#ffe39d'],
        ['#a34d31', '#ff8748', '#ffcf89', '#fff3ae'],
        ['#ae2933', '#f64426', '#ff8b38', '#ffd063'],
        ['#aa3823', '#ff6c16', '#ffb042', '#ffe171']
    ]);
    const petal = paintedPart(brush, 22, 38, (ctx, range) => {
        const shade = wash(ctx, 0, -17, -1, 18, ink, colour, edge, gold);
        trace(ctx, 'M0 18C-3 11 -12 5 -8 -6Q-6 -11 2 -15Q6 -18 8 -15C3 -14 8 -9 8 -2Q9 7 0 18Z',
            shade, ink, 1.18);
        trace(ctx, 'M-7 -7Q-2 -14 4 -9Q2 -14 8 -15Q5 -19 0 -15Z',
            wash(ctx, 2, -17, 3, -9, colour, gold, edge), ink, 0.9);
        trace(ctx, 'M0 16Q-5 0 1 -9M2 11Q6 3 5 -4M-4 7L-7 -1', null, gold, 1.1);
        trace(ctx, 'M1 14Q-2 1 2 -6', null, ink + '99');
        for (let i = 0; i < 15; i++) {
            const y = range(-6, 12);
            const x = (i % 2 ? -1 : 1) * range(0.6, 6.7 - Math.max(y, 0) * 0.29);
            dab(ctx, x, y, range(0.5, 1.1), range(0.84, 1.65), '#6a2433', x * 0.076);
        }
        trace(ctx, 'M-6 -8Q-3 -12 3 -14', null, '#fff8b8', 1.2);
    });
    const stamens = paintedPart(brush, 58, 40, (ctx, range) => {
        ctx.translate(0, -14);
        dab(ctx, 0, 0, 5, 4, '#7f3524');
        for (let i = 0; i < 6; i++) {
            const x = (i - 2.5) * 8.1 + range(-2, 2);
            const y = 22 - Math.abs(x) * 0.67 + range(-2.5, 2.5);
            ctx.beginPath();
            ctx.moveTo(0, -1);
            ctx.quadraticCurveTo(x * 0.57, -1, x, y);
            ctx.lineWidth = 2;
            ctx.strokeStyle = '#8e3b2a';
            ctx.stroke();
            ctx.lineWidth = 1.16;
            ctx.strokeStyle = '#fff3a4';
            ctx.stroke();
            const a = range(-1.2, 0.31);
            dab(ctx, x, y, 3.5, 1.64, '#542236', a);
            dab(ctx, x - 0.3, y - 0.45, 2.7, 0.68, '#b24421', a);
        }
        trace(ctx, 'M0 0Q-11 8 -15 24', null, '#703619', 2.4);
        trace(ctx, 'M0 0Q-11 8 -15 24', null, '#efda67', 1.4);
        dab(ctx, -15, 24, 3, 1.61, '#872b1e', 0.46);
    });
    return { petal, colour, edge, stamens };
}

// Two rings of striped filaments fringe the green column of a passion
// flower. Paint that intricate wheel once, separately from its five anthers.
function passion(brush) {
    const [ink, colour, edge] = variety(brush, [
        ['#2e3a85', '#4d83d5', '#e0fcfa'],
        ['#352179', '#6155cc', '#ded6ff'],
        ['#493379', '#a271cc', '#ffe9f9']
    ]);
    const petal = paintedPart(brush, 22, 38, ctx => {
        trace(ctx, 'M0 18Q-8 2 -8 -8Q-7 -13 -1 -18C9 -14 11 0 0 18Z',
            wash(ctx, -8, 0, 9, 0, colour, edge, '#fffceb', edge, colour), ink + 'de');
        trace(ctx, 'M1 9Q-3 -4 -1 -16M-2 8Q-6 -1 -6 -11M2 8Q6 -5 4 -10', null, colour + 'ab', 0.86);
    });
    const fringe = paintedPart(brush, 50, 50, (ctx, range) => {
        dab(ctx, 0, 0, 15.5, 15.5, ink);
        for (let i = 0; i < 41; i++) {
            ctx.rotate(Math.PI * 2 / 41);
            const end = range(-23, -18.5), bend = range(-1.3, 1.3);
            ctx.beginPath();
            ctx.moveTo(0, -11);
            ctx.bezierCurveTo(-3, -15, 3, end + 3, bend, end);
            ctx.strokeStyle = i % 3 ? ink : colour;
            ctx.lineWidth = range(1.4, 2);
            ctx.stroke();
            ctx.strokeStyle = '#fff9ee';
            ctx.lineWidth = 1.95;
            ctx.beginPath();
            ctx.moveTo(0, -8);
            ctx.lineTo(-0.86, range(-15, -12.5));
            ctx.stroke();
            dab(ctx, bend, end, 0.8, 1.09, colour);
        }
        dab(ctx, 0, 0, 10, 10, ink);
        dab(ctx, 0, 0, 6.6, 6.6, '#f9dc80');
    });
    const stamens = paintedPart(brush, 32, 32, ctx => {
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4);
            trace(ctx, 'M0 0L1 -11', null, '#a6c94f', 2.6);
            dab(ctx, 0, -10, 5.1, 2.3, '#695025', 0.38);
            dab(ctx, 0, -10.4, 4.2, 1.64, '#ffdf57', 0.38);
        }
        dab(ctx, 0, 0, 5.1, 4.9, '#458148');
        dab(ctx, -1, -1, 3.5, 3.6, '#d3e571');
        for (let i = 0; i < 3; i++) {
            ctx.rotate(2 * Math.PI / 3);
            trace(ctx, 'M0 0L0 -6', null, '#6a3854', 1.7);
            dab(ctx, 0, -5.6, 2.2, 1.5, '#7c3157', -0.26);
        }
    });
    return { petal, colour, edge, fringe, stamens };
}

function flower(brush, parts, tip, diameter, angle, nodding = false) {
    const { range } = brush;
    const lily = !parts.fringe;
    const tilt = nodding ? range(lily ? 0.52 : 0.64, 0.89) : range(0.76, 1);
    const spin = range(-0.6, 0.6);
    const count = lily ? 6 : 10;
    const petals = Array.from({ length: count }, (_, i) => {
        const a = spin + (i + range(-0.057, 0.057)) * Math.PI * 2 / count;
        const x = Math.sin(a), y = -Math.cos(a) * tilt - (lily ? 0.32 * (1 - tilt) : 0);
        const length = Math.hypot(x, y) * range(31, 36);
        const width = (i % 2 ? 1 : 0.8) * range(18.4, 23);
        return { y, angle: Math.atan2(x, -y), length, width, flip: i % 2 ? -1 : 1 };
    }).sort((a, b) => a.y - b.y);
    brush.nectar(tip);
    unfold(brush, tip, diameter, angle, (ctx, age) => {
        for (const p of petals) {
            const open = ease((age - 0.17 - p.y * 0.092) / 0.7);
            const width = p.width * (0.34 + open * 0.66);
            const length = p.length * (0.74 + open * 0.26);
            ctx.save();
            ctx.rotate(p.angle * open);
            ctx.scale(p.flip, 1);
            parts.petal(ctx, -width / 2, -length * 0.94, width, length);
            ctx.restore();
        }
        const wheel = 52 * ease((age - 0.46) / 0.44);
        if (wheel && parts.fringe) {
            parts.fringe(ctx, -wheel / 2, -wheel * tilt / 2, wheel, wheel * tilt);
        }
        const spread = 0.87 * ease((age - 0.55) / 0.45);
        if (!spread) return;
        ctx.scale(spread, spread);
        if (lily) {
            // When viewed from the side, the dangling stamens project
            // past the foreshortened petals.
            ctx.scale(1, 1 + (1 - tilt) * 0.57);
            parts.stamens(ctx, -29, -6);
        } else parts.stamens(ctx, -16, -17);
    }, 0.4);
}

function tendril(brush, node, side, size) {
    const curl = brush.pick([-1, 1]);
    const centre = node.y - size * brush.range(0.21, 0.75);
    const radius = size * brush.range(0.13, 0.22);
    const tilt = brush.range(0.61, 1.07);
    const end = centre + curl * radius * tilt;
    const turn = brush.range(0.28, 0.46);
    const points = [];
    for (let i = 1; i <= 10; i++) {
        const p = i / 10;
        points.push([node.x + side * size * p, node.y + (end - node.y) * ease(p)]);
    }
    for (let i = 1; i <= 28; i++) {
        const r = radius * (1 - i / 35);
        points.push([node.x + side * (size + r * Math.sin(i * turn)),
            centre + curl * r * tilt * Math.cos(i * turn)]);
    }
    brush.custom((ctx, t) => {
        const count = Math.ceil(points.length * ease((t - node.at) / 0.38));
        if (!count) return;
        ctx.strokeStyle = '#75822f';
        ctx.lineWidth = Math.max(0.85, size * 0.024);
        ctx.beginPath();
        ctx.moveTo(node.x, node.y);
        for (let i = 0; i < count; i++) ctx.lineTo(...points[i]);
        ctx.stroke();
    });
}

function foliage(brush, vine, node, size, angle) {
    if (vine) {
        const end = { x: node.x + size * 0.33 * Math.sin(angle), y: node.y - size * 0.33 * Math.cos(angle) };
        const joint = brush.shoot(node, { x: end.x, y: node.y }, end, Math.max(1, size * 0.036), 0.084)(1);
        for (let j = -1; j <= 1; j++) brush.leaf('rose', joint, size * (j ? 0.6 : 0.78), angle + j * 0.77);
    } else brush.leaf('sword', node, size, angle);
}

// Opening flowers and later side shoots all share the parent stem's pivot.
// Each resting bud and its bracts stay at the joint when the branch emerges.
export function floweringBranches(brush, type, width, height, x, y) {
    const { range, pick } = brush;
    const vine = type === 'passionflower';
    const parts = vine ? passion(brush) : lily(brush);
    const bud = paintedPart(brush, 18, 36, ctx => {
        trace(ctx, 'M0 17C-4 11 -10 -14 0 -16C10 -15 6 9 0 17Z',
            wash(ctx, 0, -15, 0, 14, parts.colour, parts.edge, '#93aa4b'), '#5b672e');
        trace(ctx, 'M0 13Q-4 -4 0 -15M2 10Q5 -6 2 -13', null, '#74823a');
    });
    const side = pick([-1, 1]);
    const reach = Math.min(width * range(0.4, 0.47), height * 0.37);
    const d = Math.min(72, height * (vine ? 0.385 : 0.412), width * 0.63);
    const base = { x: x + reach * range(-0.16, 0.16), y };
    brush.pivot(base, height);
    const tip = { x: x + side * reach * range(0.03, 0.24), y: y - height + d * 0.47 };
    const weight = Math.max(1.6, height * 0.021);
    let cane;
    if (vine) {
        const waist = { x: x - side * reach * range(0.05, 0.31), y: y - height * range(0.33, 0.43) };
        const low = brush.shoot(base, { x: x + side * reach * range(0.39, 0.65), y: y - height * 0.22 }, waist, weight, 0.26);
        const high = brush.shoot(low(1), { x: x - side * reach * range(0.5, 0.91), y: y - height * 0.62 }, tip, weight * 0.82, 0.26);
        cane = t => t <= 0.5 ? low(2 * t) : high(2 * t - 1);
    } else {
        cane = brush.shoot(base, { x: x - side * reach * range(-0.19, 0.45), y: y - height * 0.48 },
            tip, weight, 0.52);
    }
    const nodes = vine ? 6 : 9;
    for (let i = 0; i < nodes; i++) {
        const sign = i % 2 ? -side : side;
        const p = cane(0.1 + i * 0.79 / nodes);
        const length = d * range(0.59, 0.96) * (1 - i / nodes * 0.39);
        foliage(brush, vine, p, length, sign * range(0.72, 1.39));
        if (vine && (i === 1 || i === 4)) tendril(brush, p, -sign, Math.min(reach * 1.27, length * 1.34));
        if (!vine && i % 3 === 0) brush.leaf('lance', p, length * 0.83, -sign * 0.81);
    }
    function inBud(point, size, lean) {
        unfold(brush, point, size, lean, ctx => bud(ctx, -12, -50, 24, 52), 0.2);
        for (const sign of [-1, 1]) brush.leaf('lance', point, size * 0.44, lean + sign * 0.48);
    }
    const fork = cane(range(0.57, 0.67));
    const high = { x: x - side * reach * range(0.8, 0.98), y: y - height * range(0.65, 0.736) };
    const short = brush.shoot(fork, { x: high.x, y: fork.y - d * 0.13 }, high, Math.max(1.2, d * 0.039), 0.22);
    foliage(brush, vine, short(0.52), d * 0.42, side * -1.3);
    // The small closed bud opposite the first fork persists for the summer.
    const budStart = cane(0.76);
    const closed = { x: x + side * reach * range(0.73, 0.98), y: y - height * range(0.73, 0.84) };
    const stalk = brush.shoot(budStart, { x: closed.x, y: budStart.y }, closed, Math.max(1, d * 0.031), 0.19);
    if (Math.abs(budStart.x - closed.x) > d * 0.67) {
        foliage(brush, vine, stalk(0.54), d * 0.39, side * 1.41);
    }
    inBud(stalk(1), d * 0.42, side * 0.39);
    flower(brush, parts, short(1), d * range(0.68, 0.81), -side * range(0.18, 0.81), true);
    flower(brush, parts, cane(1), d, range(-0.37, 0.37));
    for (let i = 0; i < 2; i++) {
        const sign = i ? -side : side;
        const joint = cane(i ? 0.29 : 0.48);
        inBud(joint, d * 0.24, sign * 1.04);
        const root = { x: joint.x, y: joint.y };
        const end = { x: x + sign * reach * (i ? range(0.67, 0.89) : range(0.82, 1)),
            y: y - height * (i ? range(0.36, 0.42) : range(0.52, 0.6)) };
        brush.later(next => {
            const branch = next.shoot(root, { x: end.x, y: root.y - d * 0.07 }, end,
                Math.max(1.2, d * 0.042), 0.46);
            foliage(next, vine, branch(0.46), d * 0.53, sign * 1.33);
            foliage(next, vine, branch(0.73), d * 0.38, -sign * 0.67);
            if (vine) tendril(next, branch(0.51), sign, d * 0.43);
            flower(next, parts, branch(1), d * next.range(0.72, 0.87), sign * next.range(0.16, 0.6), i === 1);
        });
    }
    return tip;
}
