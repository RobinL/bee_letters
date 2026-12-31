import { randomStream } from './random.js';
import { tube } from './worms.js';

// A small set of washes laid down once per colour. The stippled strokes
// can then grow with the colony without drawing hundreds of polyps each
// frame, or allocating another texture on the GPU.
const tones = [
    ['#704145', '#ac4740', '#ed795b', '#ffbb87', '#ffedd2'],
    ['#55344e', '#a34161', '#da688a', '#ffadc2', '#ffeccd'],
    ['#583665', '#7555a1', '#9686cb', '#cdabe3', '#fff0eb'],
    ['#244a54', '#297472', '#5bb3a0', '#a8d6b6', '#fff3be'],
    ['#764536', '#ad6b24', '#ecab38', '#ffd783', '#fff1cd']
];
const colours = { salmon: 0, peach: 0, rose: 1, pink: 1, plum: 2, lilac: 2, sky: 3, opal: 3, honey: 4, lime: 4 };
const brushes = new Map();

function paper(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d', { willReadFrequently: true }));
    return canvas;
}

function spot(ctx, x, y, r, ink) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
}

function grain(ctx, ink, random, density) {
    const { width, height } = ctx.canvas;
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    // Group a wash of flecks by tone and opacity so the entire layer
    // needs eight fills even on the large, finely stippled domes.
    for (let i = 0; i < 8; i++) {
        ctx.globalAlpha = 0.09 + Math.floor(i / 2) * 0.112;
        ctx.fillStyle = i % 2 ? ink[4] : ink[0];
        ctx.beginPath();
        for (let j = i; j < density; j += 8) {
            const x = random() * width, y = random() * height;
            const r = 0.3 + random() ** 2 * 2.7;
            ctx.moveTo(x + r, y);
            ctx.arc(x, y, r, 0, Math.PI * 2);
        }
        ctx.fill();
    }
    ctx.restore();
}

function bone(ink, random, tip = false, h = 137) {
    return paper(54, h, ctx => {
        const light = ink[tip ? 4 : 3];
        ctx.beginPath();
        ctx.moveTo(7, h - 20);
        for (let i = 1; i <= 8; i++) ctx.lineTo(6.5 + i * 0.38 + random() * 2, h - 20 - (h - 39) * i / 8);
        ctx.bezierCurveTo(11, -3, 43, -3, 43, 19);
        for (let i = 1; i <= 8; i++) ctx.lineTo(42 + i * 0.41 + random() * 2, 19 + (h - 39) * i / 8);
        ctx.bezierCurveTo(49, h + 3, 6, h + 2, 7, h - 20);
        const wash = ctx.createLinearGradient(7, 0, 46, 0);
        for (const [i, shade] of [1, 3, 2, 2, 1].entries()) wash.addColorStop(i / 4, ink[shade]);
        ctx.fillStyle = wash;
        ctx.fill();
        if (tip) {
            ctx.save();
            ctx.clip();
            const end = ctx.createLinearGradient(0, 0, 6, 79);
            end.addColorStop(0, ink[4]);
            end.addColorStop(0.37, ink[4] + 'e8');
            end.addColorStop(1, ink[3] + '00');
            ctx.fillStyle = end;
            ctx.fillRect(0, 0, 54, 96);
            ctx.restore();
        }
        // The raised lip of each little cup catches light from above.
        for (let i = 0; i < Math.floor((h - 9) / 11); i++) {
            for (let j = 0; j < 4; j++) {
                const x = 27 + (j - 1.5) * Math.min(13, 8 + i * 1.4) + random() * 3;
                const y = 8 + 11 * i + random() * 7;
                const r = 2.9 + random() * 2.2;
                spot(ctx, x, y, r, ink[1] + '80');
                spot(ctx, x, y - 1.5, r, (i < 3 ? light : ink[3]) + 'c8');
                spot(ctx, x, y - 1, r * 0.56, ink[0] + '98');
                spot(ctx, x + 1, y, r * 0.37, ink[4] + '97');
            }
        }
        grain(ctx, ink, random, h * 5);
    });
}

function head(ink, random) {
    return paper(80, 80, ctx => {
        for (let i = 0; i < 19; i++) {
            const ring = 27 * Math.sqrt(1 - i / 19);
            const x = 40 + ring * Math.cos(i * 2.4), y = 40 + ring * Math.sin(i * 2.4);
            const r = 8 + random() * 4;
            spot(ctx, x, y, r, ink[1] + 'cc');
            spot(ctx, x - 1, y - 2.5, r * 0.89, ink[2]);
            for (let j = 0; j < 8; j++) {
                const a = j * Math.PI / 4 + i;
                const u = r * Math.cos(a), v = r * Math.sin(a);
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(x - 1, y - 2);
                ctx.lineTo(x - 1 + u * 0.78, y - 2 + v * 0.78);
                ctx.strokeStyle = ink[3];
                ctx.stroke();
                spot(ctx, x - 1 + u * 0.8, y - 2 + v * 0.8, r * 0.17, ink[4]);
            }
            spot(ctx, x - 1, y - 2, r * 0.17, ink[1]);
        }
        grain(ctx, ink, random, 640);
    });
}

function plume(ink, random) {
    return paper(84, 148, ctx => {
        ctx.lineCap = 'round';
        for (const side of [-1, 1]) {
            for (let i = 0; i < 9; i++) {
                const x = 42 + side * (26 + random() * 9);
                const y = i * 14 + 5 + random() * 7;
                ctx.beginPath();
                ctx.moveTo(42, y + 23);
                ctx.quadraticCurveTo(x - side * 12, y + 17, x, y);
                ctx.strokeStyle = ink[1];
                ctx.lineWidth = 6;
                ctx.stroke();
                for (let j = 0; j < 4; j++) {
                    const t = 1 - j / 5;
                    spot(ctx, 42 + (x - 42) * t, y + 23 * (1 - t * t), 5, ink[j ? 2 : 3]);
                    spot(ctx, 42 + (x - 42) * t, y + 23 * (1 - t * t) - 2, 3, ink[4] + 'ba');
                }
            }
        }
        ctx.fillStyle = ink[2];
        ctx.fillRect(35, 2, 14, 144);
        grain(ctx, ink, random, 650);
    });
}

export function coralBrushes(patch) {
    const index = colours[patch.shade];
    const ink = tones[index];
    if (!brushes.has(index)) {
        const random = randomStream(123 + index);
        brushes.set(index, { stem: bone(ink, random), plates: bone(ink, random, false, 77),
            top: bone(ink, random, true) });
    }
    const set = brushes.get(index);
    if (patch.species === 'carnation') set.tuft ??= head(ink, randomStream(273 + index));
    if (patch.species === 'harp') set.brush ??= plume(ink, randomStream(587 + index));
    return set;
}

// A massive Porites grows as an irregular mound. The worms bore tubes
// near its crown. Young lobes bud around the foot of the older one.
const domes = new Map();
function dome(index) {
    if (domes.has(index)) return domes.get(index);
    const ink = index ? ['#5b4831', '#938249', '#ccb466', '#edd596', '#fff8cc']
        : ['#3c5143', '#50836e', '#9cb56b', '#d7df8f', '#f8f3cc'];
    const random = randomStream(index + 78);
    const image = paper(164, 130, ctx => {
        const wash = ctx.createRadialGradient(60, 37, 3, 74, 32, 100);
        for (const [i, colour] of [3, 2, 1, 0].entries()) wash.addColorStop(i / 3, ink[colour]);
        ctx.beginPath();
        for (let i = 0; i < 100; i++) {
            const a = Math.PI * 2 * i / 100;
            const r = 1 + 0.03 * Math.sin(a * 10) + 0.02 * random();
            ctx.lineTo(82 + r * 76 * Math.sin(a), 72 - (Math.cos(a) > 0 ? 67 : 51) * r * Math.cos(a));
        }
        ctx.closePath();
        ctx.fillStyle = wash;
        ctx.fill();
        ctx.clip();
        for (let i = 0; i < 610; i++) {
            const x = i % 27 * 6 + random() * 4;
            const y = Math.floor(i / 27) * 6 + random() * 4;
            const r = 1.9 + random();
            spot(ctx, x, y, r, ink[4] + '88');
            spot(ctx, x, y + 0.5, r * 0.56, ink[0] + '82');
        }
        grain(ctx, ink, random, 2200);
    });
    domes.set(index, image);
    return image;
}

export function makePorites({ width, height, seed }) {
    const source = dome(seed & 1);
    const random = randomStream(seed);
    const lobes = [-1, 1].map(sign => ({ x: sign * width * 0.29, y: height * (0.48 + random() * 0.22) }));
    return (ctx, t) => {
        if (t <= 0) return;
        const p = Math.sin(t * Math.PI / 2);
        ctx.save();
        ctx.scale(p, p);
        ctx.drawImage(source, -0.42 * width, -height, width * 0.84, height);
        for (const { x, y } of lobes) {
            const q = Math.max(0, 2 * p - 1);
            ctx.drawImage(source, x - width * 0.21 * q, -y * q, width * 0.42 * q, y * q);
        }
        if (t > 0.9) tube(ctx, height);
        ctx.restore();
    };
}
