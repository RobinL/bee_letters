import { paintSeeds, seedFrames } from './seeds.js';
import { painting } from './painting.js';
import { elephantMoth, gardenTiger, marbledWhite, silverY, swallowtail } from './wingPatterns.js';

export const ATLAS = 'garden-wildlife';
const INK = '#453c33';
export const WINGS = [
    ['#89c8e1', '#c5e7f3'],
    ['#efaa51', '#ffe991'],
    ['#d59bc7', '#f9d4d2'],
    ['#e87d59', '#ffc086']
];

// A white tail, broad bands of gold and a little basket of pollen on the
// hind leg. Break up the silhouette with short tufts of coloured hairs.
function bumblebee({ frame, pen, spot, wash }) {
    frame('bumblebee');
    pen('M-6 6L-9 14L-15 16M2 6L1 14L-3 17M9 6L12 14L17 15', null, INK, 2);
    pen('M-22 4C-19 -8 -5 -11 3 -4C10 5 3 14 -9 14C-17 14 -23 9 -22 4Z',
        wash(-14, -3, 17, '#63554d', '#292531'));
    pen('M-16 -3Q-18 8 -12 14Q-24 11 -23 3Q-23 0 -16 -3Z',
        wash(-20, 2, 11, '#fffef0', '#c7bcac'));
    pen('M-9 -7Q-14 4 -7 14Q-2 14 1 11Q-5 2 -2 -7Z', '#ffc237');
    pen('M-20 1L-24 2M-21 5L-23 6M-17 11L-19 11', null, '#fff6db', 1.5);
    spot(4, 1, 11);
    spot(4, 1, 10, wash(0, -6, 18, '#716055', '#27222d'));
    pen('M3 -10Q8 -11 13 -6Q7 0 10 10L6 12Q-1 3 3 -10Z',
        wash(6, -5, 14, '#ffdf58', '#ed941d'));
    pen('M-9 -5L-11 -7M-8 12L-9 14M4 9L3 12M6 10L5 13M7 -8L6 -11', null, '#ffca3c', 1.6);
    spot(-9, 12.5, 3.9);
    spot(-9, 12.5, 2.9, '#e98d19');
    spot(-10, 12, 1, '#ffe861');
    pen('M12 -2Q10 -11 7 -13M16 -1Q19 -12 23 -9', null, INK, 1.4);
    spot(7, -13, 1.3);
    spot(23, -9, 1.3);
    spot(15, 4, 7.9, wash(13, 0, 11, '#5b5145', '#292632'));
    spot(17.5, 2, 3.5, '#fff9da');
    spot(18, 2.4, 2.3, '#28212e');
    spot(18.8, 1.2, 0.85, '#fffceb');
    pen('M14 7Q17 10 20 7', null, '#f8bf6e', 1);

    frame('bumblebee-wing');
    pen('M0 0C-9 4 -23 -1 -22 -8Q-20 -15 -5 -7Z', '#d6edf4cf', '#657578');
    pen('M0 0C-12 -3 -27 -20 -18 -24C-7 -29 2 -10 0 0Z',
        wash(-12, -19, 24, '#ffffffed', '#c6dfe5af'), '#65616b');
    pen('M-19 -7L-4 -2M-2 -3Q-9 -7 -17 -21M-11 -13L-11 -20M-6 -9L-3 -14', null, '#91abb6', 0.85);
    pen('M-16 -22Q-12 -23 -9 -20', null, '#fffffa', 1.7);
}

// A fly has just one pair of wings. Its narrow, striped abdomen and
// coppery compound eyes distinguish it from the furry bees at game scale.
function hoverfly({ frame, pen, spot, wash }) {
    frame('hoverfly');
    pen('M0 3L-5 9L-11 11M4 4L3 11L0 12M8 4L12 10L16 10', null, INK, 1.3);
    pen('M2 -3C-7 -6 -22 -5 -21 1C-20 7 -8 8 2 4Z',
        wash(-12, -2, 9, '#5a4650', '#2c2b35'));
    pen('M-16 -4Q-19 1 -16 5L-13 6Q-15 1 -12 -4ZM-9 -4Q-12 1 -9 6L-4 6Q-7 2 -4 -4Z',
        '#ffd947', '#ec9b20', 0.8);
    pen('M-18 0Q-12 2 -5 0', null, '#ffec88', 1);
    pen('M-3 -4Q1 -11 9 -5Q12 0 8 5Q4 9 -2 5Q-5 1 -3 -4',
        wash(1, -5, 11, '#8b9b7a', '#273033'));
    pen('M0 -4L5 -5M-2 -2L3 -2M0 4L2 5', null, '#ffe481', 1.4);
    pen('M15 -3L19 -7M13 -4L15 -9', null, INK, 1.25);
    spot(12, 0, 6.8);
    pen('M14 -4Q21 -1 16 6L11 5', '#ffe9a6');
    spot(12, -1, 5.6, wash(11, -4, 9, '#e5894e', '#6b312a'));
    spot(13, -3, 1.8, '#fff7d0');
    spot(10, -1, 0.8, '#ffda8e');

    frame('hoverfly-wing');
    pen('M0 0Q-13 -3 -26 -14C-31 -19 -24 -23 -18 -19Q-9 -15 0 0Z',
        '#e9ffffc4', '#5d6c64');
    pen('M-2 -2L-24 -17M-10 -8L-18 -10L-19 -14L-17 -17M-9 -7L-7 -10', null, '#739498', 0.9);
    pen('M-23 -19L-20 -18', null, '#fffdeb', 1.5);
}

// The hummingbird hawk-moth fans its black and white tail behind a
// tapered abdomen. The little orange hindwing flashes below the forewing.
function hawkmoth({ frame, pen, spot, wash }) {
    frame('hawkmoth');
    pen('M-15 3L-28 5L-27 2L-30 -1L-26 -3L-28 -6L-14 -4Z', '#332c32');
    pen('M-27 1L-19 0M-24 -3L-20 -2', null, '#a59a87', 1.3);
    pen('M9 6Q-9 8 -21 3L-21 -3Q-8 -9 8 -7Z', wash(-7, -6, 14, '#b29170', '#574642'));
    pen('M-20 -3L-16 -4L-17 0L-20 1ZM-14 0L-11 -1L-11 4L-15 3ZM-8 1L-4 0L-3 5L-7 5Z', '#fff6de');
    pen('M3 4L0 9L-5 9M8 4L11 9L17 8M14 0Q18 -9 24 -10M14 -2L18 -12', null, INK, 1.45);
    pen('M-4 -5C-2 -11 11 -11 15 -4L15 4Q9 10 0 6L-4 3L-2 1Z',
        wash(5, -5, 15, '#bc9e82', '#564338'));
    pen('M-3 -3L5 -7M-3 1L4 5M5 7L10 6', null, '#e8c8a0', 1.4);
    spot(15.5, 0.4, 6, '#5f5149');
    spot(16, -1, 4.3, '#f3dcc2');
    spot(16.3, -1, 3.4, '#25212a');
    spot(17.2, -2.4, 1.4, '#fffde7');

    frame('hawkmoth-wing');
    pen('M0 0C-10 6 -22 5 -25 -6L-10 -16Z', wash(-12, -5, 14, '#ffc03c', '#d95a27'));
    pen('M-23 -6Q-19 2 -10 2M-6 -4L-14 -1', null, '#a24423', 1.5);
    pen('M0 0Q-16 -3 -26 -20L-29 -26Q-7 -22 0 0Z',
        wash(-13, -14, 17, '#c6a581', '#775c50'));
    pen('M-24 -17Q-16 -17 -12 -10M-17 -9Q-11 -9 -8 -5M-17 -22L-13 -17', null, '#5a4341', 1.8);
    pen('M-25 -23L-20 -21M-14 -14L-7 -11M-9 -6L-6 -4', null, '#ecd7ac', 1.2);
}

function peacock({ frame, pen, spot, wash }) {
    frame('peacock');
    pen('M0 -6Q-1 -16 -7 -23M0 -6Q1 -16 7 -23', null, INK, 1.2);
    for (const side of [-1, 1]) {
        spot(side * 7, -23, 1.45);
        spot(side * 2, -6, 2);
    }
    pen('M0 -6C-6 -3 -2 14 0 16C2 14 6 -3 0 -6Z', '#41313c');
    pen('M0 -3L0 2M-1 6H1M-1 9H1', null, '#b89060', 1.3);

    frame('peacock-wing');
    pen('M1 1Q21 -3 23 7L25 12L22 15L22 18L18 18L16 22L12 21C6 24 0 13 1 1Z',
        wash(11, 5, 18, '#c85634', '#422c37'));
    pen('M4 4Q13 8 16 18M5 7L9 19M4 4L19 8', null, '#ec9053', 0.8);
    pen('M1 3C3 -12 17 -25 29 -22L27 -17L29 -14L26 -10L26 -6L21 -4Q18 5 1 3Z',
        wash(9, -5, 21, '#ed6231', '#8b2531'));
    pen('M2 0L19 -11M2 2L18 -2M7 -10L16 -13', null, '#86292e', 1);
    pen('M7 -12Q18 -25 29 -22L27 -17L29 -14L26 -10L26 -6L21 -4L23 -14L13 -14Z', '#482e36');
    pen('M10 -14L14 -11M14 -17L17 -13M6 -8L10 -8', null, '#f6b743', 1.8);
    for (const [x, y, r] of [[15, 13, 6.3], [21, -13, 6.8]]) {
        spot(x, y, r + 0.8);
        spot(x, y, r, y < 0 ? '#ffd863' : '#d48e56');
        spot(x, y + 0.7, r - 0.9, '#2d2539');
        spot(x, y + 1.3, r - 2.1, '#579fd8');
        spot(x, y - 0.5, r - 3, '#302345');
        spot(x + 1, y - 1.5, 1.45, '#fffbd8');
    }
    pen('M10 19L12 19M21 6L22 8M19 0L20 -1M25 -20L26 -20', null, '#f7dcaa', 1.4);
}

// Paint the parts once at double resolution. Each wing pivots around the
// centre of its frame, so a flutter only needs to move two small images.
export function paintAtlas(textures, species) {
    const size = 128;
    const painters = { bumblebee, hoverfly, hawkmoth, peacock, elephantMoth, gardenTiger, marbledWhite, silverY, swallowtail };
    const insects = species.map(kind => painters[kind]).filter(Boolean);
    const columns = Math.ceil((7 + WINGS.length + seedFrames + 2 * insects.length) / 2);
    const atlas = painting(textures, ATLAS, size * columns, size * 2);
    const ctx = atlas.context;
    let slot = 0;
    function frame(name) {
        const x = size * (slot % columns), y = size * Math.floor(slot / columns);
        slot++;
        atlas.texture.add(name, 0, x, y, size, size);
        ctx.setTransform(2, 0, 0, 2, x + size / 2, y + size / 2);
        ctx.lineCap = ctx.lineJoin = 'round';
    }
    function pen(path, fill, stroke = INK, width = 1.1) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(shape);
    }
    function spot(x, y, radius, colour = INK) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }
    function wash(x, y, r, light, dark) {
        const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
        gradient.addColorStop(0, light);
        gradient.addColorStop(1, dark);
        return gradient;
    }

    frame('bee');
    pen('M-19 4l-5 -1 6 4 M-7 12q-2 4 -6 3 M0 11q0 4 -3 5 M6 11q2 4 5 3', INK);
    pen('M-19 6C-21 -6 3 -11 10 1S-12 21 -19 6', '#f6c645');
    pen('M-14 -1Q-17 7 -10 13L-5 13Q-12 4 -8 -4 M-2 -5Q-5 4 1 12L6 10Q1 4 4 -4', INK);
    pen('M12 -3Q10 -13 6 -12 M15 -4Q17 -14 20 -11', null);
    spot(6, -12, 1.45);
    spot(20, -11, 1.45);
    spot(13, 3, 8.6);
    spot(15.5, 1.5, 2.8, '#fffbe5');
    spot(16.3, 2, 1.55);
    spot(13, 5.5, 1.6, '#d88969');
    pen('M-17 2l1 -1 M-7 -1l2 -1', null, '#ffedaf', 1.6);

    frame('bee-wing');
    pen('M0 0C-8 -1 -23 -14 -14 -19C-5 -24 1 -6 0 0', '#f8fcf4df', '#736c59');
    pen('M-2 -3Q-4 -8 -11 -14M-6 -9l-1 -5', null, '#a3bdba', 0.8);

    frame('ladybird');
    pen('M-7 -6l-5 -2 -1 -3M-9 0l-6 1M-8 5l-4 3 1 3M-3 -10l-3 -5', null, INK, 1.6);
    pen('M7 -6l5 -2 1 -3M9 0l6 1M8 5l4 3 -1 3M3 -10l3 -5', null, INK, 1.6);
    spot(0, -8, 5.6);
    spot(-3, -10, 1.5, '#fff5cc');
    spot(3, -10, 1.5, '#fff5cc');
    pen('M0 -8C-13 -10 -14 12 0 12C14 12 13 -10 0 -8', '#e4492b');
    pen('M0 -8L0 12', null, '#722e28');
    spot(0, -6, 2.4);
    for (const side of [-1, 1]) {
        spot(5 * side, -3, 1.9);
        spot(7 * side, 3, 1.8);
        spot(3 * side, 7, 2);
    }
    pen('M-7 0Q-7 -4 -4 -6', null, '#ffe0aa', 1.5);

    frame('dragonfly');
    pen('M-2 4Q-3 17 0 28Q3 17 2 4', '#469baa');
    for (let i = 9; i < 26; i += 4) pen(`M-1.6 ${i}h3.2`, null, '#274656', 1.4);
    pen('M0 -7C-6 -7 -5 6 0 8C5 6 6 -7 0 -7', '#258a89');
    pen('M-2 0L-1 -4M-1 4L-1 6', null, '#bee695', 1.5);
    for (const side of [-1, 1]) {
        spot(side * 2.8, -8, 3.9);
        spot(side * 2.8, -8, 3, '#579e89');
        spot(side * 2.8 - 1, -9, 1.3, '#fefaca');
    }
    frame('dragonfly-wing');
    pen('M0 2C9 1 24 -17 29 -10Q32 -3 0 2M0 3Q26 -1 27 7Q26 14 0 3', '#f3ffffac', '#567879');
    pen('M5 1L28 -9M7 4L25 7M19 -5L22 -3M16 5L20 3', null, '#78a8a8', 0.8);
    pen('M24 -11L27 -11M22 3L24 4', null, '#a9643b', 1.6);

    frame('butterfly');
    pen('M0 -5Q-3 -17 -9 -19M0 -5Q4 -18 9 -19', null);
    spot(-9, -19, 1.4);
    spot(9, -19, 1.4);
    spot(0, -6, 3.1);
    pen('M0 -5C-5 -4 -2 12 0 14C2 12 5 -4 0 -5', INK);
    pen('M-1 -3L-0.6 2', null, '#948565', 0.9);

    WINGS.forEach(([edge, base], i) => {
        frame('wing' + i);
        const wash = ctx.createRadialGradient(3, 0, 0, 3, 0, 27);
        wash.addColorStop(0, base);
        wash.addColorStop(0.79, edge);
        wash.addColorStop(1, '#796251');
        pen('M1 1Q17 -5 19 6Q21 10 17 13Q16 18 11 17Q4 19 1 5Z', wash);
        pen('M1 3C2 -10 19 -21 25 -17Q29 -14 25 -8Q26 -5 22 -3Q21 5 1 3Z', wash);
        pen('M2 2Q10 -5 24 -15M10 -5L21 -7M2 2Q8 6 14 14', null, '#50433280', 0.75);
        spot(20, -12, 2.6);
        spot(20.5, -12.5, 1.1, '#ffefc5');
        spot(18, -3, 1.5);
        spot(14, -1, 1.1);
        spot(10, 12, 1.8);
        spot(14, 9, 1.3);
        spot(12, -9, 1.4, '#ffffffae');
    });
    frame('tongue');
    pen('M-0.9 0C-0.6 8 4 14 0 24C5 14 1.4 8 0.9 0Z', INK, INK, 0.85);
    for (const paint of insects) paint({ frame, pen, spot, wash });
    paintSeeds(frame, pen, spot);
    // Fine, broken flecks of light and shade on the painted areas only.
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 1; i <= 280 * slot; i++) {
        spot((i * 163.61) % atlas.width, (i * 57.97) % atlas.height, i % 3 + 0.5,
            i % 2 ? '#fffbd41a' : '#47332c11');
    }
    atlas.refresh();
}
