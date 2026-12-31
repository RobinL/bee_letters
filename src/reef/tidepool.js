import { randomStream } from './random.js';

const turn = Math.PI * 2;
const open = t => Math.sin(Math.min(1, Math.max(0, t)) * Math.PI / 2);

function wash(gradient, ...colors) {
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
}

function paint(ctx, fill, edge, weight = 1) {
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill();
    }
    if (edge) {
        ctx.lineWidth = weight;
        ctx.strokeStyle = edge;
        ctx.stroke();
    }
}

function oval(ctx, x, y, rx, ry, fill, edge, weight) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, turn);
    paint(ctx, fill, edge, weight);
}

// Both shell lips share the same folds. As the rear valve opens it
// stretches the coloured mantle and reveals its tiny luminous eyespots.
function clam(range) {
    const folds = Math.floor(range(5, 8));
    const sway = range(-0.5, 0.5);
    const flecks = Array.from({ length: 135 }, () => [range(0.03, 0.97), range(0.06, 0.94), range(0.4, 1.5)]);
    const blue = range(0, 1) < 0.5 ? '#0575e3' : '#0ca0af';
    const x = u => 94 * (u - 0.5);
    const ripple = u => turn * folds * u + sway * Math.sin(turn * u);
    const lip = u => -64 + 19 * Math.sin(u * Math.PI) - (7 + 2 * Math.sin(11 * u)) * Math.cos(ripple(u));

    return (ctx, t) => {
        const gape = open((t - 0.32) / 0.68);
        const depth = u => 44 * gape * Math.sin(u * Math.PI);
        const rim = (start, end, side, steps) => {
            for (let i = 0; i <= steps; i++) {
                const u = start + (end - start) * i / steps;
                ctx.lineTo(x(u), lip(u) - side * depth(u));
            }
        };
        ctx.beginPath();
        rim(0, 1, 1, 80);
        rim(1, 0, 0, 80);
        paint(ctx, wash(ctx.createLinearGradient(0, -96, 6, -37),
            '#58ffda', blue, '#271569', blue, '#61f9fb'), '#563776', 5);
        ctx.beginPath();
        rim(0, 1, 1, 80);
        paint(ctx, null, '#fff5bc', 2.2);
        for (const [u, p, r] of flecks) {
            oval(ctx, x(u), lip(u) - p * depth(u), r, r * gape, p < 0.5 ? '#54fcff' : '#e0ffbe', '#07356d77', 0.7);
        }
        oval(ctx, 9, lip(0.6) - 20 * gape, 7, 3 * gape, '#150f42', '#88f1ff', 1.5 * gape);

        for (let i = 0; i < folds; i++) {
            const a = i / folds;
            const b = (i + 1) / folds;
            ctx.beginPath();
            rim(a, b, 0, 14);
            ctx.quadraticCurveTo(x(b) * 0.83, -9, x(b) * 0.24, -3);
            ctx.lineTo(x(a) * 0.24, -3);
            ctx.quadraticCurveTo(x(a) * 0.83, -9, x(a), lip(a));
            paint(ctx, wash(ctx.createLinearGradient(x(a), lip(a), x(b), lip(a) + x(a) * 0.12),
                '#77547b', '#ffd9a5', '#fffada', '#d99184', '#694060'), '#633965', 0.9);
            ctx.save();
            ctx.clip();
            ctx.fillStyle = wash(ctx.createLinearGradient(0, -51, 0, 0), '#9e4f9000', '#422562d9');
            ctx.fillRect(-50, -72, 100, 72);
            for (let j = 0; j < 8; j++) {
                ctx.beginPath();
                rim(a, b, 0, 14);
                paint(ctx, null, '#ffffe685', 1.1);
                ctx.translate(0, 4.4);
                ctx.scale(0.965, 1);
            }
            ctx.restore();
        }
        ctx.beginPath();
        rim(0, 1, 0, 80);
        paint(ctx, null, '#fff5cc', 2.8);
    };
}

function star(range, colors) {
    const angle = range(0, turn);
    const arms = Array.from({ length: 5 }, () => ({ length: range(41, 49), curl: range(-8, 8) }));
    const [shadow, middle, light, glint] = colors;
    return (ctx, t) => {
        ctx.translate(0, -50);
        ctx.rotate(angle + 0.65 * (1 - t));
        const lengths = arms.map(({ length }, i) => 15 + (length - 15) * open(t * 1.5 - i * 0.12));
        ctx.beginPath();
        ctx.moveTo(-10, -13.76);
        for (const [i, { curl }] of arms.entries()) {
            const tip = -lengths[i];
            ctx.bezierCurveTo(-5, -21, curl - 5, tip, curl, tip);
            ctx.bezierCurveTo(curl + 5, tip, 5, -21, 10, -13.76);
            ctx.rotate(turn / 5);
        }
        paint(ctx, wash(ctx.createRadialGradient(-7, -8, 0, 0, 0, 49), light, middle, shadow), shadow, 1.4);
        for (const [i, { curl }] of arms.entries()) {
            const length = lengths[i];
            ctx.beginPath();
            ctx.moveTo(-6, -10);
            ctx.quadraticCurveTo(-5, -length * 0.8, curl, -length);
            ctx.quadraticCurveTo(curl * 0.3, -length * 0.6, 0, -3);
            paint(ctx, '#fffcc859');
            for (let j = 0; j < 7; j++) {
                const u = (j + 1) / 9;
                const x = curl * u ** 2;
                const y = -length * u;
                const r = 2.65 - u * 1.65;
                oval(ctx, x, y, r, r, glint, shadow, 0.7);
                oval(ctx, x - r * 0.3, y - 0.4, r * 0.48, r * 0.48, '#fffbd5');
                for (const side of [-1, 1]) oval(ctx, x + side * r * 2.6, y - 2, r * 0.45, r * 0.45, light);
            }
            ctx.rotate(turn / 5);
        }
        oval(ctx, 0, 0, 3, 3, middle, glint);
    };
}

function urchin(range, colors) {
    const spines = Array.from({ length: 108 }, (_, i) => ({
        angle: i * 2.4 + range(-0.1, 0.1), length: range(37, 50) - 0.14 * i,
        color: i % 4 ? '#322051' : colors[1]
    }));
    return (ctx, t) => {
        ctx.translate(0, -48);
        const [shadow, middle, light, glint] = colors;
        for (const [i, { angle, length, color }] of spines.entries()) {
            if (i === 55) oval(ctx, 0, 0, 23, 23, wash(ctx.createRadialGradient(-8, -12, 2, 0, 0, 24),
                middle, '#4a2676', '#161238'));
            const tip = 12 + (length - 12) * open(t * 1.55 - i * 0.005);
            ctx.save();
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.moveTo(-2.3, -11);
            ctx.lineTo(0, -tip);
            ctx.lineTo(2.3, -11);
            paint(ctx, color, '#1a123d', 0.7);
            oval(ctx, 0, -tip, 1, 1.4, i % 3 ? light : glint);
            oval(ctx, -0.5, -tip * 0.8, 0.9, 1.9, '#ffffff77');
            ctx.restore();
        }
        for (let i = 0; i < 10; i++) {
            ctx.rotate(turn / 10);
            for (let j = 0; j < 4; j++) oval(ctx, 0.22 * j * j, -7 - 3.5 * j, 1.6, 1.6,
                i % 2 ? '#50e3e5' : light, shadow, 0.6);
        }
        oval(ctx, 0, 0, 4, 4, '#1e1541', glint, 1.8);
    };
}

function crab(range) {
    const wave = range(0, 1) < 0.5 ? -1 : 1;
    const gaze = range(-1.5, 1.5);
    const shell = range(0, 1) < 0.5 ? '#ff6727' : '#ff4340';
    const edge = '#8e2842';
    return (ctx, t) => {
        const red = wash(ctx.createLinearGradient(0, -64, 6, -15), '#ffcb61', shell, '#c12b3d');
        for (const side of [-1, 1]) {
            ctx.save();
            ctx.scale(side, 1);
            for (let i = 0; i < 3; i++) {
                const knee = 35 + i * 5;
                const y = -24 - i * 5;
                ctx.beginPath();
                ctx.moveTo(15, -19 - i * 4);
                ctx.quadraticCurveTo(knee, y - 16, knee + 3, y);
                ctx.lineTo(knee + 5, y + 22);
                ctx.quadraticCurveTo(knee - 1, y + 19, knee - 3, y + 2);
                ctx.quadraticCurveTo(knee - 5, y - 1, 17, -12 - i * 4);
                paint(ctx, red, edge, 1.2);
            }
            ctx.beginPath();
            ctx.moveTo(18, -27);
            ctx.quadraticCurveTo(36, -31, 35, -59);
            paint(ctx, null, edge, 9);
            paint(ctx, null, shell, 6);
            ctx.translate(35, -54);
            ctx.rotate(side === wave ? -0.1 - 0.28 * Math.sin(t * turn * 2) : 0.12);
            ctx.beginPath();
            ctx.moveTo(0, 2);
            ctx.bezierCurveTo(-15, 1, -15, -16, -6, -31);
            ctx.lineTo(0, -18);
            ctx.quadraticCurveTo(6, -22, 4, -38);
            ctx.bezierCurveTo(14, -34, 16, 2, 0, 2);
            paint(ctx, wash(ctx.createLinearGradient(-7, -32, 7, -2), '#fff998', shell, '#af223c'), edge, 1.3);
            oval(ctx, -7, -12, 1.8, 5, '#fffabeaa');
            ctx.restore();
        }
        oval(ctx, 0, -37, 30, 24, wash(ctx.createRadialGradient(-10, -53, 2, 0, -37, 32),
            '#ffd270', shell, '#b92346'), edge, 1.6);
        oval(ctx, 0, -26, 16, 9, '#ffb352');
        for (const side of [-1, 1]) {
            const x = side * 13;
            oval(ctx, x, -56, 6, 13, shell);
            oval(ctx, x, -65, 10, 13, '#fffce0', edge, 1.6);
            oval(ctx, x + gaze, -65, 6.5, 9, '#311f39');
            oval(ctx, x + gaze - 2, -69, 2.5, 3.3, '#ffffff');
            oval(ctx, x + side * 4, -39, 5, 3.5, '#ffad88');
            for (let i = 0; i < 3; i++) oval(ctx, x + i * 4 * side, -44 - i % 2 * 3, 1.3, 1.7, '#ffda8a');
        }
        ctx.beginPath();
        ctx.moveTo(-8, -36);
        ctx.quadraticCurveTo(0, -24, 8, -36);
        paint(ctx, null, '#642437', 2.5);
    };
}

// Stagger the bases. The tip of each blade follows a different wave,
// with the same current bending the whole tuft.
function seaGrass(range, leafy) {
    const current = range(-5, 5);
    const count = leafy ? 5 : 13;
    const blades = Array.from({ length: count }, (_, i) => {
        const side = 2 * ((i * 3) % count) / (count - 1) - 1;
        const length = side === 0 ? 98 : range(70, 97) - 36 * Math.abs(side);
        const phase = range(0, turn);
        const x = p => side * (10 + p * (leafy ? 17 : 26)) + p * current + Math.sin(phase + p * 6) * 5;
        return { x, length, phase, delay: range(0, 0.4), width: range(3, 5.8) };
    });
    return (ctx, t) => {
        for (const [i, { x, length, phase, delay, width }] of blades.entries()) {
            const h = open((t - delay) / (1 - delay));
            if (!h) continue;
            const palette = i % 2 ? ['#054652', '#159773', '#72e6a1'] : ['#054652', '#67ae41', '#e4f971'];
            const green = wash(ctx.createLinearGradient(0, 0, -10, -length * h), ...palette);
            if (leafy) {
                ctx.beginPath();
                for (let j = 0; j <= 24; j++) {
                    const p = h * j / 24;
                    ctx.lineTo(x(p), -length * p);
                }
                paint(ctx, null, green, 2.8);
                for (let j = 0; j < 10; j++) {
                    const p = 0.12 + j * 0.085;
                    if (p > h) break;
                    const side = j % 2 ? -1 : 1;
                    const size = (1 - 0.46 * p) * open((h - p) * 6);
                    ctx.save();
                    ctx.translate(x(p), -length * p);
                    ctx.scale(size * side, size);
                    ctx.rotate(0.32 * Math.sin(phase + j * 0.9));
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.bezierCurveTo(0, -7, 9, -18, 14, -17);
                    ctx.bezierCurveTo(18, -13, 12, -3, 0, 0);
                    const blade = wash(ctx.createLinearGradient(0, 0, 15, -17), ...palette);
                    paint(ctx, blade, '#095c53', 0.85);
                    ctx.beginPath();
                    ctx.moveTo(0, 0);
                    ctx.quadraticCurveTo(2, -7, 12, -15);
                    paint(ctx, null, '#f8ffb15c');
                    if (j % 3 === 1) oval(ctx, 0, 0, 2.5, 3.2, '#c3d94e', '#2a8143');
                    ctx.restore();
                }
            } else {
                for (const side of [-1, 1]) {
                    ctx.beginPath();
                    ctx.moveTo(x(0), 0);
                    for (let j = 0; j <= 24; j++) {
                        const p = h * j / 24;
                        const w = width * Math.sin(Math.PI * (0.16 + 0.84 * j / 24));
                        ctx.lineTo(x(p) + side * w, -length * p);
                    }
                    for (let j = 24; j >= 0; j--) ctx.lineTo(x(h * j / 24), -length * h * j / 24);
                    paint(ctx, green, '#035d5855', 0.8);
                    paint(ctx, side === 1 ? '#04395240' : '#fcffd71f');
                }
            }
        }
    };
}

const painters = {
    star, crab, clam, urchin,
    ribbons: range => seaGrass(range, false),
    kelp: range => seaGrass(range, true)
};

export function makeTidepool({ species, seed, width, height, colors }) {
    const random = randomStream(seed);
    const range = (a, b) => a + random() * (b - a);
    const draw = painters[species](range, colors);
    return (ctx, t) => {
        if (t <= 0) return;
        ctx.save();
        ctx.lineCap = ctx.lineJoin = 'round';
        const size = species === 'ribbons' || species === 'kelp' ? 1 : open(t * 1.45);
        ctx.scale(size * width / 100, size * height / 100);
        draw(ctx, t);
        ctx.restore();
    };
}
