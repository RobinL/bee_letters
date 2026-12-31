import { artKey } from './art.js';
import { HEIGHT } from './layout.js';
import { randomStream } from './random.js';

// Draw two imperfect concentric pencil lines, leaving the outer one broken.
function ring(ctx, radius, from, to, colour, width) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let i = 0; i <= 180; i++) {
        const a = from + (to - from) * i / 180;
        const r = radius + Math.min(1, radius / 50) * (Math.sin(a * 11) * 0.38 + Math.cos(a * 4) * 0.78);
        ctx.lineTo(r * Math.cos(a), r * Math.sin(a));
    }
    ctx.stroke();
}

export function paintBubble(ctx) {
    ctx.translate(76, 76);
    ring(ctx, 72, 0, 2 * Math.PI, '#4f8b8c98', 1.6);
    ctx.fillStyle = '#fbffef61';
    ctx.fill();
    ring(ctx, 69, 3.2, 5.8, '#fffff3ce', 3);
    ring(ctx, 69, 0.4, 1.5, '#fffff3c9', 2);
    ring(ctx, 64, 3.75, 4.17, '#fffdf1ee', 5);
    ring(ctx, 64, 4.28, 4.4, '#fffdf1c8', 3);
}

export function paintPanel(ctx, width, seed, art) {
    const rand = randomStream(seed);
    const water = art('lagoon');
    const sw = water.height * width / HEIGHT;
    ctx.drawImage(water, (water.width - sw) / 2, 0, sw, water.height, 0, 0, width, HEIGHT);
    ctx.fillStyle = '#fcf4cd7c';
    ctx.fillRect(0, 0, width, HEIGHT);
    // Rock pools frame the shells without crossing the letter targets.
    for (const side of [0, 1]) {
        ctx.save();
        if (side) {
            ctx.translate(width, 0);
            ctx.scale(-1, 1);
        }
        function plant(name, x, y, w) {
            const img = art(name);
            const h = img.height * w / img.width;
            ctx.drawImage(img, x - w / 2, y - h, w, h);
        }
        plant('ribbons', 51, 744, 110);
        plant(side ? 'kelp' : 'weed', 11, 740, 106);
        plant('rock', 41, 785, 122);
        plant(side ? 'star' : 'clam', 104, 761, 53);
        for (let i = 0; i < 12; i++) {
            ctx.save();
            ctx.translate(21 + rand() * 74, rand() * 513 + 91);
            ring(ctx, 2 + rand() * 6, 0, Math.PI * 2, '#5885867d', 1);
            ctx.fillStyle = '#fffee8a3';
            ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
    ctx.fillStyle = '#65694f9c';
    ctx.fillRect(width - 2, 0, 2, HEIGHT);
}

export function paintPearl(ctx, art) {
    ctx.translate(60, 60);
    ring(ctx, 51, 0, 2 * Math.PI, '#765436be', 2);
    ctx.save();
    ctx.clip();
    // Carry the same warm paper grain through the centre of each shell.
    const water = art('lagoon');
    ctx.drawImage(water, 715, 879, 112, 68, -54, -54, 108, 108);
    ctx.fillStyle = '#fff8e7a2';
    ctx.fillRect(-54, -54, 108, 108);
    ctx.restore();
    ring(ctx, 48, 0.5, 3, '#93694370', 1.4);
    ring(ctx, 46, 3.6, 4.5, '#fffefa', 4);
}

export const shells = ['shell-pink', 'shell-yellow', 'shell-purple'];

export function createShell(scene, x, y, index) {
    // Share the flower column's reference diameter. One transform keeps
    // the shell, pearl and letter aligned when the board turns upright.
    const shell = scene.add.image(0, 0, artKey(shells[index])).setDisplaySize(280, 252);
    const sprite = scene.add.image(0, 0, 'reef-pearl').setDisplaySize(160, 160);
    const head = scene.add.container(x, y, [shell, sprite]).setDepth(-0.6);
    return {
        x, y, radius: 150, diameter: 300, head, sprite,
        change(seed) {
            index = (index + 1 + (seed % 2)) % shells.length;
            shell.setTexture(artKey(shells[index])).setDisplaySize(280, 252);
        }
    };
}
