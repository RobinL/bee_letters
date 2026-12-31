import { grid } from './grid.js';

// The foot, its shadow and any small neighbours in front stay on the rock.
// Only the last few inches of a sea fan bend. Ribbons flex almost to the root.
const flex = { harp: 0.089, carnation: 0.06, candelabra: 0.046, fan: 0.082, anemone: 0.145, kelp: 0.115, ribbons: 0.158 };
const steps = 4;

export function createFrond(scene, image, patch, scale = 1) {
    const { species, x, y, seed } = patch;
    if (!flex[species]) return null;

    const { height } = image;
    const foot = Math.round(12 * scale);
    const base = height - foot;
    const hinge = species === 'fan' || species === 'anemone'
        ? Math.round((height - 2 * foot) * 0.5) : Math.round(10 * scale);
    const length = (base - hinge) / steps;
    const phase = y / 440 - x / 290;
    const ripple = (seed % 997) * 0.0063;
    const bend = Math.min(flex[species], 19 * scale / (base - hinge));
    let wake = 0;

    // Columns share the passing swell, with a smaller cross-current which
    // reaches each tip at a slightly different time.
    const columns = scene.sys.game.renderer.gl ? 4 : 1;
    const strips = Array.from({ length: columns }, () => new Float32Array(steps));
    const draw = columns === 1
        ? canvasFrond(image, strips[0], base, hinge, length)
        : webglFrond(image, strips, base, hinge, length);

    // Allow for the reduced phone texture and for the tips bending
    // out either side of the original painting.
    const half = image.width / (2 * scale) + 28;
    const above = base / scale + 1;
    const below = foot / scale + 1;

    const sway = (seconds, deltaMs, push = 0) => {
        wake += (push - wake) * (1 - Math.exp(-deltaMs / 180));
        // The phase comes from absolute time. A colony outside the
        // window rejoins the swell at the right instant on the way back.
        const view = scene.cameras?.main.worldView;
        if (view && (image.x + half < view.x || image.x - half > view.right ||
            image.y + below < view.y || image.y - above > view.bottom)) return;
        for (let row = 0; row < steps; row++) {
            const reach = (row + 1) / steps;
            const swell = 0.75 * Math.sin(seconds * 1.13 + phase - reach * 1.64);
            for (let i = 0; i < columns; i++) {
                const drift = 0.25 * Math.sin(seconds * 2.02 + ripple - reach * 2.9 + i * 1.34);
                strips[i][row] = reach * bend * (swell + drift + wake * 0.44);
            }
        }
        draw();
    };
    // Keep UVs and original bend geometry when swapping in a crisper painting.
    sway.surface = draw.surface;
    return sway;
}

function webglFrond(image, strips, base, hinge, length) {
    const { width, height } = image;
    const stride = strips.length;
    // These are screen-facing ribbons. Share the sprite batch with the
    // fish instead of sorting and projecting a 3D mesh for every frond.
    const { points, draw } = grid(stride - 1, steps + 1, (i, j) => {
        const u = i / (stride - 1);
        const rise = j ? hinge + (j - 1) * length : base - height;
        return { x: (u - 0.5) * width, y: -rise, u, v: (base - rise) / height };
    }, true);
    image.renderWebGL = draw;

    // Integrate tangent angles upward, keeping each strand the same length.
    const bend = () => {
        for (let i = 0; i < stride; i++) {
            for (let j = 0; j < steps; j++) {
                const slope = strips[i][j];
                const root = points[(j + 1) * stride + i];
                const tip = points[(j + 2) * stride + i];
                tip.x = root.x + length * slope;
                tip.y = root.y - length * Math.sqrt(1 - slope * slope);
            }
        }
    };
    bend.surface = image;
    return bend;
}

// The Canvas renderer can shear four adjoining bands of the same live
// painting directly into the game canvas without creating new textures.
function canvasFrond(image, slopes, base, hinge, length) {

    const { width, height } = image;
    image.renderCanvas = (renderer, src, camera) => {
        const source = image.texture.getSourceImage();
        const sy = source.height ? source.height / height : 1;
        const sw = source.width || width;
        camera.addToRenderList(src);
        const ctx = renderer.currentContext;
        ctx.save();
        camera.matrix.setToContext(ctx);
        ctx.globalAlpha = src.alpha * camera.alpha;
        ctx.translate(src.x - camera.scrollX, src.y - camera.scrollY);
        ctx.scale(src.scaleX, src.scaleY);
        ctx.translate(-width / 2, -base);
        const foot = base - hinge;
        ctx.drawImage(source, 0, foot * sy, sw, (height - foot) * sy, 0, foot, width, height - foot);
        let shift = 0;
        for (let i = 0; i < steps; i++) {
            const bottom = Math.round(foot - i * length);
            const top = Math.round(foot - (i + 1) * length);
            ctx.save();
            ctx.transform(1, 0, -slopes[i], 1, shift + bottom * slopes[i], 0);
            ctx.drawImage(source, 0, top * sy, sw, (bottom - top) * sy, 0, top, width, bottom - top);
            ctx.restore();
            shift += slopes[i] * (bottom - top);
        }
        ctx.restore();
    };
    const draw = () => {};
    draw.surface = image;
    return draw;
}
