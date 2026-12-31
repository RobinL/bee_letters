import { gardenRandom } from '../garden/planting.js';
import { paintShower, SHOWER } from './showerArt.js';
import { smooth } from './sky.js';
import { seasonFor } from './seasons.js';

const FALLS = 676;
const DURATION = 9.6;

export function weather(t) {
    return {
        shade: smooth(0, 1.46, t) * (1 - smooth(2.96, 5.14, t)),
        mist: smooth(0.9, 3.7, t) * (1 - smooth(5.64, 8.1, t)),
        bow: smooth(3.61, 5.34, t) * (1 - smooth(7.38, DURATION, t))
    };
}

// Plan impacts first, then trace the falling streaks back towards the sky.
// The far bank, the sheltered coves and the near water have different
// scales and speeds. Even the very first streak must clear the five logs.
export function planRain(seed) {
    const random = gardenRandom(seed ^ 0x7ab2c509);
    const range = (a, b) => a + random() * (b - a);
    const direction = random() < 0.5 ? -1 : 1;
    const drops = [];
    for (let i = 0; i < 120; i++) {
        const side = i % 6 === 0 ? 1 : i % 6 === 1 ? -1 : 0;
        const near = i % 6 === 2;
        const x = side ? 672 - side * range(554, 590) : near ? range(312, 986) : range(130, 1214);
        const y = side ? range(275, 463) : near ? range(627, 666) : range(193, 210);
        const length = near ? 34 : side ? 28 : 24;
        const top = near ? 584 + length : x > 955 ? 73 + length : 0;
        const slope = (side || direction) * range(0.045, 0.123);
        const speed = near ? range(472, 611) : side ? range(463, 588) : range(312, 472);
        // A passing curtain of rain moves across the bank in the breeze.
        const start = 0.37 + range(0, 2.92) + (0.5 + direction * (x / 1344 - 0.5)) * 0.82;
        const fall = (y - top) / speed;
        const scale = range(0.78, 1) * length / 36;
        const splash = near || (side !== 0 && random() < 0.61);
        drops.push({ x, y, slope, speed, start, fall, scale, splash });
    }
    const sheets = Array.from({ length: 7 }, (_, i) => ({
        x: 117 + i * 129 + range(-11, 11), scale: range(0.76, 0.98),
        frame: i % 2 ? 'fine' : 'sheet', speed: range(1.34, 1.91), phase: random()
    }));
    return { drops, direction, sheets };
}

function impact(draw, x, y, age, scale, splash, islands) {
    const p = age / 0.72;
    if (p >= 1) return;
    // A sandbar that has grown out of the river can catch the rain.
    // Leave a margin for the expanding ring and the low bank of moss.
    for (const bank of islands ?? []) {
        if (y < bank.y + 16 && Math.abs(x - bank.x) < bank.width / 2 + 34 * scale) return;
    }
    if (islands) draw('ring', x, y, scale * (0.17 + 0.89 * Math.sqrt(p)), 0.93 * (1 - p));
    if (!splash || age >= 0.21) return;
    for (const sign of [-1, 1]) {
        const u = age / (sign === 1 ? 0.21 : 0.17);
        if (u < 1) draw('bead', x + sign * 11 * u, y - 42 * u * (1 - u), scale * 0.28, 1 - u);
    }
}

function rain(draw, { drops, direction, sheets }, t, shade, islands) {
    // Break up the distant shower into bands of different heights. Each
    // fades into spray before reaching the open water.
    for (const sheet of sheets) {
        const p = (t * sheet.speed + sheet.phase) % 1;
        const x = sheet.x + direction * (p - 0.5) * 23;
        draw(sheet.frame, x, 7 + 150 * p, sheet.scale,
            0.86 * shade * Math.sin(Math.PI * p), -direction * 0.144);
    }
    for (const drop of drops) {
        const { x, y, slope, speed, start, fall, scale, splash } = drop;
        const age = t - start;
        if (age < 0 || age > fall + 0.72) continue;
        if (age < fall) {
            const dy = (fall - age) * speed;
            const shine = smooth(0, Math.min(0.08, fall * 0.46), age);
            draw('streak', x - dy * slope, y - dy, scale, shine * 0.92, -Math.atan(slope));
        } else impact(draw, x, y, age - fall, scale, splash, islands);
    }
}

// Pick a green tip from the mature painting once. Follow its own pivot
// and the parent canopy until the bead breaks away under its weight.
function leafTip(group, image, hanging) {
    const canvas = image.texture.getSourceImage();
    const { width, height } = canvas;
    const pixels = canvas.getContext('2d').getImageData(0, 0, width, height).data;
    for (let i = 0; i < width * height; i++) {
        const n = hanging ? width * height - 1 - i : i;
        const k = n * 4;
        if (pixels[k + 3] < 174 || pixels[k + 1] < pixels[k] + 7 || pixels[k + 1] < pixels[k + 2]) continue;
        const x = n % width - image.displayOriginX;
        const y = Math.floor(n / width) - image.displayOriginY;
        const matrix = image.getLocalTransformMatrix();
        const parent = group.getLocalTransformMatrix();
        const point = {};
        return () => image.getWorldTransformMatrix(matrix, parent).transformPoint(x, y, point);
    }
}

function dew(draw, bead, t, offsetX, islands) {
    const age = t - bead.start;
    if (age < 0 || age > 3.4) return;
    const u = age / bead.wait;
    if (u < 1 || !bead.released) {
        const position = bead.tip();
        bead.x = position.x - offsetX;
        bead.y = position.y;
        bead.released = u >= 1;
    }
    const { x, y, size } = bead;
    if (u < 1) {
        const swell = smooth(0, 0.74, u);
        draw('bead', x, y + 3 * swell, size * swell, 0.96);
        draw('glint', x - 1, y + 1, size * 1.4, Math.sin(Math.PI * u) ** 6);
        return;
    }
    const elapsed = age - bead.wait;
    const landing = islands && y < 176 && x > 155 && x < 1189;
    const distance = landing ? 201 - y : 28;
    const flight = Math.sqrt(distance / 438);
    if (elapsed < flight) {
        const v = elapsed / flight;
        draw('bead', x, y + 3 + (distance - 3) * v * v, size, landing ? 1 : 1 - v);
    } else if (landing) impact(draw, x, 201, elapsed - flight, size * 1.36, true, islands);
}

// Reuse the busiest instant's worth of sprites on each plane. A hidden
// plane costs no draw calls, and a replay needs no fresh texture uploads.
function plane(scene, offsetX, depth) {
    const sprites = [];
    let count = 0, previous = 0;
    function draw(frame, x, y, scale, alpha, angle = 0) {
        if (alpha < 1 / 255 || scale < 0.01) return;
        const sprite = sprites[count++] ??= scene.add.image(0, 0, SHOWER).setDepth(depth);
        if (sprite.frame.name !== frame) sprite.setFrame(frame).setOrigin(0.5, frame === 'streak' ? 1 : 0.5);
        sprite.setVisible(true).setPosition(x + offsetX, y).setScale(scale).setAlpha(alpha).setRotation(angle);
    }
    function flush() {
        for (let i = count; i < previous; i++) sprites[i].setVisible(false);
        previous = count;
        count = 0;
    }
    function destroy() {
        for (const image of sprites) image.destroy();
        sprites.length = 0;
    }
    return { draw, flush, destroy };
}

export function createShower(scene, offsetX, seed, plan, reducedMotion, background = 'river') {
    const { answers, skylight } = plan;
    const middle = Math.ceil(answers.length * seasonFor(seed).rain);
    const random = gardenRandom(seed ^ 0x4c485365);
    const forest = background === 'canopy';
    paintShower(scene.textures, skylight, random, forest);
    const far = plane(scene, offsetX, -5.87);
    const near = plane(scene, offsetX, -2.8);
    const shower = reducedMotion ? null : planRain(seed);
    const beads = [];
    const islands = forest ? null : [];
    const bowX = FALLS + (skylight.x - FALLS) * 0.12;
    let started = false;
    let complete = false;
    let time = DURATION;
    let shade = 0;
    let wetCount = 0;

    function settle(patch, group, layers) {
        if (reducedMotion) return;
        if (patch.kind === 'sandbar') islands?.push(patch);
        const hanging = patch.kind === 'vine';
        if (layers.length < 2 || (!hanging && patch.bed !== 'near' && patch.bed !== 'front')) return;
        const choose = gardenRandom(patch.seed ^ 0x659721fc);
        const layer = layers[1 + Math.floor(choose() * (layers.length - 1))];
        const tip = leafTip(group, layer.image, hanging);
        if (!tip) return;
        const { x, y } = tip();
        const local = x - offsetX;
        // Reserve space for the full glint, the short fall and a moving
        // tip even near the volume and mobile fullscreen buttons.
        if (local < 25 || local > 1319 || (local > 976 && y < 97) || (local > 1004 && y > 600)) return;
        if (y < 14 || y > 741 || (y > 171 && y < 610)) return;
        beads.push({ tip, start: 0.8 + choose() * 2.8, wait: 0.74 + choose() * 1.27, size: 0.36 + choose() * 0.18 });
    }

    function begin(delay) {
        time = -delay;
        // A leaf that unfolds later joins the replay. This keeps a bead
        // from appearing in mid-air as the plant finishes growing.
        wetCount = beads.length;
        for (const bead of beads) bead.released = false;
    }

    function grow(answered, instant) {
        complete = answered >= answers.length;
        if (started || answered < middle) return;
        started = true;
        if (reducedMotion) {
            far.draw('bow', bowX, forest ? 152 : 116, forest ? 1.78 : 1, 0.92);
            far.flush();
        } else if (!instant) begin(0.62);
    }

    function touch(x, y) {
        if (!complete || reducedMotion || Math.hypot((x - FALLS) / 75, (y - 151) / 52) > 1) return false;
        if (time >= DURATION) begin(0);
        return true;
    }

    function update(delta) {
        if (time >= DURATION) return;
        time += delta / 1000;
        const sky = weather(time);
        shade = sky.shade;
        near.draw('cloud', 672, 384, 4, shade);
        far.draw('bow', bowX, forest ? 152 : 116, forest ? 1.78 : 1, sky.bow);
        for (let i = 0; i < 4; i++) {
            const p = (time * 0.34 + i * 0.25) % 1;
            const side = i % 2 ? -1 : 1;
            far.draw('mist', FALLS + side * 91 * p, 173 - 27 * p,
                0.48 + 0.7 * p, sky.mist * 0.74 * Math.sin(Math.PI * p));
        }
        if (time < 6) rain(far.draw, shower, time, shade, islands);
        // The last beads in the spray catch the returning sunshine.
        for (let i = 0; i < 9; i++) {
            const p = (time - 3.94 - (i * 0.71 % 2)) / 0.91;
            if (p <= 0 || p >= 1) continue;
            const x = FALLS + Math.sin(i * 2.4) * (67 + 12 * p);
            far.draw('glint', x, 164 + 7 * Math.cos(i) - p * 16,
                0.56, 0.96 * Math.sin(Math.PI * p) ** 2);
        }
        for (let i = 0; i < wetCount; i++) dew(near.draw, beads[i], time, offsetX, islands);
        far.flush();
        near.flush();
    }

    function destroy() {
        far.destroy();
        near.destroy();
        beads.length = 0;
        if (islands) islands.length = 0;
        scene.textures.remove(SHOWER);
    }

    return { grow, settle, touch, update, destroy, get shade() { return shade; } };
}
