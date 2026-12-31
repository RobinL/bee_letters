import { colourWash } from './botany.js';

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

export function makeTree(random, art, height, species) {
    const cherry = species === 'cherry';
    const pear = species === 'pear';
    const willow = species === 'willow';
    const range = (a, b) => a + (b - a) * random();
    const wood = [];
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

    return (ctx, t) => {
        if (t <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-134, -height, 268, height);
        ctx.clip();
        ctx.scale(height / 220, height / 220);
        ctx.lineJoin = 'round';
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
        for (const bud of harvest) {
            const size = bud.scale * phase(t, bud.start, 0.14);
            if (!size) continue;
            ctx.save();
            ctx.translate(bud.x, bud.y);
            ctx.scale(size, size);
            ctx.rotate(bud.angle);
            ctx.drawImage(budImage, -10, -12, 20, 20);
            ctx.restore();
        }
        ctx.restore();
    };
}
