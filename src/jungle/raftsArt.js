import { gardenRandom } from '../garden/planting.js';

const tau = Math.PI * 2;
const radius = 96;
const paperWidth = 210;
const paperHeight = 100;

// Sunlit centre, green wash, edge shadow, pleated outer wall and lip.
const colours = [
    ['#f1e78a', '#bdd13b', '#557626', '#bf2b40', '#ed6344'],
    ['#dfec84', '#91c448', '#42793a', '#9f2847', '#e56559'],
    ['#e2e782', '#c6d353', '#5b7821', '#bf342c', '#f27d45'],
    ['#deea82', '#88bd53', '#477531', '#962144', '#df5949'],
    ['#e3e590', '#a9ce3a', '#447125', '#be2a44', '#fc7652']
];

function path(ctx, points) {
    ctx.beginPath();
    for (const { x, y } of points) ctx.lineTo(x, y);
}

function stroke(ctx, points, ink, width) {
    path(ctx, points);
    ctx.strokeStyle = ink;
    ctx.lineWidth = width;
    ctx.stroke();
}

function wash(ctx, points, pigment) {
    path(ctx, points);
    ctx.closePath();
    ctx.fillStyle = pigment;
    ctx.fill();
}

// Three scales of translucent flecks give the washes a paper texture.
// This little swatch is shared by every leaf in the round.
export function grain(seed) {
    const random = gardenRandom(seed);
    const paper = document.createElement('canvas');
    paper.width = paperWidth;
    paper.height = paperHeight;
    const ctx = paper.getContext('2d');
    const pixels = ctx.createImageData(paperWidth, paperHeight);
    for (let i = 0; i < pixels.data.length; i += 4) {
        const light = random() < 0.5;
        pixels.data[i] = light ? 255 : 58;
        pixels.data[i + 1] = light ? 249 : 39;
        pixels.data[i + 2] = light ? 196 : 19;
        pixels.data[i + 3] = random() * 56;
    }
    ctx.putImageData(pixels, 0, 0);
    return paper;
}

// A Victoria leaf has a broad floating disc and a separate, upturned
// wall. Build both edges from the same rim so the folds and drainage
// notches line up where the wall turns away from the viewer.
export function paintPad(textures, plan, paper) {
    const texture = textures.createCanvas(plan.texture, paperWidth * 2, paperHeight * 2);
    const ctx = texture.context;
    const random = gardenRandom(plan.seed);
    const range = (a, b) => a + random() * (b - a);
    const [heart, green, moss, red, lip] = colours[plan.colour];
    const depth = radius * plan.roundness;
    const rays = 16 + Math.floor(random() * 8);
    const folds = rays * 3;
    const phase = range(0, tau);
    const cut = range(0.6, 1.29) + (random() < 0.5 ? 0 : 1.22);
    const root = { x: range(-10, 10), y: range(-2, 4) };
    const slit = a => Math.max(0, 1 - Math.abs(Math.sin(a - cut)) * 9);

    function disc(a, length = 1) {
        const wave = 1 + 0.023 * Math.sin(3 * a + phase) + 0.015 * Math.sin(5 * a - phase)
            + 0.009 * Math.sin(9 * a + 2 * phase) - 0.088 * slit(a) - 0.005 * Math.cos(folds * a);
        return {
            x: root.x * (1 - length) + radius * wave * Math.cos(a) * length,
            y: root.y * (1 - length) + (depth * wave * Math.sin(a) + 4) * length
        };
    }

    function rim(a) {
        const p = disc(a);
        const lift = plan.rim * (0.91 + 0.15 * Math.sin(a)) + 1.3 * Math.sin(4 * a + phase)
            - 0.65 * Math.cos(folds * a) - 6.4 * slit(a);
        return { x: p.x * 1.022, y: p.y - lift };
    }

    function wall(front) {
        const start = front ? 0 : Math.PI;
        const top = [];
        const foot = [];
        for (let i = 0; i <= folds * 3; i++) {
            const a = start + i * Math.PI / (folds * 3);
            top.push(rim(a));
            foot.push(disc(a));
        }
        const gradient = ctx.createLinearGradient(0, 0, 0, front ? depth + 4 : -depth - 7);
        gradient.addColorStop(0, front ? '#9f2638' : moss);
        gradient.addColorStop(0.66, front ? red : '#536820');
        gradient.addColorStop(0.92, front ? lip : '#acb03b');
        gradient.addColorStop(1, front ? '#943031' : '#dfac54');
        wash(ctx, top.concat(foot.slice().reverse()), gradient);
        for (let i = 0; i < top.length - 6; i += 6) {
            const left = top[i], base = foot[i];
            wash(ctx, [left, top[i + 6], foot[i + 6], base],
                random() < 0.48 ? '#71233335' : '#efc76c20');
            const bend = range(-2.9, 2.9);
            for (const side of [0, 1]) {
                ctx.strokeStyle = side ? '#ffdb8197' : front ? '#64182ccc' : '#496722a0';
                ctx.lineWidth = side ? 0.77 : range(0.9, 1.7);
                ctx.beginPath();
                ctx.moveTo(left.x + side, left.y);
                ctx.bezierCurveTo(left.x + bend + side, left.y + 3,
                    base.x - 0.49 * bend + side, base.y - 5, base.x + side, base.y);
                ctx.stroke();
            }
            const fleck = foot[i + 3];
            ctx.fillStyle = front ? '#ffc65288' : '#fff69847';
            ctx.beginPath();
            ctx.ellipse(fleck.x, fleck.y - 2.7, range(0.8, 2.1), range(0.7, 1.7), 0, 0, tau);
            ctx.fill();
        }
        stroke(ctx, foot, front ? '#762931' : '#475723', 1.1);
        stroke(ctx, top, front ? '#8c1e32' : '#76651a', 1.78);
        stroke(ctx, top, front ? '#fb8270' : '#ffdc82', 0.7);
    }

    function veins() {
        const outline = Array.from({ length: folds * 5 }, (_, k) => disc(k * tau / (folds * 5)));
        ctx.save();
        path(ctx, outline);
        ctx.clip();
        ctx.save();
        ctx.scale(1, depth / radius);
        const pool = ctx.createRadialGradient(-24, -5, 2, 0, 8, 101);
        pool.addColorStop(0, heart);
        pool.addColorStop(0.6, green);
        pool.addColorStop(0.87, green);
        pool.addColorStop(1, moss);
        ctx.fillStyle = pool;
        ctx.fillRect(-110, -120, 220, 250);
        ctx.restore();
        // Pick up the mottled pigment of the smaller painted pond leaves.
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light';
        ctx.globalAlpha = 0.46;
        ctx.drawImage(textures.get('jungle-pad').getSourceImage(), 27, 22, 290, 67,
            -103, 2 - depth, 206, 2 * depth + 5);
        ctx.restore();

        // The leaf grows in wedges. Each major rib curves a little and
        // sends out pairs of finer branches across the adjoining panels.
        const sectors = Array.from({ length: rays }, (_, i) => ({
            a: phase + (i + range(-0.14, 0.14)) * tau / rays,
            bend: range(-0.062, 0.062)
        }));
        sectors.push({ a: sectors[0].a + tau, bend: sectors[0].bend });
        const point = (rib, t) => disc(rib.a + rib.bend * Math.sin(Math.PI * t), t);
        for (let i = 0; i < rays; i++) {
            const l = sectors[i], r = sectors[i + 1];
            const middle = { a: (l.a + r.a) / 2, bend: (l.bend + r.bend) / 2 };
            wash(ctx, [root, point(l, 1), point(middle, 1), point(r, 1)],
                random() < 0.5 ? '#fff39824' : '#34572318');
            for (let t = range(0.19, 0.26); t < 1; t += range(0.099, 0.17)) {
                const fork = [point(l, t), point(middle, t + range(0.038, 0.085)), point(r, t + 0.01)];
                stroke(ctx, fork, '#3b601449', 1.35);
                stroke(ctx, fork, '#fffe908c', 0.68);
            }
            const rib = [root, point(l, 0.37), point(l, 0.69), point(l, 1)];
            stroke(ctx, rib, '#51662283', 2.1);
            stroke(ctx, rib, '#e3ea75ce', 1.02);
            stroke(ctx, [point(middle, 0.54), point(middle, 1)], '#51682272', 0.92);
        }
        for (let i = 0; i < 134; i++) {
            const p = disc(random() * tau, Math.sqrt(random()));
            ctx.fillStyle = i % 7 === 0 ? '#923d2858' : i % 2 ? '#f8e88a63' : '#36622a43';
            ctx.beginPath();
            ctx.ellipse(p.x, p.y, range(0.5, 3.1), range(0.3, 1.2), 0, 0, tau);
            ctx.fill();
        }
        ctx.fillStyle = '#b47529';
        ctx.beginPath();
        ctx.ellipse(root.x, root.y, 3.2, 1.9, 0, 0, tau);
        ctx.fill();
        ctx.restore();
    }

    ctx.scale(2, 2);
    ctx.translate(paperWidth / 2, paperHeight / 2);
    ctx.lineJoin = ctx.lineCap = 'round';
    wall(false);
    veins();
    wall(true);
    ctx.globalCompositeOperation = 'source-atop';
    for (const scale of [4, 1.84, 1]) {
        ctx.globalAlpha = scale === 1 ? 0.88 : 0.35;
        ctx.drawImage(paper, -paperWidth / 2, -paperHeight / 2, paperWidth * scale, paperHeight * scale);
    }
    texture.refresh();
    return plan.width / (radius * 4);
}

export const blossomKey = 'creek-blossoms';
export const openingFrames = 17;

// Project two rings of the game's painted petals around a cup of pollen.
// The sepals clasp the bud before rolling out under the open flower.
function blossom(ctx, petals, centre, growth) {
    const spread = 0.5 - 0.5 * Math.cos(growth * Math.PI);
    const ring = [];
    for (let row = 0; row < 2; row++) {
        const count = row ? 8 : 11;
        const open = 0.14 + spread * (row ? 1.05 : 1.32);
        for (let i = 0; i < count; i++) {
            const a = (i + 0.12 + 0.34 * row) * tau / count;
            const front = Math.sin(a);
            const dx = Math.cos(a) * Math.sin(open);
            const dy = front * 0.48 * Math.sin(open) - Math.cos(open);
            ring.push({
                front, row, angle: Math.atan2(dx, -dy),
                height: (21 - 5 * row + Math.cos(i * 4)) * Math.hypot(dx, dy),
                width: (10 - row) * (0.69 + spread * 0.31)
            });
        }
    }
    ring.sort((a, b) => a.front - b.front);
    for (const { front, row, angle, width, height } of ring) {
        ctx.save();
        ctx.translate(2 * Math.sin(angle), front - row * 2);
        ctx.rotate(angle);
        ctx.drawImage(petals[row], -width / 2, -height, width, height);
        ctx.restore();
    }
    if (growth > 0.45) {
        const show = Math.min(1, (growth - 0.45) * 3);
        ctx.save();
        ctx.translate(0, -6.5);
        ctx.scale(show, show);
        ctx.drawImage(centre, -6, -3.5, 12, 7);
        for (let n = 0; n < 18; n++) {
            const x = Math.cos(n * 2.4) * (4 + n % 3);
            const y = 1.7 * Math.sin(n * 2.4) - n % 5 - 0.83;
            stroke(ctx, [{ x: 0.57 * x, y: 1 }, { x, y }], '#cf6816', 1.15);
            ctx.fillStyle = n % 2 ? '#ffb122' : '#fff386';
            ctx.beginPath();
            ctx.arc(x, y, 0.93, 0, tau);
            ctx.fill();
        }
        ctx.restore();
    }
    for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.globalAlpha = 1 - 0.93 * spread;
        ctx.translate(0, 2);
        ctx.rotate(i * (0.32 + spread * 1.23));
        const len = 14 - spread * (i ? 6 : 11);
        ctx.fillStyle = i ? '#467937' : '#9aba42';
        ctx.strokeStyle = '#4c6131';
        ctx.lineWidth = 0.68;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(-7, -len * 0.27, 0, -len);
        ctx.quadraticCurveTo(7, -len * 0.27, 0, 0);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
    }
}

// All five flowers, their buds and beads share one small sheet. Animate
// with frame changes rather than painting or uploading textures in play.
export function makeBlossoms(textures) {
    const palettes = [
        ['clematis-petal-2', 'daisy-petal-2'],
        ['dahlia-petal-1', 'clematis-petal-3'],
        ['dahlia-petal-3', 'daisy-petal-2']
    ];
    const texture = textures.createCanvas(blossomKey, 108 * openingFrames, 88 * palettes.length + 32);
    const ctx = texture.context;
    const get = name => textures.get('bloom-' + name).getSourceImage();
    const centre = get('daisy-centre');
    for (const [row, palette] of palettes.entries()) {
        const petals = palette.map(get);
        for (let n = 0; n < openingFrames; n++) {
            const x = 108 * n, y = 88 * row;
            texture.add(row * openingFrames + n, 0, x, y, 108, 88);
            ctx.setTransform(2, 0, 0, 2, x + 54, y + 56);
            blossom(ctx, petals, centre, n / (openingFrames - 1));
        }
    }
    const y = palettes.length * 88;
    texture.add('bead', 0, 0, y, 32, 32);
    ctx.setTransform(1, 0, 0, 1, 16, y + 16);
    const water = ctx.createRadialGradient(3, 5, 0, -1, -1, 11);
    water.addColorStop(0, '#f4ffd1');
    water.addColorStop(0.68, '#9ede93c8');
    water.addColorStop(1, '#38683a');
    for (const [x, y, r, ink] of [[2, 4, 11, '#204a3782'], [0, 0, 11, water], [-4, -5, 3.5, '#ffffff']]) {
        ctx.fillStyle = ink;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, tau);
        ctx.fill();
    }
    texture.refresh();
}
