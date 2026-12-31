// Draw each animal as three registered layers. The near and far fins can
// turn around their own joints without uploading any more pixels to the GPU.
function brushes(ctx) {
    function path(d, fill, stroke, width = 1.5) {
        const shape = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (stroke) {
            ctx.lineWidth = width;
            ctx.strokeStyle = stroke;
            ctx.stroke(shape);
        }
    }
    function wash(y0, y1, ...colours) {
        const g = ctx.createLinearGradient(0, y0, 0, y1);
        colours.forEach((colour, i) => g.addColorStop(i / (colours.length - 1), colour));
        return g;
    }
    function dot(x, y, r, colour, ry = r) {
        ctx.beginPath();
        ctx.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = colour;
        ctx.fill();
    }
    function eye(x, y, r, iris = '#e9a857') {
        dot(x, y, r, '#14253b');
        dot(x, y, r * 0.88, iris);
        dot(x + 0.08 * r, y - 0.07 * r, r * 0.75, '#10193a');
        dot(x + 0.32 * r, y - 0.42 * r, 0.29 * r, 'white');
        dot(x - 0.32 * r, y + 0.34 * r, 0.13 * r, '#90e4f1');
    }
    return { path, wash, dot, eye };
}

// Gills, weight, fin shape and markings change together. Small, fork-tailed
// plankton feeders shoal in open water. The deep-bodied fish live by coral.
const fish = {
    clown:     ['#ffb537', '#ff631f', '#ffd058', '#2c2433'],
    butterfly: ['#ffbd12', '#ffe33a', '#fffbce', '#5e472c'],
    tang:      ['#208ee9', '#1750b3', '#5fc4fb', '#101d49'],
    chromis:   ['#248fc4', '#1fe5d7', '#fff7bb', '#0c547f'],
    anthias:   ['#e0439e', '#ff7745', '#ffe277', '#a22864']
};

function reefFish({ layer, path, wash, dot, eye }, species) {
    const [top, mid, belly, ink] = fish[species];
    const shoal = species === 'anthias' || species === 'chromis';
    const round = species === 'butterfly';
    const tang = species === 'tang';
    const fork = shoal || tang;
    const fin = tang ? '#ffce21' : mid;
    const sun = '#fff9c5';
    const shade = wash(-19, 19, top, fin, belly);

    layer('back', -28, 0);
    path(fork ? 'M-24 0Q-38 -4 -55 -19Q-51 -6 -43 0Q-51 6 -55 19Q-38 5 -24 4Z'
        : 'M-25 -3C-37 -4 -48 -27 -53 -10Q-58 0 -53 10C-47 26 -37 6 -25 5Z',
        tang ? fin : shade, ink, 2.4);
    path('M-32 0L-46 -8M-32 1L-41 0M-32 2L-46 9', null, sun + '85', 1.2);

    layer('body');
    const depth = round ? 34 : shoal ? 16 : 24;
    // Two lobes on the dorsal fin and a smaller anal fin below the tail.
    path(round ? 'M-26 -5Q-24 -26 -32 -32Q-3 -47 24 -25L19 -9Z'
        : shoal ? 'M-24 -5Q-24 -14 -32 -16Q-12 -15 0 -26L15 -9Z'
            : 'M-27 -4Q-35 -22 -16 -22C-6 -23 6 -39 20 -20L16 -7Z', shade, ink, 2.8);
    path(round ? 'M-26 6Q-24 22 -30 32Q1 43 23 22L15 8Z'
        : shoal ? 'M-25 6Q-19 18 -23 21Q-7 18 8 10Z'
            : 'M-25 5Q-31 21 -17 25Q-5 24 11 14Z', shade, ink, 2);
    const body = `M-33 -5C-14 -8 -10 ${-1.33 * depth} 18 ${-depth * 0.86}
        Q32 ${-0.72 * depth} 42 -5Q50 -1 44 2Q37 ${0.84 * depth} 14 ${depth}
        C-7 ${1.15 * depth} -15 6 -33 6Z`;
    path(body, wash(-depth, depth, top, mid, mid, belly), ink);
    if (species === 'clown') {
        for (const stripe of [
            'M-31 -5Q-27 1 -31 6L-25 7Q-21 0 -25 -6Z',
            'M-10 -20Q-4 -6 -14 3Q-6 9 -8 20L3 24Q4 8 0 4Q7 -10 2 -24Z',
            'M18 -20Q9 -6 19 23L28 18Q17 6 27 -16Z'
        ]) path(stripe, wash(-21, 22, '#fffdf7', '#f5fffe', '#d3e2e4'), ink, 2.3);
    } else if (round) {
        path('M25 -25Q15 -4 26 26L35 18Q29 3 33 -16Z', '#242446', '#fffcba');
        dot(-15, -19, 9, '#fff8cf');
        dot(-15, -19, 7, ink);
        dot(-15, -19, 5, '#272038');
        for (let i = 0; i < 4; i++) {
            const x = -18 + i * 8;
            path(`M${x} -8l13 16 -9 11`, null, '#fffdb0', 2.5);
        }
    } else if (tang) {
        path('M-34 -5Q-11 -12 0 -22Q21 -24 32 -10Q-9 -20 11 2L-28 8Z', ink);
        dot(-7, -8, 11, top, 5);
        path('M-35 -6L-15 1L-35 6Z', fin);
    } else {
        path('M-29 0Q17 -12 36 -3Q10 -5 -29 0Z', sun);
        for (let i = 0; i < 6; i++) dot(-19 + 6 * i, i % 2 ? 1 : 4, 1.1, '#fffed5ad');
    }

    path('M18 -5Q15 5 21 11M39 2Q41 5 45 2', null, ink, 1.4);
    eye(round ? 28 : 31, -4, shoal ? 4.5 : 6.3, sun);
    path(`M-2 ${-depth + 3}q9 -3 18 1`, null, '#ffffff91', 2.2);
    layer('front', 12, 3);
    path('M14 3C6 0 -6 -1 -8 5Q-10 13 -4 15Q5 16 14 6', fin, ink);
    path('M10 5L-4 5M9 7L-4 11', null, '#fff6ae9c', 1.2);
}

function turtle({ layer, path, wash, dot, eye }) {
    const ink = '#13554d';
    const shade = '#177771';
    const skin = wash(-50, 38, '#a2d754', '#52bc85', '#37ada1', '#ffedaa');

    layer('back', 69, 8);
    path('M50 -8C70 -44 113 -79 157 -91Q175 -96 166 -79Q142 -27 95 16L68 20Z',
        wash(-90, 12, '#5fcdaf', '#107676', '#174863'), ink, 2.2);
    path('M110 -57Q153 -91 162 -86', null, '#c1f6b0', 3);
    for (let i = 0; i < 5; i++) dot(151 - i * 8, -70 + i * 10, 4 - i / 3, '#1c7a70');

    layer('body');
    path('M-99 7Q-151 0 -171 28C-178 39 -137 36 -107 30Q-76 18 -99 7Z',
        wash(3, 38, '#169379', '#5ccf9c'), ink, 2);
    path('M-93 13C-128 25 -155 62 -152 69Q-144 84 -74 40L-64 21Z', skin, ink, 2);
    for (let i = 0; i < 5; i++) dot(-143 + i * 9, 64 - i * 6, 3 + i / 2, shade);

    // The cream plastron meets the lower edge of the beak.
    path('M-123 17C-104 50 -12 74 72 41L126 13L82 -16L-89 -6Z',
        wash(12, 58, '#a57836', '#ffd173', '#fffac5'), ink, 2.5);
    path('M-58 31l10 17 M-14 35l5 17 M31 34l-6 16', null, '#bb8739', 2.2);
    path('M53 -14Q81 -8 106 -39C133 -65 177 -46 178 -16Q180 4 158 15Q135 27 113 19Q73 52 51 36Z',
        skin, ink, 2.2);
    path('M98 22Q123 9 141 12Q166 13 177 -10Q173 15 150 17Q133 22 113 18Z', '#fff8cb');
    path('M145 2Q155 11 177 -5M174 -13l-3 -2', null, ink, 2.5);
    path('M106 -31Q130 -55 155 -42', null, '#e4ffac', 3);
    eye(142, -20, 14);
    for (const [x,y,r] of [[119,-28,5],[114,-16,3],[103,-15,5],[100,-3,3],[115,-5,6],[123,4,3],[92,1,3]]) {
        dot(x, y, r, '#268967', r * 0.8);
    }
    dot(148, -2, 6, '#f7a15ca0', 2);

    // Convex carapace with a line of little marginal scutes and domed plates.
    path('M-138 14C-106 -78 -2 -116 67 -42Q83 -24 93 2Q82 17 38 27Q-55 52 -138 14Z',
        wash(-78, 30, '#9ad584', '#478946', '#325c38', '#453b2c'), '#274537', 3);
    path('M-134 11Q-28 48 90 -1L92 8Q-19 62 -138 15Z',
        wash(2, 39, '#b98936', '#ffda77', '#9f542b'), '#795428', 2);
    for (let i = -5; i <= 5; i++) {
        const x = -22 + 18 * i;
        const y = 27 - (x + 42) ** 2 * 0.0018;
        path('M' + x + ' ' + y + 'l' + i + ' 8', null, '#754629', 2);
    }
    const plates = [
        'M-123 12Q-115 -14 -93 -30L-73 -13L-80 20Q-100 20 -123 12Z',
        'M-69 -13L-37 -34L-5 -17L-10 20Q-45 30 -74 21Z',
        'M-1 -17L26 -40L56 -25L55 5Q29 18 -5 20Z',
        'M59 -26L65 -38Q77 -24 85 -4L60 5Z',
        'M-89 -33Q-74 -54 -47 -62L-39 -39L-70 -18Z',
        'M-42 -65Q-15 -75 14 -64L25 -45L-2 -22L-34 -38Z',
        'M22 -62Q47 -56 61 -42L55 -31L31 -45Z'
    ];
    plates.forEach((plate, i) => path(plate, i < 4
        ? wash(-33, 22, '#9bc855', '#678927', '#996332')
        : wash(-70, -22, '#b7e875', '#71ac45', '#7c9635'), '#f2d477', 2.4));
    path('M-104 -17Q-58 -80 10 -69M-58 -14l20 -12 16 9M4 -15l21 -18 16 7', null, '#fff9b59e', 4);

    layer('front', 59, 22);
    path('M45 16C16 34 12 87 -60 124Q-75 134 -52 135C-9 135 74 103 81 43Q82 11 45 16Z',
        wash(14, 136, '#65c369', '#40c99e', '#199793', '#136674'), ink, 2.6);
    path('M75 56Q59 113 -42 131M45 23Q28 36 21 60', null, '#d6f798', 3.2);
    for (let i = 0; i < 8; i++) {
        dot(61 - 6 * i - 0.95 * i * i, 38 + 16 * i - 0.66 * i * i, 7.7 - i * 0.44, shade);
        dot(44 - 5 * i - 0.84 * i * i, 40 + 15 * i - 0.7 * i * i, 4.6 - i * 0.25, '#19766fb5');
    }
}

function paintStill(ctx, draw) {
    ctx.save();
    ctx.lineCap = ctx.lineJoin = 'round';
    draw({ ...brushes(ctx), layer() {} });
    ctx.restore();
}

export function paintClownfish(ctx) {
    paintStill(ctx, pen => reefFish(pen, 'clown'));
}

export function paintTurtle(ctx) {
    paintStill(ctx, turtle);
}

function whaleShark({ layer, path, wash, dot, eye }) {
    const ink = '#13365d';
    const spot = '#cff6e9';
    const back = wash(-65, 56, '#409acf', '#345d9b', '#254b78');
    layer('back', -114, 0);
    path('M-101 -4C-153 -10 -151 -77 -210 -109Q-168 -50 -153 2Q-161 39 -195 68Q-161 71 -134 34L-107 5Z',
        back, ink, 2.4);
    path('M-197 -97Q-152 -43 -155 -21M-190 68Q-168 61 -149 37', null, '#94e5ea', 3);
    for (let i = 0; i < 7; i++) dot(-145 - i * 5, -17 - i * 8, 2.5 - 0.19 * i, spot);

    layer('body');
    path('M-62 -25Q-22 -44 -52 -87Q-14 -91 22 -42M-105 -9L-99 -32Q-84 -29 -80 -11',
        back, ink, 2.4);
    path('M-99 6L-98 31Q-81 25 -75 12M-41 21Q-38 48 -50 59Q-14 61 0 33', back, ink, 2.4);
    path('M-125 -9C-72 -7 23 -79 150 -48Q208 -35 207 -5Q209 49 103 57C1 66 -71 7 -124 10Z',
        wash(-56, 56, '#55c7dd', '#237da3', '#265694', '#437fa3', '#e6fff5'), ink, 2.7);
    path('M-116 8Q-56 9 12 31Q108 50 151 26Q197 27 205 -4C199 72 73 66 9 44Q-73 8 -116 8Z',
        wash(16, 54, '#8ab4bd', '#e8fff5', '#aeecf1'));
    path('M-23 -34Q75 -66 150 -43M-46 -26l13 -4', null, '#aeefec', 4);

    // Columns of spots follow the thickening trunk. The gill slits sit in
    // the interruption between the trunk markings and the smaller head spots.
    for (let i = 0; i < 17; i++) {
        const x = 65 - i * 11;
        const r = 1 - i / 21;
        if (i % 2) path('M' + x + ' ' + (-46 * r) + 'q-6 26 0 ' + (72 * r), null, '#97dce54d', 3.5);
        for (let j = -3; j <= 2; j++) {
            const y = j * 13 * r + Math.sin(i * 2 + j) * 2;
            dot(x + Math.sin(j) * 2, y, 1.3 + r * 1.7, spot, 1.1 + r * 1.2);
        }
    }
    for (let i = 0; i < 5; i++) {
        path('M' + (81 + i * 8) + ' -8q-4 12 2 ' + (20 + i * 3), null, ink, 3);
    }
    for (let i = 0; i < 9; i++) {
        dot(82 + i * 10, -39 + i * i * 0.18, 2.7, spot);
        dot(77 + 10 * i, -28 + i * i * 0.17, 2.1, spot);
    }
    eye(155, -4, 10, '#b3f8fb');
    dot(190, -12, 2.4, ink);
    path('M175 11Q186 21 205 4', null, ink, 3.6);
    path('M181 20Q191 25 200 15', null, 'white', 2.1);

    layer('front', 68, 27);
    path('M46 18C26 46 14 77 -53 114Q35 119 85 48Q98 23 82 18',
        wash(17, 112, '#2a6396', '#234574', '#287498'), ink, 2.1);
    path('M79 52Q36 109 -36 113', null, '#c5f8ed', 3.7);
    for (let i = 0; i < 7; i++) {
        dot(60 - 9 * i - 0.75 * i * i, 38 + 13 * i - 0.55 * i * i, 3.1 - i * 0.14, spot);
        dot(67 - 7 * i - 0.9 * i * i, 46 + 14 * i - i * i, 2, spot);
    }
}

function manta({ layer, path, wash, dot, eye }) {
    const ink = '#182959';
    const tips = '#cffefa';
    layer('back', 20, -15);
    path('M-58 -3C-97 -53 -62 -91 -127 -138C-48 -125 84 -85 95 -7Z',
        wash(-132, -8, '#1a325c', '#2e578e', '#1c2549'), ink, 3);
    path('M-114 -134Q17 -89 44 -36Q-46 -92 -53 -82Q-65 -111 -114 -134Z', '#96edee');
    for (let i = 0; i < 7; i++) dot(-51 + i * 13, -71 + i * 7, 3 - i * 0.19, '#58bed4');

    layer('body');
    path('M-56 1C-132 13 -135 -36 -216 -24', null, ink, 3.5);
    path('M-70 -8L-84 -34Q-64 -34 -48 -15Z', '#3b559a', ink, 2);
    // Rolled cephalic fins on either side of the mouth.
    path('M78 -32Q119 -35 150 -54Q170 -56 144 -36L118 -6L86 -6Z',
        wash(-56, -10, '#4bb6db', '#214475'), ink, 2);
    path('M-88 13Q-68 -27 45 -44C91 -52 117 -36 130 -9Q136 29 85 47C4 50 -22 -5 -88 13Z',
        wash(-44, 46, '#4ba6d7', '#2f62a3', '#293e80', '#1a254c'), ink, 2.6);
    path('M-37 -8Q33 -48 94 -33Q50 -31 20 -13Q-16 -19 -37 -8Z', '#85e0ef');
    path('M35 30Q111 41 128 -14Q147 8 108 40Q67 65 35 30Z',
        wash(0, 47, '#75b1d0', '#e4ffff'), ink, 2);
    eye(106, -17, 9, '#94f6ff');
    path('M108 19Q126 17 135 -7', null, ink, 3);
    path('M94 21Q109 15 121 21Q143 26 162 1Q165 -7 155 -5Q157 14 118 4Q93 -1 94 21Z',
        wash(-5, 24, '#95ecff', '#284479'), ink, 2);
    for (let i = 0; i < 4; i++) path('M' + (69 + i * 7) + ' 35q-1 4 2 6', null, '#5384a2', 1.4);

    layer('front', 12, 13);
    path('M-56 3C-88 21 -78 83 -153 129Q36 119 80 16C63 2 -15 -9 -56 3Z',
        wash(0, 130, '#293f80', '#2a4b91', '#203063', '#121d47'), ink, 2.5);
    path('M-149 130Q36 120 79 16Q34 74 -34 80Q-54 109 -149 130Z', tips);
    path('M-65 2Q-5 -20 52 2L72 21Q8 6 -57 12Z', '#2b4c8b');
    for (let i = 0; i < 8; i++) {
        dot(-34 + i * 10, 67 - i * i * 0.72, 3, '#6bb4d8');
        dot(-44 + i * 10, 54 - i * i * 0.65, 1.8, '#5b99c4');
    }
}

const guests = { turtle, whaleShark, manta };

export function paintSwimmer(textures, species) {
    const key = 'reef-swimmer-' + species;
    const large = guests[species];
    const width = large ? 448 : 124;
    const height = large ? 288 : 96;
    const atlas = textures.createCanvas(key, width * 2, height * 6);
    const ctx = atlas.context;
    const frames = [];
    function layer(name, x = 0, y = 0) {
        const top = frames.length * height * 2;
        atlas.add(name, 0, 0, top, width * 2, height * 2);
        ctx.setTransform(2, 0, 0, 2, width, top + height);
        ctx.lineCap = ctx.lineJoin = 'round';
        frames.push({ name, x, y });
    }
    (large || reefFish)({ ...brushes(ctx), layer }, species);
    atlas.refresh();
    return { key, frames, width, height };
}
