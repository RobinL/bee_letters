import { randomStream } from './random.js';
import { makeClam } from './clam.js';

// Keep each painted plant rooted while the younger shoots open to either
// side. A big frond and its neighbours share the direction of the current.
export function makeTidepool({ species, seed, width, height }, art) {
    if (species === 'clam') return makeClam({ seed, width, height });
    const random = randomStream(seed);
    const range = (a, b) => a + random() * (b - a);
    const side = random() < 0.5 ? -1 : 1;
    const layers = [];

    function shoot(name, root, reach, size, delay) {
        const image = art(name);
        const h = height * size;
        const w = Math.min(h * image.width / image.height, width * (1 - 2 * Math.abs(reach)));
        const angle = Math.atan2((reach - root) * width, h);
        layers.push({ image, x: root * width, w, h, angle, delay, flip: random() < 0.5, plant: true });
    }

    if (species === 'ribbons' || species === 'kelp') {
        const other = species === 'ribbons' ? 'kelp' : 'ribbons';
        const lean = range(-0.07, 0.07);
        shoot(species, 0, lean, range(0.89, 1), 0);
        shoot(random() < 0.66 ? species : other, side * 0.09, side * 0.23 + lean,
            range(0.53, 0.84), range(0.09, 0.23));
        shoot(random() < 0.37 ? 'weed' : other, -side * 0.13, -side * 0.23 + lean,
            range(0.39, 0.68), range(0.23, 0.4));
        if (width > 70 && random() < 0.66) shoot('ribbons', 0, side * 0.1, range(0.26, 0.44), 0.47);
    } else {
        // One animal at its natural proportions. Occasionally let it peek
        // through a little seaweed, leaving the whole silhouette readable.
        if (random() < 0.55) {
            shoot(random() < 0.35 ? 'weed' : 'ribbons', side * 0.2, side * 0.29, range(0.46, 0.72), 0);
        }
        const image = art(species);
        const scale = Math.min(width / image.width, height / image.height) * range(0.84, 0.98);
        layers.push({
            image, x: 0, w: image.width * scale, h: image.height * scale,
            angle: range(-0.055, 0.055), delay: layers.length ? 0.16 : 0, flip: side > 0
        });
    }

    return (ctx, t) => {
        for (const { image, x, w, h, angle, delay, flip, plant } of layers) {
            if (t <= delay) continue;
            const p = Math.sin((t - delay) / (1 - delay) * Math.PI / 2);
            const spread = plant ? p * (0.56 + 0.44 * p) : p;
            const scuttle = species === 'crab' && !plant ? side * width * 0.33 * (1 - p) : 0;
            ctx.save();
            ctx.translate(x + scuttle, 0);
            ctx.rotate(angle * p);
            ctx.scale(flip ? -spread : spread, p);
            ctx.drawImage(image, -w / 2, -h, w, h);
            ctx.restore();
        }
    };
}
