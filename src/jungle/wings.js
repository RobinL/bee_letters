import { gardenRandom } from '../garden/planting.js';

// Each brood inherits one pattern and a small palette. The distant
// butterflies get a second colourway and different scallops and freckles.
export const broods = [
    { pattern: 'morpho', colours: ['#321968', '#2748d4', '#1899eb', '#8ff9fc'], gem: '#63f6df' },
    { pattern: 'tiger', colours: ['#712326', '#de4823', '#fc9833', '#fff594'], gem: '#ffcc62' },
    { pattern: 'swallowtail', colours: ['#083f38', '#097451', '#4bcd74', '#eaff91'], gem: '#fc7161' },
    { pattern: 'owl', colours: ['#391d41', '#843864', '#d06f7c', '#ffc86c'], gem: '#82ded4' }
];

export const WINGS = 'canopy-metamorphosis';

function ink(ctx, path, fill, stroke = '#422832', width = 1) {
    if (typeof path === 'string') path = new Path2D(path);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (stroke) {
        ctx.lineWidth = width;
        ctx.strokeStyle = stroke;
        ctx.stroke(path);
    }
}

function mark(ctx, x, y, r, h, colour, tilt = 0, line, width) {
    const path = new Path2D();
    path.ellipse(x, y, r, h, tilt, 0, Math.PI * 2);
    ink(ctx, path, colour, line ?? null, width);
}

function gradient(ctx, x, y, u, v, colours) {
    const g = ctx.createLinearGradient(x, y, u, v);
    colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
    return g;
}

function speckle(ctx, random, area, count) {
    const { x, y, width, height } = area;
    for (let i = 0; i < count; i++) {
        const px = x + random() * width;
        const py = y + random() * height;
        ctx.fillStyle = i % 3 ? '#fff3b638' : '#39173440';
        ctx.fillRect(px, py, 0.31 + random() * 1.24, 0.3 + random() * 0.68);
    }
}

function eyespot(ctx, x, y, r, gem) {
    for (const [size, colour] of [[1, '#372335'], [0.9, '#f6b73c'], [0.79, '#ffe9a5'],
        [0.71, '#8a542f'], [0.51, '#2c2131'], [0.32, gem], [0.23, '#16203b']]) {
        mark(ctx, x, y, size * r, size * r * 0.94, colour);
    }
    mark(ctx, x - 0.21 * r, y - 0.14 * r, 0.12 * r, 0.1 * r, '#fffbe7');
}

// Both wings meet at the thorax. Draw the veins towards the very same
// notches that define the silhouette, then pick out scales in the cells.
function paintWing(ctx, random, { pattern, colours, gem }, fore) {
    const dark = '#211e35';
    const [shadow, mid, light, tip] = colours;
    const tailed = pattern === 'swallowtail';
    const tiger = pattern === 'tiger';
    const owl = pattern === 'owl';
    const r = () => random() * 2.6 - 1.3;
    const outline = fore ? [[72, -48], [71, -37], [68, -27], [63, -17],
        [58, -9], [50, -2], [43, 4], [34, 7], [19, 7]] :
        [[54, -4], [56, 6], [54, 17], [50, 26], [43, 33], [34, 39], [25, 43], [15, 43], [8, 36]];
    const edge = outline.map(([x, y]) => ({ x: x + r(), y: y + r() }));
    const shape = new Path2D();
    shape.moveTo(0, 0);
    const start = edge[0];
    if (fore) shape.bezierCurveTo(7, -24, 69, -68, start.x, start.y);
    else shape.bezierCurveTo(9, -14, 40, -22, start.x, start.y);
    for (let i = 1; i < edge.length; i++) {
        const prev = edge[i - 1], p = edge[i];
        if (!fore && tailed && i === 6) {
            shape.bezierCurveTo(31, 56, 38, 61, 33, 69);
            shape.bezierCurveTo(26, 63, 31, 51, p.x, p.y);
        } else shape.quadraticCurveTo((prev.x + p.x) / 2 + 1.8, (prev.y + p.y) / 2 + 2, p.x, p.y);
    }
    if (fore) shape.quadraticCurveTo(6, 6, 0, 0);
    else shape.quadraticCurveTo(0, 26, 0, 0);
    shape.closePath();
    ctx.save();
    ctx.clip(shape);
    const wash = ctx.createRadialGradient(26, fore ? -16 : 17, 2, 25, fore ? -12 : 10, fore ? 62 : 46);
    [tip, light, mid, shadow, dark].forEach((c, i) => wash.addColorStop([0, 0.25, 0.54, 0.74, 1][i], c));
    ink(ctx, shape, wash, dark, (fore ? 9 : 6) + random() * 2);
    const width = tiger || tailed ? 0.83 : 0.91;
    ctx.lineCap = 'round';
    for (let i = 0; i < edge.length; i++) {
        const p = edge[i];
        const next = edge[i + 1];
        const vein = new Path2D();
        vein.moveTo(0, 0);
        const dx = p.x * 0.43, dy = p.y * 0.39;
        vein.bezierCurveTo(10, fore ? -4 : 7, dx + (fore ? 8 : -4), dy - 4, p.x, p.y);
        ink(ctx, vein, null, tiger ? '#291e2b' : '#291e2b9e', tiger ? 3.16 : 1.35);
        ctx.save();
        ctx.translate(0, 0.98);
        ink(ctx, vein, null, '#fffbc587', 0.64);
        ctx.restore();
        if (!next) continue;
        const x = (p.x + next.x) / 2, y = (p.y + next.y) / 2;
        const angle = Math.atan2(y, x);
        const span = tiger || tailed ? 10 : 5;
        const ripple = 0.76 + random() * 0.31;
        mark(ctx, x * width, y * width, span * ripple, 5.9, dark, angle);
        mark(ctx, 0.95 * x, y * 0.95, 2.41, 1.46, '#fffbc8', angle + 1.46);
        if (i % 2 || !fore) mark(ctx, x * 0.8, y * 0.8, 3.04, 1.73, gem, angle);
    }
    if (fore) {
        ink(ctx, 'M0 0 Q29 -30 53 -35 M21 -15 Q26 -11 29 -3 M29 -20 L42 -15 L41 -7',
            null, tiger ? dark : '#1c274080', tiger ? 2.1 : 0.84);
        for (let i = 0; i < 5; i++) {
            mark(ctx, 58 - 1.6 * i, -40 + 5 * i, 4.4 - i * 0.4, 1.6, '#fff8c2', -0.46);
        }
        if (owl) eyespot(ctx, 53, -29, 7, gem);
    } else {
        if (tailed) mark(ctx, 31, 53, 1.42, 9, '#6ff6c0', -0.07);
        if (owl || tailed) eyespot(ctx, 30, 17, owl ? 15 : 9, gem);
        if (tailed) eyespot(ctx, 15, 26, 5.8, '#36d6ed');
        if (!owl && !tailed) {
            for (let i = 0; i < 4; i++) {
                mark(ctx, 13 + i * 7, 29 - i * 2.7, 1.4, 3.7, tip, -0.36 - i * 0.16);
            }
        }
    }
    speckle(ctx, random, { x: 0, y: fore ? -51 : -11, width: 76, height: 61 }, 1790);
    ctx.restore();
    ink(ctx, shape, null, dark, 1.48);
}

function adult(ctx) {
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        ink(ctx, 'M1 -9 Q5 -19 16 -24 M2 -4 L7 -1 L11 -4 M2 -2 L6 6 L10 8',
            null, '#281925', 1.1);
        mark(ctx, 16, -24, 2.2, 0.94, '#392329', -0.46);
        ctx.restore();
    }
    const dark = gradient(ctx, -4, 0, 4, 0, ['#201e24', '#886c41', '#262033', '#161423']);
    mark(ctx, 0, 11, 3.3, 15, dark, 0, '#281927');
    for (let i = 0; i < 4; i++) mark(ctx, -0.5, 9 + i * 4, 2.7, 0.66, '#c79959');
    mark(ctx, 0, 0, 4.8, 9, dark, 0, '#211729');
    mark(ctx, 0, -9, 4.6, 4.4, '#2c1c2e');
    for (const x of [-3.3, 3.3]) mark(ctx, x - 0.7, -10, 1.3, 1.6, '#fff2a3');
}

// A silk pad fixes the chrysalis to a vein on the underside of the leaf.
// Split its case into two overlapping paintings for the adult to emerge.
function pupa(ctx, half) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(half ? -1 : -22, -1, 23, 52);
    ctx.clip();
    const wash = gradient(ctx, -12, 0, 12, 0, ['#263e25', '#95bf55', '#fff393', '#75af42', '#367842']);
    ink(ctx, 'M0 0 Q-3 10 -9 16 C-16 29 -7 48 0 48 C9 48 17 27 10 16 Q3 11 0 0Z',
        wash, '#61462c', 1.4);
    for (let i = 0; i < 4; i++) {
        const y = 8 + i * 3.1, r = 3.4 + 2.29 * i;
        mark(ctx, 0, y, r, 1.37, i === 3 ? '#493621' : '#658333a2');
        mark(ctx, 0, y - 0.48, r, 0.64, '#fff781');
    }
    for (const sign of [-1, 1]) {
        for (let i = 0; i < 3; i++) mark(ctx, sign * (9 - i * 2.3), 20, 1.06, 1.24, '#f8b32c');
        mark(ctx, sign * 8, 34, 1.5, 9.8, '#255b37a5', sign * 0.34);
        mark(ctx, sign * 6.5, 34, 0.59, 8.2, '#dff787af', sign * 0.39);
        mark(ctx, sign * 3.5, 43, 1.7, 1.7, '#ffde59', 0, '#7b4724', 0.5);
    }
    ctx.restore();
}

function grub(ctx, head) {
    const wash = gradient(ctx, 0, -8, 0, 7, ['#ffdf6e', '#b7cd3c', '#4a923b', '#34481e']);
    if (head) {
        ink(ctx, 'M-1 -3 Q-12 -16 -5 -12 M4 -4 Q1 -18 7 -13', null, '#56341c', 1.3);
        mark(ctx, 0, 0, 8, 8.4, wash, 0, '#644125', 0.98);
        mark(ctx, 3, -2, 3.5, 4, '#fffcde', 0, '#5c391e', 0.8);
        mark(ctx, 4, -2, 2.3, 2.41, '#29212b');
        mark(ctx, 4, -3.2, 0.9, 0.91, '#ffffff');
        ink(ctx, 'M3 4 Q5 6 8 2', null, '#412920', 1.04);
    } else {
        mark(ctx, 1, 7, 2.35, 2.55, '#78431e');
        mark(ctx, 0, 0, 6.8, 7.96, wash, 0, '#57391f', 0.94);
        mark(ctx, -1, -0.6, 1.6, 1.88, '#402e27', 0, '#ffed92', 0.91);
        mark(ctx, 0, -5.6, 5, 0.74, '#fff3a3');
    }
}

export function paintWings(textures, seed, species) {
    const atlas = textures.createCanvas(WINGS, 1024, 402);
    const ctx = atlas.context;
    const random = gardenRandom(seed ^ 0x20082317);
    function frame(key, x, y, w, h, px, py, paint) {
        atlas.add(key, 0, x, y, w, h);
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.rect(0, 0, w, h);
        ctx.clip();
        ctx.scale(2, 2);
        ctx.translate(px, py);
        paint();
        ctx.restore();
    }
    species.forEach((brood, i) => {
        frame('fore' + i, 172 * i, 0, 170, 198, 4, 65, () => paintWing(ctx, random, brood, true));
        frame('hind' + i, 172 * i, 200, 170, 202, 4, 24, () => paintWing(ctx, random, brood, false));
    });
    frame('body', 742, 0, 96, 130, 24, 32, () => adult(ctx));
    frame('head', 741, 134, 56, 66, 14, 17, () => grub(ctx, true));
    frame('segment', 805, 134, 52, 62, 13, 16, () => grub(ctx, false));
    frame('eggs', 868, 134, 96, 64, 24, 16, () => {
        for (const [x, y] of [[-10, -4], [-2, -8], [7, -5], [-5, 0], [4, 1]]) {
            mark(ctx, x, y, 5.7, 6, '#fee682', 0, '#774820', 0.8);
            mark(ctx, x - 1, y - 2, 3, 2, '#fffdd7', -0.2);
        }
    });
    for (let i = 0; i < 2; i++) {
        frame('case' + i, 742 + i * 90, 210, 80, 116, 20, 2, () => pupa(ctx, i));
    }
    atlas.refresh();
}
