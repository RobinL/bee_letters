import { gardenRandom } from '../garden/planting.js';
import { seasonFor } from './seasons.js';

// Soft washes on a small transparent canvas. Light comes through the opening
// between the two crowns and stops at the far bank, behind all the actors.
export function makeLight(seed, opening, background = 'river') {
    const random = gardenRandom(seed ^ 0x3dca97);
    const { x, width } = opening;
    const palette = seasonFor(seed);
    // Follow the painted shafts in the glade, and the stream mouth in the marsh.
    const slope = background === 'canopy' ? -0.57 - random() * 0.36
        : background === 'creek' ? (672 - x) / 180 : (x < 672 ? 1 : -1) * (0.47 + random() * 0.71);
    const reach = background === 'canopy' ? 635 : 257;
    const shafts = Array.from({ length: 18 }, () => ({
        left: x + (random() - 0.5) * width,
        span: 6 + 39 * random(),
        alpha: 0.025 + random() * 0.083
    }));
    const paint = ctx => {
        ctx.scale(0.5, 0.5);
        function wash(cx, cy, w, h, colour) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.scale(w, h);
            const mist = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
            mist.addColorStop(0, colour);
            mist.addColorStop(1, colour.slice(0, 7) + '00');
            ctx.fillStyle = mist;
            ctx.fillRect(-1, -1, 2, 2);
            ctx.restore();
        }
        // The trees cast the deepest shadows in the two coves.
        for (const edge of [0, 1344]) {
            wash(edge, 42, 685, 358, palette.shade + 'ad');
            wash(edge, 355, 269, 596, palette.shade + '7c');
            wash(edge, 705, 538, 183, palette.shade + '50');
        }
        wash(660, 108, 528, 146, palette.mist + '54');
        if (palette.name === 'mist') {
            wash(662, 156, 780, 113, palette.mist + 'a2');
            wash(620, 478, 920, 560, '#81dad646');
        } else if (palette.name === 'fruit') {
            wash(619, 301, 771, 570, palette.light + '50');
        }
        wash(x, 23, width + 146, 193, palette.light + '51');
        wash(x + slope * 190, 208, 242, 88, palette.light + '3e');
        const light = ctx.createLinearGradient(0, 0, 0, reach);
        light.addColorStop(0, palette.light);
        light.addColorStop(0.52, palette.light + 'd4');
        light.addColorStop(1, palette.light + '00');
        ctx.fillStyle = light;
        for (const shaft of shafts) {
            const { left, span, alpha } = shaft;
            ctx.globalAlpha = alpha;
            const far = left + reach * slope + (left - x) * 0.41;
            ctx.beginPath();
            ctx.moveTo(left, 0);
            ctx.lineTo(left + span, 0);
            ctx.lineTo(far + span * 1.41, reach);
            ctx.lineTo(far, reach);
            ctx.fill();
        }
    };
    return { x: 0, y: 0, paint, diffuse: true, bounds: { left: 0, top: 0, width: 672, height: 384 } };
}
