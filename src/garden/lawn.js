import { gardenRandom } from './planting.js';
import { painting, releasePainting } from './painting.js';

// A little spur off the painted path. Where the pond reaches across the
// lawn it ends at the water. Elsewhere it winds back to the lower bend.
export function steppingStones({ x, y, size, design, side }, random) {
    const shore = x + 322 * size;
    const short = shore > 1060;
    const start = 1014 + random() * (short ? 38 : 68);
    const finish = short ? shore + 4 : 1086 + random() * 49;
    const bankWidth = design === 'orchard' || design === 'arbour' ? 278 : 155;
    const outerEdge = shore + (side === 1 ? bankWidth : 65);
    const middle = Math.min(1145, Math.max(outerEdge, 984 + random() * 130));
    const endY = short ? y - size * 60 : 582;
    const startY = 264 + (start - 1014) * 0.48;
    const count = 1 + Math.round(Math.hypot((endY - startY) / 34, (finish - start) / 53));
    return Array.from({ length: count }, (_, i) => {
        const u = i / (count - 1);
        const py = startY + (endY - startY) * u;
        const bend = short ? 0 : Math.sin(u * Math.PI) * (middle - (start + finish) / 2);
        const px = start + (finish - start) * u + bend;
        const radius = (18 + random() * 6) * (0.91 + (py - startY) / 800);
        // Stay clear of the visitor at x=1209 and the waterline.
        const bank = x + (322 * size + 20) * Math.sqrt(Math.max(0, 1 - ((py - y) / (size * 144)) ** 2));
        return {
            x: Math.max(bank + radius, Math.min(1148, px + (i % 2 ? 5 : -5))),
            y: py + random() * 4, radius
        };
    });
}

// On dry land the path forks away from the shed. A short spur reaches
// beneath the cherry. Leave the eastern edge of the orchard and wheat clear.
export function gardenPath(ending, random) {
    const tree = ending === 'blossom';
    const x = 1018 + random() * 36;
    const end = tree ? 811 + random() * 57 : 1105 + random() * 33;
    const count = tree ? 8 : 10;
    return Array.from({ length: count }, (_, i) => {
        const t = i / (count - 1);
        const bend = Math.sin(t * Math.PI) * (tree ? 42 : 55);
        return {
            x: x + (end - x) * t + bend + (i % 2 ? 5 : -5),
            y: 266 + t * (tree ? 215 : 314) + random() * 4,
            radius: 16 + random() * 4 + t * 5
        };
    });
}

// Smooth the corners of a ring of uneven points, with a second lip just
// below the sunlit face. Little flecks break up the wash like the pond rocks.
function flagstone(ctx, { x, y, radius }, random, paving) {
    const corners = 7 + Math.floor(random() * 4);
    const rim = Array.from({ length: corners }, (_, i) => {
        const a = (i + random() * 0.46) * 2 * Math.PI / corners;
        const r = radius * (0.83 + 0.25 * random());
        return [r * Math.cos(a), 0.51 * r * Math.sin(a)];
    });
    const tile = new Path2D();
    for (let i = 0; i <= corners; i++) {
        const [x0, y0] = rim[i % corners], [x1, y1] = rim[(i + 1) % corners];
        const mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
        if (!i) tile.moveTo(mx, my);
        else tile.quadraticCurveTo(x0, y0, mx, my);
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((random() - 0.5) * 0.41);
    ctx.fillStyle = '#6b702d4b';
    ctx.beginPath();
    ctx.ellipse(1, 4, radius, radius * 0.48, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(0, 3);
    const timber = paving === 'log';
    ctx.strokeStyle = '#796040';
    ctx.lineWidth = 1.1;
    ctx.fillStyle = timber ? '#825332' : '#ab8861';
    ctx.fill(tile);
    ctx.stroke(tile);
    ctx.translate(0, -3);
    const colour = ctx.createLinearGradient(0, -12, 5, 11);
    colour.addColorStop(0, '#ffebc8');
    const pale = random() < 0.55;
    const shade = {
        chalk: pale ? '#d3be9d' : '#a5b2ab',
        log: pale ? '#c89558' : '#ad7244', clay: pale ? '#d99163' : '#b8784f'
    }[paving];
    colour.addColorStop(1, shade ?? (pale ? '#c29e77' : '#afa389'));
    ctx.fillStyle = colour;
    ctx.fill(tile);
    ctx.stroke(tile);
    ctx.clip(tile);
    ctx.strokeStyle = '#fff8d7b3';
    ctx.lineWidth = 3.5;
    ctx.stroke(tile);
    if (timber) {
        // Follow the cut surface with uneven growth rings.
        ctx.fillStyle = '#a9704369';
        ctx.strokeStyle = '#8a562e9c';
        ctx.lineWidth = 1.3;
        for (let i = 1; i <= 4; i++) {
            ctx.beginPath();
            ctx.ellipse(-2, 0, radius * i * 0.19, radius * i * 0.09, 0, 0, Math.PI * 2);
            if (i === 1) ctx.fill();
            ctx.stroke();
        }
        ctx.beginPath();
        ctx.moveTo(radius * 0.49, -2);
        ctx.lineTo(radius, -radius * 0.36);
        ctx.stroke();
    }
    for (let j = 0; j < 115; j++) {
        ctx.fillStyle = j % 3 ? '#fffacf59' : '#74574244';
        ctx.fillRect((random() * 2 - 1) * radius, (random() - 0.5) * radius, 0.6 + 2 * random(), 1.4);
    }
    ctx.restore();
}

// Low colonies radiate out from a few parent plants. Each finds its own
// patch of grass by the path or pond, with fewer flowers at the margins.
function* paintLawn(ctx, art, pool, seed, ending, light) {
    const random = gardenRandom(seed ^ 0x4acc7e1);
    const stones = pool ? steppingStones(pool, random) : gardenPath(ending, random);
    const paving = { sea: 'chalk', shade: 'log', gold: 'clay' }[light];
    const accents = {
        shade: ['#8d88cf', '#fff5d4'],
        gold: ['#9971bd', '#ffcd48'], day: ['#f7ba24', '#f98262'], sea: ['#889ede', '#fc9c9c']
    }[light];
    ctx.translate(-60, -188);
    const leaf = art('leaf-round'), grass = art('leaf-sword'), daisy = art('head-daisy');
    const tufts = [];
    function colony(x, y, spread, count) {
        const flower = random() < 0.5 ? daisy : null;
        const colour = accents[random() < 0.5 ? 0 : 1];
        const slope = random() - 0.5;
        for (let i = 0; i < count; i++) {
            const r = random(), angle = random() * 2 * Math.PI;
            const dx = spread * r * Math.cos(angle);
            const px = x + dx, py = y + dx * slope + 0.33 * spread * r * Math.sin(angle);
            if (px < 88 || px > 1240 || py < 231 || py > 647) continue;
            if (pool && Math.hypot((px - pool.x) / 304, (py - pool.y) / 111) < pool.size) continue;
            if (stones.some(s => Math.hypot(px - s.x, (py - s.y) * 2) < s.radius)) continue;
            tufts.push({ x: px, y: py, size: (0.9 + random() * 0.55 - 0.55 * r) * (0.64 + py / 1120),
                flower, colour });
        }
    }
    for (const stone of stones) {
        const sign = random() < 0.5 ? 1 : -1;
        colony(stone.x + sign * stone.radius, stone.y + 6, 27, 5);
        flagstone(ctx, stone, random, paving);
    }
    if (pool) {
        const { x, y, size } = pool;
        for (const side of [-1, 1]) {
            for (let i = 0; i < 4; i++) {
                const a = (i + random()) * Math.PI / 4;
                colony(x + side * size * 355 * Math.cos(a), y + size * 145 * Math.sin(a), 55, 14);
            }
        }
    } else {
        const reach = ending === 'blossom' ? 219 : 410;
        for (const side of [-1, 1]) {
            for (let i = 0; i < 6; i++) {
                const a = (0.12 + i / 6) * Math.PI / 2;
                colony(633 + side * (reach * Math.cos(a) + random() * 43),
                    409 + 138 * Math.sin(a) + random() * 18, 59, 12 + i);
            }
        }
    }
    for (let i = 0; i < 5; i++) {
        const px = 150 + (i + random()) * 144;
        colony(px, 236 + 0.00028 * (px - 670) ** 2 + random() * 30, 82, 19);
    }
    for (const py of [387, 518, 610]) colony(124 + random() * 97, py, 72, 19);

    yield;
    let remaining = 48;
    for (const tuft of tufts.sort((a, b) => a.y - b.y)) {
        if (--remaining === 0) {
            yield;
            remaining = 48;
        }
        ctx.save();
        ctx.translate(tuft.x, tuft.y);
        ctx.scale(tuft.size, tuft.size);
        ctx.fillStyle = '#80822f32';
        ctx.beginPath();
        ctx.ellipse(0, 0, 8, 2, 0, 0, 2 * Math.PI);
        ctx.fill();
        const clover = random() < 0.43;
        for (let i = -1; i <= 1; i++) {
            ctx.save();
            ctx.rotate(i * (0.47 + random() * 0.6));
            if (clover) ctx.drawImage(leaf, -4, -8, 8, 8);
            else {
                const height = 6 + random() * 8;
                ctx.drawImage(grass, -2, -height, 4, height);
            }
            ctx.restore();
        }
        if (random() < 0.46) {
            const h = 6 + 11 * random();
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(-3, -h / 2, 0, -h);
            ctx.lineWidth = 0.95;
            ctx.strokeStyle = '#708133';
            ctx.stroke();
            ctx.translate(0, -h);
            if (tuft.flower) ctx.drawImage(tuft.flower, -6, -4, 12, 9);
            else {
                for (let i = 0; i < 5; i++) {
                    ctx.rotate(2 * Math.PI / 5);
                    ctx.beginPath();
                    ctx.ellipse(0, -2.35, 1.79, 2.1, 0, 0, Math.PI * 2);
                    ctx.lineWidth = 0.52;
                    ctx.strokeStyle = '#72543aaf';
                    ctx.fillStyle = tuft.colour;
                    ctx.fill();
                    ctx.stroke();
                }
                ctx.fillStyle = '#ffefaf';
                ctx.fillRect(-1.2, -1.2, 2.4, 2.4);
            }
        }
        ctx.restore();
    }
}

export function finishLawn(scene, offsetX, pool, seed, reducedMotion, ending, scale = 1, light = 'day') {
    const key = 'garden-lawn';
    const texture = painting(scene.textures, key, 1220, 480, scale);
    const art = name => scene.textures.get('garden-' + name).getSourceImage();
    const draw = ctx => paintLawn(ctx, art, pool, seed, ending, light);
    const lawnArt = draw(texture.context);
    while (!lawnArt.next().done) { /* complete the ordinary painting before the fade */ }
    texture.refresh();
    const lawn = scene.add.image(offsetX + 60, 188, key).setScale(1 / scale).setOrigin(0).setDepth(-5.1);
    scene.detail?.track(lawn, draw)(true);
    lawn.once('destroy', () => releasePainting(scene.textures, key));
    if (!reducedMotion) {
        lawn.setAlpha(0);
        scene.tweens.add({ targets: lawn, alpha: 1, delay: 1650, duration: 2180, ease: 'Sine.easeInOut' });
    }
    return lawn;
}
