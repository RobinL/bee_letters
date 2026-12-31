import { WIDTH } from './layout.js';

// The brushstrokes in lagoon.webp run diagonally down to the left. Trace
// each shaft from its x at y=80, following its slope, spread and falloff.
const lagoon = [
    { x: 206, slope: 0.83, radius: 24, end: 194 },
    { x: 298, slope: 0.86, radius: 23, end: 238 },
    { x: 396, slope: 0.82, radius: 45, end: 320 },
    { x: 478, slope: 0.69, radius: 33, end: 307 },
    { x: 536, slope: 0.61, radius: 26, end: 346 },
    { x: 584, slope: 0.53, radius: 20, end: 256 },
    { x: 804, slope: 0.50, radius: 39, end: 348 },
    { x: 944, slope: 0.53, radius: 22, end: 253 }
];
// In the nursery leave the warm roots undisturbed. Above the channel
// the much shorter streaks of reflected light run closer to the surface.
const rays = {
    lagoon,
    mangroves: [
        { x: 400, slope: 0.84, radius: 41, end: 248 },
        { x: 480, slope: 0.74, radius: 29, end: 314 },
        { x: 542, slope: 0.67, radius: 30, end: 323 },
        { x: 664, slope: 0.65, radius: 19, end: 279 },
        { x: 752, slope: 0.48, radius: 38, end: 218 },
        { x: 876, slope: 0.49, radius: 27, end: 240 },
        { x: 968, slope: 0.44, radius: 24, end: 218 },
        { x: 1126, slope: 0.52, radius: 22, end: 223 }
    ],
    passage: [
        { x: 128, slope: 0.9, radius: 27, end: 154 },
        { x: 222, slope: 0.85, radius: 36, end: 235 },
        { x: 288, slope: 0.68, radius: 22, end: 244 },
        { x: 372, slope: 0.78, radius: 35, end: 283 },
        { x: 478, slope: 0.66, radius: 20, end: 260 },
        { x: 570, slope: 0.6, radius: 32, end: 239 },
        { x: 752, slope: 0.55, radius: 30, end: 218 },
        { x: 1036, slope: 0.49, radius: 19, end: 204 }
    ]
};
// The original washes are 1659 × 948. Keep their detail, and leave a
// little extra room for the painted shells and grass without allocating
// a full-screen texture at the device's potentially much higher DPR.
export function waterScale(density = 1) {
    if (density <= 1.1) return 1;
    return density <= 1.25 ? 1.25 : 1.5;
}
const sun = [255, 245, 205];

function smooth(t) {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
}

// Lift just the warm pigment out of the water once. The blue wash, paper
// grain, bubbles and shadows stay still. Invert source-over so that drawing
// the light in its original position restores the original painting.
function separateLight(water, atlas, flipped, shafts, grid) {
    const { scale, w, h, pivot, unit } = grid;
    const width = WIDTH * scale;
    shafts.forEach(({ x, slope, radius, end }, i) => {
        const start = (i % 4) * w + Math.floor(i / 4) * h * w * 4;
        const origin = Math.round(x * scale) - pivot * 2;
        // One cell in the atlas always covers a 2 × 2 group of physical
        // water pixels. The position of the painted beam stays in world
        // units, including in a mirrored lagoon.
        for (let v = 4 * scale; v * unit < end; v++) {
            const y = v * unit;
            const centre = pivot * unit - (y - 80) * slope;
            const spread = radius + 0.078 * Math.max(0, y - 80);
            const edge = smooth((end - y) / 93);
            const crest = (0.36 + 0.64 * smooth((y - 8) / 54)) * smooth((y - 8) / 20);
            const from = Math.max(2, Math.floor((centre - spread) / unit));
            for (let u = from; u < w - 1 && u * unit < centre + spread; u++) {
                const px = origin + u * 2;
                if (px < 0 || px + 1 >= width) continue;
                const at = (v * 2 * width + (flipped ? width - px - 2 : px)) * 4;
                const side = smooth(Math.min((1 - Math.abs(u * unit - centre) / spread) * 2.4,
                    (w - 1 - u) / (8 * scale)));
                // Warm white has more red than blue. Ambient light gets
                // warmer towards the sand, even outside the sunbeams.
                const warmth = (water[at] + water[at + 4] - water[at + 2] - water[at + 6]) / 2
                    + 61 - y * 0.057;
                const light = Math.min(0.76, Math.max(0, warmth / 108)) * edge * side * crest;
                if (!light) continue;
                const index = 4 * (start + v * w * 4 + u);
                atlas[index + 3] = 255 * light / 0.8;
                const fraction = light / (1 - light);
                for (let c = 0; c < 3; c++) {
                    atlas[index + c] = sun[c];
                    const p = at + c;
                    const q = p + width * 4;
                    const average = (water[p] + water[p + 4] + water[q] + water[q + 4]) / 4;
                    const amount = fraction * (average - sun[c]);
                    water[p] += amount;
                    water[p + 4] += amount;
                    water[q] += amount;
                    water[q + 4] += amount;
                }
            }
        }
    });
}

// A long swell and a shorter ripple travel along the surface at different
// speeds. The changing slope steers the light. As adjacent paths converge,
// a shaft narrows and brightens. The deepest end sweeps the farthest.
export function refract({ image, x, anchor, unit = 2 }, time, sign) {
    const swell = time * 0.86 - x * 0.014;
    const ripple = time * 1.63 - x * 0.039;
    const focus = 0.66 * Math.cos(swell) + 0.34 * Math.cos(ripple);
    const slope = 0.054 * Math.sin(swell) + 0.026 * Math.sin(ripple);
    image.x = anchor - sign * (4.1 * Math.sin(swell) + 1.7 * Math.cos(ripple));
    image.y = 80 + 1.25 * Math.cos(swell);
    image.rotation = sign * slope;
    image.scaleX = sign * unit * (1 - 0.078 * focus);
    image.alpha = 0.8 + 0.18 * focus;
}

export function createSunlight(reef, water, images = []) {
    const { scene, offsetX, plan: { seed }, waterScale: scale = 1 } = reef;
    const grid = { scale, w: 168 * scale, h: 176 * scale, pivot: 128 * scale, unit: 2 / scale };
    const { w, h, pivot, unit } = grid;
    const texture = reef.canvas('reef-sunlight', w * 4, h * 2);
    const flipped = Boolean(seed & 1);
    const sign = flipped ? -1 : 1;
    const strip = water.getImageData(0, 0, WIDTH * scale, 2 * h);
    const atlas = texture.context.createImageData(w * 4, h * 2);
    const shafts = rays[reef.water] ?? lagoon;
    separateLight(strip.data, atlas.data, flipped, shafts, grid);
    water.putImageData(strip, 0, 0);
    texture.context.putImageData(atlas, 0, 0);
    texture.refresh();

    const beams = shafts.map(({ x, slope, radius, end }, i) => {
        const anchor = offsetX + (flipped ? WIDTH - x : x);
        // Crop the clear ends so short rays cost less to draw on phones.
        const left = Math.max(0, Math.floor(pivot - ((end - 80) * (slope + 0.078) + radius) / unit) - 1);
        const width = w - left;
        const height = Math.ceil(end / unit);
        texture.texture.add('ray' + i, 0, (i % 4) * w + left, Math.floor(i / 4) * h, width, height);
        const frame = 'ray' + i;
        if (images[i]) images[i].setTexture(texture.key, frame);
        else images[i] = scene.add.image(anchor, 80, texture.key, frame);
        const image = images[i].setOrigin((pivot - left) / width, 80 / unit / height).setDepth(-5.99).setScale(unit);
        return { image, anchor, x, unit };
    });
    const phase = (seed % 1000) / 40;
    function shine(seconds) {
        for (const beam of beams) refract(beam, seconds + phase, sign);
    }
    shine(reef.seconds ?? 0);
    return shine;
}
