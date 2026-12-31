import { WIDTH, HEIGHT } from './layout.js';
import { randomStream } from './random.js';

const TAU = Math.PI * 2;

function wash(ctx, top, bottom, stops) {
    const g = ctx.createLinearGradient(0, top, 0, bottom);
    for (const [p, colour] of stops) g.addColorStop(p, colour);
    return g;
}

function glint(ctx, x, y, w, h, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, TAU);
    ctx.fill();
}

// Thin, broken lines of light at the surface. Flatten successive wave
// fronts towards the vanishing point and split the reflections on each one.
function surface(ctx, rand, sun) {
    for (let i = 0; i < 32; i++) {
        const z = i / 32;
        const step = 1 - z;
        const y = 116 * (1 - step ** 2) - 14;
        const phase = 20 * rand();
        const wave = x => y + step * (Math.sin(x / 66 + phase) * 6 + Math.cos(x / 25 - phase) * 3
            + Math.sin(x / 13 + phase) * 2 + Math.cos(x / 6 - phase));
        for (let x = rand() * 80 - 80; x < WIDTH;) {
            const length = (24 + rand() * 169) * (1 - 0.68 * z);
            const light = Math.exp(-(((x - sun) / 410) ** 2));
            const crest = rand() > 0.53 - light * 0.35;
            const height = (rand() * 11 + 2) * step;
            ctx.fillStyle = crest ? '#defff9' : '#0364a2';
            ctx.globalAlpha = (0.1 + rand() * 0.5) * (crest ? 0.4 + light : 0.6) * step;
            ctx.beginPath();
            ctx.moveTo(x, wave(x));
            for (let a = 0; a < length; a += 4) ctx.lineTo(x + a, wave(x + a));
            for (let a = length; a >= 0; a -= 4) {
                ctx.lineTo(x + a, wave(x + a) + height * Math.sin(a / length * Math.PI) * (0.36 + rand()));
            }
            ctx.fill();
            x += length + 50 * rand();
        }
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 250; i++) {
        const x = sun + (rand() + rand() - 1) * 658;
        const y = rand() ** 1.9 * 90;
        glint(ctx, x, y, 1 + rand() * 21, 0.35 + rand() ** 3 * 2.5, '#efffff7a');
    }
}

// Stepped spurs with little silhouettes of tables and forked staghorns at
// several depths. Blue haze hides detail in the farthest layer.
function spur(ctx, rand, span, base, rise, colour) {
    ctx.fillStyle = ctx.strokeStyle = colour;
    ctx.lineCap = 'round';
    const points = [];
    for (let x = -10; x < span; ) {
        const t = 1 - x / span;
        const y = base - rise * (0.38 * t + 0.62 * t * t)
            + 11 * Math.sin(x / 59) + 14 * Math.cos(x / 36) + 14 * rand();
        points.push([x, y]);
        x += 10 + 26 * rand();
    }
    ctx.beginPath();
    ctx.moveTo(-10, HEIGHT);
    for (const p of points) ctx.lineTo(...p);
    ctx.lineTo(span, HEIGHT);
    ctx.fill();

    function fork(x, y, angle, size, n) {
        const u = x + Math.sin(angle) * size;
        const v = y - Math.cos(angle) * size;
        ctx.lineWidth = Math.max(1, size * 0.32);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x, 0.32 * v + 0.68 * y, u, v);
        ctx.stroke();
        if (n) {
            fork(u, v, angle - 0.18 - rand() * 0.61, size * 0.71, n - 1);
            fork(u, v, angle + 0.18 + rand() * 0.61, size * 0.69, n - 1);
        }
    }
    for (const [x, y] of points) {
        const size = (0.26 + 0.74 * (1 - x / span)) * (0.48 + rand());
        glint(ctx, x, y + 4, 34 * size, 16 * size, colour);
        if (rand() < 0.57) {
            fork(x, y, rand() - 0.5, 14 * size, 4);
        } else {
            const stem = 21 * size;
            ctx.fillRect(x - size * 4, y - stem, size * 8, stem);
            glint(ctx, x, y - stem, 25 * size, 7 * size, colour);
            for (let j = 0; j < 10; j++) glint(ctx, x + (rand() - 0.5) * 52 * size,
                y - stem - 4 * size, size * (3 + rand() * 6), (3 + rand() * 6) * size, colour);
        }
    }
}

function lagoon(ctx, rand, channel) {
    ctx.fillStyle = wash(ctx, 449, 768, [
        [0, '#41c7cc00'], [0.21, '#55cfd6'], [0.56, '#88e9dc'], [0.87, '#fae9bb'], [1, '#87bfb5']
    ]);
    ctx.fillRect(0, 449, WIDTH, 319);
    for (let i = 0; i < 95; i++) {
        const t = rand();
        const x = channel + (rand() - 0.5) * (670 + 965 * t);
        const y = 509 + t * 219 + 14 * Math.cos(x / 136);
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.bezierCurveTo(x + 99, y + 2 - 12 * t, x + 106, y + 12 * t, x + 244, y + t * 1.3);
        ctx.quadraticCurveTo(x + 118, y + t * 12, x, y);
        ctx.fillStyle = rand() < 0.66 ? '#fcffeb26' : '#147aa528';
        ctx.fill();
    }
    // Short arcs of refracted light link the vertices of a rippling net.
    const net = Array.from({ length: 10 }, (_, j) =>
        Array.from({ length: 18 }, (_, i) => [
            i * 98 + (j % 2) * 49 + (rand() - 0.5) * 52 - 176,
            512 + j ** 1.55 * 7.2 + rand() * (4 + j) + 8 * Math.sin(i + j / 2)
        ]));
    for (let j = 1; j < net.length; j++) {
        for (let i = 1; i < net[j].length - 1; i++) {
            const [x, y] = net[j][i];
            for (const [u, v] of [net[j - 1][i], net[j - 1][i + (j % 2 ? 1 : -1)]]) {
                if (rand() < 0.22) continue;
                const a = (x + u) / 2 + (rand() - 0.5) * 48;
                const b = (y + v) / 2 + (rand() - 0.5) * (4 + j * 1.8);
                ctx.beginPath();
                ctx.moveTo(x, y);
                ctx.quadraticCurveTo(a, b, u, v);
                ctx.quadraticCurveTo(a + rand() * 6, b + j * rand(), x, y);
                ctx.fillStyle = rand() < 0.6 ? '#e3fff946' : '#faffd625';
                ctx.fill();
            }
        }
    }
    // Specks and broken shells are small in the distance.
    for (let i = 0; i < 1100; i++) {
        const x = WIDTH * rand();
        const d = rand();
        glint(ctx, x, 549 + d * 179, (0.3 + 4 * rand()) * d, 0.25 + d, rand() < 0.5 ? '#29658f36' : '#fffbd88c');
    }
}

function sunbeams(ctx, rand, sun) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const sunwash = ctx.createRadialGradient(sun, -90, 50, sun, -80, 633);
    sunwash.addColorStop(0, '#ffffde');
    sunwash.addColorStop(0.26, '#7ffbdf82');
    sunwash.addColorStop(0.66, '#43feec26');
    sunwash.addColorStop(1, '#58eefa00');
    ctx.fillStyle = sunwash;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 47; i++) {
        const x = sun + (rand() - 0.5) * 600;
        const end = x + (x - sun) * 1.9 + 62;
        const w = 4 + 96 * rand() ** 3;
        const length = 360 + 373 * rand();
        ctx.fillStyle = wash(ctx, 0, length, [[0, '#e4fff4'], [0.6, '#7dfdfc65'], [1, '#6ef8ee00']]);
        ctx.globalAlpha = 0.023 + 0.13 * rand() ** 2;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + w, 0);
        ctx.lineTo(end + w * 2.2, length);
        ctx.lineTo(end - w * 0.3, length);
        ctx.fill();
    }
    ctx.restore();
}

export function paintWater(ctx, { seed, channel }) {
    const rand = randomStream(seed ^ 0x4691);
    const sun = 438 + rand() * 389;
    const lagoonBlue = rand() < 0.5;
    ctx.fillStyle = wash(ctx, 0, HEIGHT, [
        [0, '#139cbf'], [0.13, lagoonBlue ? '#22d5cf' : '#3bcce4'],
        [0.39, lagoonBlue ? '#0badc7' : '#149ed5'], [0.68, '#147ab2'], [1, '#143c70']
    ]);
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    surface(ctx, rand, sun);
    for (const side of [0, 1]) {
        ctx.save();
        if (side) {
            ctx.translate(WIDTH, 0);
            ctx.scale(-1, 1);
        }
        spur(ctx, rand, 798 + rand() * 181, 523, 178 + rand() * 148, wash(ctx, 192, 510, [[0, '#129db9'], [1, '#2275a8']]));
        spur(ctx, rand, 428 + rand() * 180, 537, 209 + rand() * 152, wash(ctx, 199, 545, [[0, '#138ca6'], [1, '#145e94']]));
        spur(ctx, rand, 339 + rand() * 117, 562, 136 + rand() * 132, wash(ctx, 287, 537, [[0, '#147793'], [1, '#17497d']]));
        ctx.restore();
    }
    lagoon(ctx, rand, channel);
    sunbeams(ctx, rand, sun);
    for (let i = 0; i < 970; i++) {
        const x = rand() * WIDTH;
        const y = rand() * 647;
        const r = 0.42 + rand() ** 6 * 1.65;
        glint(ctx, x, y, r, r, rand() < 0.12 ? '#e5ffff95' : '#b6fff942');
    }
}
