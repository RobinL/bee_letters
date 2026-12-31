import { paintFinished } from './colonies.js';
import { planReef, WIDTH, HEIGHT } from './layout.js';
import { paintWater } from './water.js';
import { paintClownfish, paintTurtle } from './fish.js';

// A small fixed diorama for the map picker, using the in-game painters.
export function paintPreview(ctx, width, height) {
    ctx.save();
    ctx.scale(width / WIDTH, height / HEIGHT);
    const plan = planReef(24, 77);
    paintWater(ctx, plan);
    for (const p of plan.answers.flat().filter(p => p.y >= 630 && p.width > 113)) {
        paintFinished(ctx, { ...p, height: p.height * 1.65, width: p.width * 1.6, y: 798 });
    }
    ctx.translate(584, 338);
    ctx.scale(1.74, 1.81);
    paintTurtle(ctx);
    ctx.translate(274, 47);
    ctx.scale(-1.45, 1.5);
    paintClownfish(ctx);
    ctx.restore();
}
