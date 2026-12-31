import { paints, HEIGHT } from './layout.js';
import { randomStream } from './random.js';

function circle(ctx, x, y, r, colour) {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, 2 * Math.PI);
    ctx.fill();
}

export function paintBubble(ctx) {
    ctx.translate(76, 76);
    const g = ctx.createRadialGradient(-8, -8, 12, 0, 0, 73);
    g.addColorStop(0, '#faffffd6');
    g.addColorStop(0.76, '#d3ffff8a');
    g.addColorStop(0.92, '#8deff891');
    g.addColorStop(1, '#c6fffef5');
    circle(ctx, 0, 0, 72, g);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#ffffffcf';
    ctx.stroke();
    for (const [r, from, to, width] of [[65, 3.71, 4.33, 6], [66, 4.47, 4.59, 4], [66, 0.41, 1.47, 3]]) {
        ctx.lineCap = 'round';
        ctx.lineWidth = width;
        ctx.beginPath();
        ctx.arc(0, 0, r, from, to);
        ctx.stroke();
    }
}

export function paintPanel(ctx, width, seed) {
    const rand = randomStream(seed);
    const g = ctx.createLinearGradient(-90, 0, width, HEIGHT);
    g.addColorStop(0, '#1996b6');
    g.addColorStop(0.51, '#116a97');
    g.addColorStop(1, '#213569');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, HEIGHT);
    for (let i = 0; i < 10; i++) {
        ctx.save();
        ctx.globalAlpha = rand() * 0.09;
        ctx.fillStyle = '#9ffaff';
        const x = rand() * width * 1.3;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 70 * rand(), 0);
        ctx.lineTo(x - 242, HEIGHT);
        ctx.lineTo(x - 386, HEIGHT);
        ctx.fill();
        ctx.restore();
    }
    for (let i = 0; i < 245; i++) {
        const x = rand() * width;
        const y = 36 + rand() * HEIGHT;
        const size = 1 + rand() ** 7 * 16;
        circle(ctx, x, y, size, '#afffff21');
        if (size < 4) continue;
        ctx.strokeStyle = '#beffff4a';
        ctx.lineWidth = 1;
        ctx.stroke();
        circle(ctx, x - size * 0.4, y - size * 0.53, size * 0.15, '#ffffff80');
    }
    ctx.fillStyle = '#8cf6ef';
    ctx.fillRect(width - 3, 0, 3, HEIGHT);
    ctx.fillStyle = '#184575a8';
    ctx.fillRect(width - 7, 0, 4, HEIGHT);
}

// Each rib gets its own highlights and growth rings. The fan folds
// down to a pair of little ears either side of the hinge.
export function paintShell(ctx, shade) {
    ctx.translate(113, 110);
    const [deep, body, light, tips] = paints[shade];
    const ears = new Path2D('M-70 77Q-65 52 -43 31H43Q65 52 70 77Q70 86 55 84Q0 78 -55 84Q-70 86 -70 77');
    ctx.fillStyle = light;
    ctx.fill(ears);
    ctx.strokeStyle = deep;
    ctx.lineWidth = 4;
    ctx.stroke(ears);
    const ribs = { honey: 11, rose: 15, sky: 11, opal: 15, plum: 15 }[shade] ?? 13;
    ctx.lineJoin = 'round';
    const pitch = 2.99 / ribs;
    const point = (angle, d) => [Math.sin(angle) * 104 * d, 81 - (20 + 145 * Math.cos(angle)) * d];
    for (let i = 0; i < ribs; i++) {
        const angle = (i - (ribs - 1) / 2) * pitch;
        const length = 1 + 0.033 * Math.cos(i * Math.PI);
        const a = point(angle - pitch * 0.51, 1);
        const b = point(angle + pitch * 0.51, 1);
        const m = point(angle, 1.15 * length);
        const edge = ctx.createLinearGradient(...point(angle - pitch * 0.46, 0.88),
            ...point(angle + pitch * 0.46, 0.88));
        edge.addColorStop(0, body);
        edge.addColorStop(0.34, light);
        edge.addColorStop(0.55, light);
        edge.addColorStop(1, deep);
        ctx.beginPath();
        ctx.moveTo(0, 81);
        ctx.lineTo(...a);
        ctx.quadraticCurveTo(...m, ...b);
        ctx.closePath();
        ctx.strokeStyle = deep;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = edge;
        ctx.fill();
        for (let j = 0; j < 4; j++) {
            const d = 1 - j * 0.063;
            ctx.lineWidth = j ? 1.3 : 3;
            ctx.strokeStyle = tips + (j ? '99' : 'ed');
            ctx.beginPath();
            ctx.moveTo(...point(angle - pitch * 0.44, d));
            ctx.quadraticCurveTo(...point(angle, d + 0.126 * length), ...point(angle + pitch * 0.44, d));
            ctx.stroke();
        }
        circle(ctx, ...point(angle, 0.76), 2.8, tips);
        circle(ctx, ...point(angle, 0.71), 1.3, tips);
    }
    const shadeIn = ctx.createRadialGradient(0, 0, 48, 0, 0, 81);
    shadeIn.addColorStop(0, deep);
    shadeIn.addColorStop(1, deep + '00');
    circle(ctx, 0, 2, 81, shadeIn);
}

export function paintPearl(ctx) {
    const g = ctx.createRadialGradient(43, 32, 4, 60, 60, 51);
    g.addColorStop(0, '#5574ac');
    g.addColorStop(0.68, '#203264');
    g.addColorStop(0.87, '#163265');
    g.addColorStop(1, '#3098b6');
    circle(ctx, 60, 62, 55, '#251b56ad');
    circle(ctx, 60, 60, 54, '#ffbe65');
    circle(ctx, 60, 59, 53, '#fff9cf');
    circle(ctx, 60, 60, 49, g);
    ctx.lineCap = 'round';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#b5fdffbe';
    ctx.beginPath();
    ctx.arc(60, 60, 43, 3.68, 4.27);
    ctx.stroke();
    circle(ctx, 48, 18, 2.5, '#ffffff');
}

export function shellTexture(shade) {
    return 'reef-shell-' + shade;
}

export function createShell(scene, x, y, shade) {
    const shell = scene.add.image(x, y, shellTexture(shade)).setDepth(-0.6);
    const sprite = scene.add.image(x, y, 'reef-pearl').setDepth(-0.15);
    return { x, y, radius: 97, shell, sprite };
}
