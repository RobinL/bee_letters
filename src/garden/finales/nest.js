import { painting } from '../painting.js';

const clamp = n => Math.max(0, Math.min(1, n));
const smooth = n => clamp(n) ** 2 * (3 - 2 * clamp(n));
const ink = '#56352a';
const width = 110,
    height = 88,
    base = 72;

// Time runs only while the chicks are emerging or answering another tap.
// Their feet stay behind the weave as their necks stretch up and settle.
export function nestPose(i, time, first) {
    const t = time - [0.46, 0, 0.81][i + 1];
    const emerging = first ? smooth((t - 0.55) / 0.58) : 1;
    const active = t > 0 && t < 3.65;
    const chatter = active ? Math.sin(t * 7.9 + i) * Math.sin((Math.PI * t) / 3.65) : 0;
    const beg = Math.max(0, chatter);
    const tilt = first ? Math.sin(Math.max(0, t) * 29) * clamp(1 - t * 0.9) : 0;
    return {
        x: i * (11 + 7 * emerging) + 1.6 * tilt,
        y: -16 - emerging * (i ? 14 : 21) - 7 * chatter * emerging,
        angle: i * 0.24 + 0.11 * tilt - chatter * 0.23,
        emerged: emerging,
        open: Math.min(1, beg * 2.1),
        cap: first ? clamp((t - 0.53) / 0.79) : 1,
        blink: chatter < -0.74
    };
}

function path(ctx, d, fill, stroke = ink, thickness = 0.9) {
    const p = new Path2D(d);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
    }
    if (stroke) {
        ctx.lineWidth = thickness;
        ctx.strokeStyle = stroke;
        ctx.stroke(p);
    }
}

function oval(ctx, x, y, rx, ry, colour, stroke) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = 0.89;
        ctx.stroke();
    }
}

function egg(ctx, i, pose, flecks) {
    const { cap, x, angle } = pose;
    if (cap >= 1) return;
    ctx.save();
    ctx.translate(x, i ? -17 : -20);
    ctx.rotate(angle);
    const shell = ctx.createRadialGradient(-2, -4, 0, 0, 0, 9);
    shell.addColorStop(0, '#fffef1');
    shell.addColorStop(0.55, '#99d5d5');
    shell.addColorStop(1, '#489094');
    if (cap === 0) {
        oval(ctx, 0, 0, 6.1, 8.8, shell, ink);
        ctx.fillStyle = '#75473491';
        for (const [x, y] of flecks) ctx.fillRect(x, y, 1.1, 1.1);
    } else {
        const direction = i || -1;
        path(ctx, 'M-6 0Q-6 10 0 9Q6 9 6 0L3 2L1 -1L-2 2Z', shell);
        ctx.translate(cap * direction * 24, -cap * (1 - cap) * 71 + 14 * cap * cap);
        ctx.rotate(cap * direction * 3.9);
        ctx.globalAlpha *= 1 - cap * cap;
        path(ctx, 'M-6 0C-6 -12 6 -12 6 0L3 2L1 -1L-2 2Z', shell);
    }
    ctx.restore();
}

function chick(ctx, i, pose, colours) {
    const { emerged, angle, blink, open, x, y } = pose;
    if (!emerged) return;
    const [down, tip, belly] = colours;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(emerged, emerged);
    const h = i ? 13 : 17;
    oval(ctx, 0, h, 9.2, h + 3, down, ink);
    oval(ctx, 0, h, 6.7, h - 1, belly);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 7.8, h * 0.74);
        ctx.rotate(side * (0.27 + open * 1.45));
        oval(ctx, 0, 4, 3.85, 8.3, tip, ink);
        ctx.restore();
    }
    ctx.rotate(angle);
    const fuzz = ctx.createRadialGradient(-4, -3, 0, 0, 0, 12);
    fuzz.addColorStop(0, belly);
    fuzz.addColorStop(0.62, down);
    fuzz.addColorStop(1, tip);
    path(ctx, 'M-10 0Q-11 -7 -4 -9L-6 -13L0 -10L3 -14L4 -9C13 -8 14 9 1 10Q-10 10 -10 0Z', fuzz);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        oval(ctx, 6, 3, 3.1, 1.85, '#f08b5a98');
        if (blink) path(ctx, 'M3 -2Q5 1 7 -2', null, ink, 1.3);
        else {
            oval(ctx, 5, -1.5, 2.1, 2.6, '#332521');
            oval(ctx, 4.4, -2.5, 0.84, 0.92, '#ffffee');
        }
        ctx.restore();
    }
    // Separate mandibles and a warm tongue inside the wide yellow gape.
    ctx.save();
    ctx.translate(0, 2);
    ctx.scale(1, 0.37 + open * 0.78);
    path(ctx, 'M-6 0Q-1 -7 6 0Q0 13 -6 0Z', '#ffc63a', ink, 1);
    path(ctx, 'M-4 0Q0 -3 4 0Q0 9 -4 0Z', '#902d28', null);
    if (open > 0.55) oval(ctx, 0, 2.4, 1.7, 1.2, '#f28670');
    ctx.restore();
    ctx.restore();
}

// Only this tiny canvas moves when the nest wakes up. The bark and all
// the blossom remain in the tree's original texture.
export function makeNest(random, joint) {
    const flecks = Array.from({ length: 12 }, () => [random() * 7 - 3.5, random() * 9 - 5]);
    const schemes = [
        ['#ffe37c', '#cb8837', '#fff6c8'],
        ['#efbb72', '#915231', '#fce3a3'],
        ['#b5c9db', '#607797', '#fff4bb']
    ];
    const colours = schemes[Math.floor(random() * schemes.length)];
    const weave = Array.from({ length: 78 }, (_, i) => {
        const depth = random(),
            w = 22 + random() * 13 - depth * 8;
        const y = -17 + 11 * depth;
        const p = new Path2D();
        p.moveTo(-w, y + random() * 9 - 5);
        p.quadraticCurveTo(0, y + 8 + random() * 7, w, y + random() * 13 - 7);
        return {
            p,
            size: 0.7 + random() * 1.35,
            colour: ['#593728', '#d6a461', '#90713e', '#763c20', '#ffdf89'][i % 5]
        };
    });
    function draw(ctx, time, first) {
        ctx.save();
        ctx.translate(width / 2, base);
        ctx.lineCap = ctx.lineJoin = 'round';
        oval(ctx, 0, -8, 25, 10, '#a3703c', ink);
        oval(ctx, 0, -15, 26, 6, '#58342a', ink);
        for (const i of [0, -1, 1]) {
            const pose = nestPose(i, time, first);
            egg(ctx, i, pose, flecks);
            chick(ctx, i, pose, colours);
        }
        for (const { p, size, colour } of weave) {
            ctx.lineWidth = size;
            ctx.strokeStyle = colour;
            ctx.stroke(p);
        }
        ctx.restore();
    }
    const still = document.createElement('canvas');
    still.width = width * 2;
    still.height = height * 2;
    const ctx = still.getContext('2d');
    ctx.scale(2, 2);
    draw(ctx, 0, true);
    return { x: joint.x, y: joint.y - 8.5, draw, still, width, height, base };
}

export function hatch(garden, group, nest) {
    const { scene } = garden;
    const texture = painting(scene.textures, 'garden-nest', width, height, garden.paintScale < 1 ? 1 : 2);
    garden.textures.push(texture.key);
    const image = scene.add
        .image(nest.x, nest.y, texture.key)
        .setOrigin(0.5, base / height)
        .setDisplaySize(width, height)
        .setVisible(false);
    group.add(image);
    let clock = 0,
        first = true,
        awake = false,
        ready = false,
        untilPaint = 0;
    function tap(x, y) {
        if (!ready || Math.hypot(x - group.x - nest.x, y - group.y - nest.y + 19) > 80) return false;
        if (!awake || clock > 2.1) {
            if (awake) first = false;
            awake = true;
            clock = untilPaint = 0;
        }
        return true;
    }
    function update(delta, progress) {
        if (progress < 1) return;
        if (!ready) {
            ready = true;
            image.setVisible(true);
            texture.context.drawImage(nest.still, 0, 0, width, height);
            texture.refresh();
        }
        if (!awake) return;
        const dt = Math.min(delta, 90);
        clock += dt / 1000;
        untilPaint -= dt;
        if (untilPaint > 0) return;
        untilPaint = 1000 / 26;
        const ctx = texture.context;
        ctx.clearRect(0, 0, width, height);
        nest.draw(ctx, clock, first);
        texture.refresh();
        if (clock > 4.6) {
            awake = false;
            first = false;
        }
    }
    return { tap, update };
}
