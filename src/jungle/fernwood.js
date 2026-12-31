import { gardenRandom } from '../garden/planting.js';
import { seasonFor } from './seasons.js';

// A frond arches out of its crown, then curls down under its own weight.
// Draw the two rows of pinnae along the local tangent of this curve.
function frond(ctx, random, across, up, sag) {
    const ribs = 13 + Math.round(8 * random());
    const long = 0.18 * Math.hypot(across, up);
    const handle = (0.16 + 0.32 * random()) * across;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(handle, -up, across, sag - up);
    ctx.lineWidth = 1.2;
    ctx.stroke();
    for (let i = 1; i < ribs; i++) {
        const t = i / ribs, u = 1 - t;
        const x = 2 * t * u * handle + t * t * across;
        const y = t * (sag * t - up * (2 - t));
        const angle = Math.atan2(sag * t - up * u, handle * u + t * (across - handle));
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        for (const side of [-1, 1]) {
            const r = long * (0.77 + 0.35 * random()) * Math.sin(Math.PI * Math.pow(t, 0.63)) ** 0.64;
            const tip = r * (0.3 + t * 0.73);
            const bend = side * r;
            ctx.beginPath();
            ctx.moveTo(-1.8, 0);
            ctx.quadraticCurveTo(-0.1 * r, bend * 0.56, tip, bend);
            ctx.quadraticCurveTo(0.43 * r, bend * 0.6, 1.8, 0);
            ctx.fill();
        }
        ctx.restore();
    }
}

export function planFernwood(seed, ridge) {
    const random = gardenRandom(seed ^ (ridge ? 0xcc8708c8 : 0x2fd3227));
    const ferns = [];
    // Reserve the lit path in the painting. Individual crowns on either
    // slope become smaller and paler towards the vanishing point.
    const gap = 132 + random() * 93;
    const centre = 618 + 104 * random();
    for (const side of [-1, 1]) {
        let dx = gap + (ridge ? 98 : 0);
        while (dx < 525) {
            const x = centre + side * dx;
            const y = 676 - ((x - 672) / 67) ** 2;
            const span = (0.78 + random() * 0.38) * (36 + dx * (ridge ? 0.19 : 0.13));
            const height = span * (0.51 + random() ** 2 * 1.04);
            ferns.push({ x, y, span, height, seed: Math.floor(random() * 2 ** 32) });
            dx += span * (0.53 + random() * 0.83);
        }
    }
    return ferns;
}

function tree(ctx, { x, y, span, height, seed }) {
    const random = gardenRandom(seed);
    const lean = span * (random() - 0.5) * 0.34;
    ctx.save();
    ctx.translate(x, y - height);
    ctx.beginPath();
    ctx.moveTo(-4, 0);
    ctx.quadraticCurveTo(lean, height * 0.61, lean - 11, height);
    ctx.lineTo(lean + 9, height);
    ctx.quadraticCurveTo(lean + 7, height * 0.5, 4, 0);
    ctx.fill();
    for (let i = -5; i <= 5; i++) {
        const across = span * (i + random() - 0.5) / 5;
        const up = (span - Math.abs(across) * 0.51) * (0.48 + random() * 0.51);
        frond(ctx, random, across, up, span * (0.61 * (i / 5) ** 2 + random() * 0.38));
    }
    ctx.restore();
}

export function createFernwood(landscape) {
    const { scene, offsetX, seed } = landscape;
    const colour = seasonFor(seed).shade;
    const layers = [0, 1].map(ridge => {
        const trees = planFernwood(seed, ridge);
        const group = scene.add.container(offsetX, 0).setDepth(-5.904 + ridge * 0.001);
        const layer = landscape.layer(group, {
            x: 0, y: 0, diffuse: true, bounds: { left: 0, top: 57, width: 672, height: 285 },
            paint(ctx) {
                ctx.scale(0.5, 0.5);
                for (const fern of trees) tree(ctx, fern);
                ctx.globalCompositeOperation = 'source-in';
                const mist = ctx.createLinearGradient(0, 272, 0, 674);
                mist.addColorStop(0, colour + '03');
                mist.addColorStop(0.49, colour + '21');
                mist.addColorStop(0.76, colour + '3a');
                mist.addColorStop(0.99, colour + '00');
                ctx.fillStyle = mist;
                ctx.fillRect(0, 0, 1344, 768);
            }
        });
        layer.render(1);
        return layer.image.setScale(2 / landscape.paintScale);
    });
    return (t, dusk) => {
        layers[0].setX(2 * Math.sin(t * 0.48)).setAlpha(0.59 + dusk * 0.24);
        layers[1].setX(3 * Math.sin(t * 0.53 - 0.74)).setAlpha(0.92);
    };
}
