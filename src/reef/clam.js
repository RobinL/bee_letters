import { randomStream } from './random.js';
import { specimen } from './specimens.js';

// Each valve follows the same row of flutes. The shell's growth lines,
// the mantle, and the line where the two lips meet all share this curve.
const palettes = [
    ['#373758', '#414d84', '#367b9d', '#55c0bf', '#c5f5d6', '#f5da84'],
    ['#3f3350', '#5a437d', '#7265a7', '#9ca3d6', '#b5f5ee', '#f3cf87'],
    ['#243f55', '#205976', '#258286', '#62c6ae', '#daf1b5', '#f2ca82'],
    ['#353354', '#464481', '#4272ab', '#73bfd5', '#b7f8f3', '#edbfa1']
];
const { sin, cos, PI } = Math;
const clamp = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

export function clamForm(seed) {
    const rand = randomStream(seed);
    const ink = palettes[Math.floor(rand() * palettes.length)];
    const rolls = 2.36 + 0.84 * rand();
    const phase = rand() * 2 * PI;
    const tilt = 5 * (rand() - 0.5);
    const amplitude = 6.8 + 1.4 * rand();
    const wave = u => {
        const a = rolls * PI * u + phase + 0.27 * sin(u * PI * 1.7 + phase);
        return amplitude * sin(a) + 0.98 * sin(2 * a + 0.57);
    };
    const lip = u => -30 - 4.5 * u * u + tilt * u + (1 - u ** 4) * wave(u);
    const gap = u => 31 * (1 - u * u);
    return { lip, gap, wave, ink };
}

function stroke(ctx, path, ink, width) {
    ctx.lineWidth = width;
    ctx.strokeStyle = ink;
    ctx.stroke(path);
}

function oval(ctx, x, y, w, h, ink, angle = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, angle, 0, 2 * PI);
    ctx.fillStyle = ink;
    ctx.fill();
}

function line(fn, a = -1, b = 1, steps = 88) {
    const path = new Path2D();
    for (let i = 0; i <= steps; i++) {
        const [x, y] = fn(a + (b - a) * i / steps);
        path.lineTo(x, y);
    }
    return path;
}

function wash(ctx, top, bottom, colours) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
    return g;
}

// Pools of paint at the foot of a groove and pinpricks of bare paper.
function grain(ctx, rand, low, high, density) {
    for (const [i, ink] of ['#5934522b', '#fffbea47', '#693f4328', '#fffad125'].entries()) {
        ctx.fillStyle = ink;
        for (let j = 0; j < density; j++) {
            const x = rand() * 110 - 55, y = low + rand() * (high - low);
            const r = (i === 3 ? 1.72 : 0.93) * rand() + 0.11;
            ctx.fillRect(x, y, r, r * (0.37 + rand() * 0.52));
        }
    }
}

function sand(ctx, rand) {
    ctx.save();
    ctx.translate(0, -1.4);
    ctx.scale(49, 8);
    const pool = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    pool.addColorStop(0, '#64403892');
    pool.addColorStop(0.64, '#9258423d');
    pool.addColorStop(1, '#ae713300');
    ctx.fillStyle = pool;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    for (let i = 0; i < 37; i++) {
        const x = (rand() - 0.5) * 96, y = rand() * 7.2 - 4;
        const r = 0.25 + rand() ** 4 * 1.55;
        oval(ctx, x, y, 1.52 * r, r * 0.63, '#9857496b', 0.21);
        oval(ctx, x, y - r * 0.38, r, r * 0.51, '#fff5c8c5', 0.21);
    }
}

function valve(ctx, rand, { lip, gap, wave }, far) {
    const rim = u => lip(u) - (far ? gap(u) + 1.3 : 0);
    const sign = far ? -1 : 1;
    const edge = line(u => [52 * u, rim(u)]);
    const outline = new Path2D(edge);
    if (far) {
        // The inside goes dark when the animal withdraws. The near
        // shell hides this lower edge even with the lips wide apart.
        outline.bezierCurveTo(42, -16, -42, -16, -52, rim(-1));
        ctx.fillStyle = '#543a47';
    } else {
        sand(ctx, rand);
        outline.bezierCurveTo(49, -19, 31, -3, 15, -2.7);
        outline.bezierCurveTo(8, 1, -8, 0, -16, -2);
        outline.bezierCurveTo(-30, -4, -49, -16, -52, rim(-1));
        ctx.fillStyle = wash(ctx, -36, 0, ['#bc8c65', '#f3cc9a', '#cc9781', '#98785c']);
    }
    ctx.fill(outline);
    if (!far) {
        ctx.save();
        ctx.clip(outline);
        // Successive bands of shell echo the fluted edge. They become
        // tighter, narrower and more worn as they approach the hinge.
        const point = (u, v) => [
            52 * u * (1 - 0.16 * v - 0.52 * v * v),
            rim(Math.max(-1, Math.min(1, u))) * (1 - v) - v * (7 * u * u + 0.31 * wave(u))
        ];
        for (let i = 0; i < 76; i++) {
            const t = i / 75 * 2 - 1;
            const ink = wave(t) < 0 ? '#fffddd' : '#75414a';
            ctx.globalAlpha = Math.abs(wave(t)) * 0.02 + 0.071 * rand();
            stroke(ctx, line(v => point(t, v), 0, 1, 16), ink, 5 + rand() * 2);
        }
        ctx.globalAlpha = 1;
        for (let i = 0; i < 6; i++) {
            const band = v => line(u => point(u, v + 0.013 * sin(u * 26 + i) + 0.026 * rand()), -1.2, 1.2);
            const v = 0.16 + i * 0.145;
            stroke(ctx, band(v), '#88553245', 2.1);
            stroke(ctx, band(v + 0.03), '#fff8ce84', 0.93);
            stroke(ctx, band(v + 0.085), '#7947584a', 0.37);
        }
        for (let i = 0; i < 88; i++) {
            const t = rand() * 2 - 1, v = rand() * 0.74;
            stroke(ctx, line(p => point(t, p), v, v + rand() * 0.33, 7),
                i % 3 ? '#6f3a422b' : '#fffce571', 0.28 + rand() * 0.65);
        }
        grain(ctx, rand, -42, 0, 256);
        ctx.restore();
        stroke(ctx, outline, '#75413da6', 0.92);
    } else {
        // The far side reveals its weathered outer face above the rim.
        for (const [i, ink] of ['#8c674e', '#d7ac78', '#f2d39e', '#ac7a58', '#eee0ad'].entries()) {
            stroke(ctx, line(u => [50.5 * u, rim(u) - (7.6 - i * 0.9 + rand() * 0.79) *
                (1 - u ** 6)]), ink, i ? 1.77 : 2);
        }
    }
    // A darker outer lip and a warm band of nacre bracket the mantle.
    for (const [d, w, ink] of [[2.1, 6.2, '#9f7153'], [2.1, 5.1, '#d4a672'],
        [1.9, 3.3, '#fbdfaa'], [1, 1.7, '#fff9d9'], [3.2, 0.56, '#9d705a88']]) {
        const path = line(u => [52 * u, rim(u) + sign * (d + rand() * 0.38)]);
        stroke(ctx, path, ink, w);
    }
    for (let i = 0; i < 85; i++) {
        const t = rand() * 2 - 1;
        oval(ctx, 52 * t, rim(t) + sign * rand() * 4, rand() * 0.61, 0.29,
            i % 3 ? '#8a50364f' : '#fffde4');
    }
}

function siphons(ctx, { ink }, centre, rand) {
    // Water enters through the long fringed slit and leaves by the tube.
    const side = rand() < 0.5 ? -1 : 1;
    const [x, y] = centre(-side * 0.31);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((centre(-side * 0.31 + 0.17)[1] - centre(-side * 0.31 - 0.17)[1]) / 21);
    oval(ctx, 0, 0, 11.8, 3.4, ink[1]);
    oval(ctx, 0, -0.55, 10.7, 2.9, ink[3]);
    oval(ctx, 0, -0.65, 9.8, 1.73, ink[0]);
    for (let j = -8; j <= 8; j++) {
        const h = Math.sqrt(1 - (j / 11) ** 2);
        const tip = rand() * 0.74;
        oval(ctx, j * 1.04 + rand() * 0.31, h * 1.23 - 0.44, 0.26, h * (0.6 + tip), ink[4], -0.31);
    }
    ctx.restore();
    const [a, b] = centre(side * 0.35);
    oval(ctx, a, b + 0.5, 6.45, 3.71, ink[1]);
    oval(ctx, a, b - 0.8, 5.36, 4.15, wash(ctx, b - 4, b + 3, [ink[4], ink[3], ink[2]]));
    oval(ctx, a, b - 3, 4.56, 2.34, ink[4]);
    oval(ctx, a, b - 3, 3.85, 1.76, ink[0]);
}

function mantle(ctx, rand, form) {
    const { ink, lip, gap, wave } = form;
    const fold = (u, v) => [52 * u,
        lip(u) - gap(u) * (1 - v) - sin(v * PI) * wave(u) * 0.68 * (1 - u * u)
        + 0.4 * sin(u * 21 + v * 14)];
    const centre = u => fold(u, 0.52);
    const path = line(u => fold(u, 0));
    for (let i = 0; i <= 120; i++) path.lineTo(...fold(1 - i / 60, 1));
    ctx.save();
    ctx.clip(path);
    ctx.fillStyle = ink[1];
    ctx.fill(path);
    for (const side of [0, 1]) {
        const surface = (u, v) => fold(u, side + (0.52 - side) * v);
        const band = v => line(u => surface(u, v));
        for (const [v, w, colour] of [[0.45, 14, 2], [0.3, 9, 3], [0.72, 3, 1],
            [0.47, 2.2, 2], [0.09, 1.9, 4], [0.015, 1, 2], [0.59, 0.72, 4]]) {
            stroke(ctx, band(v), ink[colour] + 'b9', w);
        }
        for (let i = 0; i < 68; i++) {
            const u = (i + rand()) / 34 - 1;
            const bend = 5 + 7 * rand();
            const length = 0.42 + 0.52 * rand();
            const stripe = line(v => surface(u + 0.02 * sin(bend * v + 13 * u), v), 0.11, length, 18);
            stroke(ctx, stripe, ink[i % 2 ? 1 : 4] + '8c', 0.6 + 1.35 * rand());
            stroke(ctx, stripe, ink[2] + 'a8', 0.43);
        }
        for (let i = 0; i < 108; i++) {
            const u = rand() * 1.95 - 0.975;
            const [x, y] = surface(u, 0.38 + 0.52 * rand());
            const r = 0.39 + 0.81 * rand();
            oval(ctx, x, y, r * 1.41, r, ink[1], 0.31);
            oval(ctx, x - 0.2, y - 0.3, r, r * 0.74, ink[i % 4 ? 3 : 5], 0.43);
        }
    }
    stroke(ctx, line(centre), ink[1] + 'a0', 4);
    stroke(ctx, line(centre), ink[0] + 'cb', 2.1);
    stroke(ctx, line(u => fold(u, 0.57)), ink[3] + 'a8', 0.84);
    siphons(ctx, form, centre, rand);
    // Tiny light-sensitive eyes line both edges of a giant clam.
    for (const side of [0, 1]) {
        for (let i = 1; i < 24; i++) {
            const u = (i + rand() * 0.72) / 12 - 1.03;
            const [x, y] = fold(u, side ? 0.877 : 0.107);
            const r = (0.97 + rand() * 0.77) * Math.sqrt(1 - u * u);
            oval(ctx, x, y, r, r, ink[i % 3 ? 4 : 5]);
            oval(ctx, x, y, r * 0.71, r * 0.73, ink[0]);
            oval(ctx, x - 0.19, y - 0.33, r * 0.25, r * 0.24, '#fffdee');
        }
    }
    grain(ctx, rand, -72, -21, 333);
    ctx.restore();
}

// The mantle and the two valves share a print-resolution illustration.
// Keep one open painting for the card and the hit mask, and only slide
// the narrow band between the lips when the clam moves.
const scale = 3;

export function makeClam({ width, height, seed }) {
    const w = Math.ceil(width) + 24, h = Math.ceil(height) + 24;
    const cx = w / 2, base = h - 12;
    const rand = randomStream(seed ^ 0x66ad);
    const form = clamForm(seed);
    const canvas = document.createElement('canvas');
    const stride = w * scale;
    canvas.width = stride;
    canvas.height = h * scale;
    const pen = canvas.getContext('2d', { willReadFrequently: true });
    pen.scale(scale, scale);
    pen.translate(cx, base);
    pen.lineCap = pen.lineJoin = 'round';
    let stage = 0, original, frame;
    const columns = [];
    for (let i = 0; i < stride; i++) {
        const u = ((i + 0.5) / scale - cx) / 52;
        if (Math.abs(u) > 1) continue;
        const front = (base + form.lip(u)) * scale;
        const rear = front - form.gap(u) * scale;
        columns.push({ i, rear, front, u });
    }

    function prepare(instant = false) {
        // During growth, spread the work across the pearl's flight.
        // A restored reef and a still portrait need all three layers.
        while (stage < 3) {
            if (stage === 1) mantle(pen, rand, form);
            else valve(pen, rand, form, stage === 0);
            stage++;
            if (!instant) break;
        }
        return stage === 3;
    }

    function portrait(ctx, t) {
        prepare(true);
        ctx.drawImage(canvas, -cx * t, -base * t, w * t, h * t);
    }

    function pose(ctx, aperture, phase) {
        if (aperture === 1 && !phase) {
            ctx.save();
            ctx.resetTransform();
            ctx.clearRect(0, 0, stride, canvas.height);
            ctx.drawImage(canvas, 0, 0);
            ctx.restore();
            return;
        }
        if (!original) {
            original = pen.getImageData(0, 0, stride, canvas.height).data;
            frame = pen.createImageData(stride, canvas.height);
        }
        const out = frame.data;
        out.set(original);
        const step = 4 * stride;
        const retreat = clamp((aperture - 0.14) / 0.86);
        const lift = 0.56 + 0.44 * retreat;
        for (const { i, rear, front, u } of columns) {
            // Slide the far lip down its own column, stopping at its
            // partner on the near valve. The front shell stays rooted.
            const gap = front - rear;
            const drop = gap * (1 - aperture);
            const top = rear + drop;
            const first = Math.max(0, Math.floor(drop ? rear - 15 * scale : rear));
            const ripple = phase ? 3 * sin(phase - 7 * u) + 1.6 * cos(1.4 * phase + 13 * u) : 0;
            // The siphons withdraw before the shell shuts. At rest a
            // slow wave passes between the two edges of the mantle.
            let dst = 4 * i + step * first;
            for (let y = first; y < front; y++, dst += step) {
                const shell = y < top;
                let at = Math.max(0, y - drop);
                if (!shell) {
                    const v = (y - top) / (front - top) - 0.5;
                    at = drop ? rear + gap / 2 + v * (front - top) / lift
                        : y + ripple * (0.25 - v * v) * gap / 24;
                }
                const row = Math.floor(at);
                const src = 4 * i + step * row;
                const mix = at - row;
                const light = shell ? 1 : 0.53 + 0.47 * retreat;
                // Interpolate the two nearest rows, including their
                // coverage so the outside of a moving lip stays soft.
                const a = (1 - mix) * original[src + 3], b = mix * original[src + 3 + step];
                out[dst + 3] = a + b;
                if (!out[dst + 3]) continue;
                for (let c = 0; c < 3; c++) {
                    out[dst + c] = light * (original[src + c] * a + original[src + c + step] * b) / (a + b);
                }
            }
        }
        ctx.putImageData(frame, 0, 0);
    }
    return Object.assign(portrait, { prepare, pose, canvas });
}

// A passing shadow triggers one snap. Once the shadow is still the clam
// cautiously opens again, even if a mouse is resting over its shell.
export function clamResponse({ x, y, seed }, reducedMotion) {
    const distance = (px, py) => ((px - x) / 62) ** 2 + ((py - y + 37) / 46) ** 2;
    let wait = 0, near = false, open = 1;
    function startle(px, py) {
        if (distance(px, py) > 1) return;
        near = true;
        wait = reducedMotion ? 800 : 870 + seed % 420;
    }
    return {
        startle,
        step(delta, pointer) {
            if (!reducedMotion) {
                if (!pointer || distance(pointer.x, pointer.y) > 1.6) near = false;
                else if (!near) startle(pointer.x, pointer.y);
            }
            const shut = Math.min(wait, delta);
            wait -= shut;
            if (reducedMotion) return wait ? 0 : 1;
            open = clamp(clamp(open - shut / 158) + (delta - shut) / 2470);
            return smooth(open);
        }
    };
}

export function settleClam(reef, patch, delay, onComplete) {
    const { x, y, width, height } = patch;
    const { scene, reducedMotion } = reef;
    const key = 'reef-clam';
    const paint = makeClam(patch);
    const w = width + 24, h = height + 24;
    const texture = reef.canvas(key, w, h, null, scale);
    const image = scene.add.image(reef.offsetX + x, y, key)
        .setDepth(-4.67).setOrigin(0.5, (h - 12) / h).setScale(0);
    let ready = false, previous, clock = 0, untilPaint = 0;
    function draw(open, phase) {
        paint.pose(texture.context, open, phase);
        previous = open;
        texture.refresh();
    }
    function grow(t) {
        const size = Math.sin(Math.min(1, t * 1.6) * PI / 2);
        image.setScale(size / scale);
        const open = smooth(clamp((t - 0.28) / 0.72));
        if (open !== previous) draw(open);
        if (t < 1) return;
        ready = true;
        // Keep the full touch target when the shell has just closed.
        reef.specimens.push(specimen(patch, image.depth, paint.canvas, paint));
        onComplete?.();
    }
    if (delay && !reducedMotion) {
        reef.growing.push({ elapsed: -delay, duration: 1280, prepare: paint.prepare, render: grow, untilPaint: 0 });
    } else {
        paint.prepare(true);
        grow(1);
    }
    const reflex = clamResponse(patch, reducedMotion);
    return {
        startle(px, py) { if (ready) reflex.startle(px, py); },
        update(delta, finger) {
            if (!ready) return;
            clock += delta;
            untilPaint -= delta;
            const open = reflex.step(delta, finger);
            const view = scene.explorer?.view;
            const close = !reducedMotion && view && view.zoom >= 1.25 &&
                Math.abs(view.x - x) < view.width / 2 + width / 2 &&
                Math.abs(view.y - y + height / 2) < view.height / 2 + height / 2;
            if (open === previous) {
                if (!close || open !== 1 || untilPaint > 0) return;
            } else if (open > previous && open < 1 && untilPaint > 0) return;
            draw(open, close && open === 1 ? clock * 0.0017 : 0);
            untilPaint = open === 1 ? 85 : 30;
        }
    };
}
