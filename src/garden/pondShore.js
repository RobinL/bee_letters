import { gardenRandom } from './planting.js';
import { pondBrush } from './pondBrush.js';
import { pondFeature, pondShadow } from './pondFeatures.js';
import { paintPad } from './waterLilies.js';

const water = {
    spring: ['#1a5068c9', '#459bbc67', '#acdeda57', '#378b9e85'],
    bridge: ['#163b56ce', '#3575a68b', '#a5cbed65', '#5584a673'],
    duckhouse: ['#345952ac', '#347f8043', '#b7e0d433', '#6da97e64'],
    willow: ['#244934da', '#4676557d', '#e0d6764d', '#5c8f71a6'],
    marsh: ['#395d6bb0', '#37a4af52', '#b5dbdd4c', '#9eaa5252']
};

function shoreline({ radius, bank }, { range }) {
    const points = [];
    for (let i = 0; i < 112; i++) {
        const angle = Math.PI * i / 56;
        const dx = Math.cos(angle), dy = Math.sin(angle);
        const x = radius * dx;
        const y = bank(x, dy > 0);
        points.push({ x: x + range(-2, 2), y: y + range(-1.8, 1.8), dx, dy });
    }
    const path = new Path2D();
    const last = points.at(-1);
    path.moveTo((points[0].x + last.x) / 2, (points[0].y + last.y) / 2);
    for (let i = 0; i < points.length; i++) {
        const p = points[i], q = points[(i + 1) % points.length];
        path.quadraticCurveTo(p.x, p.y, (p.x + q.x) / 2, (p.y + q.y) / 2);
    }
    path.closePath();
    return { path, points };
}

// A column of broken pencil strokes picked up by the moving glints. Use
// a separate seed here so changing the light doesn't move any plants.
function reflectedLight({ ctx, line, oval }, { seed, reflection }) {
    const random = gardenRandom(seed ^ 0x48cee);
    const dusk = reflection.light === 'dusk';
    ctx.save();
    ctx.translate(reflection.x, 27);
    ctx.save();
    ctx.scale(0.85, 1.64);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 67);
    glow.addColorStop(0, dusk ? '#ebfcffc0' : '#fff8a3dd');
    glow.addColorStop(0.55, dusk ? '#d4eaff4c' : '#ffdd7458');
    glow.addColorStop(1, dusk ? '#a8d7ff00' : '#ffbd4b00');
    oval(0, 0, 67, 67, glow);
    ctx.restore();
    for (let i = 0; i < 54; i++) {
        const y = i * 2 - 54 + random() * 1.8;
        const x = (random() - 0.5) * (56 + y * 0.42);
        const w = (2 + random() * 8) * (1 + y / 115);
        const tint = dusk ? '#ebfaff99' : '#ffeb8399';
        line(x - w, y, x + w, y - random(), i % 3 ? tint : '#fffde6cc', 0.6 + random() * 1.7);
    }
    ctx.restore();
}

function surface(b, habitat, { path, points }, paper) {
    const { ctx, ink, range, pick, wash, oval, line, ripple } = b;
    const night = habitat.reflection?.light === 'dusk';
    const rim = night ? ['#3d664d93', '#90a49073', '#3956547b', '#667e69cc']
        : ['#83943d93', '#dfcf7373', '#5a79387b', '#a8b456cc'];
    ink(path, '#97a651', night ? '#24445635' : '#72822a1f', 52);
    ink(path, null, night ? '#48615664' : '#85933743', 42);
    ink(path, null, night ? '#5d7967cf' : '#a4ad56cf', 30);
    for (const { x, y, dx, dy } of points) {
        const tint = pick(rim);
        oval(x + dx * 12, y + dy * 12, range(9, 20), range(6, 12), tint);
    }
    ctx.save();
    ctx.clip(path);
    // Borrow only the open water from the painted pond, keeping the paper
    // texture and the original pencil flecks under each new wash.
    ctx.drawImage(paper, 299, 185, 432, 168, -319, -110, 638, 232);
    ink(path, wash(-70, 118, ...water[habitat.kind]));
    if (night) ink(path, wash(-64, 109, '#182956ba', '#24487d84', '#314d7958'));
    for (const width of [56, 40, 27, 18, 12, 7, 3]) ink(path, null, '#153d3514', width);
    for (let i = 0; i < 45; i++) {
        const x = range(-295, 295), y = range(-50, 106);
        oval(x, y, range(12, 59), range(1, 5), i % 2 ? '#fffad20c' : '#28565e0d');
    }
    for (let i = 0; i < 7; i++) ripple(range(-250, 250), range(-22, 94), range(19, 49));
    pondShadow(b, habitat);
    if (habitat.reflection) reflectedLight(b, habitat);
    for (const { x, y, dy } of points) {
        if (dy < 0) line(x, y, x + 3, y + range(4, 33), '#36533b21', range(1.5, 5));
        if (b.random() < 0.81) continue;
        // Duckweed gathers in little rafts near the edge.
        for (let j = 0; j < 12; j++) {
            const px = x + range(-21, 21), py = y + range(-16, 16);
            oval(px, py, range(1, 3.5), range(0.8, 1.6), pick(['#c4ce67', '#92ac5b', '#c5ce7b']), '#557a50a0');
        }
    }
    ctx.restore();
    ink(path, null, '#4a6036ba', 1.3);
}

// Narrow sword leaves curl over each other. Some form taller clumps of
// russet reedmace, others carry blue flags.
function rushes(b, x, y, h, kind) {
    const { ctx, range, pick, stamp, ink, oval, line, ripple, wash } = b;
    ctx.save();
    ctx.translate(x, y);
    oval(0, 1, 33, 5, '#364c375c');
    for (let i = -4; i <= 4; i++) {
        const base = i * 3.5;
        line(base, 1, base - i, range(6, 27), '#38584239', 2.5);
        ctx.save();
        ctx.translate(base, 0);
        ctx.rotate(i * 0.14 + range(-0.18, 0.18));
        const length = range(0.44, 0.87) * h;
        ctx.scale((i < 0 ? -1 : 1) * range(0.72, 1.2), length / 70);
        ink('M-4 0Q-6 -51 16 -70Q3 -49 4 0Z', wash(-70, 0, '#caca64', '#95a84b', '#537138'), '#53622f');
        ink('M-1 -5Q-2 -43 11 -64', null, '#e8dc81cc', 1.3);
        ctx.restore();
    }
    const stems = pick([2, 3, 3, 4]);
    const lean = range(-0.15, 0.15);
    for (let i = (1 - stems) / 2; i < stems / 2; i++) {
        ctx.save();
        ctx.translate(7 * i, 0);
        ctx.rotate(lean + i * 0.19 + range(-0.09, 0.09));
        const height = h * range(0.69, 0.96);
        line(0, 0, 0, -height - 9, '#51622b', 2.8);
        line(-0.5, 0, -0.5, -height - 8, '#cbd061', 1);
        if (kind === 'reed') {
            const length = h * 0.24;
            line(0, -height, 0, -height + length, '#693e25', 10);
            line(-0.4, -height, -0.4, -height + length, '#a05c33', 8.1);
            line(-2, -height, -2, -height + length - 3, '#e4a95693', 2.9);
            for (let i = 0; i < 14; i++) {
                const x = range(-3, 2), y = -height + range(0, length);
                line(x, y, x + 1, y + 1.5, i % 2 ? '#582b225e' : '#edcf8274');
            }
        } else {
            stamp('head-iris', 0, -height + 7, 29, 26, pick([-0.21, 0.13]));
        }
        ctx.restore();
    }
    ripple(0, 2, 62);
    ctx.restore();
}

function fleurettes(b, x, y) {
    const { oval, line, range, pick } = b;
    const [tint, rim] = pick([['#fff6cb', '#a59464'], ['#aabaf8', '#5b76a1'], ['#ffdb42', '#bf8728']]);
    for (let i = -1; i <= 1; i++) {
        const px = x + i * range(8, 11), py = y - (i ? 9 : 15) - range(0, 8);
        line(x, y, px, py, '#587331', 1.45);
        for (let j = 0; j < 5; j++) {
            const a = j * Math.PI * 0.4;
            oval(px + Math.cos(a) * 3.3, py + Math.sin(a) * 3.3, 2.8, 2.2, tint, rim, a);
        }
        oval(px, py, 1.9, 1.9, '#ffca33', '#956834');
    }
}

function* banks(b, habitat, points) {
    const { kind, radius, bank, rock, pad, side } = habitat;
    const { ctx, range, stamp, random, pick, stone, ink } = b;
    for (const [i, p] of points.entries()) {
        if (i && i % 32 === 0) yield;
        const dx = p.dx * range(7, 17), dy = p.dy * range(5, 17);
        const x = p.x + dx, y = p.y + dy;
        const h = range(16, 31) * (p.dy > 0 ? 0.87 : 1.15);
        if (i % 2) stamp(pick(['grass', 'iris', 'primrose']), x, y, h * 1.42, h, range(-0.34, 0.34));
        else if (random() < 0.41) stone(x, y, range(7, 14), range(6, 12));
        if (random() < 0.55) {
            for (let n = -2; n <= 2; n++) {
                const px = x + n * 2, py = y - range(7, h * 0.83);
                const blade = new Path2D();
                blade.moveTo(px - 1.8, y);
                blade.quadraticCurveTo(px - 1.4, py + 2, px + n * 4 + range(-2, 2), py);
                blade.quadraticCurveTo(px + 1.4, py + 6, px + 1.7, y);
                ink(blade, pick(['#c2ce61', '#9dab47', '#b2c75b']), '#657337', 0.75);
            }
        }
        if (i % 9 === 3 && Math.abs(x - rock.x) > 28) fleurettes(b, x, y);
    }
    yield;
    for (const direction of [-1, 1]) {
        const count = kind === 'marsh' ? 3 : 1;
        for (let i = 0; i < count; i++) {
            let x = direction * range(147, 182);
            if (kind === 'willow' && direction === side) continue;
            if (kind === 'duckhouse' && direction === side) x += direction * 28;
            if (kind === 'marsh') x += direction * (i - 1) * 83;
            if (Math.abs(x - rock.x) < 48) continue;
            const y = bank(x, false) + 5;
            const height = Math.min(158 + y, range(71, 123));
            rushes(b, x, y, height, i === 1 || random() < 0.35 ? 'iris' : 'reed');
        }
    }
    for (let i = 0; i < 5; i++) {
        const x = radius * (i - 2) * 0.4 + range(-16, 16);
        if (Math.abs(x - pad.x) < 32 || random() < 0.36) continue;
        const y = bank(x, true);
        stone(x, y + 10, range(11, 24), range(9, 18));
        stone(x + 17, y + 12, range(5, 12), range(6, 10));
        stamp('iris', x - 18, y + 10, 26, 25);
    }
    stone(rock.x, rock.y + 18, 36, 22);
    stone(rock.x + side * 25, rock.y + 15, 14, 13);
    stamp('fern', rock.x + side * 27, rock.y + 20, 38, 34);
    paintPad(ctx, random, pad.x, pad.y, 30);
    paintPad(ctx, random, pad.x + side * 25, pad.y - 16, 15);
}

// Each yield lets the renderer return to the game while the pond is still
// invisible. The finished illustration is uploaded exactly once.
export function* paintShore(ctx, habitat, art) {
    const brush = pondBrush(ctx, gardenRandom(habitat.seed), art);
    const shape = shoreline(habitat, brush);
    surface(brush, habitat, shape, art('pond'));
    yield;
    yield* banks(brush, habitat, shape.points);
    yield;
    pondFeature(brush, habitat);
    yield;
    brush.grain();
}
