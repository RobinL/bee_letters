import { border } from './borders.js';
import { flowerGroup, makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { climber } from './climbers.js';
import { roots, greens } from './rows.js';
import { bush } from './fruit.js';
import { berries, berryKinds } from './berries.js';
import { orchard, orchardKinds } from './orchard.js';
import { kitchen, kitchenKinds } from './kitchen.js';
import { sweetcorn } from './sweetcorn.js';
import { cucurbit } from './cucurbits.js';
import { grapevine } from './grapes.js';
import { potatoes } from './potatoes.js';
import { herb } from './herbs.js';
import { rootSystem } from './roots.js';

function seedLeaves({ custom, range }, species, art) {
    const narrow = ['carrot', 'parsnip', 'beet', 'tomato', 'pepper'].includes(species);
    const length = ['pumpkin', 'courgette', 'watermelon'].includes(species) ? 38 : narrow ? 21 : 17;
    const angle = range(-0.16, 0.16);
    const pair = art('cotyledons');
    custom((ctx, t) => {
        if (t <= 0.05 || t >= 0.49) return;
        const size = Math.min(1, (t - 0.05) / 0.12, (0.49 - t) / 0.14);
        ctx.save();
        ctx.rotate(angle);
        ctx.scale(size, size);
        if (!narrow && !['radish', 'turnip', 'cabbage', 'purple'].includes(species)) {
            ctx.drawImage(pair, -length, -length * 1.58, length * 2, length * 1.58);
        } else {
            ctx.beginPath();
            ctx.moveTo(0, 1);
            ctx.lineTo(0, -13);
            ctx.strokeStyle = species === 'beet' ? '#b04d45' : '#668337';
            ctx.lineWidth = 2;
            ctx.stroke();
            ctx.translate(0, -13);
            for (let side = 0; side < 2; side++) {
                ctx.scale(-1, 1);
                ctx.beginPath();
                ctx.moveTo(0, 0);
                if (narrow) {
                    ctx.quadraticCurveTo(5, -10, 22, -12);
                    ctx.quadraticCurveTo(13, -2, 0, 0);
                } else {
                    ctx.bezierCurveTo(-1, -11, 7, -20, 12, -12);
                    ctx.bezierCurveTo(21, -14, 21, 2, 0, 0);
                }
                ctx.fillStyle = side ? '#92af41' : '#b6c94f';
                ctx.fill();
                ctx.strokeStyle = '#57712d';
                ctx.lineWidth = 0.95;
                ctx.stroke();
            }
        }
        ctx.restore();
    });
}

function taproot(plot, brush, art) {
    const { species, cultivar = species, height, width } = plot;
    const carrot = species === 'carrot';
    const long = carrot || species === 'parsnip';
    const root = art(cultivar);
    const length = Math.min(brush.range(long ? 72 : 59, long ? 81 : 73), width * 0.91 * root.height / root.width);
    const lean = brush.range(-0.065, 0.065);
    brush.custom(rootSystem(plot, length + 4, lean));
    brush.custom((ctx, t) => {
        if (t < 0.27) return;
        // Length is established before the shoulder fills out.
        const swell = Math.min(1, (t - 0.27) / 0.73);
        const h = length * (0.38 + 0.62 * Math.min(1, swell * 1.53));
        const w = length * root.width / root.height * (0.05 + 0.95 * swell);
        ctx.save();
        ctx.rotate(lean);
        ctx.drawImage(root, -w / 2, -2, w, h);
        ctx.restore();
    });
    const angles = long ? [-0.54, 0.52, 0.02, -0.26, 0.33] : [-0.9, 0.88, -0.06, -0.5, 0.38];
    // On a close planting the fronds grow more upright. Keep their
    // length and the shape of the storage root independent of the fan.
    const spread = height * (long ? 1 : 1.15);
    const fan = plot.row ? Math.min(1, (plot.row.pitch - 10) / spread) : 1;
    angles.forEach((a, i) => {
        const tilt = a + brush.range(-0.1, 0.1);
        const angle = tilt * fan;
        const h = height * (1 - Math.abs(tilt) * 0.39) * brush.range(0.84, 1);
        const p = { x: 0, y: 2, at: 0.17 + i * 0.083 };
        brush.stamp(species + '-leaf', p, h, { width: h * (carrot ? 0.47 : 0.56) * (0.3 + 0.7 * fan),
            angle, unfold: angle * 0.9, folded: true, duration: 0.34 });
    });
    return {
        harvest: { key: cultivar, leaf: species + '-leaf',
            x: -Math.sin(lean) * (length * 0.5 - 2), y: Math.cos(lean) * (length * 0.5 - 2),
            height: length, angle: lean },
        paint(ctx, t, picked) {
            if (!picked) brush.paint(ctx, t);
        }
    };
}

function rosette({ species, height, width }, brush, art) {
    const loose = species === 'lettuce';
    const { stamp, range, pick } = brush;
    const head = art(species);
    const length = Math.min(height * (loose ? 0.64 : 0.71), width * 0.96 * head.height / head.width);
    const angle = range(-0.2, 0.2);
    const side = pick([-1, 1]);
    const count = pick([8, 9, 10]);
    // The first four wrapper leaves stay on the stalk. The upper whorl
    // cups the developing heart, and comes away when the head is cut.
    for (let i = 0; i < count; i++) {
        if (i === 4) brush.pivot({ x: 0, y: 0 }, length);
        const rank = i / (count - 1);
        const tilt = (i % 2 ? -side : side) * (1.34 - rank * 1.25) + range(-0.12, 0.12);
        const h = Math.min(height * range(0.53, 0.76), width * (0.53 + rank * 0.41));
        stamp(species + '-leaf', { x: 0, y: -4 * rank, at: 0.14 + rank * 0.43 }, h,
            { angle: tilt, unfold: tilt * 0.84, width: h * 0.74, duration: 0.31, folded: true });
    }
    const [heart] = brush.takeStems();
    return {
        harvest: { x: 0, y: 4 - length / 2, key: species, angle, height: length },
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            if (picked) {
                ctx.fillStyle = species === 'purple' ? '#eed1df' : '#f6f3c3';
                ctx.beginPath();
                ctx.ellipse(0, -3, width * 0.098, 3.6, angle, 0, 2 * Math.PI);
                ctx.fill();
                return;
            }
            heart.paint(ctx, t);
            if (t <= 0.48) return;
            const size = (t - 0.48) / 0.52;
            const h = length * size ** 0.74;
            const w = h * head.width / head.height;
            ctx.save();
            ctx.translate(0, 4 - h / 2);
            ctx.rotate(angle);
            ctx.drawImage(head, -w / 2, -h / 2, w, h);
            ctx.restore();
        }
    };
}

// Borage, calendula and daisies at the edges provide nectar even after
// fruit set. The large sunflowers have individual rays from the letter art.
function companion({ species, height, width }, brush) {
    // Reuse the Garden's branching and petal painters in the foreground.
    // Keep the miniature plants at the fence low enough to see the fruit.
    if (height > 70 && !['borage', 'marigold'].includes(species)) {
        flowerGroup(brush, species, width, height);
        const flowers = brush.flowers.map(({ x, y }) => ({
            x, y, open: 0.58 + 0.18 * Math.min(1, -y / height), close: 2
        }));
        return { flowers, paint: (ctx, t) => brush.paint(ctx, t) };
    }
    const { shoot, stamp, range, head } = brush;
    const flowers = [];
    const count = 5;
    for (let i = 0; i < count; i++) {
        const dx = (0.5 - i / (count - 1)) * width * 0.65;
        const length = height * range(0.47, 0.92);
        const cane = shoot({ x: dx * 0.46, y: 0, at: i * 0.045 + 0.04 },
            { x: dx * 0.3 + range(-9, 9), y: -length * 0.73 },
            { x: dx, y: -length }, 2, 0.45);
        for (let j = 0; j < 6; j++) {
            const angle = (j % 2 ? -1 : 1) * range(0.54, 1.47);
            const h = length * (0.34 - j * 0.031);
            const key = species === 'borage' ? 'radish-leaf' : 'pepper-leaf';
            stamp(key, cane(0.16 + j * 0.12), h, { angle, unfold: angle, folded: true });
        }
        const tip = cane(1);
        const size = range(0.2, 0.32) * height;
        if (species === 'daisy') {
            head(species, tip, size, range(-0.31, 0.31));
        } else {
            stamp(species, tip, size, { angle: range(-0.34, 0.34), anchorY: 0.57, folded: true });
        }
        flowers.push({ x: dx, y: -length, open: tip.at + 0.18, close: 2 });
    }
    return { flowers, paint: (ctx, t) => brush.paint(ctx, t) };
}

export function makeCrop(plot, art) {
    const { species } = plot;
    if (species === 'pea' || species === 'bean') return climber(plot, art);
    const brush = makeBrush(gardenRandom(plot.seed), art, 0);
    if (plot.border) return border(plot, brush);
    if (species === 'dill' || species === 'basil') return herb(plot, brush);
    if (plot.companion) return companion(plot, brush);
    if (orchardKinds.includes(species)) return orchard(plot, brush, art);
    if (berryKinds.includes(species)) return berries(plot, brush, art);
    if (kitchenKinds.includes(species)) return kitchen(plot, brush, art);
    if (species === 'sweetcorn') return sweetcorn(plot, brush, art);
    if (species === 'grape') return grapevine(plot, brush, art);
    if (species === 'potato') return potatoes(plot, brush, art);
    if (species !== 'cucumber') seedLeaves(brush, species, art);
    if (roots.includes(species)) return taproot(plot, brush, art);
    if (greens.includes(species)) {
        brush.custom(rootSystem(plot));
        return rosette(plot, brush, art);
    }
    if (['pumpkin', 'cucumber', 'watermelon', 'courgette'].includes(species)) return cucurbit(plot, brush, art);
    return bush(plot, brush, art);
}
