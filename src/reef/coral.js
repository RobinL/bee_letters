import { randomStream } from './random.js';
import { makeSpires, spires } from './spires.js';

const branching = new Set(['staghorn', 'lavender', 'fan', 'table', 'anemone', 'weed']);
const masks = new WeakMap();

function surface(width, height) {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(width));
    canvas.height = Math.max(1, Math.round(height));
    return canvas.getContext('2d', { willReadFrequently: true });
}

// Trace a route from the foot of the actual painting to every tip. Crossing
// clear water costs more than following a branch, but a break in the ink
// won't leave a detached tuft behind. Compute this once per cutout.
function traceBranches(image) {
    const scale = 104 / Math.max(image.width, image.height);
    const mask = surface(image.width * scale, image.height * scale);
    const { width, height } = mask.canvas;
    mask.drawImage(image, 0, 0, width, height);
    const pixels = mask.getImageData(0, 0, width, height);
    const painted = i => pixels.data[i * 4 + 3] > 52;
    const arrival = new Uint16Array(width * height);
    const resistance = new Uint8Array(arrival.length);
    let root = 0, nearest = Infinity;
    for (let i = 0; i < arrival.length; i++) {
        const x = i % width, y = Math.floor(i / width);
        const distance = height - y + Math.abs(x - width / 2) * 0.42;
        // Neighbouring shoots reach their tips at slightly different times.
        resistance[i] = painted(i) ? Math.round(3 + Math.sin(x * 0.28 + y * 0.16)) : 18;
        if (painted(i) && distance < nearest) {
            root = i;
            nearest = distance;
        }
    }

    // A diagonal step takes roughly √2 times as long as a straight one.
    // The longest single step costs 7 x 18. Once the current wave is
    // empty its bucket can be reused, bounding transient allocations.
    const waves = Array.from({ length: 128 }, () => []);
    const bucket = step => waves[step % waves.length];
    arrival[root] = 1;
    bucket(1).push(root);
    let last = 1, limit = 1;
    function visit(i, distance, step) {
        if (i < 0 || i >= arrival.length) return;
        const at = step + distance * resistance[i];
        if (arrival[i] && arrival[i] <= at) return;
        arrival[i] = at;
        bucket(at).push(i);
        if (at > limit) limit = at;
    }
    for (let step = 1; step <= limit; step++) {
        const wave = bucket(step);
        for (let j = 0; j < wave.length; j++) {
            const i = wave[j];
            if (arrival[i] !== step) continue;
            if (painted(i)) last = step;
            visit(i - width, 5, step);
            visit(i + width, 5, step);
            if (i % width) {
                visit(i - 1, 5, step);
                visit(i - 1 - width, 7, step);
                visit(i - 1 + width, 7, step);
            }
            if (i % width < width - 1) {
                visit(i + 1, 5, step);
                visit(i + 1 - width, 7, step);
                visit(i + 1 + width, 7, step);
            }
        }
        wave.length = 0;
    }

    // Interpolate the small timing mask once. Keep the pigment for
    // each colour form in a separate buffer. Only the alpha bytes need
    // changing on an animation frame, with no image scaling or blending.
    for (let i = 0; i < arrival.length; i++) pixels.data[4 * i + 3] = arrival[i] * 255 / last;
    mask.putImageData(pixels, 0, 0);
    const frame = surface(width * 2, height * 2);
    const w = frame.canvas.width, h = frame.canvas.height;
    frame.drawImage(mask.canvas, 0, 0, w, h);
    function alpha(image) {
        const result = new Uint8Array(w * h);
        for (let i = 0; i < result.length; i++) result[i] = image.data[i * 4 + 3];
        return result;
    }
    const times = alpha(frame.getImageData(0, 0, w, h));
    const colours = new WeakMap();
    return (progress, colour) => {
        if (!colours.has(colour)) {
            frame.clearRect(0, 0, w, h);
            frame.drawImage(colour, 0, 0, w, h);
            const paint = frame.getImageData(0, 0, w, h);
            colours.set(colour, { paint, opacity: alpha(paint) });
        }
        const { paint, opacity } = colours.get(colour);
        const fade = 0.09 * 255;
        const front = progress * (255 + fade);
        for (let i = 0; i < times.length; i++) {
            if (!opacity[i]) continue;
            paint.data[i * 4 + 3] = opacity[i] * Math.min(1, (front - times[i]) / fade);
        }
        frame.putImageData(paint, 0, 0);
        return frame.canvas;
    };
}

function sprout(image, colour, p) {
    if (!masks.has(image)) masks.set(image, traceBranches(image));
    return masks.get(image)(p, colour);
}

// Each of these species has a second colour form on cooler reefs. Keep
// the luminance of the watercolour and share its growth mask. One small
// canvas per source image suffices, regardless of the number of colonies.
const washes = { plate: '#509aab', finger: '#dc4767', table: '#9474b2',
    fan: '#6655ad', sponge: '#4485ad', anemone: '#4fbd9b', brain: '#60ac91' };
const variants = new WeakMap();
function wash(image, pigment) {
    if (!variants.has(image)) {
        const ctx = surface(image.width, image.height);
        ctx.drawImage(image, 0, 0);
        ctx.globalCompositeOperation = 'color';
        ctx.globalAlpha = 0.76;
        ctx.fillStyle = pigment;
        ctx.fillRect(0, 0, image.width, image.height);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(image, 0, 0);
        variants.set(image, ctx.canvas);
    }
    return variants.get(image);
}

const companions = {
    antler: ['sponge', 'anemone', 'plate'],
    candelabra: ['plate', 'brain', 'anemone'],
    carnation: ['sponge', 'brain', 'plate'],
    harp: ['anemone', 'brain', 'finger'],
    staghorn: ['sponge', 'anemone', 'brain'],
    lavender: ['plate', 'finger', 'anemone'],
    fan: ['sponge', 'brain', 'finger'],
    table: ['sponge', 'anemone', 'brain'],
    finger: ['lavender', 'anemone', 'sponge'],
    plate: ['brain', 'sponge', 'anemone'],
    brain: ['plate', 'anemone', 'finger'],
    sponge: ['plate', 'brain', 'finger'],
    anemone: ['sponge', 'brain', 'finger']
};

export function makeCoral(patch, art, animated = false) {
    const { species, width, height, shade, seed } = patch;
    const random = randomStream(seed);
    const range = (a, b) => a + (b - a) * random();
    const pick = list => list[Math.floor(random() * list.length)];
    const cool = ['plum', 'lilac', 'sky', 'opal'].includes(shade);
    const main = species === 'staghorn' && random() < (cool ? 0.8 : 0.2) ? 'lavender' : species;
    const layers = [];

    // Fit the tilted silhouette, allowing only a little stretch. Anchor
    // each foot separately so adjacent sprays open in different directions.
    function plant(name, span, rise, offset, y, tilt, start, duration) {
        const image = art(name);
        const colour = cool && name === main && washes[name] ? wash(image, washes[name]) : image;
        const w = width * span, h = height * rise;
        const natural = image.width / image.height;
        const aspect = Math.max(natural * 0.83, Math.min(natural * 1.17, w / h));
        // Keep even the lower corner within five pixels of the foot.
        const angle = Math.sign(tilt) * Math.min(Math.abs(tilt), 2 * (5 - y) / w);
        const sin = Math.sin(angle), cos = Math.cos(angle);
        const high = Math.min(w / (aspect * cos + Math.abs(sin)), h / (cos + aspect * Math.abs(sin) / 2));
        const wide = high * aspect;
        const margin = (width - wide * cos - high * Math.abs(sin)) / 2;
        const x = Math.max(-margin, Math.min(margin, width * offset)) - high * sin / 2;
        const flip = pick([-1, 1]);
        const branches = branching.has(name) && high > 43;
        if (animated && branches && !masks.has(image)) masks.set(image, traceBranches(image));
        layers.push((ctx, t) => {
            if (t <= start) return;
            const p = Math.min(1, (t - start) / duration);
            const open = Math.sin(p * Math.PI / 2);
            const size = branches ? 0.58 + open * 0.42 : open;
            const source = branches && p < 1 ? sprout(image, colour, p * (1.2 - 0.2 * p)) : colour;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle * open);
            ctx.scale(flip * size * (0.76 + open * 0.24), size);
            ctx.drawImage(source, -wide / 2, -high, wide, high);
            ctx.restore();
        });
    }

    const side = pick([-1, 1]);
    const generated = spires.has(main);
    const habit = width < 88 ? 'single' : generated ? pick(['fringe', 'mixed', 'mixed'])
        : pick(['single', 'twins', 'fringe', 'mixed', 'mixed']);
    const fork = branching.has(main) && width > 126 && habit === 'fringe';
    if (fork) {
        plant(main, range(0.51, 0.69), range(0.64, 0.87), side * 0.21, -3,
            side * range(0.08, 0.24), 0.17, 0.74);
    }
    if (habit === 'fringe' || habit === 'mixed') {
        const weed = pick(['kelp', 'ribbons', 'weed']);
        plant(weed, range(0.28, 0.44), range(0.64, 0.92), -side * 0.32,
            -3, -side * range(0.09, 0.28), range(0.09, 0.23), 0.57);
    }
    const twins = habit === 'twins';
    const divided = twins || fork;
    if (generated) layers.push(makeSpires(patch));
    else plant(main, divided ? range(0.7, 0.85) : range(0.87, 1), 1,
        divided ? -side * 0.16 : range(-0.08, 0.08), 0, range(-0.12, 0.12), 0, range(0.83, 1));

    if (twins || habit === 'mixed') {
        const low = twins ? main : pick(companions[main]);
        plant(low, range(0.34, 0.53), twins ? range(0.53, 0.77) : range(0.32, 0.52),
            side * range(0.22, 0.36), 2, side * range(0.07, 0.24), range(0.26, 0.4), 0.59);
        if (width > 135 && random() < 0.55) {
            plant(low, range(0.18, 0.29), range(0.2, 0.34), side * 0.1, 3,
                -side * 0.11, range(0.52, 0.62), 0.38);
        }
    }
    return (ctx, t) => {
        for (const layer of layers) layer(ctx, t);
    };
}
