export const tau = 2 * Math.PI;
export const ink = '#67432d';
export const gold = '#ffd98e';
export const dark = '#49352b';

export function wash(ctx, x, y, x1, y1, ...colours) {
    const colour = ctx.createLinearGradient(x, y, x1, y1);
    colours.forEach((c, i) => colour.addColorStop(i / (colours.length - 1), c));
    return colour;
}

export function mark(ctx, d, fill, stroke = ink, width = 1) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(path);
    }
    return path;
}

export function oval(ctx, x, y, w, h, colour, edge, tilt = 0) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, tilt, 0, tau);
    mark(ctx, p, colour, edge || null, 0.85);
}

export function line(ctx, x, y, x1, y1, colour, size = 1) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
}

export function shadow(ctx, x, y, width, depth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, depth);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#5841268f');
    shade.addColorStop(0.6, '#65552c4f');
    shade.addColorStop(1, '#6e652a00');
    ctx.fillStyle = shade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// Share the paper across all the washes. Vary the length of the marks
// to suggest crumbling plaster and wood grain.
export function grain(random) {
    return tile(53, 59, surface => {
        for (let i = 0; i < 450; i++) {
            surface.fillStyle = i % 2 ? '#fffcda42' : '#58271129';
            surface.fillRect(random() * 53, random() * 59, 0.8 + random() ** 3 * 3, 1.3);
        }
    });
}

export function tile(width, height, draw, paper) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save();
    draw(ctx);
    ctx.restore();
    if (paper) {
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = ctx.createPattern(paper, 'repeat');
        ctx.fillRect(0, 0, width, height);
    }
    return canvas;
}

export function glow(ctx, x, y, w, h, warmth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    ctx.globalAlpha *= warmth;
    const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    light.addColorStop(0, '#ffef95db');
    light.addColorStop(0.4, '#ffb34683');
    light.addColorStop(1, '#ff843000');
    ctx.fillStyle = light;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

export function lantern(ctx, x, y, warmth) {
    if (!warmth) return;
    ctx.save();
    ctx.translate(x, y);
    glow(ctx, 0, 0, 33, 36, warmth);
    mark(ctx, 'M-6 -6H6L4 7H-4Z', '#fff5a9', '#553726', 1.4);
    mark(ctx, 'M-8 -6L0 -13L8 -6ZM-6 7H6L4 10H-4Z', dark);
    line(ctx, 2, -5, 1, 6, '#c37a29');
    oval(ctx, 0, -12, 2.3, 2.3, gold, dark);
    glow(ctx, -1, 1, 11, 12, warmth);
    oval(ctx, -1, 1, 2.6, 4.7, '#fffde0');
    ctx.restore();
}

export function windowBox(ctx, x, y, scale, colour, warmth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    mark(ctx, 'M-13 0V-24A13 13 0 0 1 13 -24V0Z', '#f5dcaa', ink, 1.8);
    const pane = warmth ? wash(ctx, 0, -25, 5, -1, '#ffab44', '#fffed9', '#ffde75') :
        wash(ctx, 0, -26, 9, -2, '#3c4448', '#789799', '#c8e1d8');
    mark(ctx, 'M-10 -2V-23A10 10 0 0 1 10 -23V-2Z', pane, ink);
    mark(ctx, 'M0 -34V0M-10 -23H10M-10 -13H10', null, warmth ? '#8f5122' : '#fff1c1', 2.3);
    mark(ctx, 'M-10 -15L-4 -21M3 -6L7 -10', null, '#fffbea90', 1.2);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        mark(ctx, 'M14 -27L24 -25V-2L14 -3Z', colour);
        mark(ctx, 'M19 -25V-4M15 -22H23M15 -7H23', null, '#365548');
        mark(ctx, 'M16 -23L23 -22M16 -8L23 -7', null, '#ffeebb');
        ctx.restore();
    }
    mark(ctx, 'M-17 -2H17L14 3H-15Z', '#c38352');
    mark(ctx, 'M-14 -1H13', null, '#ffda86');
    if (warmth) glow(ctx, 0, -16, 40, 45, warmth * 0.61);
    ctx.restore();
}

export function door(ctx, colour, random, warmth) {
    ctx.save();
    ctx.translate(-6, 6);
    const arch = 'M-23 0V-42A23 23 0 0 1 23 -42V0Z';
    mark(ctx, arch, null, '#83634b', 21);
    mark(ctx, arch, null, '#d8ae7a', 18);
    for (let i = 0; i < 10; i++) {
        const a = Math.PI * i / 9;
        line(ctx, 22 * Math.cos(a), -42 - 22 * Math.sin(a), 33 * Math.cos(a), -42 - 33 * Math.sin(a), ink);
    }
    for (const sign of [-1, 1]) {
        for (let i = -32; i < 0; i += 11) {
            line(ctx, 21 * sign, i, 32 * sign, i + random(), ink);
            line(ctx, 23 * sign, i + 1, 31 * sign, i + 1, '#ffedbe', 1.5);
        }
    }
    mark(ctx, 'M-7 -78L7 -78L4 -64H-4Z', '#f4d49a');
    const hole = mark(ctx, arch, colour, '#59412c', 3.7);
    ctx.save();
    ctx.clip(hole);
    for (let i = -18; i <= 22; i += 8) {
        line(ctx, i, 0, i, -65, '#354a40', 1.1);
        line(ctx, i + 1, 0, i + 1, -65, '#efe7ac88', 1.6);
        for (let j = 0; j < 5; j++) {
            const x = i + random() * 6, y = -55 * random();
            line(ctx, x, y, x + 0.5, y - 12, '#2f513966');
        }
    }
    mark(ctx, arch, null, '#31373066', 11);
    for (const y of [-37, -9]) {
        line(ctx, -23, y, -8, y, dark, 3.3);
        oval(ctx, -8, y, 2.6, 2.6, dark);
        oval(ctx, -17, y, 0.8, 0.8, gold);
    }
    mark(ctx, 'M0 -58L9 -49L0 -40L-9 -49Z', '#fac658', ink, 2);
    mark(ctx, 'M0 -57V-41M-8 -49H8', null, '#926941', 1.5);
    oval(ctx, 14, -24, 4.3, 4.3, dark);
    oval(ctx, 13, -25, 3.2, 3.2, '#dc9b31');
    oval(ctx, 12, -26, 1.5, 1.5, '#ffefab');
    if (warmth) {
        glow(ctx, 0, -49, 24, 24, warmth);
        line(ctx, -20, -1, 20, -1, '#ffe58b', 2.8);
    }
    ctx.restore();
    mark(ctx, 'M-43 4L25 4L33 12L33 15H-47L-47 11Z', '#aa9070');
    mark(ctx, 'M-43 4L25 4L33 11H-47Z', '#ead5a7');
    ctx.restore();
}

export function rail(ctx, x, y, x1, y1, size) {
    line(ctx, x, y, x1, y1, '#65452b', size + 2.6);
    line(ctx, x, y, x1, y1, '#b9814d', size);
    const angle = Math.atan2(y1 - y, x1 - x);
    for (const [offset, colour] of [[-0.34, '#fbd29b'], [0.33, '#824920']]) {
        const dx = -Math.sin(angle) * offset * size, dy = Math.cos(angle) * offset * size;
        line(ctx, x + dx, y + dy, x1 + dx, y1 + dy, colour, 1.9);
    }
    line(ctx, x, y, x1, y1, '#825636', 0.9);
}
