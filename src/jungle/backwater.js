import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';

const full = Math.PI * 2;

// The two trees on the far bank stand at slightly different water levels.
// Break up their actual reflections into interleaved strokes that rock in
// opposite directions. Keep open water where the creek enters the marsh.
function mirror(painting, seed, band) {
    return ctx => {
        const random = gardenRandom(seed ^ 0x34ac095c);
        for (const [left, right, shore] of [[89, 631, 180], [780, 1264, 188]]) {
            const width = right - left;
            for (let row = 0; row < 98; row++) {
                const depth = row / 98;
                const y = shore - Math.ceil(1.34 * row + random() * 6);
                const shift = (random() - 0.5) * (8 + depth * 58);
                for (let start = 0; start < width;) {
                    const size = Math.min(width - start, 24 + Math.floor(random() * 172));
                    const middle = (start + size * 0.5) / width;
                    const opacity = (0.19 + random() * 0.49) * (1 - depth) ** 1.32;
                    const layer = random() < 0.5 ? 0 : 1;
                    if (layer === band) {
                        ctx.globalAlpha = opacity * Math.sin(middle * Math.PI) ** 0.61;
                        ctx.drawImage(painting, left + start, y, size, 2, left + start + shift, shore + row, size, 1);
                    }
                    start += size;
                }
            }
        }
    };
}

// Spread each colony out from a parent plant. Buds form on runners,
// branching into the nearest clear stretch of surface, and gradually shrink.
export function planColony(seed) {
    const random = gardenRandom(seed);
    const leaves = [{ x: 0, y: 0, radius: 17, angle: random() * full }];
    const size = Math.floor(18 + 19 * random());
    for (let i = 1; i < size; i++) {
        const root = leaves[Math.floor(random() * leaves.length)];
        const radius = root.radius * (0.52 + 0.52 * random());
        if (radius < 3) continue;
        for (let n = 0; n < 6; n++) {
            const angle = random() * full;
            const reach = root.radius + radius;
            const x = root.x + Math.cos(angle) * reach;
            const y = root.y + Math.sin(angle) * reach;
            if (Math.abs(x) + radius > 86 || Math.abs(y) + radius > 43) continue;
            if (leaves.some(p => Math.hypot(p.x - x, p.y - y) < 0.9 * (p.radius + radius))) continue;
            leaves.push({ x, y, radius, angle, root });
            break;
        }
    }
    return leaves;
}

function dab(ctx, x, y, rx, ry, fill, tilt = 0) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, tilt, 0, full);
    ctx.fill();
}

function frogbit(seed, flower) {
    const leaves = planColony(seed);
    return ctx => {
        const random = gardenRandom(seed ^ 0x5ea3932);
        const green = random() < 0.5 ? ['#3d783e', '#92b641', '#d6e876'] : ['#22583d', '#63a560', '#c6dc60'];
        ctx.save();
        ctx.scale(1, 0.43);
        // The youngest plants still have a thin red stolon.
        for (const { x, y, root, radius } of leaves) {
            dab(ctx, x + 2, y + 5, radius, radius, '#123a359c');
            if (!root) continue;
            ctx.strokeStyle = '#763625';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(root.x, root.y);
            ctx.lineTo(x, y);
            ctx.stroke();
        }
        for (const { x, y, radius, angle } of leaves) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle);
            const r = radius;
            const wash = ctx.createLinearGradient(-r, -r, r, 0);
            green.forEach((colour, i) => wash.addColorStop(i / 2, colour));
            ctx.fillStyle = wash;
            ctx.strokeStyle = '#40552a';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(0, 0, r, 0.36, full - 0.36);
            ctx.quadraticCurveTo(-0.94 * r, 0, r * 0.95, r * 0.35);
            ctx.fill();
            ctx.stroke();
            ctx.strokeStyle = '#fff3b9b0';
            ctx.lineWidth = 0.92;
            for (let i = 0; i < 7; i++) {
                const a = 0.69 + 0.82 * i;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.lineTo(r * 0.89 * Math.cos(a), r * 0.89 * Math.sin(a));
                ctx.stroke();
            }
            ctx.restore();
        }
        // Duckweed gathers between larger leaves and disperses outwards.
        for (let i = 0; i < 160; i++) {
            const a = random() * full;
            const x = (42 + random() * 64) * Math.cos(a);
            const y = (18 + random() * 32) * Math.sin(a);
            const r = 1 + random() * 2;
            dab(ctx, x + 0.6, y + 1.8, r, r, '#19523882');
            dab(ctx, x, y, r, r, green[i % 3]);
        }
        ctx.restore();
        if (!flower) return;
        dab(ctx, 0, -8, 1.3, 10, '#53772b', -0.07);
        for (const angle of [-1.21, 0.12, 1.25]) {
            const x = 6 * Math.sin(angle), y = -16 - 6 * Math.cos(angle);
            dab(ctx, x, y, 5.37, 8.2, '#796852', angle);
            dab(ctx, x, y, 4.68, 7.61, '#fffee8', angle);
            dab(ctx, x, y + 1, 1.63, 5.1, '#e9dbcf', angle);
        }
        dab(ctx, 0, -16, 4.2, 3.2, '#995031');
        dab(ctx, 0.35, -17, 3.7, 2.41, '#ffcc00');
    };
}

export function createBackwater(landscape) {
    const { scene, offsetX, seed } = landscape;
    const painting = scene.textures.get('jungle-creek').getSourceImage();
    const random = gardenRandom(seed ^ 0xb2dcad25);
    function plate(x, y, bounds, paint, depth) {
        const group = scene.add.container(offsetX + x, y).setDepth(depth);
        const layer = landscape.layer(group, { x: 0, y: 0, bounds, paint });
        layer.render(1);
        return group;
    }
    const sheets = [0, 1].map(i => plate(0, 0, { left: 50, top: 180, width: 1250, height: 112 },
        mirror(painting, seed, i), -5.91));
    const mats = [];
    // Small leaves in receding pockets of water, larger ones beneath the
    // near roots. Leave the centre to the frog nursery and picture lanes.
    const sheltered = random() < 0.5 ? -1 : 1;
    for (const side of [-1, 1]) {
        const roots = (side === -1 ? 636 : 648) + random() * 7;
        const distance = 298 + random() * 79;
        const edge = 238 + random() * 37;
        const pockets = [
            [distance, 201 + random() * 11, 0.36], [distance + 74, 216 + random() * 5, 0.46],
            [552, edge, 0.51 + 0.11 * random()], [376 + 18 * random(), roots, 0.98]
        ];
        if (side === sheltered) pockets.push([550, edge + 26, 0.41], [282, roots + 19, 0.74]);
        for (const [dx, y, size] of pockets) {
            const x = 672 + side * (dx + random() * 21 - 10);
            const flower = size > 0.55 && random() < 0.78;
            const plant = frogbit(Math.floor(random() * 2 ** 32), flower);
            const group = plate(x, y, { left: -112, top: -35, width: 224, height: 63 }, plant, -5.67);
            group.setScale(size).setAlpha(0.55 + 0.4 * size);
            mats.push({ x, y, group, size, phase: random() * full });
        }
    }
    return (time, dusk, swell) => {
        const drift = Math.sin(time * 1.41) * 3.6 + 1.9 * Math.cos(time * 2.42);
        for (const [i, sheet] of sheets.entries()) {
            sheet.x = offsetX + (i === 1 ? drift : -drift);
            sheet.alpha = 1 - smooth(0, 1, dusk) * 0.79;
        }
        for (const { group, x, y, phase, size } of mats) {
            const wave = Math.sin(phase + time * 0.78);
            group.x = offsetX + x + 5 * size * wave;
            group.y = y + size * (1.3 * Math.sin(phase + time * 1.43) - 3.1 * swell(x, y));
            group.rotation = (swell(x - 42, y) - swell(x + 42, y)) * 0.042 + 0.019 * wave;
        }
    };
}
