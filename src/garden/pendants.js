// Each clump shares an outer wash and a contrasting inner skirt or cup.
const washes = {
    fuchsia: [
        ['#972d56', '#f4526f', '#ffc0b8', '#512e76', '#a56dd3'],
        ['#a33962', '#f17896', '#fff1dc', '#964979', '#ffdbef'],
        ['#ac3345', '#fa684f', '#ffcca4', '#771e63', '#cf4981']
    ],
    columbine: [
        ['#493e87', '#7874cc', '#cec9ff', '#9f74b3', '#fff8e7'],
        ['#385285', '#669cd3', '#bfedfb', '#8279b0', '#fffde1'],
        ['#8c3655', '#dd6276', '#ffb2a4', '#b87039', '#ffefad']
    ]
};

// Paint a single botanical part on a little square centred on its hinge.
// Even the smallest bud carries the same fine pencil lines as the big bells.
function paintPart({ range }, path, vein, shade, body, rim) {
    const image = document.createElement('canvas');
    image.width = image.height = 96;
    const ctx = image.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 48, 48);
    ctx.lineJoin = 'round';
    const wash = ctx.createRadialGradient(-3, 12, 0, 0, 9, 14);
    wash.addColorStop(0, rim);
    wash.addColorStop(0.54, body);
    wash.addColorStop(1, shade);
    const outline = new Path2D(path);
    ctx.fillStyle = wash;
    ctx.fill(outline);
    ctx.lineWidth = 1;
    ctx.strokeStyle = shade;
    ctx.stroke(outline);
    ctx.strokeStyle = rim;
    ctx.stroke(new Path2D(vein));
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 190; i++) {
        ctx.fillStyle = i % 2 ? '#fffbc838' : '#59294421';
        ctx.fillRect(range(-12, 12), range(0, 21), range(0.4, 1.5), range(0.4, 1.5));
    }
    return image;
}

function part(ctx, image, angle, width, length) {
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(width, length);
    ctx.drawImage(image, -24, -24, 48, 48);
    ctx.restore();
}

// The closed red sepals part and curl back as the pleated skirt fills.
function fuchsia(brush, [ink, red, light, shade, purple]) {
    const tube = paintPart(brush, 'M0 0Q3 0 2 5L4 13Q0 16 -4 13L-2 5Q-3 0 0 0',
        'M-1 5L-2 11', ink, red, light);
    const sepal = paintPart(brush, 'M-1 -2C-8 6 -5 11 3 19Q0 13 3 9Q6 3 1 -2Z',
        'M0 1Q-3 7 1 13', ink, red, light);
    const skirt = paintPart(brush, 'M0 0C-9 3 -3 9 -10 14Q-7 19 -3 17Q1 21 5 17Q9 18 11 14C5 13 10 5 0 0Z',
        'M-1 4Q-1 11 -5 15M2 7L2 16M5 11L7 14', shade, purple, '#fff1ef');
    return (ctx, open, flare) => {
        part(ctx, tube, 0, 1, 1);
        ctx.translate(0, 12);
        if (open > 0) {
            for (let i = -2; i <= 2; i++) {
                const x = i * 2.8 * open;
                const y = (27 - Math.abs(i) * 2.8) * open;
                ctx.beginPath();
                ctx.moveTo(0, 0);
                ctx.quadraticCurveTo(x, y * 0.6, x, y);
                ctx.lineWidth = 1.3;
                ctx.strokeStyle = ink;
                ctx.stroke();
                ctx.fillStyle = '#ffcb61';
                ctx.fillRect(x - 1, y - 0.5, 2, 2);
            }
            part(ctx, skirt, 0, open, Math.sqrt(open));
        }
        for (const side of [-1, 1]) part(ctx, sepal, -side * flare * open, side, 1);
        part(ctx, sepal, 0.12, 0.68, 0.94 - open * 0.48);
    };
}

// Five hooked nectar spurs behind a star of sepals. The pale petals open
// between the points of the star and expose the gold anthers last.
function columbine(brush, [ink, colour, light, shade, cream]) {
    const spur = paintPart(brush, 'M-4 0Q-2 19 4 19Q9 18 5 15Q2 16 4 0Z',
        'M-1 3L1 13', ink, colour, light);
    const star = paintPart(brush, 'M0 -2C-11 7 -4 13 0 21C3 14 11 6 0 -2Z',
        'M0 4L0 16M-2 6L-3 10', ink, colour, light);
    const cup = paintPart(brush, 'M0 0C-6 3 -10 13 -2 12Q7 15 5 8Q4 4 0 0',
        'M0 4L-2 10', shade, cream, '#fffeef');
    return (ctx, open, tilt) => {
        ctx.translate(0, 4);
        for (let i = -2; i <= 2; i++) part(ctx, spur, Math.PI + i * open * 0.52, 0.78, 0.46 + 0.46 * open);
        ctx.scale(1, tilt);
        for (let i = -2; i <= 2; i++) part(ctx, star, (i * 1.257 + 0.27) * open, 1, 1);
        if (open > 0) {
            for (let i = 0; i < 5; i++) part(ctx, cup, i * 1.257 + 0.9, open, open);
            ctx.scale(open, open);
            ctx.fillStyle = '#ab6039';
            ctx.beginPath();
            ctx.arc(0, 0, 5, 0, 2 * Math.PI);
            ctx.fill();
            for (let i = 0; i < 10; i++) {
                ctx.rotate(2.4);
                ctx.fillStyle = i % 2 ? '#f7aa28' : '#ffeb81';
                ctx.fillRect(-1, Math.sqrt(i) * 1.6, 2, 2.7);
            }
        }
    };
}

function nod({ custom, range }, flower, tip, size, side, bell, bud) {
    const angle = -side * (bell ? range(0.04, 0.27) : range(0.1, 0.63));
    const aspect = bell ? range(1.36, 1.89) : range(0.62, 0.94);
    const duration = Math.min(1 - tip.at, range(0.27, 0.39));
    custom((ctx, t) => {
        if (t <= tip.at) return;
        const age = Math.min(1, (t - tip.at) / duration);
        const open = bud ? 0 : Math.max(0, (age - 0.31) / 0.69);
        const scale = size / 40 * Math.sin(age * Math.PI / 2);
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.rotate(angle * (1.34 - age * 0.34));
        ctx.scale(scale, scale);
        flower(ctx, open * open * (3 - 2 * open), aspect);
        ctx.restore();
    });
}

export function pendants(brush, type, width, height, x = 0, y = 0) {
    const { range, shoot, leaf, pick } = brush;
    const bell = type === 'fuchsia';
    const flower = (bell ? fuchsia : columbine)(brush, pick(washes[type]));
    const count = Math.max(1, Math.min(3, Math.round(width / Math.max(45, height * 0.36))));
    const tall = Math.floor(range(0, count));
    const spacing = width / count;
    const lean = range(-0.12, 0.12) * spacing;
    const flowers = [];
    let highest;
    for (let i = 0; i < count; i++) {
        const h = height * (i === tall ? 1 : range(0.64, 0.85));
        const dx = (i - (count - 1) / 2) * spacing;
        const base = { x: x + dx * range(0.37, 0.74), y, at: range(0, 0.09) };
        const tip = { x: x + dx + lean, y: y - h * (bell ? 0.91 : 0.86) };
        const size = Math.min(45, h * range(0.22, 0.27), spacing * 0.59);
        brush.pivot(base, h);
        const bend = { x: base.x + spacing * range(-0.21, 0.21), y: y - h * 0.63 };
        const stem = shoot(base, bend, tip, Math.max(1.35, h * (bell ? 0.019 : 0.012)), 0.49, bell);
        if (i === tall) highest = tip;

        // Paired pointed leaves along a fuchsia cane, or low sprays of three
        // rounded leaflets on a columbine's much finer branching stalks.
        const side = pick([-1, 1]);
        const nodes = bell ? 7 : 4;
        for (let j = 0; j < nodes; j++) {
            const node = stem(0.13 + j * (bell ? 0.145 : 0.13));
            const sign = j % 2 ? side : -side;
            const length = Math.min(41, h * range(0.2, 0.29)) * (1 - j / nodes * 0.46);
            if (bell) {
                leaf('rose', node, length, sign * range(0.76, 1.36));
                leaf('rose', node, length * 0.8, -sign * range(0.56, 1.03));
            } else {
                const end = { x: node.x + sign * length * 0.6, y: node.y - length * 0.42 };
                const joint = shoot(node, { x: end.x, y: node.y }, end, 1.1, 0.11)(1);
                for (let k = -1; k <= 1; k++) leaf('round', joint, length, sign * 0.91 + k * 0.87);
            }
        }

        // Let the flower's weight pull down the very end of each branch.
        const forks = bell ? 4 : 3;
        for (let j = 0; j < forks; j++) {
            const sign = j % 2 ? -side : side;
            const leader = j === forks - 1;
            const bud = !leader && j === 1 && brush.random() < 0.6;
            const node = stem(leader ? 1 : (bell ? 0.565 : 0.4) + j * (bell ? 0.145 : 0.21));
            const d = size * (bud ? 0.59 : leader ? 1 : range(0.72, 0.91));
            // Check the centre of the open flower, including the drop from
            // the hook. A crowded fork can reach a little higher or wider.
            let end;
            let clearance = 0;
            for (let attempt = 0; attempt < 5 && clearance < 0.94; attempt++) {
                const reach = spacing * sign * (leader && !bell ? range(0.08, 0.19) : range(0.21, 0.46));
                const candidate = {
                    x: node.x + reach,
                    y: bell ? node.y + h * range(0.03, 0.10) : y - h * (range(0.47, 0.53) + j * 0.18),
                    drop: bell ? 0.45 * d : 0.1 * d,
                    d
                };
                const room = Math.min(...flowers.map(p => Math.hypot(
                    p.x - candidate.x, p.y + p.drop - candidate.y - candidate.drop
                ) * 2 / (p.d + d)));
                if (!end || room > clearance) {
                    end = candidate;
                    clearance = room;
                }
            }
            flowers.push(end);
            const hook = { x: end.x, y: end.y - h * (bell ? 0.11 : 0.17) };
            const joint = shoot(node, hook, end, Math.max(1, h * 0.008), range(0.11, 0.16))(1);
            nod(brush, flower, joint, d, sign, bell, bud);
            if (!bud && leader) brush.nectar({ x: joint.x, y: joint.y + end.drop });
        }
    }
    return highest;
}
