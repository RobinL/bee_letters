import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

// The shelves sit just behind the feet of the colonies. Assemble them
// directly from the watercolour stones, with the long axis along the ledge.
export function paintShelf(ctx, { x, y, width, height, seed, arch }, art) {
    const random = randomStream(seed);
    const range = (lo, hi) => lo + random() * (hi - lo);
    function stone(name, cx, top, w, h, slope = 0) {
        ctx.save();
        ctx.translate(cx, top);
        ctx.rotate(slope);
        if (random() < 0.5) ctx.scale(-1, 1);
        ctx.drawImage(art(name), -w / 2, 0, w, h);
        ctx.restore();
    }

    if (arch) {
        // The feet reach right into the sand. Lean two shoulders towards
        // each other beneath a broad, shallow cap, leaving the water open.
        for (const side of [-1, 1]) {
            const foot = x + side * width * range(0.381, 0.403);
            const rise = range(46, 60);
            const run = 0.36 * width;
            stone('pillar', foot - side * run, y + 23, width * range(0.245, 0.261),
                Math.hypot(run, 94), -side * Math.atan2(run, 94));
            stone('pillar', foot, y + rise, width * range(0.316, 0.342),
                height - rise, -side * range(0.01, 0.065));
            const size = range(64, 89);
            stone('rock', foot + side * 8, y + height - size, 1.9 * size, size);
        }
        stone('boulder', x, y - 24, width * range(0.34, 0.43), height * range(0.215, 0.24));
        return;
    }

    if (Math.min(x, WIDTH - x) < 24) {
        // The background already has steps on both sides. Only extend a
        // step where the layout reaches further out, or above its top.
        const direction = x < WIDTH / 2 ? 1 : -1;
        const extent = width / 2;
        if (y > 520 || (y > 418 && extent < 91)) return;
        // Turn the flat bottom of the stone into the exposed cliff, so
        // its craggy face makes a little overhang above the next step.
        const h = extent + range(42, 47);
        const span = Math.max(353 - y, range(93, 121));
        const name = y < 308 ? 'boulder' : random() < 0.4 ? 'rock' : 'pillar';
        stone(name, x + direction * (h - 33), y + span * 0.2,
            span * 1.24, h, direction * Math.PI / 2);
        return;
    }

    if (y > 650) {
        // Only little outcrops disturb the pale sand of the foreground.
        const w = width * range(0.27, 0.52);
        const h = range(22, 39);
        const dx = range(-0.16, 0.16) * width;
        stone(random() < 0.66 ? 'rock' : 'boulder', x + dx, y - h * 0.33, w, h, range(-0.08, 0.08));
        if (random() < 0.62) stone('boulder', x - dx + w * 0.3, y + 9, range(21, 43), range(12, 21));
        return;
    }

    // Finale rocks are painted in local texture coordinates. Their base
    // must meet the sand even on the tallest, most distant pinnacle.
    const tall = width > 230;
    const h = height * (tall ? range(0.78, 0.93) : range(0.53, 0.71));
    const name = tall ? 'pillar' : random() < 0.53 ? 'boulder' : 'rock';
    stone(name, x, y - 23, tall ? h * range(0.83, 0.98) : width * range(0.71, 0.96), h, range(-0.07, 0.07));
}
