import { gardenRandom } from '../garden/planting.js';

// Soft washes on a small transparent canvas. Light comes through the opening
// between the two crowns and stops at the far bank, behind all the actors.
export function makeLight(seed, opening) {
    const random = gardenRandom(seed ^ 0x3dca97);
    const { x, width } = opening;
    const palette = [
        { shade: '#063c49', light: '#fffada', mist: '#dcf6eb' },
        { shade: '#0b4151', light: '#ffefac', mist: '#ffeacb' },
        { shade: '#103357', light: '#eefcfd', mist: '#e3f0ff' }
    ][Math.floor(random() * 3)];
    const slope = (x < 672 ? 1 : -1) * (0.47 + random() * 0.71);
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
        wash(x, 23, width + 146, 193, palette.light + '51');
        wash(x + slope * 190, 208, 242, 88, palette.light + '3e');
        const light = ctx.createLinearGradient(0, 0, 0, 257);
        light.addColorStop(0, palette.light);
        light.addColorStop(0.52, palette.light + 'd4');
        light.addColorStop(1, palette.light + '00');
        ctx.fillStyle = light;
        for (const shaft of shafts) {
            const { left, span, alpha } = shaft;
            ctx.globalAlpha = alpha;
            const far = left + 257 * slope + (left - x) * 0.41;
            ctx.beginPath();
            ctx.moveTo(left, 0);
            ctx.lineTo(left + span, 0);
            ctx.lineTo(far + span * 1.41, 257);
            ctx.lineTo(far, 257);
            ctx.fill();
        }
    };
    return { x: 0, y: 0, paint, bounds: { left: 0, top: 0, width: 672, height: 384 } };
}
