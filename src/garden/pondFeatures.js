import { kingfisher, terrapin } from './pondVisitors.js';

const timber = '#68442d';
const straw = '#f7d594';

// A broken reflection reaches furthest below the willow and the arch.
// This layer is clipped by the waterline, before any plants are painted.
export function pondShadow(b, { anchor, bank, kind, side }) {
    const { ctx, line, range, ink, wash } = b;
    const [width, depth, colour] = {
        willow: [87, 59, '#395727'],
        duckhouse: [48, 51, '#8a582d'],
        bridge: [83, 47, '#394940'],
        spring: [92, 32, '#284e55'],
        marsh: [57, 25, '#576321']
    }[kind];
    ctx.save();
    ctx.translate(anchor, kind === 'bridge' ? -48 : bank(anchor, false));
    ctx.scale(-side, 1);
    if (kind === 'willow') ctx.translate(47, 0);
    ctx.save();
    ctx.scale(width, depth);
    ink('M-1 -0.4L1 -0.4C1.3 0.6 0.8 1 0 1C-0.8 1 -1.1 0.5 -1 -0.4Z',
        wash(0, 1, colour + '75', colour + '00'));
    ctx.restore();
    for (let i = -15; i <= 15; i++) {
        const x = width * i / 16;
        const y = range(0.34, 0.97) * depth;
        line(x, -3, x + range(-6, 6), y, colour + '28', range(2, 6));
        line(x, y, x + range(5, 19), y - 1, '#fff6d550', range(0.6, 1.6));
    }
    ctx.restore();
}

// The spring tumbles out of a cleft among boulders. Its lowest lip and
// white foam are the starting points for the moving glints.
function spring(b) {
    const { ink, stone, oval, line, wash, range, stamp, ripple } = b;
    oval(0, 3, 97, 18, '#244b4e44');
    for (const side of [-1, 1]) {
        stamp('fern', side * 43, -27, 79, 58, side * 0.3);
        stamp('grass', side * 69, -2, 74, 52);
    }
    stone(-26, -45, 37, 31, true);
    stone(27, -39, 37, 37, true);
    stone(0, -1, 65, 63, true);
    function lip(x, y, r, h) {
        stone(x, y, r, h, true);
        for (let i = 0; i < 16; i++) {
            const dx = range(-0.72, 0.65) * r;
            const dy = -h * (0.95 - 0.63 * (dx / r) ** 2);
            oval(x + dx, y + dy, range(2, 6), range(1, 3), i % 2 ? '#7a903eae' : '#b7be4ab7');
        }
    }
    lip(-40, -26, 32, 34);
    lip(41, -21, 29, 39);
    for (const i of [-1, 1]) {
        lip(62 * i, 1, 34, 34);
        stamp('leaf-fern', i * 59, -18, 32, 36, i * 0.7);
        stamp('iris', i * 70, 5, 42, 33, i * 0.37);
        stone(i * 37, 4, 24, 16, true);
        stamp('primrose', i * 86, 1, 44, 36);
    }
    ink('M-22 -55Q-11 -64 13 -60C12 -42 27 -41 18 -24L23 3L-24 3Q-10 -12 -18 -29Q-12 -45 -22 -55',
        wash(-61, 4, '#154553', '#51878a', '#7ab4bd', '#99cccb'), '#445e62');
    ink('M-15 -53Q-19 -56 -5 -58L12 -58C16 -41 -1 -38 15 -24Q10 -12 19 1L-14 1Q-6 -17 -15 -24Q-6 -43 -15 -53',
        wash(-58, 3, '#f5ffec', '#c6ebde', '#70a3ac', '#a6e3df', '#fcffe7'));
    ink('M-12 -53Q-5 -46 -12 -29M-4 -56Q2 -45 -3 -34M8 -56Q0 -39 3 -36M-5 -21Q-2 -13 -9 -2M6 -22Q7 -6 15 0',
        null, '#fffff4cb', 2.7);
    ink('M-17 -52Q-9 -49 0 -56L8 -56M-15 -31Q-10 -27 14 -29', null, '#ffffee', 1.5);
    lip(-28, -9, 20, 24);
    lip(27, -12, 19, 20);
    for (let i = -12; i <= 12; i++) {
        const y = range(-3, 6);
        oval(i * 2, y, range(2, 6), range(1, 4), i % 3 ? '#dbf7e8cb' : '#fffff8d4');
        line(i * 2, y - 3, i * 2.3, y - range(4, 10), '#f7fffbad', 1.2);
    }
    ripple(-9, 6, 79);
    ripple(14, 11, 53);
    return { x: 22, y: -74 };
}

function bridge(b) {
    const { ctx, ink, oval, line, stone, stamp, ripple, range, wash, pick } = b;
    const [railColour, shade, highlight] = pick([
        ['#d59755', '#ad7545', '#fbe2a3'],
        ['#c95537', '#9f402e', '#ffc98d'],
        ['#729383', '#4a6956', '#e1dfaa']
    ]);
    oval(0, -10, 96, 18, '#27514566');
    for (let i = -3; i <= 3; i++) {
        line(i * 16, -18, i * 16 + 5, range(-11, 14), '#503c2942', 6);
    }
    ripple(4, 1, 96);
    for (const i of [-1, 1]) {
        stone(i * 92, 4, 25, 25);
        stone(i * 76, 5, 13, 13);
        stamp('iris', i * 109, 3, 49, 56);
    }
    function rail(back) {
        ctx.save();
        if (back) ctx.translate(-5, -13);
        const post = x => -27 * (1 - (x / 108) ** 2);
        for (let x = -100; x <= 100; x += 20) {
            const y = post(x);
            const heavy = x % 40 !== 0;
            line(x, y + 4, x, y - 29, timber, heavy ? 7.7 : 4.2);
            line(x - 0.6, y + 3, x - 0.6, y - 28, back ? shade : railColour, heavy ? 5 : 2);
            if (heavy) {
                line(x - 1.8, y, x - 1.8, y - 29, highlight, 1.1);
                oval(x, y - 31, 5, 4, '#cf9252', timber);
                oval(x - 1.5, y - 32, 2, 1.5, '#ffe098');
                oval(x, y, 1.1, 1.1, '#583e30');
            }
        }
        ink('M-108 -23Q0 -77 108 -23', null, timber, 7.2);
        ink('M-108 -23Q0 -77 108 -23', null, back ? shade : railColour, 4.5);
        ink('M-108 -25Q0 -79 108 -25', null, highlight, 1.3);
        ctx.restore();
    }
    rail(true);
    ink('M-115 -10Q-10 -70 104 -13L112 0L112 10Q0 -42 -110 10Z', wash(-42, 8, '#e4b675', '#ba7946', '#704729'), timber, 1.7);
    for (let x = -102; x < 111; x += 10) {
        const y = 27 * ((x / 108) ** 2 - 1);
        line(x, y, x - 6, y - 12, '#70442b', 1.8);
        line(x - 1, y, x - 7, y - 12, straw);
    }
    ink('M-111 3Q0 -51 111 3', null, timber, 10);
    ink('M-111 2Q0 -52 111 2', null, shade, 7);
    ink('M-111 -1Q0 -55 111 -1', null, straw, 1.6);
    rail(false);
    for (const i of [-1, 1]) {
        stamp('leaf-fern', 95 * i, 10, 27, 39, 0.62 * i);
        stamp('primrose', 97 * i, 12, 47, 29);
    }
    return { x: 60, y: -51 };
}

// A small painted wooden shelter sits on piles with a slatted duck ramp.
function duckhouse(b, light) {
    const { ctx, pick, wash, ink, line, oval, ripple, stamp, range } = b;
    const [tile, shade, gleam] = pick([
        ['#c25737', '#85362c', '#ffb66b'], ['#548480', '#305c60', '#99b6a1'], ['#859743', '#4c652e', '#dde48a']
    ]);
    oval(0, 5, 62, 12, '#33533f65');
    for (const x of [-45, -22, 15, 40]) {
        line(x, -14, x, 11, timber, 8);
        line(x - 1.5, -9, x - 1.5, 8, '#c68c56', 3);
        line(x, 12, x + 2, 21, '#74563764', 4);
        ripple(x, 10, 24);
    }
    ink('M-55 -17L39 -20L57 -12L57 -5L-55 -3Z', '#bd854e', timber, 1.8);
    line(-54, -10, 55, -12, straw, 2.3);
    ink('M-40 -12L-40 -60L-10 -87L42 -61L42 -19L19 -13Z', wash(-61, -12, '#a46534', '#df9e57'), timber, 1.7);
    ink('M-40 -13L-40 -57L-10 -88L20 -57L20 -13Z', wash(-65, -14, '#cd924a', '#ffe3a1'), timber, 1.7);
    for (let y = -51; y < -14; y += 7) {
        line(-39, y, 20, y, '#8b58389f');
        line(-39, y - 1, 19, y - 1, '#fff1bd');
        line(21, y, 41, y - 5, '#8b5838');
    }
    ink('M-24 -12L-24 -33A14 14 0 0 1 4 -33L4 -12Z', wash(-44, -12, '#2e211a', '#775137'), timber, 3);
    ink('M-27 -13L-27 -33A17 17 0 0 1 7 -33L7 -13', null, '#fff4ce', 3.3);
    if (light === 'dusk') {
        const lamp = ctx.createRadialGradient(-10, -60, 2, -10, -60, 20);
        lamp.addColorStop(0, '#fff08a');
        lamp.addColorStop(1, '#ffae3100');
        oval(-10, -60, 20, 20, lamp);
        oval(-10, -60, 6, 6, '#fff6ad', '#975528');
        oval(-11, -62, 2.7, 2.1, '#fffde2');
    } else {
        oval(-10, -60, 6, 6, '#553e2b', '#ffefb7');
    }
    for (let i = 0; i < 14; i++) {
        const x = range(-25, 1);
        line(x, -13, x + range(-4, 7), range(-14, -18), i % 2 ? straw : '#dd9733');
    }
    ink('M-11 -90L14 -93L52 -58L23 -53Z', tile, timber, 2);
    for (let i = 0; i < 5; i++) {
        ctx.save();
        ctx.translate(-7 + i * 7, -88 + i * 7);
        ink('M0 0L24 -3L31 3Q26 6 21 4Q19 7 11 5L5 7Z', tile, shade, 1.5);
        line(0, 0, 24, -3, gleam);
        ctx.restore();
    }
    ink('M-49 -53L-10 -91L26 -53', null, timber, 10);
    ink('M-49 -53L-10 -91L26 -53', null, tile, 7);
    ink('M-49 -55L-10 -93L26 -55', null, gleam, 2.2);
    line(-10, -92, 14, -95, shade, 6);
    line(-10, -94, 14, -97, gleam, 2);
    ink('M-26 -11L4 -11L-10 19L-48 19Z', wash(-11, 19, '#e7bd79', '#b57c44'), timber, 1.5);
    for (let i = 0; i < 5; i++) {
        line(-28 - i * 4, -7 + i * 6, 1 - i * 3, -7 + i * 6, '#80542f', 2.6);
        line(-28 - i * 4, -8 + i * 6, 1 - i * 3, -8 + i * 6, straw, 1.2);
    }
    ripple(-28, 20, 56);
    stamp('iris', 44, 1, 34, 38, 0.3);
    return { x: 12, y: -96 };
}

function willow(b) {
    const { ctx, ink, wash, line, range, pick, oval, stamp } = b;
    const moss = pick([
        ['#778730', '#a1b43b', '#b1bd50', '#719346', '#89a339'],
        ['#6f9255', '#90ad6a', '#6a935c', '#a8be74', '#85a445'],
        ['#8f8c32', '#bfac34', '#cfc544', '#90a035', '#a2aa41']
    ]);
    const branches = [];
    const height = range(0.94, 1.12);
    ctx.save();
    ctx.scale(1, height);
    function bough(x, y, length, foreground) {
        const tip = range(-12, 15);
        const green = pick(moss);
        const sway = new Path2D();
        sway.moveTo(x, y);
        sway.quadraticCurveTo(x + tip - 6, y + length * 0.65, x + tip, y + length);
        ink(sway, null, '#577239', 1.5);
        for (let i = 0; i < length / 4.5; i++) {
            const u = i * 4.5 / length;
            const px = x + tip * u - 3 * Math.sin(u * Math.PI);
            const py = y + u * length;
            const sign = i % 2 ? 1 : -1;
            if (!foreground) {
                oval(px + 2.4 * sign, py, range(2.3, 3.5), range(6, 11), green, '#5872349c', -0.45 * sign);
                continue;
            }
            const leaf = new Path2D();
            const dx = sign * range(4, 8), dy = range(9, 17);
            leaf.moveTo(px, py);
            leaf.quadraticCurveTo(px + dx * 1.45, py + 3, px + dx, py + dy);
            leaf.quadraticCurveTo(px + dx * 0.1, py + 9, px, py);
            ink(leaf, i % 3 === 0 ? '#d0ca65' : green, '#557135ae', 0.85);
            line(px + sign, py + 2, px + dx * 0.76, py + dy * 0.72, '#eff39894');
        }
    }
    for (let i = 0; i < 25; i++) {
        const x = -47 + 8.7 * i + range(-5, 5);
        const y = -122 + 0.004 * (x - 44) ** 2 + range(-11, 8);
        const length = Math.min(-y + 18, range(49, 103));
        branches.push({ x, y, length });
        bough(x, y, length, false);
    }
    ink('M-20 5C12 -21 -20 -67 14 -92Q11 -76 33 -70L42 -103L48 -96Q49 -66 61 -78L119 -103Q82 -73 41 -58Q14 -48 19 -7L32 3Z',
        wash(-99, 5, '#775532', '#9b7047', '#89643d'), timber, 1.8);
    ink('M-7 1Q3 -7 3 -44Q4 -79 8 -79M30 -63L54 -65M3 -4Q6 -58 21 -58', null, '#d6a565', 3);
    ink('M14 -6Q14 -45 37 -57M-11 5Q1 -6 -1 -32M28 -62L39 -64', null, timber, 1.6);
    for (const { x, y } of branches) {
        line(21, -77, x, y, '#755733', range(2, 4));
        oval(x, y + 6, 13, 12, pick(moss), '#61743380');
        stamp('leaf-lance', x + 3, y - 6, 15, 35, Math.PI + range(-0.6, 0.6));
    }
    for (const [i, p] of branches.entries()) {
        if (i % 3 === 0) continue;
        bough(p.x, p.y - 8, p.length * range(0.65, 1.04), true);
    }
    ctx.restore();
    stamp('fern', -6, 7, 56, 31);
    stamp('primrose', 20, 8, 43, 28);
    return { x: 58, y: -69 * height };
}

function marsh(b) {
    const { ctx, ink, oval, range, line, stamp, wash, pick } = b;
    const [shade, petal, tip] = pick([
        ['#864776', '#c2629b', '#ffb0cf'],
        ['#5e518a', '#9c76ce', '#e9b9f6'],
        ['#993f62', '#e06891', '#ffd5cd']
    ]);
    for (let i = -4; i <= 4; i++) {
        const x = i * 9;
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(i * 0.1 + range(-0.12, 0.12));
        const h = range(75, 111) - Math.abs(i) * 6;
        line(0, 0, 0, -h, '#536b39', 2);
        for (let j = 0; j < 6; j++) {
            const s = j % 2 ? 1 : -1;
            oval(5 * s, -h * 0.52 + j * 5, 3, 10, '#889e43', '#55743a', s * 0.64);
        }
        for (let j = 0; j < 13; j++) {
            const s = j % 2 ? 1 : -1;
            const size = 1.3 + j * 0.16;
            const x = s * range(0.45, 1.75) * size;
            const y = -h + j * 3;
            oval(x - s, y, size * 1.21, size * 1.5, petal, shade, -s * 0.74);
            oval(x + s * size, y + 1, size * 1.17, size * 0.81, petal, shade, -s * 0.2);
            oval(x, y, size * 0.6, size * 1.11, tip, null, s * 0.54);
            oval(x, y + 1, 0.91, 0.89, straw);
        }
        ctx.restore();
    }
    ink('M-58 -12Q-39 -8 -4 -16L10 -25L17 -22L9 -16L54 -20L48 1Q-2 -3 -58 8Z',
        wash(-21, 8, '#e2b273', '#a47847', '#775030'), timber, 1.7);
    ink('M-54 -4L-18 -6L14 -10M23 -6L47 -8M-1 -13L11 -18', null, '#ffcb78', 1.5);
    oval(-55, -2, 8, 11, '#dfb975', timber, 0.1);
    oval(-55, -2, 5, 8, '#c89654', timber);
    oval(-55, -2, 3, 4, '#efbc7c', timber);
    stamp('iris', 54, 0, 44, 39, 0.48);
    stamp('leaf-fern', -31, 2, 24, 36, -0.4);
    b.ripple(-11, 6, 75);
    return { x: 18, y: -19 };
}

const features = { spring, bridge, duckhouse, willow, marsh };

export function pondFeature(brush, habitat) {
    const { kind, anchor, side, bank, visitor } = habitat;
    const { ctx } = brush;
    const y = kind === 'bridge' ? -39 : bank(anchor, false);
    ctx.save();
    ctx.translate(anchor, y);
    ctx.scale(-side, 1);
    const perch = features[kind](brush, habitat.reflection?.light);
    if (visitor === 'kingfisher') kingfisher(brush, perch.x, perch.y);
    else if (kind === 'marsh') brush.stamp('snail', 24, -16, 23, 14);
    ctx.restore();
    if (visitor === 'terrapin') terrapin(brush, habitat);
}
