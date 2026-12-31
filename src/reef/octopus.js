import { painting, releasePainting } from '../garden/painting.js';
import { randomStream } from './random.js';

// Four pairs. Start at the back so the near arms and their two rows of
// suckers can cross in front. Angles are measured outwards from vertical.
const pairs = [
    [26, 130, 1.94, -0.81, 4.05], [22, 127, 1.34, 0.39, -4.8],
    [11, 113, 0.90, 0.44, 4.5], [5, 105, 0.34, -0.38, -3.9]
];
const count = 24;
const clamp = n => Math.max(0, Math.min(1, n));
const tau = 2 * Math.PI;

// Integrate curvature at fixed arc length. The mantle contracts in a
// short pulse while the tips trail and curl on a much longer cycle.
export function arms(time, pulse, drift) {
    const result = [];
    for (const [i, [root, length, spread, bow, coil]] of pairs.entries()) {
        for (const sign of [-1, 1]) {
            const phase = time * (1.27 + i * 0.115) + i * 3.8 + sign * 1.8;
            const reach = pulse * (0.6 + 0.29 * Math.cos(phase));
            let x = sign * root, y = 15 + i * 2;
            const path = [];
            const step = length * (sign < 0 ? 0.96 : 1) / count;
            for (let j = 0; j <= count; j++) {
                const u = j / count;
                const wave = Math.sin(phase - 5.5 * u);
                const curl = Math.max(0, (u - 0.55) / 0.45) ** 1.6;
                const angle = sign * (spread * (1 - 0.63 * reach) + bow * Math.sin(u * 5) +
                    wave * (0.18 + 0.34 * u) + curl * coil * (0.72 + 0.31 * Math.cos(phase * 0.76)))
                    - drift * (0.16 + 0.39 * u);
                const nx = Math.cos(angle), ny = -Math.sin(angle);
                const r = 0.92 + (12 + i) * (1 - u) ** 1.22;
                path.push({ x, y, nx, ny, r });
                x -= ny * step;
                y += nx * step;
            }
            result.push({ path, sign, length: step * count });
        }
    }
    return result;
}

function spot(ctx, colour, x, y, r, h = r) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, r, h, 0, 0, tau);
    ctx.fill();
}

function outline(ctx, path, ink, width) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke(path);
}

function arm(ctx, { path, sign }, tones, index) {
    const [ink, skin, glow] = tones;
    const limb = new Path2D();
    for (const { x, y, nx, ny, r } of path) limb.lineTo(x - nx * r, y - ny * r);
    for (let i = count; i >= 0; i--) {
        const { x, y, nx, ny, r } = path[i];
        limb.lineTo(x + nx * r, y + ny * r);
    }
    limb.closePath();
    const wash = ctx.createLinearGradient(0, 18, path[17].x, path[17].y);
    wash.addColorStop(0, index < 4 ? ink : skin);
    wash.addColorStop(0.62, skin);
    wash.addColorStop(1, glow);
    ctx.fillStyle = wash;
    ctx.fill(limb);
    outline(ctx, limb, ink, 0.85);
    const edge = new Path2D();
    for (const { x, y, nx, ny, r } of path) {
        edge.lineTo(x + nx * r * sign * 0.72, y + ny * r * sign * 0.72);
    }
    outline(ctx, edge, '#ffebad8a', 1.45);
    for (let i = 3; i < count; i++) {
        const { x, y, nx, ny, r } = path[i];
        const d = (0.34 + Math.sin(i * 1.52) * 0.26) * r * sign;
        spot(ctx, i % 3 ? '#ffebc177' : '#753c3052', x + nx * d, y + ny * d, r * 0.16);
        const inner = 0.5 + 0.5 * Math.cos(i * 0.32 + index * 2.36);
        if (inner < 0.31 || (i < 12 && i % 2 === 1)) continue;
        const size = r * (0.17 + inner * 0.15);
        const cx = x - nx * sign * r * 0.82, cy = y - ny * sign * r * 0.82;
        spot(ctx, '#ffdfbb', cx, cy, size);
        spot(ctx, '#9d544390', cx, cy, size * 0.54);
        if (inner > 0.7) spot(ctx, '#ffe6c2', cx + nx * sign * size * 1.6, cy + ny * sign * size * 1.6, size * 0.62);
    }
}

const rust = ['#7c3831', '#cf6540', '#f0a365'];
const lilac = ['#63405a', '#ad6780', '#e59b99'];
const mantle = 'M-37 14C-37 -10 -55 -22 -52 -54C-49 -88 -24 -102 6 -100C49 -98 61 -65 48 -30C43 -17 37 -9 37 14C21 33 -24 34 -37 14';

// Render the stippling once in each colour. Keeping spot coordinates in
// skin space lets the chromatophores change without crawling over the head.
function skin(seed, [ink, colour, light]) {
    const rand = randomStream(seed);
    const canvas = document.createElement('canvas');
    canvas.width = 360;
    canvas.height = 420;
    const ctx = canvas.getContext('2d');
    ctx.scale(3, 3);
    ctx.translate(60, 105);
    const path = new Path2D(mantle);
    const wash = ctx.createRadialGradient(-21, -73, 5, 0, -45, 74);
    for (const [at, paint] of [[0, '#ffcf8a'], [0.35, light], [0.72, colour], [1, ink]]) {
        wash.addColorStop(at, paint);
    }
    ctx.fillStyle = wash;
    ctx.fill(path);
    outline(ctx, path, ink, 1.2);
    ctx.clip(path);
    for (let i = 0; i < 84; i++) {
        const x = rand() * 108 - 54, y = rand() * 123 - 100;
        const r = 1 + rand() ** 2 * 6;
        spot(ctx, rand() < 0.56 ? '#ffffc466' : ink + '42', x, y, r, r * 0.79);
        spot(ctx, '#ffedbb80', x + r, y - r, 0.6 + rand());
    }
    for (let i = 0; i < 5100; i++) {
        spot(ctx, i % 2 ? '#fff0ca59' : '#74293a45', rand() * 108 - 54, rand() * 130 - 100, rand() * 0.81);
    }
    return canvas;
}

function eye(ctx, tones, side, gaze, blink) {
    const x = side * 32 + gaze * 4, y = -5;
    spot(ctx, tones[0], x, y, 15.2, 16);
    spot(ctx, tones[2], x, y - 0.3, 14.2, 14.9);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, Math.max(0.04, 1 - blink));
    spot(ctx, '#573521', 0, 0, 12.6, 12.9);
    spot(ctx, '#ffe9ad', 0, -0.6, 11.4, 11.3);
    spot(ctx, '#cd882e', gaze * 1.6, 0, 10, 9.6);
    spot(ctx, '#ffcd59', gaze * 1.6, 1.9, 9.8, 7.8);
    spot(ctx, '#34262a', gaze * 2, -0.3, 9.5, 4.8);
    spot(ctx, '#ffffe9', gaze * 2 - 4, -3, 2, 1.65);
    spot(ctx, '#fff9da', gaze * 2 + 4, 1.7, 0.88);
    ctx.restore();
}

export function painter(seed) {
    const warm = skin(seed, rust), cool = skin(seed, lilac);
    return (ctx, time, pulse, drift, colour, blink = 0) => {
        const tones = rust.map((base, i) => {
            const a = parseInt(base.slice(1), 16), b = parseInt(lilac[i].slice(1), 16);
            const mix = bit => Math.round((a >> bit & 255) * (1 - colour) + (b >> bit & 255) * colour);
            return 'rgb(' + mix(16) + ',' + mix(8) + ',' + mix(0) + ')';
        });
        ctx.save();
        ctx.lineJoin = ctx.lineCap = 'round';
        const limbs = arms(time, pulse, drift);
        limbs.forEach((limb, i) => arm(ctx, limb, tones, i));
        ctx.save();
        ctx.rotate(drift * 0.38);
        ctx.scale(1 + 0.06 * Math.sin(time * 2.3) - pulse * 0.11, 1 + 0.06 * pulse);
        ctx.drawImage(warm, -60, -105, 120, 140);
        if (colour > 0.01) {
            ctx.globalAlpha = colour;
            ctx.drawImage(cool, -60, -105, 120, 140);
        }
        ctx.restore();
        for (const side of [-1, 1]) eye(ctx, tones, side, drift, blink);
        ctx.restore();
    };
}

export function octopusPath(t, channel, direction) {
    const a = t * 0.253;
    // Water expelled through the siphon produces a brief acceleration,
    // followed by a longer glide. Avoid teleporting at the end of a beat.
    const phase = t * 2.8;
    const pulse = ((1 + Math.cos(phase)) / 2) ** 4;
    const along = a + Math.sin(phase) * 0.06;
    const x = 672 + (channel - 672) * 0.3 + direction * 319 * Math.sin(along);
    const y = 330 + Math.cos(a * 2.1) * 72 - 17 * Math.sin(phase);
    const drift = direction * Math.cos(along);
    return { x, y, pulse, drift, colour: clamp((y - 296) / 89) };
}

export function octopus(scene, offsetX, seed, channel, direction, still) {
    const draw = painter(seed);
    const key = 'reef-octopus';
    const base = painting(scene.textures, key, 352, 288, 1);
    const body = scene.add.image(offsetX, 0, key).setDepth(-2);
    let time = still ? 0.71 : 0, until = 0, high, colour = 0, flash = 0;
    function paint(frame, pose) {
        const ctx = frame.context;
        ctx.clearRect(0, 0, 352, 288);
        ctx.save();
        ctx.translate(176, 144);
        const blink = still ? 0 : clamp(1 - Math.abs(time % 6.5 - 5.2) * 8);
        draw(ctx, time, pose.pulse, pose.drift, colour, blink);
        ctx.restore();
        frame.refresh();
    }
    return {
        key: 'octopus', width: 278, height: 213,
        portrait(ctx) {
            ctx.translate(180, 100);
            ctx.scale(0.95, 0.95);
            draw(ctx, 1.4, 0, 0, 0.16);
        },
        detail(close) {
            if (!!high === close) return;
            if (close) high = painting(scene.textures, key + '-fine', 352, 288, 2);
            body.setTexture(high && close ? high.key : key).setScale(close ? 0.5 : 1);
            if (!close) {
                releasePainting(scene.textures, high.key);
                high = null;
            }
            until = 0;
            this.swim(0);
        },
        swim(dt, pointer) {
            time += dt;
            const pose = octopusPath(time, channel, direction);
            this.x = pose.x;
            this.y = pose.y;
            this.alpha = still ? 1 : clamp(time * 1.6);
            body.setPosition(offsetX + this.x, this.y).setAlpha(this.alpha);
            if (pointer && Math.hypot(pointer.x - this.x, pointer.y - this.y) < 99) flash = 1;
            flash = Math.max(0, flash - dt * 0.52);
            colour += (Math.max(flash, pose.colour) - colour) * (1 - Math.exp(-dt * 3.9));
            until -= dt;
            if (until <= 0) {
                paint(high ?? base, pose);
                until = 1 / 24;
            }
        },
        destroy() {
            releasePainting(scene.textures, key);
            if (high) releasePainting(scene.textures, high.key);
        }
    };
}
