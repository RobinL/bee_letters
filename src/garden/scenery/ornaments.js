import { brushes } from './brush.js';
import { gardenRandom } from '../planting.js';
import { flowerGroup } from '../botany.js';

// Draw at the foot of the object, looking towards the lawn. Highlights,
// knots in timber and the grain in stone are baked into the small painting.
const ink = '#604737';
const brass = '#e5b354';

function outlined(b, shape, colour, stroke = ink, width = 1.55) {
    const path = new Path2D(shape);
    const { ctx } = b;
    if (colour) {
        ctx.fillStyle = colour;
        ctx.fill(path);
    }
    ctx.lineWidth = width;
    ctx.strokeStyle = stroke;
    ctx.stroke(path);
}

function barrow(b) {
    const { pick, range, wash, oval, box, trace, line } = b;
    const [rim, side, shade] = pick([
        ['#f59866', '#bf5034', '#803d30'],
        ['#7cbab4', '#498584', '#375a55'],
        ['#e7b657', '#c67b36', '#744727']
    ]);
    // Ash handles tucked under the angled tray.
    line([-36, -33, -44, -2, -23, -30, -36, -33], ink, 5);
    line([-36, -33, -44, -2, -23, -30, -36, -33], '#bf8550', 2.4);
    line([-78, -44, 11, -29, 44, -16], ink, 7);
    line([-78, -45, 11, -30, 44, -17], '#d29255', 3.6);
    line([-79, -45, -65, -42], '#99633a', 6);
    trace([-53, -61, 46, -61, 22, -29, -40, -33], wash(-60, -26, rim, side, shade), ink, 1.9);
    trace([22, -30, 29, -60, 46, -61], shade + 'ad', ink, 1.1);
    for (let i = 0; i < 14; i++) {
        const x = range(-41, 5),
            y = range(-55, -36);
        line([x, y, x + range(5, 19), y + range(-1, 1.4)], pick(['#fff3be45', '#703e383b']), range(0.5, 1.2));
    }
    for (const y of [-50, -42]) {
        line([y === -50 ? -48 : -45, y, 26, y + 1], shade, 1);
        line([y === -50 ? -48 : -45, y + 1, 26, y + 2], rim, 1);
    }
    for (const x of [-37, 17]) {
        trace([x, -55, x + 5, -56, x + 6, -32, x + 1, -33], shade, ink, 1);
        for (const y of [-52, -43, -36]) oval(x + 3, y, 1.4, 1.4, '#ecc68a');
    }
    box(-54, -62, 102, 5, ink);
    box(-53, -62, 100, 3, rim);
    oval(-3, -62, 49, 4, ink);
    // Eight spokes and a sunlit hub.
    const x = 38,
        y = -17;
    oval(x, y, 19, 18, '#50453c');
    oval(x, y, 16, 15, brass);
    oval(x, y, 13, 12, '#765136');
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        line([x, y, x + Math.cos(a) * 13, y + Math.sin(a) * 13], '#f2c474', 2.3);
    }
    oval(x, y, 5.8, 5.8, ink);
    oval(x, y, 4, 4, '#ce9360');
    oval(x - 1, y - 1, 2.1, 2.1, '#fee4a6');
}

function wateringCan(b) {
    const { pick, wash, oval, trace, line, box } = b;
    const [light, colour, shade] = pick([
        ['#d8f5d6', '#699b89', '#345c51'],
        ['#a7e2e1', '#5295a0', '#34556a'],
        ['#ffd491', '#d97342', '#914729']
    ]);
    const handle = 'M-32 -12 C-74 -6 -80 -73 -39 -48 M-35 -56 C-53 -112 26 -122 24 -56';
    outlined(b, handle, null, ink, 8);
    outlined(b, handle, null, colour, 5);
    outlined(b, 'M-32 -84 Q-19 -107 7 -94', null, light, 2.7);
    trace([18, -10, 26, -29, 61, -64, 66, -60, 27, -7], wash(-64, 0, light, colour, shade), ink);
    line([30, -21, 60, -58], light, 2.8);
    trace([58, -63, 56, -76, 77, -58, 65, -58], brass, ink);
    oval(66, -68, 15, 4, ink, 0.79);
    oval(67, -69, 14, 3.2, '#f9d88a', 0.79);
    for (let i = -3; i <= 3; i++) oval(67 + i * 2.7, -69 + i * 2.7, 0.93, 0.9, ink);
    const glaze = b.ctx.createLinearGradient(-45, 0, 31, 0);
    for (const [i, c] of [shade, colour, light, colour, colour, shade].entries()) glaze.addColorStop(i / 5, c);
    outlined(b, 'M-44 -56 Q-7 -65 28 -56 L27 -8 Q25 3 -43 -5Z', glaze);
    oval(-8, -56, 37, 7, ink);
    oval(-8, -56, 35, 5.5, light);
    oval(-8, -56, 31, 3.8, shade);
    for (const y of [-49, -14, -8]) {
        outlined(b, 'M-43 ' + y + ' q31 7 70 0', null, shade, 2);
        outlined(b, 'M-43 ' + (y - 1.5) + ' q31 7 70 0', null, light, 1.35);
    }
    box(-37, -42, 3, 21, '#fffcdf55');
    // A painted daisy on the enamel.
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        oval(6.5 * Math.cos(a), -28 + 6.5 * Math.sin(a), 5, 2.6, '#fff4d5', a);
    }
    oval(0, -28, 4, 4, brass);
}

function birdbath(b) {
    const { range, pick, wash, oval, line } = b;
    const stone = pick(['#c8b18e', '#bfaa9b', '#a8a996']);
    const shade = '#857465';
    const light = '#fbeac9';
    const pillar = b.ctx.createLinearGradient(-19, 0, 19, 0);
    for (const [i, c] of [stone, light, stone, shade].entries()) pillar.addColorStop(i / 3, c);
    outlined(b, 'M-30 -11 Q-32 -2 -28 -1 Q0 5 28 -1 Q32 -2 30 -11Z', wash(-12, 4, stone, shade));
    oval(0, -11, 30, 6, light);
    outlined(b, 'M-14 -77 C-7 -49 -9 -23 -20 -12 Q-11 -6 20 -12 C9 -23 7 -49 14 -77Z', pillar);
    for (const y of [-72, -63, -22, -16]) {
        const w = y < -30 ? 15 : 19;
        oval(0, y, w, 4, shade);
        oval(0, y - 2, w, 3.5, stone);
        oval(-6, y - 3, 7, 1.6, light);
    }
    outlined(b, 'M-52 -89 Q-47 -69 0 -69 Q47 -69 52 -89Z', wash(-89, -69, light, stone, shade));
    for (let i = -5; i <= 5; i++) {
        const y = -78 - 0.19 * i * i;
        oval(i * 8.1, y, 3.8, 3.2, shade);
        oval(i * 8.1 - 0.8, y - 1, 3.1, 2.9, light);
    }
    oval(0, -89, 54, 11, ink);
    oval(0, -89, 53, 10, light);
    oval(0, -89, 47, 7.6, shade);
    oval(0, -88, 46, 6, wash(-93, -82, '#5d948e', '#bfe7dd'));
    for (let i = 0; i < 13; i++) {
        const x = range(-32, 26),
            y = range(-91, -85);
        line([x, y, x + range(2, 11), y - 0.5], '#fffacdba', range(0.6, 1.6));
    }
}

function rockery(b) {
    const { range, pick, wash, trace, oval, line } = b;
    for (const [x, y, w, h] of [
        [-18, -14, 36, 54],
        [20, -8, 44, 41],
        [-39, -2, 34, 23],
        [13, 0, 24, 17],
        [49, 0, 19, 15]
    ]) {
        const a = x - w * 0.95,
            c = x + w * 0.91,
            top = y - h;
        const tint = pick(['#aea18b', '#9b9a97', '#9a8773']),
            shadow = '#686351';
        trace(
            [
                a,
                y - 5,
                a + 3,
                y - h * 0.58,
                x - w * 0.39,
                top + 2,
                x + w * 0.28,
                top,
                c - 3,
                y - h * 0.51,
                c,
                y - 3,
                x,
                y + 1
            ],
            wash(top, y, '#e7d6b2', tint, shadow),
            ink,
            1.3
        );
        trace(
            [
                a + 3,
                y - h * 0.58,
                x - w * 0.39,
                top + 2,
                x + w * 0.28,
                top,
                c - 3,
                y - h * 0.51,
                x + w * 0.17,
                top + h * 0.34
            ],
            '#eee8ce7a'
        );
        trace(
            [x + w * 0.28, top, c - 3, y - h * 0.51, c, y - 4, x + w * 0.3, y - 6, x + w * 0.17, top + h * 0.34],
            shadow + '70'
        );
        line([a + 4, y - h * 0.52, x, y - h * 0.61, x - w * 0.24, y - h * 0.42], shadow + 'af');
        for (let i = 0; i < 34; i++) {
            const px = x + range(-w * 0.65, w * 0.57);
            const py = top + h * range(0.16, 0.34);
            oval(px, py, range(0.8, 4.8), range(0.5, 3.5), pick(['#53602987', '#96ab49ac', '#d4cd6fbb']));
        }
    }
}

function lantern(b) {
    const { box, trace, wash, line, halo, oval } = b;
    const frame = '#434d49',
        edge = '#82a48b';
    outlined(b, 'M-8 -88 C-41 -134 41 -134 8 -88', null, frame, 4);
    trace([-32, -67, 0, -96, 32, -67, 23, -61, -23, -61], wash(-90, -65, edge, frame), ink, 2);
    box(-5, -98, 10, 7, frame);
    trace([-25, -65, 25, -65, 21, -11, -21, -11], wash(-67, -12, '#df8343', '#ffdb72', '#d38731'), ink, 3);
    for (const side of [-1, 1]) {
        line([side * 16, -67, side * 13, -10], frame, 3.8);
        line([side * 16 - 2, -67, side * 13 - 2, -10], edge, 1.2);
    }
    box(-8, -33, 16, 22, '#fff2a2');
    oval(0, -40, 4, 11, '#fffbc9', 0.18);
    trace([-28, -5, -24, -14, 24, -14, 28, -5, 26, -1, -26, -1], wash(-15, -1, edge, frame), ink, 1.9);
    line([-22, -14, 22, -14], brass, 1.6);
    halo(0, -39, 65, 66, '#ffb136a9');
    halo(0, -39, 29, 43, '#fffc9fdc');
}

const paint = { barrow, wateringCan, rockery, birdbath, lantern };

export function addOrnament(brush, patch) {
    const { species, x, seed } = patch;
    const { stamp, pick, range, leaf } = brush;
    const side = x > 672 ? -1 : 1;
    stamp(pick(['primrose', 'fern', 'sage']), { x: -39 * side, y: 5, at: 0.08 }, range(57, 78));
    stamp('grass', { x: 30 * side, y: 4, at: 0.07 }, range(34, 55));
    if (species === 'hive' || species === 'toadstool') {
        stamp(species, { x: 0, y: 3, at: 0.24 }, species === 'hive' ? 88 : 69, { duration: 0.61 });
        return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 180;
    canvas.height = 168;
    const ctx = canvas.getContext('2d');
    ctx.translate(90, 138);
    ctx.lineJoin = ctx.lineCap = 'round';
    const b = brushes(ctx, gardenRandom(seed ^ 0x85b24d12));
    paint[species](b);
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 740; i++) {
        b.box(
            b.range(-74, 74),
            b.range(-110, 0),
            b.range(0.7, 2.3),
            b.range(0.8, 2.7),
            b.pick(['#402d2736', '#fffdcb6b'])
        );
    }
    const filled = species === 'barrow' || species === 'wateringCan';
    brush.custom((c, t) => {
        const size = Math.sin((Math.min(1, t / 0.38) * Math.PI) / 2);
        c.save();
        c.scale(side * size, size);
        c.drawImage(canvas, -90, -138);
        c.restore();
    });
    if (filled) {
        const barrow = species === 'barrow';
        const flower = pick(['daisy', 'rose', 'poppy', 'tulip', 'bluebell']);
        const y = barrow ? -60 : -55;
        for (let i = -3; i <= 3; i++)
            leaf('sprig', { x: i * (barrow ? 12 : 7) - side * 6, y, at: 0.34 }, range(19, 36), i * 0.51);
        flowerGroup(brush, flower, barrow ? 79 : 43, barrow ? 56 : 42, -side * 6, y);
    } else if (species === 'rockery') {
        flowerGroup(brush, 'daisy', 45, 48, -27 * side, -26);
        flowerGroup(brush, 'bluebell', 34, 39, 31 * side, -14);
    }
    for (const sign of [-1, 1]) {
        const pos = sign * range(32, 51);
        for (let i = 0; i < 5; i++)
            leaf('lance', { x: pos, y: 3, at: range(0.4, 0.7) }, range(12, 33), range(-1.4, 1.4));
    }
}
