import { gardenRandom } from '../garden/planting.js';
import { grain } from './raftsArt.js';

const leaves = [
    ['#146055', '#53933b', '#bed940', '#ecf17c'],
    ['#095849', '#278251', '#90c336', '#ece27a'],
    ['#753a27', '#b45425', '#e49a34', '#f9e36f'],
    ['#235c39', '#68942d', '#dbd83a', '#fff19f'],
    ['#265752', '#399356', '#a0ca50', '#e6f59b']
];

// Paint the moving parts once. Each column holds a cradle, its two
// lengths of liana, a fork (two in the first column) and a hanging sprig.
export function paintSwings(textures, seed, seats, forks) {
    const key = 'jungle-swings';
    const atlas = textures.createCanvas(key, 408 * seats.length, 992);
    const ctx = atlas.context;
    const random = gardenRandom(seed ^ 0xa35c8261);
    const range = (a, b) => a + random() * (b - a);
    const pick = list => list[Math.floor(random() * list.length)];
    const ink = '#4f341f';
    const gold = '#ffe297';
    const bark = '#66451e';
    const olive = '#405624';

    function frame(name, x, y, w, h, pivot, paint) {
        const f = atlas.add(name, 0, 2 * x, 2 * y, 2 * w, 2 * h);
        f.customPivot = true;
        f.pivotX = 0.5;
        f.pivotY = pivot / h;
        ctx.save();
        ctx.beginPath();
        ctx.rect(2 * x + 1, 2 * y + 1, 2 * w - 2, 2 * h - 2);
        ctx.clip();
        ctx.setTransform(2, 0, 0, 2, 2 * x + w, 2 * (y + pivot));
        ctx.lineJoin = ctx.lineCap = 'round';
        paint();
        ctx.restore();
    }

    function line(path, colour, width, fill) {
        const p = typeof path === 'string' ? new Path2D(path) : path;
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(p);
        }
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke(p);
    }

    function wash(top, bottom, ...colours) {
        const g = ctx.createLinearGradient(0, top, 0, bottom);
        colours.forEach((c, i) => g.addColorStop(i / (colours.length - 1), c));
        return g;
    }

    function stamp(name, x, y, height, angle, width = 0.71 * height) {
        const origin = name === 'heart' ? 0.22 : name === 'orchid' ? 0.44 : 0.98;
        const art = textures.get('jungle-' + name).getSourceImage();
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.drawImage(art, -width / 2, -height * origin, width, height);
        ctx.restore();
    }

    function curl(x, y, side, size) {
        const path = new Path2D();
        path.moveTo(x, y);
        path.quadraticCurveTo(x + side * size * 2.8, y + size * 0.3, x + side * size * 2.25, y + size * 2);
        for (let i = 1; i < 55; i++) {
            const a = i * 0.19;
            const r = size * (1 - i / 59);
            path.lineTo(x + side * (size * 1.25 + r * Math.cos(a)), y + size * 2 + r * Math.sin(a));
        }
        line(path, olive, 1.49);
        line(path, '#b1be48', 0.62);
    }

    // A slender green shoot winds round the older woody stem. Hide the
    // back half of each turn and pick out the ridges with broken glints.
    function twine(height, bend, weight) {
        const at = t => [bend * Math.sin(t * Math.PI) * (1.8 * t - 0.44), -height * t];
        const path = new Path2D();
        path.moveTo(0, 0);
        for (let i = 1; i <= 24; i++) path.lineTo(...at(i / 24));
        line(path, '#54441e', weight);
        line(path, '#8b772b', weight - 1.36);
        ctx.save();
        ctx.translate(-weight * 0.18, 0);
        line(path, '#e6bf59', 0.88);
        ctx.restore();
        for (let i = 0, step; i < 1; i += step) {
            step = range(16, 31) / height;
            const a = at(i), b = at(Math.min(1, i + step));
            const [x, y] = at(i + step * 0.5);
            const vine = `M${a}Q${x + weight * 1.62} ${y} ${b}`;
            line(vine, '#526222', 1.42);
            line(vine, '#a2b335', 0.73);
            const twist = `M${a[0] - weight * 0.55} ${a[1] + 2}q-1.1 -3 ${weight} -5`;
            line(twist, olive, 2.58);
            line(twist, pick(['#adad3b', '#79982d', '#bfa441']), 1.62);
            if (random() < 0.7) line(twist, '#ebdb72', 0.55);
        }
        return at;
    }

    function binding(x, y, side, width) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(side * 0.19);
        for (let i = -2; i <= 2; i++) {
            const w = width + range(-0.72, 0.6);
            const p = `M${-w} ${i * 2.55}q${w * 1.2} 2.6 ${2 * w} -2.1`;
            line(p, ink, 3.75);
            line(p, '#c88c3a', 2.43);
            line(p, gold, 0.84);
        }
        ctx.restore();
    }

    function fork() {
        const at = twine(162, range(-23, 23), range(5.1, 6.7));
        let side = pick([-1, 1]);
        for (const t of [0.78, 0.64, 0.31, 0.13]) {
            const [x, y] = at(t + range(-0.05, 0.06));
            stamp('heart', x, y, range(20, 35), side * range(0.44, 1.26));
            side *= -1;
        }
        curl(...at(range(0.27, 0.5)), side, range(6, 10));
        binding(0, -1, side, 4.6);
        stamp(pick(['calathea', 'banana']), 0, -5, range(24, 35), side * range(0.66, 1.27));
        stamp('heart', 0, -6, range(22, 31), side * 1.17);
        if (random() < 0.37) stamp('orchid', side * 3, -6, 13, side * 0.54, 16);
    }

    function cord(h, side) {
        const at = twine(h, side * range(-3, 4), range(3.1, 3.8));
        // Below the fork keep the broad leaves above the picture. Smaller
        // shoots climb the outside edge all the way down to its knot.
        const high = 1 - range(24, 49) / h;
        stamp('heart', ...at(high), range(17, 25), side * 0.95);
        if (random() < 0.44) curl(...at(high + 0.06), -side, 5.8);
        for (let y = range(19, 57); y < h - 76; y += range(55, 115)) {
            const [x, top] = at(y / h);
            if (random() < 0.35) curl(x, top, side, 4.7);
            else {
                stamp('heart', x, top, range(12, 19), side * range(-1.14, -0.55));
                stamp('calathea', x, top, range(9, 15), side * range(0.95, 1.6));
            }
        }
    }

    // Map a flat piece of wicker onto the curved belly. The ribs draw in at
    // the foot of the cup and pass alternately over and under the weft.
    function wicker() {
        const at = (u, v) => [
            u * (76 - 7 * v - 26 * v * v),
            6 - 15.5 * u * u + v * (24 + 6 * u * u)
        ];
        const row = v => `M${at(-1, v)}Q0 ${21.5 + 18 * v} ${at(1, v)}`;
        const cup = new Path2D(row(0) + 'Q72.5 5.5 43 20.5Q0 39.5 -43 20.5Q-72.5 5.5 -76 -9.5Z');
        line(cup, ink, 1.66, wash(-5, 30, '#b66819', '#81421c', '#5a351f'));
        ctx.save();
        ctx.clip(cup);
        ctx.lineCap = 'butt';
        const slat = (u, a, b) => {
            const [x, y] = at(u, (a + b) / 2);
            return `M${at(u, a)}Q${x + u * 6.5 * (b - a) ** 2} ${y} ${at(u, b)}`;
        };
        const straw = Array.from({ length: 19 }, () => pick(['#d49642', '#c28030', '#eda94b', '#b07535']));
        for (const [i, colour] of straw.entries()) line(slat(i / 10 - 0.9, 0, 1), colour, 4.12);
        for (let n = 0; n < 4; n++) {
            const v = 0.19 + n * 0.22;
            line(row(v), '#693416', 5.65);
            line(row(v), n % 2 ? '#c17b2b' : '#dc9940', 4.82);
            line(row(v - 0.06), '#f9c76e', 1.36);
            for (let i = n % 2; i < 19; i += 2) {
                const u = i / 10 - 0.9;
                const p = slat(u, v - 0.123, v + 0.123);
                const w = (5.57 - 1.89 * v * v) * (1 - u * u * 0.28);
                line(p, '#78431f', w + 1.08);
                line(p, straw[i], w);
                line(slat(u - 0.012, v - 0.072, v + range(0.013, 0.079)), gold, w * 0.38);
            }
        }
        const shade = ctx.createRadialGradient(-18, 54, 35, -13, 66, 90);
        shade.addColorStop(0, '#3c140e91');
        shade.addColorStop(0.24, '#ffec9c1c');
        shade.addColorStop(0.44, '#88451b61');
        shade.addColorStop(1, '#3c150dbc');
        ctx.fillStyle = shade;
        ctx.fill(cup);
        ctx.restore();
        line(row(1), bark, 3.7);
        line(row(1), '#d8983f', 1.67);
        // Narrow diagonal stitches bind the folded blade to the cane rim.
        line(row(0), ink, 6.5);
        line(row(0), '#b56e2f', 5.1);
        line(row(-0.044), '#ffd67a', 2);
        for (let i = 0; i < 23; i++) {
            const u = i / 11 - 1;
            const p = `M${at(u, -0.11)}q-3 1 -2 5.7`;
            line(p, '#734319', 2.66);
            line(p, '#f0bd64', 1.5);
        }
    }

    function cradle(colour) {
        const [shadow, green, light, sun] = leaves[colour];
        ctx.save();
        ctx.scale(1, range(0.88, 1.04));
        wicker();
        ctx.restore();
        // One broad blade is folded up at either end. Draw the darker back
        // face, then the near lip, then the pale ribs radiating to each tip.
        const blade = 'M-93-24C-57-5-40-16-6-10Q29-15 50-12Q75-14 94-28' +
            'Q82-11 73-11Q0 16-73-11Q-87-15-93-24Z';
        line(blade, olive, 1.05, wash(-21, 6, light, green, shadow));
        for (let i = -12; i <= 12; i++) {
            const u = i / 12;
            const x = u * 68;
            const l = `M${x} ${-1 - u * u * 8}q${u * 9} -1 ${13 * u} ${range(-9, -5)}`;
            line(l, '#f5df8e88', 0.87);
        }
        const fold = 'M-93-24C-74-6-53-1-1 0C28-1 82-5 94-28' +
            'Q90-12 75-9Q0 19-75-9Q-89-12-93-24Z';
        line(fold, shadow, 1.19, wash(-17, 5, green, light, sun));
        for (let i = 0; i < 19; i++) {
            const u = (i - 9) / 9;
            line(`M${74 * u} ${3.9 - u * u * 13}q${u * 4} -1 ${u * 6} -3.7`, green, 0.8);
        }
        line('M-92-23C-74-6-53-1-1 0C28-1 82-5 93-27', sun, 1.38);
        for (const side of [-1, 1]) {
            stamp('heart', 76 * side, -10, range(16, 22), side * -0.72);
            stamp(pick(['banana', 'calathea']), 75 * side, -12, range(18, 25), side * range(0.66, 1.03));
            binding(76 * side, -11, side, 5.23);
        }
    }

    // The dangling ends seed a different small cluster on each cradle.
    // Orchids, white and violet stars, flame flowers and trailing berries.
    function flower(kind, x, y, size) {
        const spin = range(-0.42, 0.42);
        if (kind === 0) return stamp('orchid', x, y, size, spin, size * 1.2);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(spin);
        ctx.scale(size / 19, size / 19);
        if (kind === 2) {
            for (let n = 0; n < 7; n++) {
                const dx = 3.54 * Math.sin(n * 2.5), dy = n * 2.37;
                const skin = ctx.createRadialGradient(dx - 1, dy - 2, 0, dx, dy, 4);
                skin.addColorStop(0, '#fce9ff');
                skin.addColorStop(0.37, '#8561a2');
                skin.addColorStop(1, '#321d4c');
                line(`M${dx - 3.5} ${dy}a3.5 3.5 0 1 0 7 0a3.5 3.5 0 1 0-7 0`, '#32152e', 0.8, skin);
            }
        } else if (kind === 4) {
            for (let i = -2; i <= 2; i++) {
                ctx.save();
                ctx.rotate(i * 0.48);
                ctx.translate(0, range(-4, 1));
                line('M0 0Q-2 10-4 12Q-3 16 0 14Q4 16 4 12Q1 10 0 0Z', '#a03116', 0.9,
                    wash(0, 15, '#ffc134', '#ef330b', '#ffb122'));
                line('M-0.6 3L-1.8 12', '#ffe068', 0.89);
                ctx.restore();
            }
        } else {
            const purple = kind === 3;
            const petal = wash(0, -9, purple ? '#7820a4' : '#ffb433', purple ? '#deb3ff' : '#fffef3');
            for (let n = 0; n < 5; n++) {
                ctx.rotate(2 * Math.PI / 5);
                line('M0 0C-5-3-4-10 0-9Q6-9 0 0Z', purple ? '#60298d' : '#ae6e32', 0.9, petal);
                line('M0 0Q-1-3 0-8', '#fffbe9a3', 1.3);
            }
            line('M-2 0A2 2 0 1 0 2 0A2 2 0 1 0-2 0', '#aa5a14', 0.9, '#ffe251');
        }
        ctx.restore();
    }

    function sprig(side, colour) {
        ctx.scale(side, 1);
        line('M3-2Q17 21-6 42', olive, 1.7);
        curl(4, 5, 1, 6.3);
        for (let i = 0; i < 5; i++) {
            const t = (i + 1) / 6;
            const x = 3 + 28 * t - 37 * t * t;
            const y = -2 + 44 * t;
            stamp('heart', x, y, 21 - i * 1.9, i % 2 ? -0.82 : 0.95);
        }
        flower(colour, 6, 3, range(16, 20));
        if (colour !== 2) flower(colour, 13, 17, 11);
    }

    for (const [i, seat] of seats.entries()) {
        const x = i * 204;
        frame('seat' + i, x, 0, 204, 80, 38, () => cradle(seat.colour));
        for (let j = 0; j < 2; j++) {
            const h = Math.round(seat.y - forks[i + j].y - 8);
            frame('cord' + j + i, x + j * 56, 80, 56, h, h, () => cord(h, j ? 1 : -1));
        }
        frame('sprig' + i, x + 112, 424, 92, 72, 16, () => sprig(seat.side, seat.colour));
        frame('fork' + i, x + 112, 80, 92, 172, 152, fork);
    }
    frame('fork' + seats.length, 112, 252, 92, 172, 152, fork);
    // Lay a single wash over the whole atlas, preserving the cut edges.
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.globalAlpha = 0.78;
    ctx.fillStyle = ctx.createPattern(grain(seed), 'repeat');
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    ctx.restore();
    atlas.refresh();
    return key;
}
