import { gardenRandom } from '../garden/planting.js';
import { makeBrush } from '../garden/botany.js';
import { bark } from './bark.js';

export const nestKey = 'jungle-tanagers';

// A nest is home to just one species. The bright ear coverts, rump and
// wing bars are still recognisable when the whole bird is only 60px long.
const colours = {
    paradise: {
        cap: '#97e333', cheek: '#4aa720', throat: '#3354ad', breast: '#15c9eb',
        belly: '#ccf4ef', back: '#26354a', rump: '#ff5532', bar: '#499edb', down: '#899e69'
    },
    turquoise: {
        cap: '#68e7ee', cheek: '#15a5af', throat: '#29afc2', breast: '#71e5e1',
        belly: '#e1ffec', back: '#172539', rump: '#e6c356', bar: '#5dc4c5', down: '#81a7a1'
    },
    greenAndGold: {
        cap: '#ffe044', cheek: '#dd9932', throat: '#7cc637', breast: '#bede3f',
        belly: '#e5fbb9', back: '#206343', rump: '#42c6a4', bar: '#61d7c0', down: '#ada96c'
    }
};
export const tanagers = Object.keys(colours);

// Each piece is painted at double resolution with its origin on the joint.
// The lower half of each egg and its cap share one speckle pattern.
export function paintNest(textures, seed, species) {
    const unit = 160;
    const atlas = textures.createCanvas(nestKey, unit * 5, unit * 4);
    const ctx = atlas.context;
    const random = gardenRandom(seed);
    const range = (a, b) => a + (b - a) * random();
    const pick = list => list[Math.floor(list.length * random())];
    const ink = '#46312b';
    const dark = '#202031';
    const cream = '#fff5c6';
    const bird = colours[species];
    let slot = 0;
    function frame(name, span = 1, anchor = 40) {
        if (slot) ctx.restore();
        const x = slot % 5 * unit;
        const y = Math.floor(slot / 5) * unit;
        slot += span;
        atlas.add(name, 0, x, y, unit * span, unit);
        // A one-pixel gutter keeps stray grass ends out of adjacent eggs
        // and out of the sampler when the joint turns.
        ctx.save();
        ctx.beginPath();
        ctx.rect(x + 1, y + 1, unit * span - 2, unit - 2);
        ctx.clip();
        ctx.setTransform(2, 0, 0, 2, x + anchor * 2, y + unit / 2);
        ctx.lineCap = ctx.lineJoin = 'round';
    }
    function shape(path, fill, edge = ink, size = 0.85) {
        const p = typeof path === 'string' ? new Path2D(path) : path;
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(p);
        }
        if (edge) {
            ctx.lineWidth = size;
            ctx.strokeStyle = edge;
            ctx.stroke(p);
        }
    }
    const line = (path, edge, size) => shape(path, null, edge, size);
    function dot(x, y, radius, colour, height = radius, tilt = 0) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.ellipse(x, y, radius, height, tilt, 0, 2 * Math.PI);
        ctx.fill();
    }
    function wash(top, bottom, ...stops) {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
        return g;
    }

    // A fork grows around the bowl. A shorter twig behind the rim gives
    // the adult two places to stand, one in reach of each chick.
    frame('fork', 2, 112);
    const brush = makeBrush(random, name => textures.get('jungle-' + name).getSourceImage(), 0);
    const bend = range(4, 10);
    const branch = t => ({
        x: -109 + t * 147,
        y: 19 + Math.sin(t * 10 + 1.4) * bend + 2 * Math.sin(22 * t) - 8 * t ** 9, at: t * 0.65
    });
    bark(brush, branch, u => 8.6 - u * 6.4, 147);
    const perch = brush.shoot(branch(0.09), { x: -60, y: -12 }, { x: -27, y: -5 }, 6.5, 0.37, true);
    brush.shoot(perch(0.6), { x: -29, y: -2 }, branch(0.67), 4.8, 0.22, true);
    brush.shoot(branch(0.84), { x: 36, y: 19 }, { x: 38, y: -5 }, 4, 0.21, true);
    for (const [p, sizes] of [[branch(0.23), [19, 27, 24]], [branch(0.89), [20, 15]]]) {
        for (const [i, h] of sizes.entries()) {
            brush.stamp('calathea', p, h, {
                width: h * 0.56, angle: (i + 1) * (p.x < 0 ? -0.88 : 0.42) + range(-0.2, 0.2)
            });
        }
    }
    brush.paint(ctx, 1);

    frame('lining');
    const shade = ctx.createRadialGradient(-2, -6, 9, -2, -6, 33);
    shade.addColorStop(0, '#26101395');
    shade.addColorStop(1, '#301a2100');
    dot(-2, -6, 36, shade);
    shape('M-34 1Q-35-10-3-12Q33-13 34 1Q32 22 3 25Q-25 27-34 1Z',
        wash(-11, 8, '#b38653', '#704a2b', '#33201b'));
    for (let i = 0; i < 30; i++) {
        const h = range(4, 14);
        const x = range(-36, 4);
        line(`M${x} ${0.008*x*x-h}Q0 ${-h-6} ${range(9, 36)} ${range(-9, 2)}`,
            pick(['#59351d', '#f6c36b', '#98873a', '#de9845']), range(0.57, 1.3));
    }
    dot(0, 0, 29, '#361e1bcc', 8);

    frame('basket');
    shape('M-34-1C-19 8 19 8 34-1Q30 26 1 27Q-27 26-34-1Z',
        wash(0, 28, '#ad7843', '#7a4728', '#48291d'));
    // Weave grass over alternating ribs. Sloping strands follow the taper
    // of the cup, catching a little more light on its upper left.
    const at = (u, v) => {
        const r = 1 - v * v * 0.47;
        return [u * 33 * r, 6 + 20 * v - u * u * (6 + 1.8 * v)];
    };
    for (let i = -8; i <= 8; i++) {
        line(`M${at(i / 8, 0)}Q${at(i / 8 + range(-0.18, 0.18), 0.56)} ${at(i / 8, 1)}`, '#d39d57', 1.5);
    }
    for (let i = 0; i < 143; i++) {
        const v = range(0, 1);
        const from = range(-1.06, 0.66), to = Math.min(1.06, from + range(0.31, 1.24));
        const end = Math.max(0, Math.min(1, v + range(-0.34, 0.34)));
        const width = range(0.66, 2.2);
        const path = `M${at(from, v)}Q${at((from + to) / 2, (v + end) / 2 + range(-0.13, 0.27))} ${at(to, end)}`;
        const straw = pick(v > 0.64 ? ['#98572e', '#c47c3a', '#936432'] :
            ['#daa04f', '#e9bd6a', '#a66e3a', '#d09042', '#ad9041']);
        line(path, '#502814ad', width + 0.9);
        line(path, straw, width);
        if (i % 3 === 0) line(path, '#ffe4a8a6', width * 0.34);
    }
    for (let i = 0; i < 24; i++) {
        const u = range(-0.99, 0.99);
        const [x, y] = at(u, range(0, 0.7));
        const dx = Math.max(-38 - x, Math.min(38 - x, range(-12, 12)));
        line(`M${x} ${y}q${dx * 0.46} ${range(2, 5)} ${dx} ${range(-8, 8)}`,
            pick(['#814523', '#d99851', '#a18f30', '#ffe397']), 0.85);
    }
    for (let i = 0; i < 6; i++) {
        const x = range(-32, 20);
        line(`M${x} ${5 - 0.005*x*x}q8 3 16 ${range(-5, 2)}`, pick(['#f5bf63', '#ebdd95']), 1.3);
    }

    const shell = pick(['#94d7da', '#dfd4ab', '#a4dbc5']);
    for (const n of [0, 1]) {
        const egg = new Path2D('M0-13C-7-13-12 2-8 8C-4 14 6 14 9 6C11-1 6-13 0-13Z');
        const spots = Array.from({ length: 33 }, () => [range(-9, 9), range(-11, 12), range(0.32, 1)]);
        const crack = [-11, -6, -4, 1, 5, 7, 11].map((x, i) => [x, range(-3, -0.5) - (i % 2 ? 2.7 : 0)]);
        for (const top of [false, true]) {
            frame((top ? 'cap' : 'egg') + n);
            ctx.save();
            const edge = top ? -20 : 20;
            ctx.beginPath();
            ctx.moveTo(-11, edge);
            for (const [x, y] of crack) ctx.lineTo(x, y + (top ? 0.5 : -0.5));
            ctx.lineTo(11, edge);
            ctx.clip();
            const dye = ctx.createRadialGradient(-4, -7, 0.2, -3, -5, 18);
            dye.addColorStop(0, '#fffde4');
            dye.addColorStop(0.62, shell);
            dye.addColorStop(1, '#766948');
            shape(egg, dye);
            ctx.clip(egg);
            for (const [x, y, r] of spots) dot(x, y, r, '#774d39aa', 0.69 * r, x);
            dot(-3, -7, 1.3, '#fffff6ca', 2.4, 0.38);
            ctx.restore();
        }
    }

    frame('bib');
    shape('M-8 0Q-7 4-10 11Q-13 17-10 28H10Q13 22 10 12Q7 8 8 1Z',
        wash(0, 25, bird.down, '#ffeebc', '#ae7742'));
    shape('M7 9Q5 16 9 22L10 20L12 23Q14 14 7 9Z', bird.down, '#796443', 0.6);
    line('M9 13L10 18M10 14L11 17', '#ffeea9', 0.61);
    for (let i = 0; i < 42; i++) {
        const x = range(-8, 8), y = range(6, 22);
        line(`M${x} ${y}q1 1 0 2`, i % 2 ? '#fffbde94' : '#a174493d', 0.75);
    }
    frame('chick');
    shape('M-10-2Q-10-9-3-10L-5-13L1-11L0-14L4-10Q12-8 11 1L12 4L10 3Q10 8 5 9L6 11L2 10L1 12L-1 10Q-9 10-10-2Z',
        wash(-10, 9, bird.down, '#dbaa69', '#fff0c3'));
    shape('M-9-3Q-4-6 1-4L9-4Q5-2 2-1Q-3 3-7 1Z', '#fff5bdc0', null);
    // The little curve below the eye remains visible when the lids close.
    line('M-5-2Q-2 1 0-2', dark, 1.23);
    line('M-3-8L0-7M1-9L5-7M2 2L6 1M3 5L6 4M6-2L9-4M-7-4Q-5-7 0-5', '#ffefb7', 0.96);
    line('M3-4L7-5M2-2L5-3M-1-8L2-7M-8-4L-6-5', '#76542e9f', 0.8);
    frame('eye');
    dot(0, 0, 2.8, '#f4c877');
    dot(0, 0, 2.35, dark);
    dot(-0.68, -0.84, 0.95, '#fff');
    frame('mouth');
    shape('M1-1L-8-5L-6 0L-8 5L1 2Z', '#ffbe33');
    shape('M0 0L-7-3L-6 0L-7 3Z', '#8c2824', null);
    line('M-6-3L-1-1', '#fff7b3', 1);

    frame('tail');
    shape('M3-5L-25-4L-27-1L-24 0L-27 3L-25 4L3 5Z', wash(-5, 4, bird.back, '#1e3542'));
    line('M-24-3L-3-1M-24 2L-6 2M-19 0L0 0', bird.bar, 0.9);
    frame('body');
    shape('M-20 5C-13-6-8-13 6-13C21-13 21 0 13 7Q6 16-10 11Z',
        wash(-11, 13, bird.back, bird.breast, bird.belly));
    shape('M-20 5L-14-1L-8 0L-15 8Z', bird.rump, null);
    shape('M2-10Q13-22 16-10Q21-4 13 4L13 1L8 4L9 1L3 2Z',
        wash(-9, 4, bird.throat, bird.breast), null);
    for (let i = 0; i < 47; i++) {
        const x = range(-5, 14), y = range(-2, 11 - 0.035 * x * x);
        line(`M${x} ${y}l-1 0.6`, i % 2 ? '#fffcd881' : '#28364836', 0.74);
    }
    frame('head');
    shape('M-11 5C-12-6-6-12 3-11C9-11 13-6 11 3Q6 14-3 12L-6 8Z',
        wash(-10, 8, bird.cap, bird.cheek));
    if (species === 'greenAndGold') {
        shape('M-10-3Q-8-12 4-10L9-8Q-3-8-7-3Z', '#263931', null);
    } else if (species === 'turquoise') {
        line('M-9-5Q-6-10 1-9M-6-3L-3-5M1-7L3-8', '#f3ffe2', 0.9);
    }
    shape('M-9-1Q4-6 10-2L10 2Q-4 8-9-1', dark, null);
    shape('M11 4Q9 11 0 12L-6 6Q3 10 11 4', bird.throat, null);
    line('M-6-4L-3-6M-3-8L0-9M3-8L6-7M-5 2L-2 3M4 5L7 4', cream, 0.7);
    dot(4, -1.5, 3.15, '#dab670');
    dot(4, -1.5, 2.65, '#1e1a1a');
    dot(4.8, -2.3, 1.03, '#ffffff');
    shape('M10-2Q18-3 22 1Q17 4 10 4L8 1Z', dark, ink);
    line('M11 1L20 1', '#ac9c7a', 0.72);

    frame('primaries');
    shape('M2-6C-6-8-18-7-26-4L-21-3L-25-1L-22 0L-24 2L-19 3L-21 5L-15 6L-16 8L-9 7Q-2 6 3 4Z',
        wash(-7, 7, '#25384a', bird.back, '#26243a'));
    for (let j = -2; j < 3; j++) {
        const x = -22 + Math.max(0, 3 * j);
        line(`M${x} ${1 + j * 2.6}Q-12 ${j * 2.4} -3 ${j * 2.1}`, bird.bar, 0.74);
    }
    frame('coverts');
    shape('M5-3Q-1-11-16-5L-13-3L-17 0L-13 1L-15 4Q-3 11 5 4Z',
        wash(-8, 7, bird.bar, bird.back, dark));
    line('M-13-3Q-6-5-2-4M-12 0L-3-2M-10 3L-7 2M-6 1L-3 0', bird.bar, 1.3);
    frame('feet');
    line('M-5-2L-7 5L-5 10M3-2L1 4L4 10M-8 11Q-4 9-1 11M0 11Q4 9 7 11', ink, 1.7);
    line('M-6 6L-5 9M2 5L4 9', '#eda855', 0.74);
    frame('berry');
    dot(0, 0, 4.4, '#8f261f');
    dot(-0.25, -0.45, 3.7, '#e6321b');
    dot(-1.1, -1.4, 1.4, '#ffcb7c');
    shape('M0-3Q-1-7 4-7Q4-4 0-3Z', '#96be30', '#456927', 0.65);

    // Both eyes come into view for a beat as the bird turns to leave.
    frame('front');
    dot(0, -1, 11.3, ink, 11.7);
    dot(0, -1, 10.7, wash(-12, 10, bird.cap, bird.cheek), 11.1);
    for (const s of [-1, 1]) {
        dot(s * 7, -1.5, 4, dark, 3.3);
        dot(s * 7, -1.5, 2.6, '#dab670');
        dot(s * 7, -1.5, 2.1, dark);
        dot(s * 7 - 0.7, -2, 0.75, '#fff');
    }
    shape('M-4 0Q0-3 4 0L0 6Z', dark);
    line('M-1 0L0 3', '#c2b492', 0.8);

    ctx.restore();
    // Apply the paper grain in one composite. Blending each individual
    // fleck over a large atlas is expensive on software canvas renderers.
    const paper = document.createElement('canvas');
    paper.width = paper.height = 128;
    const grain = paper.getContext('2d');
    for (let i = 0; i < 680; i++) {
        grain.fillStyle = i % 2 ? '#fff4c32e' : '#40213b21';
        grain.fillRect(random() * paper.width, random() * paper.height, 1 + random() * 2, 1.4);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(paper, 'repeat');
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    ctx.restore();
    atlas.refresh();
}
