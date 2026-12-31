import { randomStream } from './random.js';

// The bell contracts before the trailing arms catch up. Keep them on
// separate pivots so a whole family can share the same tiny paintings.
function bell(ctx, shade, rand) {
    ctx.translate(50, 48);
    const g = ctx.createRadialGradient(-10, -32, 2, 0, -11, 42);
    g.addColorStop(0, '#fffbe6');
    g.addColorStop(0.35, shade[2] + 'bd');
    g.addColorStop(0.84, shade[1] + 'cd');
    g.addColorStop(1, shade[0] + 'cc');
    ctx.beginPath();
    ctx.moveTo(-40, 0);
    ctx.bezierCurveTo(-42, -54, 42, -54, 40, 0);
    for (let x = 40; x > -40; x -= 10) ctx.quadraticCurveTo(x - 5, 10, x - 10, 0);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = '#fff9dfec';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.lineWidth = 1;
    ctx.strokeStyle = '#fffcedab';
    for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.moveTo(-2, -38);
        ctx.quadraticCurveTo(i * 11, -27, i * 10, 0);
        ctx.stroke();
    }
    ctx.fillStyle = '#fff8da';
    for (let i = 0; i < 31; i++) {
        const a = Math.PI * rand();
        const r = 18 + 18 * rand();
        ctx.beginPath();
        ctx.arc(r * Math.cos(a), -r * Math.sin(a), 0.45 + rand() * 1.9, 0, 2 * Math.PI);
        ctx.fill();
    }
}

function arms(ctx, shade, rand) {
    ctx.translate(50, 0);
    const g = ctx.createLinearGradient(0, 0, 0, 89);
    g.addColorStop(0, shade[1]);
    g.addColorStop(0.62, shade[2]);
    g.addColorStop(1, shade[3] + '22');
    for (let i = -4; i <= 4; i++) {
        const len = 52 + 33 * rand();
        const phase = rand() * Math.PI * 2;
        ctx.beginPath();
        for (let y = 0; y < len; y++) {
            const curl = Math.cos(y / 7 + phase) * 6;
            ctx.lineTo(i * (5 + y * 0.036) + curl, y);
        }
        ctx.strokeStyle = g;
        ctx.lineWidth = i % 2 ? 6 : 2;
        ctx.stroke();
        ctx.strokeStyle = '#ffffe8aa';
        ctx.lineWidth = 1;
        ctx.stroke();
    }
}

export function drift(scene, canvas, x, seed, colors, still) {
    const rand = randomStream(seed);
    canvas('reef-arm', 100, 90, ctx => arms(ctx, colors, rand));
    canvas('reef-bell', 100, 60, ctx => bell(ctx, colors, rand));
    const family = [0.76, 0.47, 0.34].map((size, i) => {
        const fringe = scene.add.image(0, 0, 'reef-arm').setOrigin(0.5, 0);
        const dome = scene.add.image(0, 0, 'reef-bell').setOrigin(0.5, 0.8);
        const group = scene.add.container(0, 0, [fringe, dome]).setDepth(-3).setScale(size);
        if (!still) {
            group.setAlpha(0);
            scene.tweens.add({ targets: group, alpha: 1, duration: 900, delay: i * 340 });
        }
        const phase = rand() * 5;
        return t => {
            const beat = phase + t * (2 + i * 0.28);
            const pulse = Math.sin(beat);
            group.x = x + [0, -61, 48][i] + Math.sin(t * 0.31 + i) * 24;
            group.y = [122, 168, 91][i] + pulse * 4 + 8 * Math.cos(beat / 5);
            group.rotation = 0.19 * Math.cos(beat * 0.35);
            dome.setScale(1 + 0.085 * pulse, 1 - 0.12 * pulse);
            fringe.setScale(1 + 0.055 * pulse, 1 - 0.12 * Math.sin(beat - 1));
            fringe.rotation = 0.15 * Math.cos(beat - 0.6);
        };
    });
    const update = time => family.forEach(swim => swim(time));
    update(0);
    return update;
}
