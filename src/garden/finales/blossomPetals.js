import { colourWash } from '../botany.js';

// Sun hits the top of a spray. In its shadow the same petals take on
// a cooler wash. Reuse these little paintings at three different scales.
const pink = [
    ['#75334e', '#ac5971', '#ed95a0'],
    ['#993656', '#e37d8a', '#ffc0b6'],
    ['#c05369', '#ffa9ac', '#ffe2ce'],
    ['#d57987', '#ffd5cc', '#fff7e3'],
    ['#cc7c8c', '#fff1e2', '#fffef2']
];
const ivory = [
    ['#815254', '#c48a8f', '#ffe2c0'],
    ['#a66159', '#e0a996', '#fff1d6'],
    ['#bd7561', '#ffdbc4', '#ffffed'],
    ['#d28d75', '#fff2dd', '#fffef3'],
    ['#bf775d', '#fff8ed', '#ffffff']
];
const rose = [
    ['#682a4a', '#953959', '#e97792'],
    ['#89334e', '#cc537c', '#ffaab5'],
    ['#a53b5a', '#f48096', '#ffd7c4'],
    ['#bd5266', '#ffabad', '#fff2dc'],
    ['#d27389', '#ffded8', '#fffdf1']
];

function paintTile(width, height, draw) {
    const image = document.createElement('canvas');
    image.width = width;
    image.height = height;
    const ctx = image.getContext('2d');
    ctx.translate(width / 2, height / 2);
    draw(ctx);
    return image;
}

function cherryFlower(random, [ink, pink, rim]) {
    return paintTile(54, 54, ctx => {
        const petal = new Path2D('M0 1C-11 -4 -18 -21 -4 -23L0 -20Q4 -26 10 -19C15 -13 7 -3 0 1Z');
        const veins = new Path2D('M0 -1Q-8 -10 -6 -17M1 -4L5 -18M0 -5L-1 -17');
        const wash = ctx.createLinearGradient(0, -22, 1, 1);
        wash.addColorStop(0, rim);
        wash.addColorStop(0.59, pink);
        wash.addColorStop(0.9, '#dd5772');
        wash.addColorStop(1, ink);
        for (let i = 0; i < 5; i++) {
            ctx.rotate(2 * Math.PI / 5 + random() * 0.12 - 0.06);
            ctx.save();
            ctx.scale(1 + random() * 0.15, 0.91 + random() * 0.14);
            ctx.fillStyle = wash;
            ctx.fill(petal);
            ctx.strokeStyle = ink + 'cb';
            ctx.lineWidth = 1.3;
            ctx.stroke(petal);
            ctx.lineWidth = 0.9;
            ctx.strokeStyle = ink + '80';
            ctx.stroke(veins);
            ctx.restore();
        }
        for (let i = 0; i < 13; i++) {
            ctx.rotate(2.4);
            const y = 4 + random() * 6;
            ctx.strokeStyle = '#853344';
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, y);
            ctx.stroke();
            ctx.fillStyle = i % 2 ? '#ffd354' : '#fff5a1';
            ctx.fillRect(-1.1, y, 2.2, 2.4);
        }
        ctx.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 200; i++) {
            ctx.fillStyle = i % 2 ? '#fffee340' : '#92274b30';
            ctx.fillRect(random() * 46 - 23, random() * 46 - 23, 1.4, 1.4);
        }
    });
}

// A few dozen small, partly hidden flowers merge into a soft stippled
// wash. The individual flowers in front will unfurl on their own clocks.
function truss(random, base, petals, tone) {
    return paintTile(108, 88, ctx => {
        ctx.drawImage(base, -42, -31, 84, 65);
        for (let i = 0; i < 67; i++) {
            const a = i * 2.4, r = Math.sqrt(random());
            const x = r * Math.cos(a) * 40, y = r * Math.sin(a) * 31;
            const d = 8 + random() * 16;
            const bright = Math.round((random() - 0.39) * 1.35 - (x + 2 * y) / 60);
            const petal = petals[Math.max(0, Math.min(petals.length - 1, tone + bright))];
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(a);
            ctx.globalAlpha = 0.3 + random() * 0.47;
            ctx.drawImage(petal, -d / 2, -d / 2, d, d);
            ctx.restore();
        }
    });
}

const ease = n => Math.sin(Math.min(1, Math.max(0, n)) * Math.PI / 2);

// A leaf or flower at the edge of a truss opens at the tip of its own
// fine, arching stem. The long ones hang under the lower arms.
function paintTwigs(ctx, twigs, t) {
    ctx.beginPath();
    for (const { root, x, y, bx, by, at } of twigs) {
        const start = Math.max(root.at, at - 0.065);
        if (t <= start) continue;
        const f = Math.min(1, (t - start) / (at - start));
        const u = 1 - f;
        ctx.moveTo(root.x, root.y);
        ctx.quadraticCurveTo(root.x * u + bx * f, root.y * u + by * f,
            root.x * u * u + 2 * bx * u * f + x * f * f,
            root.y * u * u + 2 * by * u * f + y * f * f);
    }
    ctx.lineWidth = 1.08;
    ctx.strokeStyle = '#81574cd6';
    ctx.stroke();
}

export function cherryCanopy(sprays, nest, random, art, habit) {
    const colours = habit === 'vase' ? ivory : habit === 'weeping' ? rose : pink;
    const range = (a, b) => a + random() * (b - a);
    const petals = colours.map(palette => cherryFlower(random, palette));
    const bunches = colours.slice(0, 4).map(([, pink]) =>
        colourWash(art('lime'), pink, 1, pink + 'ad', 110, 96));
    const clouds = bunches.map((base, i) => Array.from({ length: 3 }, () => truss(random, base, petals, i)));
    const leaf = art('leaf-rose');
    const warmth = range(-0.43, 0.42);
    const back = [], front = [], buds = [], twigs = [];
    function place(root, layer, image, x, y, size, angle, aspect, at) {
        const half = size * 0.54;
        const px = Math.min(1046 - half, Math.max(234 + half, x));
        const min = Math.max(69, Math.min(217, 69 + (px - 692) * 1.19));
        const py = Math.max(min + half, y);
        if (Math.hypot(px - nest.x, py - nest.y + 29) < half + 33) return;
        twigs.push({ root, x: px, y: py, bx: px + range(-12, 12),
            by: root.y + (py - root.y) * 0.32 - range(2, 12), at });
        layer.push({ image, x: px, y: py, size, angle, aspect, at });
    }

    // Build from the low, cooler underside towards the lit upper edge.
    // The last sprays trail down beyond the arched ends of the boughs.
    for (const p of sprays) {
        const d = p.size;
        const tilt = range(-0.41, 0.41), start = p.at + range(0.04, 0.073);
        const sun = warmth + range(-0.44, 0.52);
        const count = Math.ceil(d * 0.09);
        for (let i = 0; i < count; i++) {
            const u = i / count;
            const x = p.x + d * range(-0.52, 0.52);
            const y = p.y + d * (0.34 - u * 0.68) + (x - p.x) * tilt;
            const size = d * range(0.84, 1.28);
            const tone = Math.max(0, Math.min(3, Math.floor(u * 3.76 + sun)));
            const image = clouds[tone][Math.floor(random() * 3)];
            const at = start + u * 0.069;
            place(p, u < 0.38 ? back : front, image, x, y, size, tilt + range(-0.39, 0.39),
                range(0.61, 0.94), at);
        }
        for (let i = 0; i < count * 0.67; i++) {
            const angle = i * 2.4 + tilt;
            const r = range(0.24, 0.71);
            const x = p.x + Math.cos(angle) * r * d;
            const y = p.y + Math.sin(angle) * r * d * 0.79;
            const size = range(11, 21);
            const startBud = Math.min(0.89, start + range(0.062, 0.183));
            place(p, buds, petals[Math.floor(range(1, 4.9))], x, y, size, angle, range(0.7, 1), startBud);
            if (i % 2) place(p, front, leaf, x - 4, y + 2, size * 0.71, angle, 1.35, start);
        }
        if (!p.hanging) continue;
        const reach = range(-22, 22);
        const drop = habit === 'weeping' ? Math.max(23, Math.min(range(86, 154), range(455, 498) - p.y))
            : range(47, 81);
        const end = { x: p.x + reach, y: p.y + drop, at: start + 0.064 };
        const bx = end.x + reach * 0.48, by = p.y + 14;
        twigs.push({ root: p, ...end, bx, by });
        const length = Math.max(7, Math.floor(drop / 9));
        for (let i = 0; i < length; i++) {
            const f = 0.34 + i / (length - 1) * 0.66, u = 1 - f;
            const node = {
                x: p.x * u * u + 2 * bx * u * f + end.x * f * f,
                y: p.y * u * u + 2 * by * u * f + end.y * f * f,
                at: end.at - 0.065 * u
            };
            const side = i % 2 ? 1 : -1;
            const x = node.x + side * range(3, 12), y = node.y + range(2, 7);
            const at = node.at + range(0.018, 0.044);
            place(node, buds, petals[i % 3 + 1], x, y, 22 - f * 12, i * 1.4, range(0.72, 1), at);
            if (i % 3 === 1) place(node, front, leaf, x + side * 6, y, 12, side * 1.93, 1.43, at);
        }
    }
    function paint(ctx, layer, t) {
        for (const { x, y, image, angle, size, aspect, at } of layer) {
            if (t <= at) continue;
            const k = ease((t - at) / Math.min(1 - at, 0.17));
            const d = k * size;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle + (1 - k) * 0.3);
            const width = layer === buds ? d * (0.42 + k * 0.58) : d;
            ctx.drawImage(image, -width / 2, -d * aspect / 2, width, d * aspect);
            ctx.restore();
        }
    }
    const flowers = [];
    for (const { x, y, size } of [...buds].reverse()) {
        if (size > 17 && flowers.every(p => Math.hypot(p.x - x, p.y - y) > 57)) flowers.push({ x, y });
    }
    return {
        flowers,
        petal: colours[2],
        behind(ctx, t) { paintTwigs(ctx, twigs, t); paint(ctx, back, t); },
        above(ctx, t) { paint(ctx, front, t); paint(ctx, buds, t); }
    };
}
