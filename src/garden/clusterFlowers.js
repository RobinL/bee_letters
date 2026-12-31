import { clump, dab, ease, paintedPart, trace, unfold, variety, wash } from './flowerArt.js';

// Four large papery sepals surround a button of tiny fertile flowers.
// Use related tints of one garden variety from the underside to the sunlit rim.
function hydrangeaParts(brush) {
    const [ink, shade, mid, pale, light] = variety(brush, [
        ['#283678', '#484dad', '#6a81ea', '#acbffa', '#f6f9ff'],
        ['#2c3d7c', '#4a64a7', '#6595e3', '#aacff8', '#f8faff'],
        ['#492e70', '#6852a1', '#a08edc', '#d6bdef', '#fff5ff'],
        ['#662959', '#a33e87', '#da73ac', '#ffb6cf', '#fff4e3']
    ]);
    function floret(dark, main, rim) {
        return paintedPart(brush, 24, 24, (ctx, range) => {
            const shape = 'M0 0Q-6 -3 -4 -8Q-2 -12 1 -10C7 -10 6 -4 0 0Z';
            for (let i = 0; i < 4; i++) {
                ctx.rotate(Math.PI / 2 + range(-0.06, 0.06));
                trace(ctx, shape, wash(ctx, -1, -10, 2, 0, rim, main, dark), ink + 'ca', 0.79);
                trace(ctx, 'M0 -1L-1 -8M1 -2Q3 -4 3 -6', null, dark + 'b0', 0.71);
                trace(ctx, 'M-3 -7L-2 -9L0 -9', null, light + 'b9', 1.2);
            }
            dab(ctx, 0, 0, 1.95, 1.8, ink);
            dab(ctx, -0.18, -0.45, 1.18, 1.06, '#ffe4a0');
        });
    }
    const shadow = paintedPart(brush, 52, 40, ctx => {
        const colour = wash(ctx, -9, -15, 9, 14, pale, mid, shade, ink);
        dab(ctx, 0, 0, 23, 17, colour);
        for (let i = 0; i < 19; i++) {
            const a = i * Math.PI * 2 / 19;
            dab(ctx, Math.cos(a) * 20, Math.sin(a) * 14, 5.4, 5.4, colour);
        }
    });
    return { shadow, tones: [floret(ink, shade, mid), floret(shade, mid, pale),
        floret(mid, pale, light), floret(pale, light, pale)] };
}

function mophead(brush, parts, point, d) {
    const { range } = brush;
    const angle = range(-0.25, 0.25);
    const count = Math.round(brush.range(18, 22) + d * 0.17);
    const start = range(0, 6.28);
    // Project a golden-angle spiral onto the dome. The rim turns away
    // from the viewer, then the larger petals open towards the centre.
    const cluster = Array.from({ length: count }, (_, i) => {
        const r = Math.sqrt(i / count);
        const a = start + i * 2.4;
        const x = Math.cos(a) * r, y = Math.sin(a) * r;
        const size = range(78, 100) / Math.sqrt(count);
        const hue = Math.round(2.45 - 1.35 * y - 1.22 * r + range(-0.61, 0.49));
        return {
            x: 26 * x, y: 19.5 * y, a: a + range(-0.34, 0.34),
            w: size * (1 - 0.27 * r * r), h: size,
            delay: 0.12 + 0.42 * (1 - r) + range(-0.07, 0.04),
            paint: parts.tones[Math.max(0, Math.min(3, hue))]
        };
    }).reverse();
    brush.nectar(point);
    unfold(brush, point, d, angle, (ctx, age) => {
        parts.shadow(ctx, -27, -21, 54, 42);
        for (const p of cluster) {
            const open = ease((age - p.delay) / 0.41);
            const w = p.w * (0.13 + open * 0.87);
            const h = p.h * (0.31 + open * 0.69);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.a);
            p.paint(ctx, -w / 2, -h / 2, w, h);
            ctx.restore();
        }
    }, 0.48);
}

export function hydrangea(brush, width, height, x, y) {
    const { range } = brush;
    const parts = hydrangeaParts(brush);
    const count = Math.max(1, Math.min(3, Math.round(width / Math.max(55, height * 0.43))));
    return clump(brush, width, height, x, y, count, (base, peak, h, space, side) => {
        const d = Math.min(96, h * range(0.54, 0.68), space * 1.31);
        const tip = { x: peak.x, y: peak.y + d * 0.412 };
        const bend = { x: base.x - side * d * range(-0.07, 0.41), y: base.y - h * 0.49 };
        const branch = brush.shoot(base, bend, tip, Math.max(2, d * 0.049), 0.49, true);
        for (let i = 0; i < 4; i++) {
            const p = branch(range(0.06, 0.14) + i * 0.19);
            for (const s of [-1, 1]) {
                const size = d * range(0.43, 0.67);
                const angle = s * range(0.71, 1.66);
                brush.stamp('leaf-rose', p, size, { angle, width: size * range(0.65, 0.9),
                    folded: true, unfold: angle * 0.54, duration: 0.34 });
            }
        }
        if (count === 1 && d > 57) {
            const end = { x: base.x - side * width * 0.36, y: y - h * range(0.42, 0.51) };
            const bough = brush.shoot(branch(0.28), { x: end.x, y: y - h * 0.26 },
                end, d * 0.032, 0.38, true);
            brush.leaf('rose', bough(0.54), d * 0.38, -side * 1.39);
            mophead(brush, parts, bough(1), d * 0.55);
        }
        mophead(brush, parts, branch(1), d);
        return tip;
    });
}

// Kniphofia flowers open from the foot of the spike upwards. Their
// dangling pale bells are topped by a crest of much hotter, upright buds.
function torchParts(brush) {
    const [dark, red, coral, gold] = variety(brush, [
        ['#8e172f', '#e91d49', '#ff6135', '#ff9c2e'],
        ['#97222b', '#ef3421', '#ff792a', '#ffb91d'],
        ['#a63825', '#f25521', '#ff8a1e', '#ffd332']
    ]);
    function tube(ink, colour, light, bud = false) {
        return paintedPart(brush, 16, 34, ctx => {
            const shape = bud
                ? 'M-1 -15C-3 -7 -8 8 -1 13Q6 11 5 2Q4 -12 -1 -15Z'
                : 'M-1 -15C-7 -7 -3 2 -6 9Q-1 14 6 9C2 2 8 -7 -1 -15Z';
            trace(ctx, shape, wash(ctx, -5, -2, 6, -1, ink, colour, light, colour, ink), ink, 1.03);
            trace(ctx, 'M-1 -9Q-2 -3 -2 4', null, light + 'dc', 1.21);
            if (bud) return;
            dab(ctx, 0, 9, 4.9, 1.84, ink);
            trace(ctx, 'M-2 8L0 13M2 9L3 14', null, '#f7dc70', 1.16);
            dab(ctx, 0, 13, 1.1, 1.52, '#c47612');
            dab(ctx, 3, 14, 1.2, 1.4, '#ffbd2b');
        });
    }
    const strap = paintedPart(brush, 40, 80, ctx => {
        trace(ctx, 'M-16 38C-20 13 -13 -26 18 -38C-2 -23 -7 0 -10 38Z',
            wash(ctx, -16, 28, 5, -24, '#4c633e', '#748d42', '#b6bd5a'), '#51623b', 1.08);
        trace(ctx, 'M-15 37Q-16 -13 10 -31M-10 25Q-8 -5 -3 -11', null, '#c9c976', 1.23);
        trace(ctx, 'M-13 36Q-11 -14 13 -34', null, '#485b35');
    });
    const tubes = [
        tube('#cc8420', '#ffe883', '#fffde1'), tube('#c25b0d', '#ffd63a', '#fff79a'),
        tube('#bf4a13', gold, '#fff672'), tube(dark, coral, gold),
        tube(dark, red, coral), tube(dark, red, coral, true)
    ];
    return { tubes, strap };
}

function strapLeaves(brush, point, h, paint) {
    for (let i = -3; i <= 3; i++) {
        const side = i ? Math.sign(i) : brush.pick([-1, 1]);
        const angle = side * ((Math.abs(i) - 1) * 0.27 + brush.range(-0.21, 0.17));
        const length = h * brush.range(0.4, 0.63) * (1 - Math.abs(i) * 0.09);
        const start = point.at + brush.range(0, 0.16);
        brush.custom((ctx, t) => {
            if (t <= start) return;
            const open = ease((t - start) / 0.42);
            ctx.save();
            ctx.translate(point.x, point.y);
            ctx.rotate(angle * open);
            ctx.scale(side * open * length / 76, Math.sqrt(open) * length / 76);
            paint(ctx, -7, -78);
            ctx.restore();
        });
    }
}

function torch(brush, tubes, stem, diameter) {
    const { range } = brush;
    const count = Math.round(22 + diameter * 0.44);
    const spin = range(0, 6.28);
    const colours = range(-0.048, 0.13);
    const bells = Array.from({ length: count }, (_, i) => {
        const v = (i + 0.5) / count;
        const azimuth = spin + 2.4 * i;
        const around = Math.sin(azimuth);
        const front = Math.cos(azimuth);
        const anchor = stem(0.685 + v * 0.315);
        const neck = 1 - ease((v - 0.78) / 0.22) * 0.68;
        const x = anchor.x + around * diameter * neck * 0.062;
        const y = anchor.y + front * diameter * 0.063;
        const dx = around * diameter * neck * range(0.32, 0.45);
        const dy = diameter * (0.54 - 0.97 * ease((v - 0.53) / 0.47) + range(-0.048, 0.048));
        const angle = Math.atan2(-dx, dy);
        const length = Math.max(diameter * 0.23, Math.hypot(dx, dy));
        const width = diameter * (0.38 + front * 0.044) * range(0.89, 1.12);
        const warmth = v + colours + range(-0.059, 0.061);
        const tier = v > 0.73 ? 5 : Math.max(0, Math.min(4, Math.floor(7.6 * warmth)));
        return {
            x, y, angle, length, width, front,
            at: anchor.at + range(0.008, 0.076),
            paint: tubes[tier]
        };
    });
    const nectar = bells.slice(0, 7).reduce((a, b) => a.front > b.front ? a : b);
    brush.nectar({ x: nectar.x - Math.sin(nectar.angle) * nectar.length * 0.71,
        y: nectar.y + Math.cos(nectar.angle) * nectar.length * 0.71 });
    brush.custom((ctx, t) => {
        for (const p of bells) {
            if (t <= p.at) continue;
            const open = ease((t - p.at) / 0.19);
            const w = p.width * open;
            const h = p.length * Math.sqrt(open);
            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.angle + Math.sign(p.angle) * (1 - open) * 0.69);
            p.paint(ctx, -w / 2, -h * 0.11, w, h);
            ctx.restore();
        }
    });
}

export function redHotPoker(brush, width, height, x, y) {
    const parts = torchParts(brush);
    const count = Math.max(1, Math.min(4, Math.round(width / Math.max(33, height * 0.23))));
    return clump(brush, width, height, x, y, count, (base, peak, h, space, side) => {
        const d = Math.min(44, space * 0.94, h * brush.range(0.18, 0.224));
        const tip = { x: peak.x, y: peak.y + d * 0.35 };
        const bend = { x: base.x + side * d * brush.range(-0.45, 0.69), y: base.y - h * 0.52 };
        const stem = brush.shoot(base, bend, tip, Math.max(1.55, h * 0.023), 0.6);
        strapLeaves(brush, base, h, parts.strap);
        torch(brush, parts.tubes, stem, d);
        return tip;
    });
}
