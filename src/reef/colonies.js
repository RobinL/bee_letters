import { makeCoral } from './coral.js';
import { makeTidepool } from './tidepool.js';
import { paintShelf, sand } from './rocks.js';
import { makeSeaFan } from './seaFan.js';
import { makePorites } from './polyps.js';
import { WIDTH, HEIGHT } from './layout.js';

const tidepool = new Set(['clam', 'star', 'urchin', 'ribbons', 'kelp', 'crab']);

export function makeColony(patch, art) {
    // While the pearl is travelling, the growth scheduler has time to
    // prepare one colony at a time. Restored and still paintings can go
    // straight to full size without building any animated growth masks.
    const lace = patch.species === 'fan' && (patch.width > 168 || patch.seed % 4 === 0);
    const build = lace ? makeSeaFan : tidepool.has(patch.species) ? makeTidepool
        : patch.species === 'porites' ? makePorites : makeCoral;
    let paint;
    function render(ctx, t) {
        paint ??= build(patch, art);
        ctx.save();
        ctx.scale(patch.width * 0.5 * t, 9 * t);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, '#5b443859');
        g.addColorStop(1, '#66534800');
        ctx.fillStyle = g;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
        paint(ctx, t);
    }
    render.prepare = () => {
        paint ??= build(patch, art, true);
        return paint.prepare?.() ?? true;
    };
    return render;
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
