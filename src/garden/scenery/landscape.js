import { dressCottage } from './cottage.js';
import { brushes } from './brush.js';
import { horizon } from './horizon.js';

// These cut lines follow the original picture, including post caps, feeder
// and individual eaves. Art on the near side always keeps its pencil edges.
const skyline =
    'M0 0 H1344 V94 L1283 96 V90 H1266 V96 L1146 98 V92 H1128 V98 H1024 V86 L1032 88 L1034 82 L975 24 L902 27 L822 83 L823 91 H831 V99 H792 V90 H808 V66 L816 65 L798 41 L782 38 L759 62 L765 66 L767 90 H785 V99 H613 V92 L596 91 V99 L453 96 V89 L435 87 V95 L307 90 V85 L299 82 L290 85 V89 L120 78 V72 L110 69 L101 71 V77 L0 69Z';
const meadow =
    'M22 468 Q29 338 182 287 Q424 227 785 209 L944 217 C1170 278 1201 365 1344 425 L1344 517 C1340 584 1183 543 1083 604 C1007 660 1095 655 1028 689 Q915 730 700 760 C499 776 277 750 135 699 Q22 648 22 468Z';
const fence =
    'M0 71 L298 91 Q541 103 786 101 V197 Q290 200 0 266Z M792 101 H833 V147 L821 147 L805 184 V196 H792Z M1024 100 L1344 96 V268 Q1229 224 1040 198Z';

const skies = {
    day: ['#90cce0', '#c9e3dd', '#fff5ce'],
    mist: ['#7eadd1', '#ccddea', '#efe3db'],
    sea: ['#6db6d3', '#9cd6e6', '#fbedcc'],
    gold: ['#ef9481', '#ffc58e', '#ffe5ab'],
    shade: ['#93c4c3', '#d7e4bf', '#fff5c6'],
    dusk: ['#383766', '#645995', '#dd8f99']
};

function sky(b, place, focus) {
    const { ctx, box, range, pick, wash, oval, halo } = b;
    const night = place.light === 'dusk';
    const sunset = place.light === 'gold';
    ctx.save();
    ctx.clip(new Path2D(skyline));
    const colour = skies[place.light];
    box(0, 0, 1344, 103, wash(0, sunset ? 65 : night ? 77 : 72, ...colour));
    if (night) {
        for (let i = 0; i < 145; i++) {
            const x = range(0, 1344),
                y = range(1, 62);
            const radius = range(0.35, 1.12);
            oval(x, y, radius, radius, '#fff9dabb');
            if (radius > 1) {
                box(x - 0.42, y - 3.2, 0.84, 6.4, '#fff6daae');
                box(x - 2.5, y - 0.48, 5, 0.96, '#fff6daae');
                halo(x, y, 7, 7, '#ffd08552');
            }
        }
    }
    if (night || sunset) {
        const x = focus + pick([-1, 1]) * range(34, 49);
        const y = night ? 22 : 36;
        halo(x, y, night ? 89 : 196, night ? 70 : 125, night ? '#ffe3bb50' : '#fff8c575');
        const r = night ? 17 : 22;
        ctx.fillStyle = '#fff6c4';
        ctx.beginPath();
        if (night && pick([true, true, false])) {
            ctx.arc(x, y, r, -1.47, 0.93, true);
            ctx.bezierCurveTo(
                x - r * 0.49,
                y + r * 0.9,
                x - r * 0.86,
                y - r * 0.46,
                x + r * Math.cos(-1.47),
                y - r * Math.sin(1.47)
            );
        } else ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    // Overlapping strokes over a broad wash leave a soft, broken edge.
    for (let i = 0; i < (night ? 6 : 15); i++) {
        const x = range(-35, 1380),
            y = range(3, 51);
        const w = range(39, 150),
            h = range(5, 19);
        const fill = night ? '#f9acb118' : sunset ? '#fff7cf4e' : '#fffdf837';
        halo(x, y, w, h * 1.6, fill);
        for (let j = 0; j < 19; j++) {
            const u = range(-1, 1);
            const v = h * (1 - u * u);
            oval(
                x + u * w * 0.73,
                y + v * range(-0.43, 0.35),
                w * range(0.06, 0.36),
                0.3 + v * range(0.08, 0.53),
                fill,
                range(-0.14, 0.05)
            );
        }
    }
    horizon(b, place, focus);
    // Scumble the paint with speckles of exposed paper.
    for (let i = 0; i < 5400; i++) {
        box(
            range(0, 1344),
            range(0, 100),
            range(0.5, 3.4),
            range(0.7, 1.9),
            pick(['#57342b0e', '#fff6c921', '#fffbec27'])
        );
    }
    ctx.restore();
}

function cottageLight(b, place) {
    const { ctx, pick, box, halo, line, trace } = b;
    const night = place.light === 'dusk';
    const shutters = {
        day: ['#bd6043', '#868c55', '#367b72'],
        sea: ['#327c97', '#a54734'],
        shade: ['#78914c', '#9c623b'],
        gold: ['#79759b', '#598389'],
        mist: ['#aa5053', '#865132'],
        dusk: ['#554975', '#426489']
    };
    const colour = pick(shutters[place.light]);
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = 0.74;
    ctx.fillStyle = colour;
    const boards = new Path2D(
        'M834 96 H896 L966 35 L1021 87 V186 H1006 L1009 204 H995 V82 H933 V205 H922 L925 190 L897 189 L894 196 L881 193 L885 164 L865 158 L860 166 L853 161 L844 191 H839 L846 172 L836 148 H834Z'
    );
    boards.rect(847, 96, 38, 41);
    ctx.fill(boards, 'evenodd');
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = night ? 0.61 : 0.3;
    ctx.fillStyle = colour;
    ctx.fill(new Path2D('M825 88 L903 29 L962 26 L892 91Z'));
    ctx.restore();
    if (night || place.light === 'gold') {
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        box(849, 98, 33, 38, night ? '#ffb04bcd' : '#ffc85a71');
        halo(864, 117, 46, 46, night ? '#ffbd4999' : '#ffe78c72');
        halo(953, 145, 47, 91, night ? '#ffac3da9' : '#ffe59455');
        trace([935, 204, 982, 206, 1074, 279, 954, 253], night ? '#ffdb7254' : '#ffce6235');
        ctx.restore();
        line([866, 99, 866, 135], '#6b4c38', 2.4);
        line([849, 115, 881, 115], '#6b4c38', 2.1);
    }
    dressCottage(b, place, colour);
}

// A transparent wash of colour leaves the original grass, path and wood
// grain intact. Only the distant landscape replaces any of the artwork.
export function paintLandscape(ctx, cottage, place, random, focus) {
    const b = brushes(ctx, random);
    focus ??= b.range(257, 641);
    ctx.drawImage(cottage, 0, 0, 1344, 768);
    ctx.save();
    ctx.lineJoin = ctx.lineCap = 'round';
    const night = place.light === 'dusk',
        gold = place.light === 'gold';
    const shade = place.light === 'shade';
    const fences = {
        day: ['#b39c65', '#bacacf'],
        sea: ['#68a5ad', '#9ebfd6'],
        gold: ['#c68743', '#ba854d'],
        mist: ['#90a5bb', '#849999'],
        shade: ['#99703d', '#71816b'],
        dusk: ['#685980', '#624974']
    };
    ctx.save();
    ctx.globalCompositeOperation = 'color';
    ctx.globalAlpha = night || place.light === 'sea' ? 0.56 : 0.34;
    ctx.fillStyle = b.pick(fences[place.light]);
    ctx.fill(new Path2D(fence));
    ctx.restore();
    if (night || gold || shade) {
        ctx.globalCompositeOperation = 'multiply';
        b.box(
            0,
            0,
            1344,
            768,
            night
                ? b.wash(0, 768, '#7475ac', '#7392b6', '#546d9f')
                : gold
                  ? b.wash(60, 680, '#fff5c4', '#ffe1ad')
                  : '#e6ebcd'
        );
        ctx.globalCompositeOperation = 'source-over';
        if (night) b.box(0, 0, 1344, 768, '#4443803a');
    }

    ctx.save();
    ctx.clip(new Path2D(meadow));
    ctx.globalCompositeOperation = 'color';
    const lawns = {
        day: '#b0be57',
        sea: '#71a992',
        mist: '#86b378',
        gold: '#e6b745',
        shade: '#96a454',
        dusk: '#457492'
    };
    ctx.globalAlpha = night ? 0.77 : 0.36;
    b.box(0, 180, 1344, 588, lawns[place.light]);
    ctx.globalCompositeOperation = 'multiply';
    ctx.globalAlpha = 1;
    b.box(0, 193, 1344, 581, b.wash(205, 704, '#4b563d57', '#91a14008', '#839a6822', '#485e3747'));
    if (shade || gold) {
        // Broken light cast by trees outside the frame.
        for (const side of [0, 1344]) {
            for (let i = 0; i < 68; i++) {
                const y = b.range(217, 747);
                const x = side + b.range(-309, 309) + Math.cos(y / 78) * 74;
                b.halo(x, y, b.range(54, 159), b.range(21, 68), shade ? '#32674938' : '#8d574722');
            }
        }
    }
    ctx.restore();
    sky(b, place, focus);
    cottageLight(b, place);
    if (night) festoon(b);
    ctx.restore();
}

// A strand of warm bulbs around the posts. Each run sags with its span,
// and the little shades hang vertically on the slope of the wire.
function festoon(b) {
    const { range, pick, halo, oval, line, box } = b;
    const palette = pick([
        ['#ffcc68', '#fff59d'],
        ['#ffa389', '#fae07e', '#fdb75d'],
        ['#ffdf97', '#fcf6c1']
    ]);
    const start = pick([0, 110, 299]);
    for (const [x, y, right, top] of [
        [0, 79, 110, 87],
        [110, 87, 299, 98],
        [299, 98, 444, 103],
        [444, 103, 606, 104],
        [606, 104, 787, 101],
        [1023, 104, 1137, 103],
        [1137, 103, 1274, 104],
        [1274, 104, 1344, 99]
    ]) {
        if (x < start) continue;
        const sag = range(0.09, 0.23) * (right - x);
        const droop = t => y + (top - y) * t + 4 * sag * t * (1 - t);
        const points = [];
        for (let i = 0; i <= 16; i++) points.push(x + ((right - x) * i) / 16, droop(i / 16));
        line(points, '#322947', 2);
        const count = Math.round((right - x) / range(32, 47));
        for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const px = x + (right - x) * t,
                py = droop(t);
            const colour = palette[i % palette.length];
            const h = range(7, 14);
            line([px, py, px, py + h], '#423051', 1.6);
            box(px - 3, py + h - 4, 6, 4, '#392a46');
            halo(px, py + h + 4, 24, 26, colour + 'aa');
            halo(px, py + h + 4, 13, 13, colour + '91');
            oval(px, py + h + 4, 4, 5.5, colour);
            oval(px, py + h + 4, 2.9, 4, '#fff7d4');
        }
    }
}
