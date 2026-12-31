import { gardenRandom } from '../garden/planting.js';
import { planRafts } from './rafts.js';
import { smooth } from './sky.js';

const KEY = 'creek-nursery';
const TAU = Math.PI * 2;
const mix = (a, b, u) => a * (1 - u) + b * u;

// A frog's head is higher than the rim of the pad, but not as wide.
// Include raft drift, spring travel and roll in both envelopes.
export function nurserySpace(raft, x, y) {
    const dx = Math.abs(raft.x - x);
    const dy = y - raft.y;
    return Math.min(Math.hypot(Math.max(0, dx - 90) / 111, Math.max(0, dy - 23) / 52),
        Math.hypot(Math.max(0, dx - 79) / 109, Math.max(0, dy - 42) / 52));
}

// Nestle the nursery beneath a high picture, leaving the two adjacent
// drifters room for their entire wakes. Ties favour the wider stretch of
// water between established pads. This also works on the short game.
export function planNursery(seed, plan) {
    const rafts = planRafts(seed, plan.answers.length);
    const random = gardenRandom(seed ^ 0x71b082aa);
    const pads = plan.answers.flat().filter(p => p.kind === 'pool' && p.y > 580);
    const y = 539 + 4 * random();
    const candidates = Array.from({ length: 281 }, (_, i) => 392 + 2 * i);
    const clear = x => {
        const space = rafts.map(p => nurserySpace(p, x, y));
        const bank = Math.min(260, ...pads.map(p => Math.abs(p.x - x)));
        return Math.min(...space) + bank * 0.00034;
    };
    let x, best = -Infinity;
    for (const candidate of candidates) {
        const score = clear(candidate);
        if (score > best) {
            best = score;
            x = candidate;
        }
    }
    const family = ['tree-frog', 'blue-frog', 'red-frog'].filter(type => !pads.some(p => p.guest === type));
    const type = family[Math.floor(random() * family.length)];
    const leaves = [-1, 0, 1].map((sign, i) => ({
        x: sign * (53 + 3 * random()), y: sign ? -7 + random() * 4 : 18,
        size: (sign === 0 ? 71 : 56) + 5 * random(),
        angle: random() * 0.26 - 0.13, phase: random() * TAU, flip: i === 2
    }));
    const young = leaves.map((leaf, i) => ({
        x: leaf.x * 0.39, y: [9, -6, -3][i] + random() * 5, i, delay: i * 0.34,
        phase: random() * TAU, size: 0.89 + 0.25 * random(),
        clockwise: i % 2 === 0 ? 1 : -1, speed: 1.4 + random() * 0.36
    }));
    return { x, y, type, leaves, young };
}

function draw(ctx, path, fill, edge, weight = 1) {
    const form = new Path2D(path);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(form);
    }
    if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = weight;
        ctx.stroke(form);
    }
}

function dot(ctx, x, y, rx, ry, fill, stroke) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
        ctx.lineWidth = 0.8;
        ctx.strokeStyle = stroke;
        ctx.stroke();
    }
}

function egg(ctx) {
    const jelly = ctx.createRadialGradient(-4, -4, 1, 0, 0, 12);
    jelly.addColorStop(0, '#ffffff');
    jelly.addColorStop(0.38, '#fffdd77a');
    jelly.addColorStop(0.79, '#77b49380');
    jelly.addColorStop(1, '#ffffcae6');
    dot(ctx, 0, 1, 11, 10.6, jelly, '#4f795c');
    dot(ctx, 0, 1, 6, 6, '#654023', '#563931');
    dot(ctx, 0, 0, 5.8, 5.3, '#322336');
    dot(ctx, 2, 3, 2.5, 1.66, '#cb783e');
    dot(ctx, -4, -5, 2.1, 2.6, '#fffffd');
    draw(ctx, 'M2 -7 Q7 -7 8 -1', null, '#fffdd4', 1.5);
}

const phases = 16;

// Prepaint the moving tail once. A sinusoid travels outwards, with the
// translucent fin following the spine and the last few dots of pigment.
function tail(ctx, phase) {
    let dorsal = '', ventral = '', spine = '';
    const curve = n => {
        const u = n / 24;
        return { x: -31 * u, y: (1.3 + 7 * u) * Math.sin(phase - u * 5.9) * u,
            r: 4.2 * (1 - u ** 2) + Math.sin(u * Math.PI) * 1.34 };
    };
    for (let i = 0; i <= 24; i++) {
        const p = curve(i);
        const q = curve(24 - i);
        dorsal += (i ? 'L' : 'M') + p.x + ' ' + (p.y - p.r);
        ventral += 'L' + q.x + ' ' + (q.y + q.r);
        spine += (i ? 'L' : 'M') + p.x + ' ' + p.y;
    }
    draw(ctx, dorsal + ventral + 'Z', '#d3aca078', '#5b653d', 0.76);
    draw(ctx, spine, null, '#54402b', 1.68);
    for (let i = 1; i <= 10; i++) {
        const p = curve(i * 2);
        dot(ctx, p.x, p.y - 0.5, 1.2 - i * 0.06, 0.53, '#dda24b');
    }
}

function larva(ctx) {
    const wash = ctx.createLinearGradient(0, -8, 0, 9);
    ['#b29256', '#47412e', '#28312c', '#694936'].forEach((c, i) => wash.addColorStop(i / 3, c));
    draw(ctx, 'M-12 0 Q-5 -9 4 -8 C14 -7 15 6 5 8 Q-6 9 -12 0Z', wash, '#45402d');
    for (let i = -7; i < 6; i += 2) dot(ctx, i, -3 + 0.6 * Math.sin(i), 0.67, 0.73, '#ffe299');
    for (const side of [-1, 1]) {
        dot(ctx, 5, side * 5, 2.53, 2.4, '#261c2b', '#f5c451');
        dot(ctx, 5.8, side * 5 - 0.66, 0.78, 0.78, '#fff8d4');
    }
    draw(ctx, 'M-4 1 Q0 4 2 1 T-1 -1', null, '#d0a457', 0.86);
}

function paintNursery(textures) {
    const atlas = textures.createCanvas(KEY, 648, 226);
    const ctx = atlas.context;
    function frame(key, x, y, w, h, cx, cy, fn) {
        atlas.add(key, 0, x, y, w, h);
        ctx.save();
        ctx.translate(x + cx, y + cy);
        ctx.scale(2, 2);
        fn(ctx);
        ctx.restore();
    }
    for (let i = 0; i < phases; i++) {
        frame('tail' + i, i % 8 * 81, Math.floor(i / 8) * 62, 80, 61, 72, 30,
            ctx => tail(ctx, TAU * i / phases));
    }
    frame('egg', 0, 128, 62, 62, 31, 31, egg);
    frame('body', 64, 128, 64, 48, 32, 24, larva);
    frame('leg', 132, 128, 52, 52, 43, 7, ctx => {
        draw(ctx, 'M0 0 Q-12 1 -15 8 L-7 12 L-13 17 M-12 16 L-16 15 M-12 16 L-13 19',
            null, '#414631', 2.4);
        draw(ctx, 'M0 0 Q-12 1 -15 8 L-7 12 L-13 17', null, '#b7ad4f', 1.15);
    });
    atlas.refresh();
}

export function hatchlingAt(p, life, time, leaf) {
    const stage = life - p.delay;
    const hatch = smooth(1.16, 1.99, stage);
    const legs = smooth(4.38, 5.74, stage);
    const settle = smooth(5.88, 7.27, stage);
    const frog = smooth(6.85, 7.32, stage);
    const t = p.phase + p.clockwise * time * p.speed;
    const x = mix(p.x, p.x * 1.99 + 24 * Math.cos(t), hatch);
    const y = mix(p.y, p.y + 12 * Math.sin(2 * t), hatch);
    const angle = Math.atan2(21 * p.clockwise * Math.cos(2 * t), -24 * p.clockwise * Math.sin(t));
    return {
        x: mix(x, leaf.x, settle), y: mix(y, leaf.y, settle),
        egg: 1 - smooth(1.03, 1.7, stage), tadpole: smooth(1.17, 1.62, stage) * (1 - frog),
        angle, length: 1 - smooth(5.41, 7.14, stage), legs, frog
    };
}

// The family changes places in three arcs. Give the frog on the right
// a head start so its longer leap always clears the other two. Stagger
// departures by pad, since the frog standing on each changes every lap.
export function leapAt(time, i, leaves) {
    const cycle = Math.floor(Math.max(0, time) / 4.36);
    const index = (i + cycle) % 3;
    const t = time - cycle * 4.36 - (2 - index) * 0.08;
    const a = leaves[index], b = leaves[(index + 1) % 3];
    const duration = index === 2 ? 0.79 : 0.57;
    const u = Math.min(1, Math.max(0, t / duration));
    const arc = 4 * u * (1 - u);
    const height = arc * (index === 2 ? 77 : 41);
    const direction = Math.sign(b.x - a.x);
    return {
        x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), height, direction,
        tilt: direction * arc * (u - 0.5) * 2.16, landed: t - duration
    };
}

export function createNursery(scene, offsetX, seed, plan, reducedMotion) {
    const { x, y, type, leaves, young } = planNursery(seed, plan);
    paintNursery(scene.textures);
    const group = scene.add.container(offsetX + x, y).setDepth(-4.56);
    const image = key => scene.add.image(0, 0, KEY, key);
    const ripple = scene.add.graphics();
    const shadows = young.map(() => scene.add.ellipse(0, 0, 33, 8, 0x164738, 0.27));
    const pads = leaves.map(p => scene.add.image(p.x, p.y, 'jungle-pad').setFlipX(p.flip));
    const larvae = young.map(p => {
        const spawn = image('egg').setPosition(p.x, p.y);
        const head = image('body');
        const fins = image('tail0').setDisplayOrigin(72, 30).setX(-16);
        const legs = [1, -1].map(() => image('leg').setDisplayOrigin(43, 7));
        const larva = scene.add.container(0, 0, [fins, ...legs, head]);
        const frog = scene.add.image(0, 0, 'jungle-' + type).setOrigin(0.5, 0.92);
        return { spawn, fins, legs, larva, frog };
    });
    const jelly = [[-29, -5], [-17, -12], [-6, 12], [9, 8], [5, -19], [29, 9], [17, -15]]
        .map(([x, y]) => image('egg').setPosition(x, y));
    group.add([ripple, ...pads, ...shadows, ...jelly]);
    for (const { spawn, larva, frog } of larvae) group.add([spawn, larva, frog]);
    let life = 0, goal = 0, time = 0, play = -0.65;
    const water = leaves.map(p => ({ ...p }));
    const total = plan.answers.length;
    function draw() {
        ripple.clear();
        jelly.forEach((egg, i) => {
            const dissolve = 1 - smooth(0.6 + i * 0.07, 1.53 + i * 0.1, life);
            egg.setAlpha(dissolve * 0.72).setScale(0.26 + 0.056 * (i % 3));
        });
        for (const [i, leaf] of leaves.entries()) {
            const bob = leaf.phase + time * 1.36;
            const size = leaf.size * (0.28 + 0.72 * smooth(3.72, 7.32, life - i * 0.21));
            const p = water[i];
            p.x = leaf.x + 1.8 * Math.sin(bob);
            p.y = leaf.y + 1.6 * Math.cos(bob);
            const pad = pads[i];
            pad.setPosition(p.x, p.y).setScale(size / pad.width).setRotation(leaf.angle + 0.047 * Math.sin(bob));
            ripple.lineStyle(1.43, 0xfffde2, 0.72);
            ripple.strokeEllipse(p.x, p.y + size * 0.08, size * 1.19, size * 0.43, 26);
            ripple.fillStyle(0x196c57, 0.23);
            ripple.fillEllipse(p.x + 4, p.y + size * 0.13, size * 1.09, size * 0.34, 22);
        }
        for (const p of young) {
            const { i, phase, size } = p;
            const { spawn, fins, legs, larva, frog } = larvae[i];
            const stage = hatchlingAt(p, life, time, water[i]);
            spawn.setVisible(stage.egg > 0).setScale(0.5 * stage.egg);
            larva.setVisible(stage.tadpole > 0);
            if (larva.visible) {
                larva.setPosition(stage.x, stage.y).setScale(0.52 * size * stage.tadpole)
                    .setRotation(stage.angle).setAlpha(0.85);
                const beat = phase + time * 19.4;
                fins.setFrame('tail' + (Math.floor(beat * phases / TAU) % phases))
                    .setDisplayOrigin(72, 30).setScale(stage.length, 0.56 + stage.length * 0.44);
                for (const [j, leg] of legs.entries()) {
                    const sign = j === 0 ? 1 : -1;
                    leg.setScale(stage.legs, sign * stage.legs).setRotation(sign * (0.2 + 0.41 * Math.sin(beat * 0.68)));
                }
            }
            const jump = leapAt(play, i, water);
            const width = size * stage.frog * (24 + 12 * smooth(7.32, 9, life));
            const hello = 0.07 * Math.sin(phase + time * 3.4);
            frog.setVisible(width > 0).setPosition(jump.x, jump.y - jump.height)
                .setScale(width / frog.width, width / frog.width * (1 + hello))
                .setRotation(jump.tilt).setFlipX(jump.direction < 0);
            shadows[i].setPosition(mix(stage.x, jump.x, stage.frog), mix(stage.y + 7, jump.y + 1, stage.frog))
                .setAlpha(0.22 * Math.max(0, 1 - jump.height / 60));
            const t = jump.landed / 0.78;
            if (t >= 0 && t < 1) {
                ripple.lineStyle(1.9, 0xffffeb, 1 - t);
                ripple.strokeEllipse(jump.x, jump.y, 29 + 84 * t, 13 + 31 * t, 26);
            }
        }
    }

    function grow(answered, instant) {
        goal = answered / total * 9;
        if (reducedMotion || instant) {
            life = goal;
            draw();
        }
    }
    function update(delta) {
        const dt = delta / 1000;
        time += dt;
        life = Math.min(goal, life + dt * Math.max(1.27, goal - life));
        if (life >= 9) play += dt;
        draw();
    }
    function touch(px, py) {
        if (goal < 9 || Math.abs(px - x) > 127 || Math.abs(py - y + 12) > 54) return false;
        if (play >= 0 && play % 4.36 > 1.35) play = Math.ceil(play / 4.36) * 4.36;
        return true;
    }
    function destroy() {
        group.destroy();
        scene.textures.remove(KEY);
    }
    draw();
    return { clearing: { x, y }, grow, update, touch, destroy };
}
