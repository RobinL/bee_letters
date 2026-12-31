import { gardenRandom } from '../garden/planting.js';

const turn = 2 * Math.PI;

// Small watercolour cutouts for the shared garden brush. The vein patterns,
// pollen and grains of pigment are painted once, before any stems unfold.
function paintMark(paint, random, colours) {
    const paper = document.createElement('canvas');
    paper.width = paper.height = 96;
    const ctx = paper.getContext('2d');
    ctx.setTransform(1.5, 0, 0, 1.5, 48, 48);
    ctx.lineJoin = ctx.lineCap = 'round';
    function path(d, fill, edge, width = 1.1) {
        const shape = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (edge) {
            ctx.lineWidth = width;
            ctx.strokeStyle = edge;
            ctx.stroke(shape);
        }
        return shape;
    }
    function dab(x, y, r, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, turn);
        ctx.fill();
    }
    function wash(x, y, radius, [shade, body, rim]) {
        const ink = ctx.createRadialGradient(x, y, 0, x, y, radius);
        ink.addColorStop(0, rim);
        ink.addColorStop(0.51, body);
        ink.addColorStop(1, shade);
        return ink;
    }
    ctx.save();
    paint({ ctx, dab, path, wash, random, colours });
    ctx.restore();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 360; i++) {
        dab(random() * 64 - 32, random() * 64 - 32, 0.4 + random() * 1.8,
            i % 2 ? '#fff3bc2d' : '#42162c1d');
    }
    return paper;
}

// The rounded pennywort blade cups water at its centre. The taller
// pickerelweed carries a long pointed blade above two rounded lobes.
function leaf(ink, spear) {
    const { ctx, path, wash, colours } = ink;
    const shape = spear ?
        'M0 10C-12 17 -18 34 -25 22C-34 -3 -4 -14 1 -31C8 -13 33 -5 26 21C20 35 11 17 0 10Z' :
        'M-2 18C-9 32 -26 24 -26 15Q-33 11 -29 2Q-33 -7 -26 -12Q-22 -24 -13 -23Q-5 -31 2 -26Q13 -30 19 -21Q29 -18 28 -9Q34 -2 29 5Q31 14 26 17C23 28 6 30 2 18Z';
    const base = spear ? 10 : 16;
    const blade = path(shape, wash(-11, -13, 43, colours), '#365939', 1.45);
    ctx.clip(blade);
    for (const side of [-1, 1]) {
        ctx.scale(-1, 1);
        for (let i = 0; i < 8; i++) {
            const angle = (i + 0.3) * 0.34;
            const x = (spear ? i * 5 : 39 * Math.sin(angle));
            const y = spear ? -42 + 11 * i : -5 - 35 * Math.cos(angle);
            path(`M0 ${base}Q${x * 0.28} ${(base + y) * 0.5} ${x} ${y}`,
                null, side > 0 ? '#ecf18a8e' : '#c6e795b7', i % 2 ? 0.75 : 1.45);
        }
    }
    path(shape, null, '#f8f39e88', 3.6);
}

function fan({ path, wash, colours }) {
    path('M0 30Q-24 7 -29 -7Q-27 -15 -19 -13L-13 -10L-18 -18Q-15 -22 -9 -23L-4 -14L-5 -26Q1 -31 7 -26L6 -14L11 -24Q19 -23 20 -18L14 -7L22 -13Q29 -14 30 -6Q22 11 0 30Z',
        wash(-8, -20, 52, colours), '#335339', 1.9);
    for (let i = -2; i <= 2; i++) {
        path(`M0 27Q${i * 5} 6 ${i * 11} ${-23 + 4 * i * i}`, null, '#e4ef919e', 1.6);
    }
}

function float({ ctx, path, wash, colours }) {
    const bulb = path('M-3 -31C-3 -22 -26 -13 -26 5C-26 19 -9 27 -3 31L4 31C13 24 27 17 25 4C23 -13 4 -20 3 -31Z',
        wash(-13, -9, 43, colours), '#234f37', 1.6);
    ctx.clip(bulb);
    for (let i = -2; i <= 2; i++) {
        path(`M0 31Q${i * 18} 2 0 -30`, null, '#b1e2827c', 1.5);
    }
    path('M-21 4Q-21 -6 -13 -11', null, '#f4ffd6b8', 3.2);
}

function spikelet({ ctx, path, dab, wash, random, colours }) {
    const [shade, , rim] = colours;
    for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i + 1) * turn / 6 + (random() - 0.5) * 0.14);
        const petal = wash(-4, -22, 24, colours);
        path('M0 3C-9 -1 -18 -24 -6 -28Q-1 -32 5 -28C17 -26 11 -7 0 3Z', petal, shade, 1.25);
        path('M0 1Q-4 -12 -3 -21M0 0L4 -18', null, rim + 'a6', 1);
        ctx.restore();
    }
    // A deep violet halo around the yellow guide on the upper petal.
    path('M0 -4Q-13 -23 0 -25Q11 -24 0 -4Z', shade);
    dab(-0.5, -18, 4.8, '#ffe76a');
    dab(-1, -19.5, 2.4, '#fffac8');
    for (let i = -2; i <= 2; i++) {
        const x = i * 2.6;
        path(`M0 0Q${x * 0.7} 11 ${x} 9`, null, '#fff2d1', 1.35);
        dab(x, 9, 1.4, '#ffb839');
    }
}

function petal({ ctx, path, wash, colours }) {
    const lobe = path('M0 30C-19 18 -37 -12 -22 -25Q-13 -32 1 -28Q12 -31 23 -25C36 -15 19 20 0 30Z',
        wash(-9, -21, 55, colours), '#aa6219', 1.65);
    ctx.clip(lobe);
    for (let i = -3; i <= 3; i++) {
        path(`M0 29Q${i * 9} 6 ${i * 7} -24`, null, i % 2 ? '#fffbe679' : '#a04c0d42');
    }
    path('M-23 -22Q-15 -31 4 -25', null, '#fff9cd', 2.3);
}

function pollen({ dab, wash }) {
    dab(0, 0, 24, wash(0, 0, 24, ['#995128', '#f69723', '#abc447']));
    for (let i = 1; i < 47; i++) {
        const r = Math.sqrt(i / 47) * 27;
        const x = r * Math.cos(i * 2.4), y = r * Math.sin(i * 2.4);
        dab(x, y, 3.7, '#bd6119');
        dab(x - 0.6, y - 1.3, 3.1, i < 8 ? '#d3e966' : '#ffeb5c');
    }
}

function velvet({ ctx, path, dab, random }) {
    const colour = ctx.createLinearGradient(-29, 0, 29, 0);
    for (const [n, ink] of [[0, '#592d24'], [0.3, '#b76d32'], [0.66, '#8b4128'], [1, '#4d2f25']]) {
        colour.addColorStop(n, ink);
    }
    path('M-27 26Q-29 4 -24 -25C-22 -32 21 -32 24 -24L28 25C26 31 -26 32 -27 26Z', colour, '#47291e', 1.68);
    for (let i = 0; i < 210; i++) {
        dab(random() * 52 - 26, random() * 54 - 27, 0.5 + random() * 1.4,
            i % 2 ? '#fac87189' : '#381b2ea3');
    }
}

function floss({ ctx, path, dab, wash, random }) {
    const halo = wash(-2, -6, 28, ['#9c715700', '#f1dcaf', '#fffff1']);
    dab(0, 0, 29, halo);
    for (let i = 0; i < 108; i++) {
        const x = Math.sin(i * 2.4) * (9 + random() * 19);
        const y = Math.cos(i * 2.4) * (8 + random() * 22);
        ctx.globalAlpha = 0.45 + random() * 0.54;
        path(`M0 16Q${x * 0.41} ${y - 6} ${x} ${y}`, null,
            y < 7 ? i % 3 ? '#fffedf' : '#fffaff' : '#d0a170', 1 + random() * 2.7);
    }
}

const greens = [
    ['#214d38', '#4d8e54', '#abcd57'],
    ['#184a47', '#38876a', '#8bc26d'],
    ['#325326', '#729738', '#cedd61']
];

// Keep the colouring stream separate from the growth habit. Every stamp
// on one clump shares its washes, but a neighbouring clump may differ.
export function wetlandArt(patch, art) {
    const random = gardenRandom(patch.seed ^ 0x65481e09);
    const green = greens[Math.floor(random() * greens.length)];
    const violet = patch.kind === 'pickerelweed' ?
        ['#2c2871', '#486fd4', '#cae5ff'] : ['#55348a', '#b684e5', '#ffe5fd'];
    const yellow = [
        ['#c55206', '#ff9b0c', '#ffe876'],
        ['#ed7202', '#ffcd18', '#fffbac'],
        ['#db7419', '#ffdb59', '#fffcec']
    ][Math.floor(random() * 3)];
    const brushes = {
        coin: [ink => leaf(ink, false), green], arrow: [ink => leaf(ink, true), green],
        float: [float, green], maidenhair: [fan, green],
        floret: [spikelet, violet], golden: [petal, yellow],
        pollen: [pollen], velvet: [velvet], floss: [floss]
    };
    const images = new Map();
    return key => {
        if (!brushes[key]) return art(key);
        if (!images.has(key)) {
            const [paint, colours] = brushes[key];
            images.set(key, paintMark(paint, random, colours));
        }
        return images.get(key);
    };
}
