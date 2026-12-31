import { WIDTH } from './layout.js';
import { dangerAt } from './escape.js';

const clamp = (x, min, max) => Math.max(min, Math.min(max, x));
const ease = (t, rate, dt) => t + (1 - t) * (1 - Math.exp(-rate * dt));

// Twin anemones can have a much lower crown than a single one growing
// on the same ledge. Find a broad patch of actual tentacles, ignoring
// stray blades of kelp. Read this small silhouette just once per game.
function crown(patch, canvas) {
    const { x, y, width, height } = patch;
    if (!canvas) return { x, y: y - height, tip: () => y - height };
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const w = pen.canvas.width = 48, h = pen.canvas.height = 36;
    const dx = 12 * w / width, dy = 12 * h / height;
    pen.drawImage(canvas, -dx, -dy, w + 2 * dx, h + 2 * dy);
    const pixels = pen.getImageData(0, 0, w, h).data;
    const tips = Array.from({ length: w }, (_, i) => {
        let j = 0;
        while (j < h && pixels[4 * (i + w * j) + 3] < 112) j++;
        return y - height + j * height / h;
    });
    const ridge = tips.map((_, i) => {
        const band = tips.slice(Math.max(0, i - 4), i + 5).sort((a, b) => a - b);
        return band[Math.floor(band.length * 0.55)];
    });
    let centre = w / 2, best = Infinity;
    for (let i = 11; i < w - 11; i++) {
        const score = ridge[i] + 0.4 * (ridge[i - 6] + ridge[i + 6]) + 0.82 * Math.abs(i - w / 2);
        if (score < best) {
            best = score;
            centre = i;
        }
    }
    function tip(u) {
        const at = clamp((u - x) * w / width + w / 2, 0, w - 1);
        const i = Math.floor(at);
        return ridge[i] + ((ridge[i + 1] ?? ridge[i]) - ridge[i]) * (at - i);
    }
    return { x: x + (centre / w - 0.5) * width, y: ridge[centre], tip };
}

// The pair trade places on opposite sides of an oval. One rises into
// clear water as the other brushes through the crown. During a fright
// each takes the nearest side, then peeks out before resuming the orbit.
export function clownfish(home, canvas, still = false, instant = false) {
    const { patch, phase, pace } = home;
    const bed = crown(patch, canvas);
    const size = clamp(patch.height * 0.68, 46, 65);
    const left = bed.x < WIDTH / 2, direction = left ? 1 : -1;
    const side = patch.y < 660;
    // Keep the full orbit in the strip beside (or below) the pictures.
    const distance = clamp(Math.min(bed.x, WIDTH - bed.x), size, side ? 94 : WIDTH / 2);
    const x = left ? distance : WIDTH - distance;
    const retreat = clamp(bed.x, size * 0.8, WIDTH - size * 0.8);
    const room = Math.min(size * 0.58, side ? 124 - distance : Infinity);
    const adult = { young: false, turn: direction, beat: phase, hide: 0 };
    const young = { young: true, turn: -direction, beat: phase + 1, hide: 0 };
    const pair = [adult, young];
    let age = instant || still ? 1 : 0;
    let angle = still ? 0.32 : 0.38 + 0.1 * Math.sin(phase);
    let held = false, alarm = 0, bank = direction;

    function step(dt, pointer, wake, visitors = []) {
        if (still && dt) return;
        age += dt;
        const near = pointer && Math.hypot(pointer.x - x, pointer.y - bed.y + size * 0.34) < size * 1.65;
        const startled = (near && (!held || wake)) || visitors.some(v =>
            v.alpha > 0.1 && dangerAt(x, bed.y - size * 0.46, v) > 0.22);
        held = near;
        if (startled) {
            if (!alarm) bank = direction * (Math.cos(angle) >= 0 ? 1 : -1);
            alarm = 2.35;
        } else alarm = Math.max(0, alarm - dt);

        angle += dt * (0.53 + 0.54 * pace) * (1 - adult.hide);
        const sin = Math.sin(angle), cos = Math.cos(angle);
        for (const fish of pair) {
            const little = fish.young;
            const sign = little ? 1 : -1;
            const active = alarm > 0 || near;
            const diving = alarm > (little ? 1.88 : 1.46);
            const before = fish.hide;
            fish.hide = active ? ease(before, little ? 8.8 : 7.2, dt) : before * Math.exp(-dt * 2.1);
            const dive = fish.dive ?? 0;
            fish.dive = diving ? ease(dive, 9, dt) : dive * Math.exp(-dt * (little ? 4.5 : 3.6));
            const hide = fish.hide;
            const dart = Math.abs(hide - before) / Math.max(0.01, dt);
            const forage = little ? Math.max(0, -sin) ** 4 : 0;
            const nibble = Math.max(0, Math.cos(12 * age + phase)) ** 4 * forage;
            const bob = Math.sin(age * (little ? 4.1 : 2.7) + sign * phase);
            const flank = sign * bank;
            const ox = x + sign * direction * room * cos + size * forage * 0.12 * bob;
            const slot = retreat + flank * size * (little ? 0.39 : 0.34);
            const course = Math.tanh(-sign * direction * sin * 8);
            const head = near ? Math.tanh((pointer.x - slot) / 7) : -flank;
            const turn = course + hide * (head - course);
            fish.turn += (turn - fish.turn) * (dt ? 1 - Math.exp(-dt * 15) : 1);
            fish.width = size * (little ? 0.56 : 1) * (1 - 0.1 * hide);
            const margin = fish.width * 0.5;
            fish.x = clamp(ox + hide * (slot - ox), margin + 1, WIDTH - margin - 1);
            const tip = bed.tip(fish.x);
            const loop = (little ? 0.34 - 0.38 * sin : 0.4 + 0.45 * sin) + 0.035 * bob;
            const rise = size * (loop + 0.23 * forage - 0.12 * nibble);
            const peek = tip - size * ((little ? 0.29 : 0.065) + 0.052 * bob - 0.61 * fish.dive);
            const cruise = Math.min(tip + fish.width * 0.07, bed.y - rise);
            fish.y = clamp(cruise + hide * (peek - cruise), side ? 142 : 604, 745);
            const tilt = sign * cos * 0.33 - 0.06 * bob - 0.24 * nibble;
            fish.pitch = fish.turn * (tilt * (1 - hide) + hide * (0.85 * fish.dive - 0.39));
            fish.beat += dt * ((little ? 8.9 : 6.2) + 3.4 * forage + 2.4 * dart);
            fish.alpha = Math.min(1, age * (little ? 1.32 : 1.97));
            fish.cover = Math.max(0, fish.y - tip + fish.width * 0.29);
        }
    }
    step(0);
    return { pair, step };
}
