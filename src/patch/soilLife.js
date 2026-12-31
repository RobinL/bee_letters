import { gardenRandom } from '../garden/planting.js';
import { greens } from './layout.js';

// The worm works under the leafy vegetables, clear of the storage roots.
// Rings alternately spread and contract, with a thicker pale saddle near
// the head. The shallow tunnel is revealed as it advances.
function drawWorm(ctx, t, wave) {
    const front = 28 + 148 * Math.min(t / 34, 1);
    const height = x => 19 + Math.sin(x * 0.067 + wave) * 7 + Math.sin(x * 0.18) * 1.3;
    ctx.clearRect(0, 0, 190, 40);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.beginPath();
    for (let x = 4; x <= front; x += 2) ctx.lineTo(x, height(x));
    ctx.strokeStyle = '#3e231987';
    ctx.lineWidth = 10;
    ctx.stroke();
    for (let i = 28; i >= 0; i--) {
        const u = i / 28;
        const muscle = Math.sin(i * 0.29 - t * 3);
        const x = front - 2.1 * i + muscle * 3.4;
        const y = height(x);
        const r = (3.5 - 0.38 * Math.cos(i * 0.29 - t * 3) + (i >= 6 && i <= 10 ? 0.7 : 0))
            * (1 - 0.53 * u ** 4);
        ctx.beginPath();
        ctx.ellipse(x, y, 2.7, r, -0.11, 0, Math.PI * 2);
        ctx.fillStyle = i >= 6 && i <= 10 ? '#edb28a' : i % 2 ? '#c47763' : '#d9896a';
        ctx.fill();
        ctx.strokeStyle = '#783b2e';
        ctx.lineWidth = 0.66;
        ctx.stroke();
        ctx.fillStyle = '#ffddb785';
        ctx.fillRect(x - 0.8, y - r + 1, 1.65, 1.25);
    }
}

export function soilLife(patch) {
    const { plan, scene, offsetX, seed, reducedMotion } = patch;
    const random = gardenRandom(seed ^ 0x8de3b2c1);
    const heads = plan.plots.filter(p => greens.includes(p.species));
    const index = 2 * Math.floor(random() * heads.length / 2);
    const x = (heads[index].x + heads[index + 1].x) * 0.5;
    const { texture, ctx, image } = patch.canvas(190, 40, x - 95, 725, -5.5);
    image.setVisible(false).setFlipX(random() < 0.5);
    const wave = random() * 6;
    const right = random() < 0.5;
    const snail = scene.add.image(offsetX, 554, 'patch-snail').setOrigin(0.5, 1).setDepth(-3.6)
        .setFlipX(!right).setVisible(false);
    const scale = 31 / snail.width;
    let age = 0, next = 0;
    return delta => {
        if (!patch.answered || (reducedMotion && next)) return;
        age += delta / 1000;
        if (age < next) return;
        next = age + 1 / 20;
        image.setVisible(true);
        drawWorm(ctx, reducedMotion ? 15 : age, wave);
        texture.refresh();
        const travel = Math.min(1, age / 42);
        const dx = 136 + 152 * travel;
        snail.setVisible(true).setX(offsetX + (right ? 1344 - dx : dx));
        snail.setScale(scale * (1 + 0.045 * Math.sin(age * 3)), scale);
    };
}
