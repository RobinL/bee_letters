import { colourWash, makeBrush } from './botany.js';

// An orchard in 220 local units. Forks remember when the parent reaches them;
// a shoot, its leaves and finally its fruit can then grow in a single pass.
const phase = (t, start, duration) => Math.min(1, Math.max(0, (t - start) / duration));

function tile(width, height, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    draw(canvas.getContext('2d'));
    return canvas;
}

function fruit(ctx, pear) {
    ctx.strokeStyle = '#59462f';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, -3);
    ctx.quadraticCurveTo(1, -8, -2, -10);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(3, -8, 4.5, 2, -0.48, 0, 2 * Math.PI);
    ctx.fillStyle = '#7c963c';
    ctx.fill();
    ctx.stroke();
    const colour = ctx.createRadialGradient(-2, -2, 0, 0, 0, 7);
    colour.addColorStop(0, pear ? '#fff99a' : '#ff9a64');
    colour.addColorStop(0.54, pear ? '#e4cb4e' : '#de5038');
    colour.addColorStop(1, pear ? '#c98e3e' : '#9c3731');
    ctx.fillStyle = colour;
    ctx.beginPath();
    if (pear) {
        ctx.moveTo(0, -7);
        ctx.bezierCurveTo(-3, -7, -2, -3, -5, 1);
        ctx.bezierCurveTo(-10, 10, 9, 10, 5, 1);
        ctx.bezierCurveTo(2, -4, 3, -7, 0, -7);
    } else {
        ctx.moveTo(0, -5);
        ctx.bezierCurveTo(-9, -9, -8, 8, 0, 6);
        ctx.bezierCurveTo(6, 8, 11, -9, 0, -5);
    }
    ctx.fill();
    ctx.lineWidth = 0.8;
    ctx.strokeStyle = '#76432e';
    ctx.stroke();
    ctx.fillStyle = '#fffbc2';
    ctx.beginPath();
    ctx.ellipse(-3, pear ? 1 : -2, 0.85, 1.6, 0.4, 0, 2 * Math.PI);
    ctx.fill();
}

function foliage(image, colour, wash) {
    return colourWash(image, colour, 1, wash, 112, 96);
}

function blossom(ctx) {
    for (let i = 0; i < 5; i++) {
        ctx.rotate(Math.PI * 0.4);
        ctx.beginPath();
        ctx.ellipse(0, -2.6, 2.15, 2.8, 0, 0, 2 * Math.PI);
        ctx.fillStyle = i % 2 ? '#fff4dd' : '#ffdae0';
        ctx.fill();
        ctx.lineWidth = 0.45;
        ctx.strokeStyle = '#c75f71';
        ctx.stroke();
    }
    ctx.fillStyle = '#dc8035';
    ctx.beginPath();
    ctx.arc(0, 0, 1.6, 0, 2 * Math.PI);
    ctx.fill();
}

function willowSpray(random, shade) {
    return tile(52, 125, ctx => {
        ctx.lineWidth = 0.7;
        for (const side of [-1, 1, 0]) {
            let x = 26;
            const length = side ? 10 + Math.floor(random() * 7) : 19;
            const curve = random() * 8;
            for (let i = 1; i <= length; i++) {
                const dx = 26 + side * Math.min(i * 2, 12) + Math.sin(i * 0.41) * curve;
                ctx.beginPath();
                ctx.moveTo(x, (i - 1) * 6);
                ctx.lineTo(dx, i * 6);
                ctx.strokeStyle = '#66703e';
                ctx.stroke();
                x = dx;
                ctx.save();
                ctx.translate(x, i * 6);
                ctx.rotate((0.18 + random() * 0.67) * (i % 2 ? -1 : 1));
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(-4.5, 5, 1, 11);
                ctx.quadraticCurveTo(4, 3, 0, 0);
                ctx.fillStyle = random() < 0.3 ? '#a7ba62' : shade;
                ctx.fill();
                ctx.strokeStyle = '#536837aa';
                ctx.stroke();
                ctx.restore();
            }
        }
    });
}

// Trace the two edges of a tapered limb, then pencil the grain along its length.
function bark(ctx, branches, cherry, t) {
    const visible = [];
    for (const samples of branches) {
        if (samples[0].start >= t) continue;
        const points = [];
        for (let i = 0; i < samples.length; i++) {
            const point = samples[i];
            const prev = samples[i - 1] || point;
            const f = i ? phase(t, prev.start, point.start - prev.start) : 1;
            points.push({
                x: prev.x + (point.x - prev.x) * f,
                y: prev.y + (point.y - prev.y) * f,
                dx: point.dx * phase(t, point.start, 0.2),
                dy: point.dy * phase(t, point.start, 0.2)
            });
            if (f < 1) break;
        }
        const path = new Path2D();
        for (const p of points) path.lineTo(p.x - p.dx, p.y - p.dy);
        for (let i = points.length - 1; i >= 0; i--) {
            const p = points[i];
            path.lineTo(p.x + p.dx, p.y + p.dy);
        }
        path.closePath();
        visible.push({ path, points });
        ctx.strokeStyle = cherry ? '#503333' : '#59412e';
        ctx.lineWidth = 1.85;
        ctx.stroke(path);
    }
    for (const { path, points } of visible) {
        ctx.fillStyle = cherry ? '#875750' : '#926541';
        ctx.fill(path);
        for (const line of [-0.56, -0.15, 0.62]) {
            ctx.beginPath();
            for (const [i, p] of points.entries()) {
                const side = line + 0.16 * Math.sin(i * 1.2 + line);
                ctx.lineTo(p.x + p.dx * side, p.y + p.dy * side);
            }
            ctx.strokeStyle = line < -0.2 ? '#ffd28d85' : '#42281d70';
            ctx.lineWidth = line < -0.2 ? 1.45 : 0.7;
            ctx.stroke();
        }
    }
}

function orchard({ random, range, art, species, branch, wood, flowers, later }) {
    const cherry = species === 'cherry';
    const pear = species === 'pear';
    const willow = species === 'willow';
    const behind = [];
    const above = [];
    const harvest = [];
    const oak = art('oak');
    const lime = art('lime');
    const leaves = cherry
        ? [foliage(lime, '#c76e8b', '#80345040'), foliage(lime, '#ff9ba9', '#ffdfcb38')]
        : willow ? [foliage(oak, '#8a9e42', '#c5c66042'), lime]
            : [oak, foliage(oak, pear ? '#6e974d' : '#9ca944', '#e9de7f31')];
    const sprays = willow && ['#647e44', '#94a74d', '#b2be5f'].map(colour => willowSpray(random, colour));
    const budImage = !willow && tile(40, 40, ctx => {
        ctx.translate(20, 24);
        ctx.scale(2, 2);
        if (cherry) blossom(ctx);
        else fruit(ctx, pear);
    });

    function crown(tip, size, front) {
        const { x, y, start } = tip;
        const bright = random() < (cherry ? 0.55 : willow ? 0.82 : pear ? 0.14 : 0.32);
        const w = Math.min(size * range(0.95, 1.24), 2 * (113 - Math.abs(x)));
        const h = Math.min(size * range(0.79, 1.08), 2 * (220 + y));
        const layer = front ? above : behind;
        layer.push({ image: leaves[+bright], x, y, w, h, start, flip: random() < 0.5 });
        if (willow) {
            for (const side of [-1, 0, 1]) {
                const dx = x + w * side * 0.24;
                const length = Math.min(-y - 12, range(51, 139));
                layer.push({
                    image: sprays[Math.floor(random() * sprays.length)], x: dx, y,
                    w: Math.min(range(26, 44), 2 * (114 - Math.abs(dx))),
                    h: length, start: start + range(0.06, 0.15), hanging: true
                });
            }
        } else {
            const count = cherry ? 6 : 1 + Math.floor(random() * 2);
            const angle = random() * Math.PI;
            for (let i = 0; i < count; i++) {
                const a = angle + 2.4 * i;
                const r = range(0.13, 0.39);
                const px = x + w * r * Math.sin(a);
                const py = Math.max(-205, y + h * r * Math.cos(a));
                if (harvest.some(b => Math.hypot(b.x - px, b.y - py) < (cherry ? 7 : 19))) continue;
                harvest.push({
                    x: px, y: py,
                    scale: range(0.65, 1.15), angle: range(-0.45, 0.45),
                    start: 0.56 + 0.3 * start + random() * 0.08
                });
            }
        }
    }

    // Pears keep a high central leader. Weeping branches arch over the trunk,
    // while apples and flowering cherries form a low, open goblet.
    const widths = pear ? [42, 36, 24] : willow ? [80, 59] : cherry ? [80, 65, 45] : [67, 56, 32];
    const lean = range(-15, 15);
    const spread = range(0.86, 1);
    let fork = { x: 0, y: 0, start: 0 };
    for (let i = 0; i < widths.length; i++) {
        const rise = willow ? 79 + i * 45 : pear ? 40 + i * 36 : cherry ? 59 + i * 30 : 47 + i * 32;
        const trunk = branch(fork, lean + range(-7, 7), -rise, 9 - 2.4 * i, range(-7, 7), 0.33);
        fork = trunk[8];
        for (const side of [-1, 1]) {
            const x = side * widths[i] * range(0.86, 1.08) * spread + lean * 0.23;
            const y = -rise - (willow ? range(48, 64) : cherry ? range(49, 67) : range(38, 62));
            const base = trunk[random() < 0.5 ? 6 : 8];
            const bend = side * (willow ? range(20, 34) : range(-13, 10));
            const arm = branch(base, x, y, 4.8 - i, bend);
            const shoot = branch(arm[5], x * 0.65 + range(-9, 9), Math.max(-192, y - range(6, 24)), 2.6, range(-8, 8));
            crown(arm[8], pear ? 55 : 72, true);
            crown(shoot[8], range(48, 73), false);
            if (!willow && (i === 1 || (!cherry && i === 0))) {
                const twig = branch(trunk[6], lean + side * range(6, 28), y + range(-8, 3), 2.5, range(-8, 8));
                crown(twig[8], range(54, 69), i === 1 && side > 0);
            }
        }
    }
    const leader = branch(fork, lean + range(-14, 14), -187, willow ? 4 : 2.8, range(-9, 9));
    crown(leader[8], 72, true);

    // The position belongs to a real branch tip in either wave of growth.
    // Paint the second crop on its own layer, with the same hinge as the tree.
    const first = [], second = [];
    for (const [i, bud] of harvest.entries()) {
        const late = later && i % 3 === 1;
        (late ? second : first).push(bud);
        if (cherry && i % 4 === 0) {
            (late ? later.flowers : flowers).push(bud);
        }
    }
    function drawBuds(ctx, t, buds, delayed = false) {
        for (const bud of buds) {
            const start = delayed ? (bud.start - 0.53) * 1.29 : bud.start;
            const size = bud.scale * phase(t, start, delayed ? 0.39 : 0.14);
            if (!size) continue;
            ctx.save();
            ctx.translate(bud.x, bud.y);
            ctx.scale(size, size);
            ctx.rotate(bud.angle);
            ctx.drawImage(budImage, -10, -12, 20, 20);
            ctx.restore();
        }
    }
    if (later) later.paint = (ctx, t) => drawBuds(ctx, t, second, true);

    return (ctx, t) => {
        function paintLeaves(layer) {
            for (const { image, x, y, w, h, start, flip, hanging } of layer) {
                const growth = phase(t, start, 0.26);
                if (!growth) continue;
                ctx.save();
                ctx.translate(x, y);
                const spread = hanging ? Math.sqrt(growth) : growth;
                ctx.scale((flip ? -1 : 1) * spread, growth);
                ctx.drawImage(image, -w / 2, hanging ? 0 : -h / 2, w, h);
                ctx.restore();
            }
        }
        paintLeaves(behind);
        bark(ctx, wood, cherry, t);
        paintLeaves(above);
        drawBuds(ctx, t, first);
    };
}

// A rowan carries its berries on a fan of short stalks just below the leaves.
function berryCluster(range) {
    return tile(54, 52, ctx => {
        ctx.translate(27, 1);
        ctx.scale(2, 2);
        const berries = Array.from({ length: 9 }, (_, i) => ({
            x: 6 * (i % 3 - 1) + range(-2.1, 2.1),
            y: 8 + Math.floor(i / 3) * 5 + range(-1.6, 1.6)
        }));
        ctx.strokeStyle = '#715338';
        for (const { x, y } of berries) {
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(x, 2, x, y);
            ctx.stroke();
        }
        for (const { x, y } of berries) {
            ctx.beginPath();
            ctx.arc(x, y, range(2.6, 3.5), 0, 2 * Math.PI);
            ctx.fillStyle = range(0, 1) < 0.6 ? '#e64525' : '#fa7825';
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffe696';
            ctx.fillRect(x - 1.4, y - 1.9, 1.8, 1.4);
        }
    });
}

// Crop the grain of a single painted petal into a long, blush-tipped tepal.
function magnoliaPetal(cup, shade) {
    return tile(36, 60, ctx => {
        ctx.beginPath();
        ctx.moveTo(19, 59);
        ctx.bezierCurveTo(-2, 51, -7, 17, 21, 1);
        ctx.bezierCurveTo(38, 16, 40, 42, 19, 59);
        ctx.strokeStyle = '#8e4e59';
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.clip();
        ctx.drawImage(cup, -42, -9, 127, 103);
        const wash = ctx.createLinearGradient(1, 12, 21, 54);
        wash.addColorStop(0, '#fffceefe');
        wash.addColorStop(0.46, '#fff4e2b2');
        wash.addColorStop(1, shade);
        ctx.fillStyle = wash;
        ctx.fillRect(0, 0, 36, 60);
        ctx.strokeStyle = '#bb3e6955';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(18, 58);
        ctx.quadraticCurveTo(12, 41, 18, 18);
        ctx.stroke();
    });
}

function floweringTree({ random, range, art, branch, wood, species, flowers: sites, later }) {
    const rowan = species === 'rowan';
    const colours = rowan ? { berries: berryCluster(range) } : {
        petal: magnoliaPetal(art('head-tulip'), '#ad2350'),
        ivory: magnoliaPetal(art('head-tulip'), '#e78297')
    };
    const source = key => colours[key] ?? art(key);
    const { stamp, paint } = makeBrush(random, source, 0);
    const flush = later && makeBrush(random, source, 0);
    if (flush) later.paint = flush.paint;
    const terminals = [];
    const lean = range(-11, 11);
    const trunk = branch({ x: 0, y: 0, start: 0 }, lean, rowan ? -88 : -53, rowan ? 6 : 8, range(-8, 8), 0.4);

    // The magnolia forks close to the ground. A rowan opens into an airy,
    // flatter crown on a longer trunk. Spurs alternate along each bough.
    for (let i = -2; i <= 2; i++) {
        const side = Math.sign(i) || 1;
        const x = i * range(33, 40) + lean * 0.45;
        const y = i === 0 ? -192 : -186 + Math.abs(i) * (rowan ? 23 : 34) + range(-15, 15);
        const base = trunk[8 - Math.abs(i) - (i > 0 ? 1 : 0)];
        const arm = branch(base, x, y, rowan ? 2.7 : 3.8, side * range(-20, 7));
        terminals.push(arm[8]);
        for (let j = 0; j < 3; j++) {
            const origin = arm[j * 2 + (random() < 0.5 ? 3 : 4)];
            const sign = j % 2 ? -side : side;
            const dx = Math.max(-82, Math.min(82, origin.x + sign * range(13, 38)));
            const dy = Math.max(-189, origin.y - range(18, 43));
            const shoot = branch(origin, dx, dy, 1.38, range(-8, 8));
            terminals.push(shoot[8]);
        }
    }
    const flowers = [];
    for (const { x, y, start } of terminals) {
        const point = { x, y, at: start };
        for (const side of [-1, 1]) {
            const length = Math.min(219 + y, rowan ? range(24, 35) : range(19, 30));
            const angle = side * range(0.62, 1.42);
            stamp(rowan ? 'leaf-sprig' : 'leaf-lance', point, length,
                { width: length * 0.5, angle, unfold: angle / 2 });
            if (rowan) {
                stamp('leaf-sprig', point, length * 0.86, { width: length * 0.4, angle: angle + side });
            }
        }
        if (flowers.some(p => Math.hypot(x - p.x, y - p.y) < 18)) continue;
        flowers.push(point);
    }
    for (const [i, p] of flowers.entries()) {
        const late = flush && i % 3 === 1;
        const openBud = late ? flush.stamp : stamp;
        const point = { ...p, at: Math.min(0.81, (late ? 0.07 : 0.43) + p.at * 0.56 + random() * 0.08) };
        const angle = range(-0.48, 0.48);
        if (rowan) {
            openBud('berries', point, range(16, 28), { anchorY: 0, angle });
        } else {
            const size = range(17, 26);
            const open = range(0.4, 1.24);
            (late ? later.flowers : sites).push({
                x: point.x + size * Math.sin(angle) * 0.53,
                y: point.y - size * Math.cos(angle) * 0.53
            });
            for (const k of [0, -1, 1, -0.41, 0.41]) {
                openBud(Math.abs(k) === 1 ? 'ivory' : 'petal', point, k ? size * 0.83 : size,
                    { width: size * 0.47, angle: angle + k * open, unfold: k * open });
            }
        }
    }
    return (ctx, t) => {
        bark(ctx, wood, true, t);
        paint(ctx, t);
    };
}

function cypress({ random, range, art, branch, wood }) {
    const oak = art('oak');
    const tones = {
        shade: foliage(oak, '#396954', '#0a374358'),
        light: foliage(oak, '#7ca353', '#c0bd6340'),
        needles: colourWash(art('leaf-fern'), '#55915d', 1, '#30634949')
    };
    const { stamp, paint } = makeBrush(random, key => tones[key] ?? art(key), 0);
    const trunk = branch({ x: 0, y: 0, start: 0 }, range(-8, 8), -181, 6, range(-6, 6));
    const width = range(24, 38);
    // Pairs of steeply rising branches converge towards a single leader.
    for (let i = 1; i <= 8; i++) {
        const p = trunk[i];
        const taper = Math.sqrt((9 - i) / 8);
        for (const side of (i === 8 ? [0] : [-1, 1, 0])) {
            const x = p.x + side * width * taper * range(0.65, 1);
            const y = p.y - range(27, 41) * taper;
            const arm = branch(p, x, y, 1.75 * taper, -side * 6);
            const point = { x: arm[3].x, y: arm[3].y, at: arm[3].start * 1.32 };
            const length = Math.min((side ? 198 : 219) + point.y, range(51, 79) * taper + 14);
            const angle = side * range(0.09, 0.4) + range(-0.15, 0.15);
            const tone = random() < 0.36 ? 'oak' : side < 0 ? 'light' : 'shade';
            stamp(tone, point, length, { width: width * taper + 6, angle, unfold: angle });
            stamp('needles', { x, y, at: point.at + 0.04 }, length * 0.63,
                { width: length * 0.3, angle: angle + range(-0.35, 0.35) });
        }
    }
    return (ctx, t) => {
        bark(ctx, wood, false, t);
        paint(ctx, t);
    };
}

export function makeTree(random, art, height, species, repeat = false) {
    const range = (a, b) => a + (b - a) * random();
    const wood = [];
    // Sample a crooked, tapering bough. A side shoot can sprout from any sample.
    function branch(root, x, y, radius, bend, taper = 0.75) {
        const samples = [];
        const distance = Math.max(1, Math.hypot(x - root.x, y - root.y));
        const waviness = range(0.6, 2.5);
        for (let i = 0; i <= 8; i++) {
            const f = i / 8;
            const bow = Math.sin(Math.PI * f) * (bend + waviness * Math.sin(f * 10));
            const r = radius * (1 - f * taper) + (root.y === 0 ? 8 * (1 - f) ** 11 : 0);
            samples.push({
                x: root.x + (x - root.x) * f + (y - root.y) * bow / distance,
                y: root.y + (y - root.y) * f - (x - root.x) * bow / distance,
                dx: root.y === 0 ? r : (root.y - y) * r / distance,
                dy: root.y === 0 ? 0 : (x - root.x) * r / distance,
                start: root.start + distance * f / 400
            });
        }
        wood.push(samples);
        return samples;
    }

    const flowers = [];
    const later = repeat ? { flowers: [] } : null;
    const plan = { branch, range, random, art, wood, species, flowers, later };
    const paint = species === 'cypress' ? cypress(plan)
        : species === 'magnolia' || species === 'rowan' ? floweringTree(plan)
            : orchard(plan);
    const scale = height / 220;
    const fit = draw => (ctx, t) => {
        if (t <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-134, -height, 268, height);
        ctx.clip();
        ctx.scale(scale, scale);
        ctx.lineJoin = 'round';
        draw(ctx, t);
        ctx.restore();
    };
    const sites = buds => buds.map(({ x, y }) => ({ x: x * scale, y: y * scale, stem: 0 }));
    return {
        paint: fit(paint),
        flowers: sites(flowers),
        later: later && { paint: fit(later.paint), flowers: sites(later.flowers) }
    };
}
