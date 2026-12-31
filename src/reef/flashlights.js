import { dangerAt } from './escape.js';
import { randomStream } from './random.js';

const tau = Math.PI * 2;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));

// Splitfin flashlightfish. A luminous organ under each eye rotates
// out of sight, leaving the eye itself quite dark in both poses.
function dot(ctx, x, y, rx, ry, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, tau);
    ctx.fill();
}

function wash(ctx, path, colour, edge, width = 1.6) {
    const shape = new Path2D(path);
    ctx.fillStyle = colour;
    ctx.fill(shape);
    ctx.strokeStyle = edge;
    ctx.lineWidth = width;
    ctx.stroke(shape);
    return shape;
}

function fan(ctx, d, x, y, rays) {
    const g = ctx.createLinearGradient(x, y - 40, x, y + 36);
    g.addColorStop(0, '#437aa5');
    g.addColorStop(0.45, '#354768');
    g.addColorStop(1, '#5796a5');
    ctx.save();
    ctx.clip(wash(ctx, d, g, '#192848', 3));
    ctx.beginPath();
    for (let i = 0; i < rays; i++) {
        const theta = i / rays * tau;
        ctx.moveTo(x, y);
        ctx.lineTo(x + 98 * Math.cos(theta), y + 98 * Math.sin(theta));
    }
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#c7f4f884';
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = '#bff4eaa5';
    ctx.lineWidth = 1;
    ctx.stroke(new Path2D(d));
}

function tail(ctx) {
    ctx.translate(74, 50);
    fan(ctx, 'M5 -10 C-21 -16 -37 -42 -69 -46 Q-48 -8 -36 0 Q-53 16 -65 45 Q-39 38 -25 25 Q-13 12 6 9Z', 6, 0, 58);
}

function body(ctx) {
    const random = randomStream(429);
    fan(ctx, 'M78 38 Q53 33 48 25 Q57 24 66 16 Q85 3 123 13 L112 31Z', 110, 43, 58);
    fan(ctx, 'M125 25 Q129 14 131 2 Q155 3 184 28Z', 171, 36, 48);
    fan(ctx, 'M57 87 Q81 97 103 86 L115 120 Q78 117 57 87Z', 98, 79, 46);
    fan(ctx, 'M111 96 L125 126 L140 100Z', 135, 98, 40);
    const ink = ctx.createLinearGradient(132, 15, 151, 109);
    for (const [i, c] of ['#a7dddd', '#33628a', '#142741', '#131935', '#34284a', '#477e9b', '#c7e3df'].entries()) {
        ink.addColorStop(i / 6, c);
    }
    ctx.save();
    const outline = 'M6 53 C47 53 91 20 134 17 Q188 13 220 48 Q226 57 232 61 L227 64 Q232 72 219 78 C189 91 179 110 133 109 C89 108 58 77 6 75 Q-2 64 6 53Z';
    ctx.clip(wash(ctx, outline, ink, '#162342', 3));
    for (let row = 0; row < 12; row++) {
        for (let i = 0; i < 26; i++) {
            const x = 147 - i * 6 + (row % 2) * 3;
            const y = 58 + (row - 5) * (4.5 + x / 44) + 5 * Math.sin(x / 24);
            const width = 3 + random() * 3;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x - width, y + 3.6, x + 0.4, y + 6);
            ctx.strokeStyle = random() < 0.63 ? '#b6fbff49' : '#a6f3e01a';
            ctx.lineWidth = 0.8 + random();
            ctx.stroke();
        }
    }
    for (let i = 0; i < 960; i++) {
        dot(ctx, random() * 230, 16 + random() * 95, random() * 1.95, random() * 1.7,
            i % 2 ? '#c5f9e72d' : '#0c0c292e');
    }
    wash(ctx, 'M169 31 C139 33 130 84 168 97 Q155 60 169 31', '#689fb053', '#29445a');
    wash(ctx, 'M146 66 Q142 88 95 84 Q114 66 146 66', '#657d958f', '#84a1bb');
    wash(ctx, 'M227 66 Q216 71 211 66', '#503640', '#151b32');
    ctx.restore();
    for (const [r, c] of [[25, '#12203a'], [22, '#6b92a3'], [20, '#dabc83'], [17, '#232037'], [13, '#0b1525']]) {
        dot(ctx, 187, 52, r, r * 0.98, c);
    }
    dot(ctx, 193, 44, 6, 5, '#fffcd7');
    dot(ctx, 178, 57, 2.2, 2.2, '#f7fced');
    wash(ctx, 'M167 71 Q184 86 206 71 C205 89 169 94 167 71', '#141d34', '#627384');
}

function lamp(ctx) {
    const g = ctx.createRadialGradient(54, 46, 3, 54, 46, 44);
    g.addColorStop(0, '#7efefa');
    g.addColorStop(0.32, '#23f4e299');
    g.addColorStop(1, '#1ebadb00');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 108, 92);
    wash(ctx, 'M36 39 Q50 52 72 39 C70 56 39 58 36 39', '#eeffdd', '#66ffea');
}

function portrait(ctx) {
    ctx.save();
    ctx.translate(27, 55);
    ctx.save();
    tail(ctx);
    ctx.restore();
    ctx.translate(68, -14);
    body(ctx);
    ctx.translate(132, 33);
    lamp(ctx);
    ctx.restore();
}

// A loose ribbon moves along the edge of the light. Each animal aims
// for a different spot and takes a little time to turn towards a ripple.
export function lanternSchool(seed) {
    const random = randomStream(seed ^ 0x4659);
    const phase = random() * tau;
    const sign = seed % 2 ? 1 : -1;
    const row = Array.from({ length: 7 }, (_, i) => {
        const step = (i - 3) * 74 + (random() - 0.5) * 25;
        const width = i === 3 ? 100 : 59 + random() * 32;
        const dy = (i % 2 ? 34 : -28) + 17 * Math.sin(i * 0.83 + phase) + 17 * (random() - 0.5);
        return { x: 672 + step, y: 157 + dy, dx: step, dy, phase: random() * tau,
            width, height: width * 0.43, turn: sign, angle: random() * 0.31 - 0.15, alpha: 1,
            lamp: 1, flight: 0, key: 'flashlight', portrait };
    });
    let time = 0, tug = 0;
    function advance(dt, light, visitors = []) {
        if (!dt) return;
        time += dt;
        tug += ((light ? 1 : 0) - tug) * (1 - Math.exp(-3 * dt));
        const tx = 672 + sign * 330 * Math.sin(time * 0.32);
        const ty = 137 + 36 * Math.cos(time * 0.64 + phase);
        const x = tx + (clamp(light?.x ?? tx, 266, 1078) - tx) * tug;
        const y = ty + (clamp(light?.y ?? ty, 103, 518) - ty) * tug;
        for (let i = 0; i < row.length; i++) {
            const f = row[i], t = time + f.phase;
            // Blink and run. Turn the light away, change course in the
            // dark, then flash again a little way from the last sighting.
            // Commit to one side of a snout until the dart is over.
            f.flight = Math.max(0, f.flight - dt);
            if (!f.flight) {
                for (const v of visitors) {
                    if (v.alpha < 0.1 || dangerAt(f.x, f.y, v) < 0.3) continue;
                    const nose = v.width * v.turn * 0.4;
                    const side = f.y - v.y - nose * (v.pitch || 0);
                    f.hideX = clamp(f.x + (f.x < v.x + nose ? -87 : 87), 50, 1294);
                    f.hideY = clamp(f.y + (side < 0 && f.y > 130 ? -118 : 118), 48, 595);
                    f.flight = 0.86;
                    break;
                }
            }
            const escaping = f.flight > 0.34;
            const dx = (escaping ? f.hideX : x + f.dx + 13 * Math.sin(t * 1.17)) - f.x;
            const dy = (escaping ? f.hideY : y + f.dy + 18 * Math.cos(t * 1.49)) - f.y;
            const distance = Math.hypot(dx, dy);
            const speed = Math.min(escaping ? 5 : 2.1, (escaping ? 326 : 158 + tug * 62) / Math.max(1, distance));
            f.x += dx * speed * dt;
            f.y += dy * speed * dt;
            const facing = Math.abs(dx) < 7 ? Math.sign(f.turn) : Math.sign(dx);
            f.turn += (facing - f.turn) * (1 - Math.exp(-8 * dt));
            f.angle = clamp(dy / (52 + Math.abs(dx)), -0.52, 0.52);
            const blink = (time * 0.83 + i * 0.089 + 0.042 * Math.sin(t)) % 1;
            f.lamp = escaping ? clamp((0.57 - f.flight) * 14, 0, 1)
                : clamp(26 * Math.abs(blink - 0.68) - 1.2, 0, 1);
        }
    }
    return { row, advance };
}

export function flashlightFish(reef) {
    const { scene, offsetX } = reef;
    for (const [key, w, h, paint] of [['body', 238, 130, body], ['tail', 84, 100, tail], ['lamp', 108, 92, lamp]]) {
        reef.canvas('flashlight-' + key, w, h, paint);
    }
    const school = lanternSchool(reef.seed);
    function image(key) {
        return scene.add.image(0, 0, 'flashlight-' + key).setDepth(-2.88);
    }
    const poses = school.row.map(f => {
        const fin = image('tail').setOrigin(74 / 84, 0.5);
        const fish = image('body').setOrigin(86 / 238, 64 / 130);
        const bulb = image('lamp');
        const size = f.width / 300;
        return (time, alpha) => {
            f.alpha = alpha;
            const view = !reef.reducedMotion && scene.explorer.view;
            const visible = !view || (Math.abs(f.x - view.x) < view.width / 2 + f.width &&
                Math.abs(f.y - view.y) < view.height / 2 + f.width);
            fin.setVisible(visible);
            fish.setVisible(visible);
            bulb.setVisible(visible);
            if (!visible) return;
            const dir = Math.sign(f.turn) || 1;
            const sx = size * dir * (0.29 + Math.abs(f.turn) * 0.71);
            const c = Math.cos(f.angle), s = Math.sin(f.angle) * dir;
            const beat = Math.sin(time * 10.5 + f.phase);
            const x = offsetX + f.x;
            const angle = dir * f.angle;
            fin.setPosition(x - 80 * sx * c, f.y - 80 * sx * s)
                .setScale(sx * (1 - 0.31 * beat * beat), size).setRotation(angle + beat * 0.19).setAlpha(alpha);
            fish.setPosition(x, f.y).setScale(sx, size).setRotation(angle).setAlpha(alpha);
            bulb.setPosition(x + 100 * sx * c - 15 * size * s, f.y + 100 * sx * s + 15 * size * c)
                .setScale(sx, size).setRotation(angle).setAlpha(alpha * f.lamp);
        };
    });
    let time = 0;
    return {
        row: school.row,
        update(dt, light, alpha) {
            time += dt;
            school.advance(dt, light, reef.wildlife.visitors);
            for (const pose of poses) pose(time, alpha);
        }
    };
}

