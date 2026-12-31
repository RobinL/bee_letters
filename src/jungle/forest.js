import { gardenRandom } from '../garden/planting.js';
import { makeBrush } from '../garden/botany.js';
import { smooth } from './sky.js';

const caps = {
    honey: ['#75411e', '#bf6424', '#f6b637', '#ffe296'],
    vermilion: ['#782a29', '#d44727', '#f8853c', '#ffc189'],
    jade: ['#1f4b40', '#30846c', '#83bf86', '#ddf099'],
    coral: ['#7c3c4a', '#c2535f', '#ff9873', '#ffddb9'],
    porcelain: ['#815e41', '#c89357', '#fce29f', '#fff6da']
};

// Reserve the same airspace as the jumping frogs on the river, but support
// both landings with conks on a tree trunk or parasol caps on the forest floor.
// A hollow beneath each frog preserves a view between neighbouring families.
export function forestPlan(plan, seed) {
    const random = gardenRandom(seed ^ 0xb5be933);
    const pick = choices => choices[Math.floor(random() * choices.length)];
    const main = pick(['honey', 'vermilion', 'coral', 'jade']);
    const other = main === 'jade' ? 'porcelain' : pick(['jade', 'porcelain']);
    const understory = pick(['orchids', 'heliconia', 'torchGinger', 'powderPuff']);
    const patches = [...plan.opening, ...plan.answers.flat()];
    const visitors = new Set(patches.map(p => p.guest));
    const spare = ['coati', 'armadillo', 'anteater', 'fawn', 'jaguar'].filter(v => !visitors.has(v));
    const replaces = new Map();
    // Walk in ground order so timing and the number of answers don't change the colours.
    let i = 0;
    for (const p of patches.sort((a, b) => a.x - b.x || a.y - b.y)) {
        let change;
        if (p.kind === 'pool') {
            const shelf = p.y < 580;
            const hue = i++ % 3 ? main : other;
            change = { kind: shelf ? 'bracket' : 'parasol', hue, y: shelf ? p.y - 4 : p.y + 3,
                x: shelf ? p.x - 12 * p.side : p.x };
        } else if (p.kind === 'wader') {
            change = { kind: 'clearing', bed: 'front', guest: pick(spare), ledge: true, y: 653, height: 94 };
        } else if (p.kind === 'sandbar') {
            // An epiphyte hangs on a buttress root instead of an island out in space.
            const left = p.x < 672;
            change = { kind: understory, bed: 'side', x: left ? 36 : 1308, y: 502, width: 128, height: 116 };
        } else if (p.kind === 'vine' && p.form === 'garland') {
            // Make space for the shaft of light over the clearing.
            change = { x: 517, width: 235, height: 114, form: 'tips' };
        } else if (p.kind === 'vine' && p.side < 0 && p.x - p.width / 2 < 786) {
            const trim = Math.min(p.width * 0.68, 786 - p.x + p.width / 2);
            change = { width: p.width - trim, x: p.x + trim / 2 };
        } else if (p.bed === 'near' && p.height > 60 && p.height < 110 && random() < 0.44) {
            change = { kind: 'buttons', hue: pick([other, main]), y: 764 };
        } else if (p.bed === 'front' && !p.guest && p.height > 118 && p.kind !== 'passionflower') {
            change = { kind: pick([understory, 'fern', 'broadleaf', 'bromeliad']) };
        }
        if (change) replaces.set(p, { ...p, ...change });
    }
    const replace = p => replaces.get(p) ?? p;
    return { ...plan, opening: plan.opening.map(replace), answers: plan.answers.map(a => a.map(replace)) };
}

function ellipse(ctx, x, y, width, height, colour, tilt = 0) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, width, height, tilt, 0, 2 * Math.PI);
    ctx.fill();
}

function wash(ctx, y0, y1, colours) {
    const gradient = ctx.createLinearGradient(0, y0, 0, y1);
    colours.forEach((colour, i) => gradient.addColorStop(i / (colours.length - 1), colour));
    return gradient;
}

// A whole cap is painted in its own coordinates, with the crown at zero.
// Each ridge has a point on the slightly scalloped edge. The fine lines
// below meet the very same points, like pages of a book seen at an angle.
export function cap(brush, { x, y, r, at, hue, conk, squat, root }) {
    const { range, custom } = brush;
    const [edge, shade, light, shine] = caps[hue];
    const h = r * (conk ? 0.31 : squat ? 0.55 : range(0.6, 1.06));
    const lip = r * range(0.15, 0.23);
    const tilt = range(-0.16, 0.16);
    const ridges = Array.from({ length: 53 }, (_, i) => {
        const a = Math.PI * i / 52;
        const w = Math.sin(a);
        return { x: -(r + range(-0.36, 0.36)) * Math.cos(a),
            y: h + lip * w + w * range(-0.8, 0.8), base: w };
    });
    const points = Array.from({ length: Math.floor(r * 1.8) }, () =>
        [range(-r, r), range(-0.02, 1.23) * h, range(0.29, 1.21)]);
    const turn = range(-1, 1);
    const thick = Math.min(6, r * range(0.14, 0.22));
    custom((ctx, t) => {
        if (t <= at) return;
        const rise = smooth(at, at + 0.35, t);
        const open = smooth(at + 0.15, at + 0.48, t);
        const top = root + (y - root) * rise;
        const width = 0.19 + 0.81 * open;
        ctx.save();
        ctx.translate(x, top);
        if (!conk) {
            const base = root - top;
            ctx.beginPath();
            ctx.moveTo(turn * 5 - thick * 1.48, base);
            ctx.quadraticCurveTo(turn * 12 - thick, base * 0.56, -thick, 0);
            ctx.lineTo(thick, 0);
            ctx.quadraticCurveTo(turn * 12 + thick * 0.38, base * 0.55, turn * 5 + thick * 1.4, base);
            ctx.closePath();
            ctx.fillStyle = wash(ctx, 0, base || 1, ['#784733', '#db984e', '#ffe4ac', '#996030']);
            ctx.strokeStyle = '#634326';
            ctx.lineWidth = 1;
            ctx.fill();
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(turn * 5, base);
            ctx.quadraticCurveTo(turn * 12, base * 0.47, 0, 0);
            ctx.strokeStyle = '#fff4c7a8';
            ctx.lineWidth = thick * 0.47;
            ctx.stroke();
        }
        ctx.rotate(tilt * width);
        ctx.scale(rise * width, rise);
        ellipse(ctx, 0, h, r * 1.006, lip * 1.46, '#6c3d2a');
        ellipse(ctx, -0.24, h, r * 0.995, lip * 1.34, '#ffc68d');
        const shape = new Path2D();
        shape.moveTo(-r, h);
        shape.bezierCurveTo(-r * 0.85, h * 0.35, -r * 0.44, 0, turn, 0);
        shape.bezierCurveTo(r * 0.61, 0, r * 0.81, h * 0.51, r, h);
        for (let i = ridges.length - 1; i >= 0; i--) {
            const p = ridges[i];
            shape.lineTo(p.x, p.y);
        }
        shape.closePath();
        ctx.fillStyle = wash(ctx, 0, h + lip, [shine, light, shade, edge]);
        ctx.fill(shape);
        ctx.strokeStyle = edge;
        ctx.lineWidth = 1;
        ctx.stroke(shape);
        ctx.save();
        ctx.clip(shape);
        for (const [i, p] of ridges.entries()) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.quadraticCurveTo(p.x * 0.71, p.y * (0.36 + 0.12 * turn), p.x * 0.22, 0);
            ctx.strokeStyle = i % 2 ? '#fffaab5e' : '#54262252';
            ctx.lineWidth = i % 2 ? 0.9 : 0.57;
            ctx.stroke();
        }
        if (conk) {
            for (const ratio of [0.35, 0.54, 0.61, 0.83, 0.94]) {
                ctx.beginPath();
                ctx.ellipse(0, 0, r * ratio, (h + lip) * ratio, 0, 0, Math.PI);
                ctx.lineWidth = ratio === 0.83 ? 2.4 : 1;
                ctx.strokeStyle = ratio === 0.54 ? edge : '#fff0b3cb';
                ctx.stroke();
            }
        }
        for (const [px, py, size] of points) {
            ellipse(ctx, px, py, size * 0.79, size * 0.51, size > 0.9 ? '#fff9c5cc' : '#6b291b8d');
        }
        ctx.restore();
        ctx.strokeStyle = '#fff2bcd9';
        ctx.lineWidth = 1.44;
        ctx.beginPath();
        for (const p of ridges) ctx.lineTo(p.x, p.y);
        ctx.stroke();
        ctx.restore();
    });
    return { x, y: y + h * 0.63, r };
}

export function makeFungi(patch, art) {
    const { width, height, hue, side, kind, y } = patch;
    const brush = makeBrush(gardenRandom(patch.seed), art, 0);
    const { stamp, range, pick } = brush;
    const conk = kind === 'bracket';
    const floor = kind === 'buttons';
    const near = -width * side * (conk ? 0.32 : 0.19);
    const far = width * side * (conk ? 0.28 : 0.49);
    const root = floor ? 0 : conk ? 26 : Math.min(97, 712 - y);
    const hued = [];
    const add = (x, y, r, at, squat) => hued.push(cap(brush, { x, y, r, at, hue, conk, squat, root }));
    if (conk) {
        // The shelves fan out from a mossy knot in the tree, right up to
        // the same two crown points the jumping frog uses as its footholds.
        stamp('moss', { x: -side * 42, y: 37 }, 54, { width: width * 1.47, anchorY: 0.91 });
        for (let n = 0; n < 5; n++) {
            const x = side * range(-67, -11);
            stamp('feather', { x, y: 23, at: 0.14 }, range(44, 82),
                { angle: side * range(2.44, 3.87), folded: true });
        }
        add(side * 9, 6, width * 0.32, 0.28, true);
    } else {
        stamp('moss', { x: 0, y: root + 14 }, floor ? 29 : root * 0.47,
            { width: width * 1.19, duration: 0.38 });
    }
    if (!floor) {
        add(far, -12, width * 0.25, 0.12, true);
        add(near, 0, width * 0.34, 0.06, true);
    }
    const count = conk ? 3 : floor ? 7 : 5;
    for (let n = 0; n < count; n++) {
        const a = (n + range(0.17, 0.83)) / count - 0.5;
        const h = floor ? (1 - Math.abs(a)) * height : (conk ? 7 : root * 0.71);
        add(width * a, root - h * range(0.56, 1), range(10, 18), range(0.17, 0.5));
    }
    if (!conk) {
        for (let j = 0; j < 11; j++) {
            const a = j % 2 ? 1 : -1;
            stamp(pick(['feather', 'heart', 'calathea']), { x: a * width * range(0.07, 0.55),
                y: root + 6, at: range(0.1, 0.58) }, range(14, 39), { angle: a * range(0.31, 1.3), folded: true });
        }
    }
    return { paint: brush.paint, near, far, perch: 0, caps: hued, bend: 0,
        depth: floor ? -3 : conk ? -3.48 : -3.89,
        bounds: { left: -206, top: -119, width: 412, height: 264 } };
}
