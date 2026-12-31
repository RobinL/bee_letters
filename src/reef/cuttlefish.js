import { guestPainting } from './guestPainting.js';
import { randomStream } from './random.js';

const tau = Math.PI * 2;
const clamp = n => Math.max(0, Math.min(1, n));
const palettes = [
    [['#724151', '#bd5c52', '#eb9460', '#ffdb95'], ['#493762', '#606296', '#6db9c6', '#caf4cc']],
    [['#6d3548', '#be5469', '#ef8365', '#ffdf9b'], ['#343657', '#44637d', '#4fb6ad', '#cbf5bd']],
    [['#6f3949', '#ac5133', '#e9a444', '#ffec9a'], ['#512d52', '#845c95', '#878dd9', '#fbc7cd']]
];

function spot(ctx, colour, x, y, w, h = w) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, w, h, 0, 0, tau);
    ctx.fill();
}

function line(ctx, path, ink, width) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke(path);
}

function wash(ctx, path, paint) {
    ctx.fillStyle = paint;
    ctx.fill(path);
}

function blend(gradient, ...stops) {
    for (const [i, paint] of stops.entries()) gradient.addColorStop(i / (stops.length - 1), paint);
    return gradient;
}

// A single sheet of wet-on-dry pigment shared by the mantle, fins and
// arms. Write the fine speckles once, in the same space as the brushwork.
function paper(seed) {
    const rand = randomStream(seed);
    const canvas = document.createElement('canvas');
    canvas.width = 336;
    canvas.height = 176;
    const ctx = canvas.getContext('2d');
    const grain = ctx.createImageData(canvas.width, canvas.height);
    const data = grain.data;
    for (let i = 0; i < 15000; i++) {
        const p = Math.floor(rand() * (data.length / 4)) * 4;
        data[p] = i % 2 ? 255 : 77;
        data[p + 1] = i % 2 ? 246 : 35;
        data[p + 2] = i % 2 ? 200 : 75;
        data[p + 3] = rand() * 82;
    }
    ctx.putImageData(grain, 0, 0);
    for (let i = 0; i < 960; i++) {
        const r = 0.5 + rand() * 4;
        spot(ctx, i % 2 ? '#fff7c62f' : '#4f294b2a', rand() * 336, rand() * 176, r, r * 0.83);
    }
    return canvas;
}

// Use exactly the same ink marks in each layer. The bands of colour can
// then travel from the eyes to the tail without the markings slipping.
function skin(seed, [ink, shade, colour, light]) {
    const rand = randomStream(seed);
    const canvas = document.createElement('canvas');
    canvas.width = 456;
    canvas.height = 224;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.translate(142, 56);
    ctx.lineJoin = ctx.lineCap = 'round';
    const mantle = new Path2D('M28 -28C-13 -55 -63 -54 -98 -34Q-128 -18 -138 0C-124 29 -76 53 -36 48Q5 45 31 27Z');
    const head = new Path2D('M5 -21Q29 -24 37 -30C52 -40 71 -30 73 -20L82 -14Q77 -9 84 -5Q78 -2 81 3Q78 9 84 11L77 18Q63 17 57 24Q37 32 15 21Z');
    wash(ctx, head, blend(ctx.createRadialGradient(49, -25, 5, 53, -12, 44), light, colour, shade, ink));
    line(ctx, head, ink, 0.85);
    const funnel = new Path2D('M15 7Q35 19 58 30Q64 34 56 39Q30 33 14 24Z');
    wash(ctx, funnel, blend(ctx.createLinearGradient(42, 22, 38, 35), shade, '#ffe2b7', colour));
    line(ctx, funnel, ink, 1);
    spot(ctx, ink, 58, 34, 2.7, 3.4);
    wash(ctx, mantle, blend(ctx.createLinearGradient(-43, -51, -57, 48), light, colour, shade, ink, light));
    line(ctx, mantle, ink, 1);
    ctx.save();
    ctx.clip(mantle);
    const side = new Path2D('M-138 -1Q-106 22 -54 21Q-3 22 34 7V54H-142Z');
    wash(ctx, side, blend(ctx.createLinearGradient(0, 14, 0, 48), shade, colour, '#fff1c0', shade));
    line(ctx, side, light, 2.6);
    // Broken, branching bars. The edge facing the light stays pale.
    for (let i = 0; i < 11; i++) {
        const x = -132 + i * 15.4 + rand() * 4;
        const low = 10 - rand() * 13 - (i < 3 ? 9 : 0);
        const bend = x + 4 + rand() * 5;
        const curl = rand() * 9 - 4;
        const bar = new Path2D();
        bar.moveTo(x - 6, -53);
        bar.bezierCurveTo(x - 4, -29, bend + 8 + rand() * 5, -31, bend, -12);
        bar.quadraticCurveTo(x + 2, -6, x + 9 + curl, low);
        bar.bezierCurveTo(x - 7, low - 12, x + 6, -15, x + 1, -23);
        bar.quadraticCurveTo(x - 8, -35, x - 16, -46);
        line(ctx, bar, '#fff0c790', 3);
        wash(ctx, bar, blend(ctx.createLinearGradient(x, -44, x, low), shade + '9f', ink + 'bd', ink));
        const fork = new Path2D();
        fork.moveTo(bend, -17);
        fork.quadraticCurveTo(x, -18, x - 4, -6 - rand() * 9);
        line(ctx, fork, ink + '9a', 0.8 + rand() * 1.2);
        for (let j = 0; j < 7; j++) {
            spot(ctx, j % 2 ? '#fff9d8c5' : ink + 'b0', x + rand() * 6 - 3, -7 + rand() * 14, 0.3 + rand());
        }
        const y = 11 + rand() * 5 - (i < 3 ? (3 - i) * 3.5 : 0);
        spot(ctx, ink, x + 8, y, 5.7, 4);
        spot(ctx, light, x + 7, y - 0.6, 4.3, 2.7);
        spot(ctx, '#ffffe2', x + 6.7, y - 1.2, 2.3, 1.6);
        spot(ctx, '#fff9d8', x + 1, y, 1);
        spot(ctx, ink + 'be', x + 2, y + 12, 3, 1.4);
    }
    line(ctx, mantle, light + 'a0', 5);
    ctx.restore();
    line(ctx, new Path2D('M29 -27Q15 -2 31 26'), ink, 1.25);
    for (let i = 0; i < 4; i++) {
        const streak = new Path2D();
        streak.moveTo(33, 4 + i * 5);
        streak.quadraticCurveTo(47, 16 + i * 4, 73, 8 + i * 2.5);
        line(ctx, streak, i % 2 ? light : shade, 1.4);
    }
    eye(ctx, rand, ink, shade, colour, light);
    return canvas;
}

// The two narrow fins meet at the tail. A wave travelling along each
// flexible margin can propel the animal either forwards or backwards.
function fringe(ctx, phase, tones) {
    const [ink, shade, colour, light] = tones;
    const edge = new Path2D(), rays = new Path2D(), glints = new Path2D(), crest = new Path2D();
    for (let i = -72; i <= 72; i++) {
        const a = i * 0.035;
        const fold = 7.6 * Math.hypot(0.15, a) + phase + 0.25 * a;
        const wave = Math.cos(fold);
        const depth = (15 + 5.7 * wave + 0.9 * Math.sin(2 * fold)) * clamp((72 - Math.abs(i)) / 11);
        const dx = -Math.cos(a), dy = Math.sin(a);
        const rx = -53 + 83 * dx, ry = 46 * dy * (1 + 0.17 * dx);
        const x = rx + depth * dx, y = ry + depth * dy;
        edge.lineTo(x, y);
        crest.lineTo(x - 3.2 * dx, y - 3.2 * dy);
        const ray = i % 3 ? rays : glints;
        const curl = 4.3 * Math.sin(fold) + Math.sin(i * 2.4);
        ray.moveTo(rx - 3 * dx, ry - 3 * dy);
        ray.quadraticCurveTo((x + rx) / 2 + curl * dy, (y + ry) / 2 - curl * dx,
            x - (i % 2 ? 5 : 1) * dx, y - (i % 2 ? 5 : 1) * dy);
    }
    edge.closePath();
    wash(ctx, edge, blend(ctx.createLinearGradient(0, -68, 0, 68), light + 'dc', colour + 'd8', shade + 'dc', light + 'ed'));
    line(ctx, rays, ink + '5c', 1.42);
    line(ctx, glints, '#fff1a6b8', 1.94);
    line(ctx, crest, ink + '61', 2.6);
    line(ctx, edge, ink + 'dc', 2.2);
    line(ctx, edge, '#fff0baa6', 1.2);
}

// Eight arms in a loose fan. The two longer feeding tentacles are tucked
// away when the animal is cruising. Use fixed lengths as the tips curl.
const limbs = [
    [-10, 77, -0.45, -2.5], [-4, 82, -0.24, 0.4], [5, 86, 0.06, -0.9], [12, 66, 0.44, 2.1],
    [-11, 83, -0.36, 2.1], [-3, 90, -0.04, -1.7], [7, 86, 0.20, 1.7], [13, 76, 0.48, -2.6]
];

export function armPaths(t, flare) {
    const openness = 0.73 + 0.22 * Math.cos(0.49 * t) + 0.94 * flare;
    return limbs.map(([base, length, spread, curl], i) => {
        const path = [];
        const phase = t * (1.76 + i * 0.09) + i * 2.13;
        let x = 68, y = base;
        for (let j = 0; j <= 20; j++) {
            const u = j / 20;
            const angle = spread * openness + Math.sin(phase - 6 * u) * (0.13 + 0.29 * u)
                + curl * clamp((u - 0.55) / 0.45) ** 1.7 * (1 + 0.32 * Math.cos(phase));
            const nx = -Math.sin(angle), ny = Math.cos(angle);
            path.push({ x, y, nx, ny, r: 0.7 + 8 * (1 - u) ** 1.2 });
            x += ny * length / 20;
            y -= nx * length / 20;
        }
        return path;
    });
}

function arm(ctx, path, i, [ink, shade, colour, light]) {
    const limb = new Path2D(), gleam = new Path2D();
    for (const { x, y, nx, ny, r } of path) {
        limb.lineTo(x - nx * r, y - ny * r);
        gleam.lineTo(x - nx * r * 0.65, y - ny * r * 0.65);
    }
    for (let j = path.length - 1; j >= 0; j--) {
        const { x, y, nx, ny, r } = path[j];
        limb.lineTo(x + nx * r, y + ny * r);
    }
    limb.closePath();
    const pigment = ctx.createLinearGradient(75, 0, 146, 0);
    wash(ctx, limb, i < 4 ? blend(pigment, ink, shade, colour) : blend(pigment, shade, colour, light));
    line(ctx, limb, ink + 'ec', 0.76);
    line(ctx, gleam, '#ffefbda6', 1.6);
    for (let j = 4; j < path.length - 1; j++) {
        const { x, y, nx, ny, r } = path[j];
        const d = (j % 2 ? 0.73 : 0.27 * Math.sin(j * 1.3)) * r;
        spot(ctx, j % 2 ? '#ffdaa3' : ink + 'b5', x + nx * d, y + ny * d, r * 0.27, r * 0.22);
        if (j % 2) spot(ctx, shade, x + nx * d, y + ny * d, r * 0.14);
    }
}

function eye(ctx, rand, ink, shade, colour, light) {
    ctx.save();
    ctx.translate(52, -10);
    spot(ctx, ink, -0.5, 0.8, 21, 20);
    spot(ctx, blend(ctx.createLinearGradient(0, -20, 0, 20), light, colour, shade), 0, 0, 20, 19);
    spot(ctx, '#562937', 0, 0, 17, 16);
    spot(ctx, blend(ctx.createLinearGradient(0, -14, 0, 15), '#ad551e', '#ffc83e', '#fff6ab'), 0, 0, 15.5, 14.5);
    for (let i = 0; i < 54; i++) {
        const a = tau * i / 54;
        const ray = new Path2D();
        ray.moveTo(Math.cos(a) * 14.9, Math.sin(a) * 14);
        const reach = 9 + rand() * 3;
        ray.lineTo(Math.cos(a) * reach, Math.sin(a) * reach);
        line(ctx, ray, i % 2 ? '#7f3a2066' : '#fffbbeae', rand() + 0.3);
    }
    line(ctx, new Path2D('M-14 -9Q-8 -17 2 -15'), '#fff8ccbe', 1.5);
    line(ctx, new Path2D('M5 12Q9 11 12 7'), '#fff8deb8', 1);
    ctx.restore();
}

// Distance along the skin starts at the head. A passing hand brings
// out the much faster, higher contrast "passing cloud" display.
export function colourAt(t, distance, flare) {
    const resting = clamp(0.5 - 0.54 * Math.cos(0.75 * t - 3.7 * distance + 1.1));
    const cloud = clamp(0.5 + 0.85 * Math.cos(6 * t - 11.8 * distance));
    return resting + flare * (cloud - resting);
}

function mix([warm, cool], amount) {
    return warm.map((from, i) => {
        const a = parseInt(from.slice(1), 16), b = parseInt(cool[i].slice(1), 16);
        const bit = shift => Math.round((a >> shift & 255) * (1 - amount) + (b >> shift & 255) * amount);
        return '#' + ((1 << 24) | bit(16) << 16 | bit(8) << 8 | bit(0)).toString(16).slice(1);
    });
}

function travel(t) {
    return 298 * Math.sin(t * 0.245) + 22 * Math.sin(t * 0.716);
}

export function painter(seed) {
    const palette = palettes[(seed >>> 0) % palettes.length];
    const warm = skin(seed, palette[0]), cool = skin(seed, palette[1]);
    const grain = paper(seed ^ 0x799a);
    const pupil = new Path2D('M-13 -5Q-13 -8 -10 -5Q-6 2 -4 -3Q0 -10 4 -3Q6 2 10 -5Q13 -8 13 -5Q10 11 5 8Q3 7 2 5Q0 1 -2 5Q-6 12 -9 6Q-11 3 -13 -5');
    return {
        draw(ctx, t, flare = 0, gazeX = 0, gazeY = 0) {
            const tones = mix(palette, colourAt(t, 0.07, flare));
            ctx.save();
            ctx.scale(1, 1 + 0.023 * Math.sin(t * 2.65));
            ctx.lineJoin = ctx.lineCap = 'round';
            const phase = 0.12 * travel(t) + 0.54 * Math.sin(2.76 * t);
            fringe(ctx, phase, mix(palette, colourAt(t, 0.61, flare)));
            armPaths(t, flare).forEach((path, i) => arm(ctx, path, i, tones));

            // Two logical pixels per column keep both resolutions aligned
            // without allocating another canvas for an alpha mask.
            ctx.drawImage(warm, -142, -56, 228, 112);
            for (let i = 0; i < 228; i += 2) {
                const alpha = colourAt(t, 1 - (i + 1) / 228, flare);
                if (!alpha) continue;
                ctx.globalAlpha = alpha;
                ctx.drawImage(cool, i * 2, 0, 4, 224, i - 142, -56, 2, 112);
            }
            ctx.globalAlpha = 1;
            ctx.globalCompositeOperation = 'source-atop';
            ctx.drawImage(grain, -168, -88, 336, 176);
            ctx.globalCompositeOperation = 'source-over';
            ctx.translate(52 + gazeX, -10 + gazeY);
            wash(ctx, pupil, '#302032');
            spot(ctx, '#ffffed', -2, -3.7, 1.95, 1.7);
            spot(ctx, '#fff8cd', 6, 4, 0.92);
            ctx.restore();
        },
        destroy() {
            for (const canvas of [warm, cool, grain]) canvas.width = canvas.height = 1;
        }
    };
}

export function cuttlefishPath(t, channel, direction) {
    const x = 672 + (channel - 672) * 0.32 + direction * travel(t);
    const y = 327 + 70 * Math.sin(t * 0.411) + 12 * Math.sin(t * 1.14 + 0.7);
    const pitch = direction * (0.102 * Math.cos(t * 0.411) + 0.048 * Math.cos(t * 1.14 + 0.7));
    return { x, y, pitch };
}

export function cuttlefish(scene, offsetX, seed, channel, direction, still) {
    const pen = painter(seed);
    let time = 0, alarm = 0, flare = 0, gazeX = 0, gazeY = 0;
    const body = guestPainting(scene, 'reef-cuttlefish', 336, 176, ctx => {
        pen.draw(ctx, time, flare, gazeX, gazeY);
    });
    body.image.setFlipX(direction < 0);
    // Remember a tap even if it began and ended between two updates.
    function startle() {
        if (!still) alarm = 1.6;
    }
    return {
        key: 'cuttlefish', width: 316, height: 150,
        startle, detail: body.detail,
        portrait(ctx) {
            ctx.translate(180, 105);
            pen.draw(ctx, 0.31);
        },
        swim(dt, pointer) {
            if (!still) time += dt;
            const { x, y, pitch } = cuttlefishPath(time, channel, direction);
            this.x = x;
            this.y = y;
            this.alpha = still ? 1 : clamp(time * 1.6);
            body.move(time, offsetX + x, y, this.alpha, still ? 0 : pitch);
            if (!still) {
                const near = pointer && Math.hypot((pointer.x - x) / 182, (pointer.y - y) / 108) <= 1;
                if (near) startle();
                else alarm = Math.max(0, alarm - dt);
                const ease = 1 - Math.exp(-dt * 8);
                flare += (clamp(alarm) - flare) * ease;
                const dx = near ? 2 * Math.tanh((direction * (pointer.x - x) - 52) / 62) : Math.cos(time);
                const dy = near ? 2 * Math.tanh((pointer.y - y + 10) / 60) : 0;
                gazeX += (dx - gazeX) * ease;
                gazeY += (dy - gazeY) * ease;
            }
        },
        destroy() {
            pen.destroy();
            body.destroy();
        }
    };
}
