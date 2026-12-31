import { makeCoral } from './coral.js';
import { makeTidepool } from './tidepool.js';
import { paintShelf } from './rocks.js';
import { paintWater } from './water.js';

const tidepool = new Set(['clam', 'star', 'urchin', 'ribbons', 'kelp', 'crab']);

export function makeColony(patch) {
    const paint = tidepool.has(patch.species) ? makeTidepool(patch) : makeCoral(patch);
    return (ctx, t) => {
        ctx.save();
        ctx.scale(patch.width * 0.52 * t, 11 * t);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, '#111939d3');
        g.addColorStop(1, '#121b4200');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
        paint(ctx, t);
    };
}

export function paintLagoon(ctx, plan) {
    paintWater(ctx, plan);
    plan.shelves.forEach((shelf, i) => paintShelf(ctx, { ...shelf, seed: plan.seed + i }));
}

export function paintFinished(ctx, patch) {
    ctx.save();
    ctx.translate(patch.x, patch.y);
    makeColony(patch)(ctx, 1);
    ctx.restore();
}
