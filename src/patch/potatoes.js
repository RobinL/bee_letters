const stage = (t, start, end) => Math.min(1, Math.max(0, (t - start) / (end - start)));

// Below the surface, shoots are pale and fleshy. Each thread can be
// branched at the moment its growing tip reaches a particular node.
function thread(lines, from, bend, end, width, until) {
    function point(p) {
        const u = 1 - p;
        return {
            x: u * u * from.x + 2 * u * p * bend.x + p * p * end.x,
            y: u * u * from.y + 2 * u * p * bend.y + p * p * end.y,
            at: u * from.at + p * until
        };
    }
    lines.push((ctx, t) => {
        if (t <= from.at) return;
        const p = stage(t, from.at, until);
        const { x, y } = point(p);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(from.x + p * (bend.x - from.x), from.y + p * (bend.y - from.y), x, y);
        if (width > 1.5) {
            ctx.lineWidth = width + 1.2;
            ctx.strokeStyle = '#5c381eb9';
            ctx.stroke();
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = width > 1.5 ? '#cca475' : width > 0.8 ? '#ffe0a595' : '#ffe9b575';
        ctx.stroke();
        if (width > 1.5) {
            ctx.lineWidth = width * 0.47;
            ctx.strokeStyle = '#ffe5aa';
            ctx.stroke();
        }
    });
    return point;
}

// Adventitious roots run down from the underground nodes. Their fine
// side roots stay visible in the cutaway as the tubers swell above them.
function roots(lines, stem, width, range, side) {
    for (let i = 0; i < 6; i++) {
        const node = stem(0.15 + i * 0.138);
        const sign = i % 2 ? side : -side;
        const x = sign * width * range(0.106, 0.426);
        const y = range(i < 3 ? 69 : 39, 86);
        const at = node.at + range(0.041, 0.172);
        const root = thread(lines, { ...node, at }, { x: x * range(0.35, 1.19), y: node.y + range(3, 14) },
            { x, y }, range(0.76, 1.27), at + 0.36);
        for (let j = 0; j < 3; j++) {
            const start = root(range(0.186, 0.366) + j * 0.222);
            const dx = (j % 2 ? -sign : sign) * range(3, 7);
            thread(lines, start, { x: start.x + dx, y: start.y + 1 },
                { x: start.x + dx, y: Math.min(87, start.y + range(7, 16)) }, 0.69, start.at + 0.16);
        }
    }
}

// The seed potato is spent as its stored starch feeds the first shoots.
// Hold its upper edge still under the eyes while the skin shrivels.
function seedPotato(ctx, t, seed, depth) {
    const old = stage(t, 0.24, 0.82);
    const h = Math.min(23, 35 * seed.height / seed.width) * stage(t, 0, 0.026);
    const w = h * seed.width / seed.height * (1 - old * 0.58);
    const size = h * (1 - old * 0.75);
    ctx.save();
    ctx.globalAlpha = 1 - old * 0.71;
    ctx.drawImage(seed, -w / 2, depth - size * 0.16, w, size);
    ctx.restore();
}

// Look for room in the soil for each daughter potato. Keep the outline
// of the bed clear and try a smaller tuber if its neighbours are close.
function positions({ width, cultivar: key = 'potato' }, tuber, brush, side) {
    const { range, pick } = brush;
    const count = pick([3, 4, 4, 5]);
    const ratio = tuber.width / tuber.height;
    const picks = [];
    for (let i = 0; i < count; i++) {
        const sign = i % 2 ? -side : side;
        const angle = range(-0.34, 0.34);
        let h = Math.min(25, width * (range(0.353, 0.398) - 0.026 * i) / ratio);
        const a = Math.abs(Math.cos(angle)), b = Math.abs(Math.sin(angle));
        let best, room = 0;
        for (let attempt = 0; attempt < 42; attempt++) {
            if (attempt === 21) h *= 0.84;
            const rx = h * (a * ratio + b) / 2, ry = h * (a + b * ratio) / 2;
            const x = sign * range(width * 0.126, width * 0.478 - rx);
            const y = range(13 + ry, i === 0 ? 45 : 85 - ry);
            const gap = picks.reduce((min, p) => {
                const avg = (p.height + h) / 2;
                return Math.min(min, Math.hypot((p.x - x) / (avg * ratio + 2), (p.y - y) / (avg + 2)));
            }, Infinity);
            if (gap > room) {
                best = { x, y, key, height: h, angle };
                room = gap;
            }
            if (room >= 1.02) break;
        }
        if (i >= 3 && room < 0.91) break;
        picks.push(best);
    }
    return picks;
}

function daughters(lines, stems, picks, tuber, range, depth) {
    const ratio = tuber.width / tuber.height;
    const growth = picks.map((pick, i) => {
        const { x, y, height, angle } = pick;
        const attach = Math.sign(x) * height * ratio * 0.34;
        const tx = x - attach * Math.cos(angle), ty = y - attach * Math.sin(angle);
        const node = stems[i % 2](stage(depth - ty + range(3, 16), 0, depth) * 0.73 + 0.115);
        const at = 0.264 + i * 0.041 + range(-0.012, 0.02);
        const set = at + 0.21;
        // These lateral stems (stolons) arise from buds on the buried
        // shoot. Only their tips become storage organs.
        thread(lines, { ...node, at }, { x: tx + Math.sign(x) * 3, y: node.y - 3 },
            { x: tx, y: ty }, 1.76, set);
        const crumbs = Array.from({ length: 6 }, () => ({
            x: range(-0.34, 0.34), y: range(0.14, 0.39), r: range(0.7, 1.8)
        }));
        return (ctx, t, picked) => {
            if (t <= set) return;
            const p = stage(t, set, 0.958 + i * 0.01) ** 0.73;
            const w = height * ratio * p, h = height * p;
            const dug = picked?.has(pick);
            ctx.save();
            ctx.translate(tx + p * (x - tx), ty + p * (y - ty));
            ctx.rotate(angle);
            ctx.beginPath();
            ctx.ellipse(0, h * 0.1, w * 0.51, h * 0.47, 0, 0, Math.PI * 2);
            ctx.fillStyle = dug ? '#44221741' : '#39180966';
            ctx.fill();
            if (dug) {
                for (const dot of crumbs) {
                    ctx.fillStyle = dot.r > 1.4 ? '#522d1d8f' : '#f1be766b';
                    ctx.beginPath();
                    ctx.ellipse(dot.x * w, dot.y * h, dot.r * 1.3, dot.r, 0.2, 0, Math.PI * 2);
                    ctx.fill();
                }
            } else ctx.drawImage(tuber, -w / 2, -h / 2, w, h);
            ctx.restore();
        };
    });
    return (ctx, t, picked) => {
        for (const draw of growth) draw(ctx, t, picked);
    };
}

// Folded leaves travel with each growing tip until it forms flower buds.
function apex(brush, cane, leaflet) {
    const start = cane(0).at, end = cane(1).at;
    brush.custom((ctx, t) => {
        if (t <= start || t >= end + 0.043) return;
        const tip = cane(stage(t, start, end));
        const h = 12 * stage(t, start, start + 0.078) * (1 - stage(t, end, end + 0.043));
        for (const angle of [-0.54, 0.22]) {
            ctx.save();
            ctx.translate(tip.x, tip.y);
            ctx.rotate(angle);
            ctx.drawImage(leaflet, -h * 0.19, -h * 0.98, h * 0.38, h);
            ctx.restore();
        }
    });
}

// An odd-pinnate leaf has a large terminal leaflet, side pairs and tiny
// intercalary blades in the gaps between the larger ones.
function leaf(brush, plot, origin, sign, upper) {
    const { range, shoot, stamp } = brush;
    const { width, height } = plot;
    const reach = Math.min(width * 0.238 - sign * origin.x, range(15, 26));
    const end = { x: origin.x + sign * reach, y: origin.y - range(3, 10) - upper * 6 };
    const axis = shoot(origin, { x: origin.x + sign * reach * 0.5, y: end.y - 4 }, end, 1.6, 0.078);
    function blade(p, size, angle) {
        const length = Math.min(size, width * 0.46 - Math.abs(p.x), height + p.y + 1);
        stamp('potato-leaf', p, length, { angle, unfold: angle * 0.66, folded: true, duration: 0.102, anchorY: 0.98 });
    }
    const size = range(18.5, 23.4);
    const tilt = Math.atan2(reach, origin.y - end.y);
    for (let i = 0; i < 3; i++) {
        const small = i === 1;
        for (const side of [-1, 1]) {
            const p = axis(0.22 + i * 0.268 + range(-0.047, 0.047));
            blade(p, size * (small ? range(0.29, 0.42) : range(0.74, 0.91)),
                sign * (tilt + side * range(0.87, 1.33)));
        }
    }
    blade(axis(1), size, sign * (tilt + range(0.13, 0.36)));
}

// Small terminal cymes open in succession. Visitors land on the cone
// of yellow anthers. The flowers fade while the tubers continue to bulk.
function blossoms(brush, at, image, flowers, height, early) {
    const { range, custom } = brush;
    const count = early ? 3 : brush.pick([2, 3]);
    const slope = range(-9, 9);
    for (let i = 0; i < count; i++) {
        const u = i / (count - 1) - 0.5;
        const x = at.x + u * range(25, 32);
        let y = Math.max(10 - height, at.y - range(13, 17) + Math.abs(u) * 15 + slope * u);
        if (flowers.some(f => Math.hypot(x - f.x, y - f.y) < 11)) y += 13;
        const angle = range(-0.39, 0.39);
        const open = at.at + 0.098 + Math.abs(u) * 0.093;
        const close = open + range(0.122, 0.157);
        const h = range(15, 19) * (early ? 1 : 0.86);
        flowers.push({ x, y, open, close });
        custom((ctx, t) => {
            if (t <= at.at || t >= close + 0.037) return;
            const bud = stage(t, open - 0.049, open);
            const drop = stage(t, close, close + 0.037);
            const p = stage(t, at.at, open - 0.049);
            const tx = at.x + p * (x - at.x), ty = at.y + p * (y - at.y);
            ctx.save();
            ctx.globalAlpha = 1 - drop;
            ctx.strokeStyle = '#536539';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(at.x, at.y);
            ctx.quadraticCurveTo(at.x + u * p * 13, at.y - 4 * p, tx, ty);
            ctx.stroke();
            if (bud < 1) {
                const r = p * (1 - bud);
                ctx.beginPath();
                ctx.ellipse(tx, ty, 2.8 * r, 3.9 * r, u, 0, Math.PI * 2);
                ctx.fillStyle = '#89a23e';
                ctx.fill();
            }
            const size = h * bud * (1 - drop);
            const w = size * image.width / image.height * (0.21 + 0.79 * bud);
            ctx.translate(x, y);
            ctx.rotate(angle + drop);
            if (bud) ctx.drawImage(image, -w / 2, -size / 2, w, size);
            ctx.restore();
        });
    }
}

export function potatoes(plot, brush, art) {
    const { width, height, cultivar = 'potato' } = plot;
    const { range, shoot } = brush;
    const tuber = art(cultivar), seed = art('young-' + cultivar);
    const flower = art('potato-flower'), leaflet = art('potato-leaf');
    const lines = [], flowers = [], tips = [];
    const side = brush.pick([-1, 1]);
    const depth = range(54, 61);
    const stems = [side, -side].map((sign, i) => {
        const eye = { x: sign * 5, y: depth, at: i ? 0.07 : 0.02 };
        const surface = { x: sign * range(1.8, 6.2), y: 0 };
        const stem = thread(lines, eye, { x: sign * range(-3, 14), y: depth * 0.56 }, surface, 2.67, i ? 0.19 : 0.098);
        roots(lines, stem, width, range, sign);
        brush.pivot(surface, height);
        const tip = { x: sign * width * range(0.04, 0.15), y: -height * (i ? range(0.54, 0.65) : range(0.74, 0.81)) };
        const cane = shoot(stem(1), { x: sign * range(-5, 17), y: tip.y * 0.67 }, tip, 3.8, i ? 0.376 : 0.347);
        apex(brush, cane, leaflet);
        for (let j = 0; j < 5 - i; j++) {
            leaf(brush, plot, cane(0.064 + j * 0.188), j % 2 ? -sign : sign, j / 4);
        }
        // Young growth overtakes the spent terminal flower stalk.
        for (const d of [-1, 0, 1]) {
            const node = cane(d ? 0.94 : 1);
            brush.stamp('potato-leaf', { ...node, at: node.at + 0.13 }, d ? 13 : 17,
                { angle: d * 1.04 + range(-0.35, 0.35), duration: 0.21, folded: true });
        }
        tips.push(cane(1));
        return stem;
    });
    const canopy = brush.takeStems().reverse();
    // Keep the anthers in front of both leafy shoots for visiting bees.
    tips.forEach((tip, i) => blossoms(brush, tip, flower, flowers, height, !i));
    const picks = positions(plot, tuber, brush, side);
    const underground = daughters(lines, stems, picks, tuber, range, depth);
    return {
        harvest: picks[0], picks, flowers,
        paint(ctx, t, picked) {
            if (t <= 0) return;
            ctx.lineCap = 'round';
            seedPotato(ctx, t, seed, depth);
            for (const line of lines) line(ctx, t);
            underground(ctx, t, picked);
            // Part the shoots at the soil line when digging. The remaining
            // tubers stay exactly where they grew.
            const dug = picked ? picks.filter(pick => picked.has(pick)).length / picks.length : 0;
            for (const cane of canopy) {
                ctx.save();
                ctx.translate(cane.x, 0);
                ctx.rotate(Math.sign(cane.x) * (0.019 * stage(t, 0.87, 1) + dug * 0.035));
                ctx.scale(1, 1 - dug * 0.103);
                ctx.translate(-cane.x, 0);
                cane.paint(ctx, t);
                ctx.restore();
            }
            brush.paint(ctx, t);
        }
    };
}
