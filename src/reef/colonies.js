import { makeCoral } from './coral.js';
import { makeTidepool } from './tidepool.js';
import { paintShelf, sand } from './rocks.js';
import { makePorites } from './polyps.js';
import { WIDTH, HEIGHT } from './layout.js';

const tidepool = new Set(['clam', 'star', 'urchin', 'ribbons', 'kelp', 'crab']);

export function makeColony(patch, art) {
    const paint = tidepool.has(patch.species) ? makeTidepool(patch, art)
        : patch.species === 'porites' ? makePorites(patch)
        : makeCoral(patch, art);
    return (ctx, t) => {
        ctx.save();
        ctx.scale(patch.width * 0.5 * t, 9 * t);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, '#5b443859');
        g.addColorStop(1, '#66534800');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
        paint(ctx, t);
    };
}

export function paintLagoon(ctx, plan, art) {
    ctx.save();
    if (plan.seed & 1) {
        ctx.translate(WIDTH, 0);
        ctx.scale(-1, 1);
    }
    ctx.drawImage(art('lagoon'), 0, 0, WIDTH, HEIGHT);
    ctx.restore();
    sand(ctx, plan);
    plan.shelves.forEach((shelf, i) => paintShelf(ctx, { ...shelf, seed: plan.seed + i }, art));
}
