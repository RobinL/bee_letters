const phase = (t, start, end) => Math.max(0, Math.min(1, (t - start) / (end - start)));

function blossom(image, x, y, h, angle) {
    return (ctx, t, start, close) => {
        if (t <= start || t >= close + 0.045) return;
        const open = phase(t, start, start + 0.063);
        const fall = phase(t, close, close + 0.045);
        const size = h * open * (1 - fall);
        const width = size * image.width / image.height * (0.3 + 0.7 * open);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle + 1.7 * fall);
        ctx.drawImage(image, -width / 2, -size * 0.63, width, size);
        ctx.restore();
    };
}

function ripen(ctx, green, ripe, size, tint) {
    if (!size) return;
    const w = size * ripe.width / ripe.height;
    if (green && tint < 1) ctx.drawImage(green, -w / 2, -size / 2, w, size);
    if (tint > 0) {
        ctx.globalAlpha = tint;
        ctx.drawImage(ripe, -w / 2, -size / 2, w, size);
    }
}

// Build the shoot system before adding the fruit. The picking animation
// uses the same pedicel, angle and final size as the fruit on the bush.
export function bush({ species, height, width }, brush, art) {
    const { range, shoot, stamp, pick } = brush;
    const tomato = species === 'tomato';
    const aubergine = species === 'aubergine';
    const cultivar = aubergine || range(0, 1) < 0.63 ? species : 'gold-' + species;
    const green = aubergine ? null : art('green-' + species);
    const ripe = art(cultivar);
    const bloom = art(species + '-flower');
    const flowers = [], fruits = [];
    const scale = height / 160;
    if (tomato) {
        const tilt = range(-0.07, 0.07);
        brush.custom((ctx, t) => {
            if (t < 0.28) return;
            ctx.save();
            ctx.globalAlpha = phase(t, 0.28, 0.39);
            ctx.rotate(tilt);
            for (const [w, colour] of [[6, '#815d39'], [4, '#c9945c'], [1.5, '#f0c87d']]) {
                ctx.fillStyle = colour;
                ctx.fillRect(-w / 2 - 3, 1, w, -height);
            }
            ctx.restore();
        });
    }
    const trunk = shoot({ x: 0, y: 0, at: 0.07 }, { x: range(-17, 17), y: -height * 0.61 },
        { x: range(-13, 13), y: -height * 0.89 }, 4.5, 0.49);
    const side = pick([-1, 1]);
    function leaf(node, angle, size) {
        stamp(species + '-leaf', node, size, { angle, unfold: angle * 0.86,
            duration: 0.19, folded: true, width: size * (tomato ? 0.76 : aubergine ? 0.7 : 0.5) });
    }
    // Lateral shoots fill out below the fruiting wood.
    for (const sign of [-1, 1]) {
        const start = trunk(range(0.13, 0.28));
        const stem = shoot(start, { x: sign * width * 0.19, y: -height * 0.22 },
            { x: sign * width * range(0.27, 0.35), y: -height * range(0.45, 0.81) }, 2.5, 0.31);
        for (let j = 0; j < 7; j++) {
            const a = j % 2 ? sign * range(0.52, 1.96) : -sign * range(0.2, 1.5);
            leaf(stem(0.14 + j * 0.14), a, height * range(0.21, 0.29));
        }
    }
    for (let i = 0; i < 7; i++) {
        const sign = i % 2 ? side : -side;
        const node = trunk(0.14 + i * 0.136);
        const dx = sign * width * range(0.16, 0.27) * (i === 6 ? 0.55 : 1);
        const tip = { x: node.x + dx, y: node.y - height * range(0.11, 0.17) };
        const branch = shoot(node, { x: tip.x - dx * 0.1, y: node.y - 1 }, tip, 2.5, 0.102);
        for (let j = 0; j < 3; j++) {
            const angle = j === 0 ? sign * 1.85 : j === 1 ? -sign * 0.41 : sign * range(0.41, 1.14);
            leaf(branch(0.36 + j * 0.32), angle, height * range(0.235, 0.31) * (i > 4 ? 0.63 : 1));
        }
        leaf(node, -sign * range(0.5, 1.5), height * range(0.17, 0.24));
        if (!i) continue;
        // Lower trusses set first. Later buds, green fruit and ripe fruit
        // can all be present on an indeterminate tomato at the same time.
        const at = 0.395 + i * 0.064 + range(-0.012, 0.014);
        const late = i > 4;
        const count = tomato && !late ? 3 : 1;
        const origin = { ...branch(0.65), at };
        const axis = shoot(origin, { x: tip.x, y: tip.y - 7 },
            { x: tip.x + sign * (tomato ? 21 : 7), y: tip.y + (tomato ? 14 : 5) }, 1.9, 0.049);
        for (let j = 0; j < count; j++) {
            const base = axis((j + 1) / count);
            const x = base.x + sign * (j === 1 ? 12 : -5);
            const terminal = shoot(base, { x, y: base.y - 2 }, { x, y: base.y + 7 }, 1.6, 0.026)(1);
            const open = terminal.at + 0.047;
            const close = late ? 2 : open + 0.072 + j * 0.018;
            const h = (tomato ? 28 - j * 3 : aubergine ? 50 : 45) * scale * range(0.91, 1.13);
            const angle = -sign * (j === 1 ? 0.33 : range(-0.31, 0.19));
            const flower = blossom(bloom, x, terminal.y, (tomato ? 18 : 24) * scale, angle);
            flowers.push({ x, y: terminal.y, open, close });
            fruits.push({
                x: x - Math.sin(angle) * 0.44 * h, y: terminal.y + Math.cos(angle) * 0.44 * h,
                key: cultivar, angle, height: h,
                draw(ctx, t) {
                    flower(ctx, t, terminal.at, close);
                    if (t <= close) return;
                    const size = h * Math.sqrt(phase(t, close, close + 0.128));
                    const colour = green ? phase(t, Math.min(0.95, close + 0.129), Math.min(1, close + 0.162)) : 1;
                    ctx.save();
                    ctx.translate(x, terminal.y);
                    ctx.rotate(angle);
                    ctx.translate(0, 0.44 * size);
                    ripen(ctx, green, ripe, size, colour);
                    ctx.restore();
                }
            });
        }
    }
    const harvest = fruits[0];
    return {
        flowers, harvest,
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const fruit of fruits) if (fruit !== harvest) fruit.draw(ctx, t);
            if (!picked) harvest.draw(ctx, t);
        }
    };
}

// Train the two runners along the soil. The first trumpets are male.
// Female flowers sit on a miniature green ovary that enlarges after bloom.
export function pumpkin({ height, width }, brush, art) {
    const { range, shoot, stamp } = brush;
    const flowers = [];
    const green = art('green-pumpkin'), ripe = art('pumpkin');
    const flower = art('pumpkin-flower');
    const fruits = [];
    const early = range(0, 1) > 0.5 ? 1 : -1;
    for (const side of [early, -early]) {
        const end = { x: width * side * range(0.34, 0.42), y: range(-23, 4) };
        const vine = shoot({ x: 0, y: 0, at: 0.1 }, { x: end.x * 0.53, y: -36 }, end, 5, 0.42);
        for (let i = 0; i < 5; i++) {
            const node = vine(0.05 + i * 0.23);
            const x = node.x + side * range(-24, 19);
            const y = node.y - height * range(0.15, 0.41);
            const petiole = shoot(node, { x: node.x, y: y + 15 }, { x, y }, 3.4, 0.11);
            const angle = side * range(-0.48, 1.46);
            stamp('pumpkin-leaf', petiole(1), height * range(0.37, 0.56),
                { angle, unfold: angle, folded: true, duration: 0.23 });
            if (i % 2) {
                const stem = shoot({ ...node, at: node.at + 0.19 },
                    { x: node.x, y: y - 10 }, { x: x + 20 * side, y: y - 15 }, 2.7, 0.095);
                const tip = stem(1);
                const open = tip.at + 0.063, close = i === 1 ? 0.73 : 2;
                flowers.push({ ...tip, open, close });
                const paint = blossom(flower, tip.x, tip.y, range(42, 57), side * 0.41);
                brush.custom((ctx, t) => paint(ctx, t, tip.at, close));
            }
        }
        const x = end.x * range(0.39, 0.61), y = range(-22, -6);
        const h = height * (side === early ? range(0.56, 0.66) : range(0.32, 0.44));
        const at = side === early ? 0.535 : 0.687;
        const stem = { ...vine(0.57), at: at - 0.056 };
        shoot(stem, { x: x - side * 20, y: y - 23 }, { x, y: y - 8 }, 4.5, 0.058);
        const open = at + 0.069, close = open + 0.087;
        const female = blossom(flower, x + side * 13, y - 6, 37, side * 1.11);
        flowers.push({ x: x + side * 13, y: y - 6, open, close });
        fruits.push({
            key: 'pumpkin', x, y, height: h, angle: 0,
            draw(ctx, t) {
                if (t <= at) return;
                const size = h * (0.19 * phase(t, at, open) + 0.81 * phase(t, close, close + 0.16));
                ctx.save();
                ctx.translate(x, y + (h - size) * 0.16);
                ctx.fillStyle = '#49261570';
                ctx.beginPath();
                ctx.ellipse(0, size * 0.48, size * 0.51, size * 0.09, 0, 0, 2 * Math.PI);
                ctx.fill();
                ripen(ctx, green, ripe, size, phase(t, close + 0.166, close + 0.244));
                ctx.restore();
                female(ctx, t, at + 0.018, close);
            }
        });
    }
    return {
        flowers, harvest: fruits[0],
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            if (!picked) fruits[0].draw(ctx, t);
            fruits[1].draw(ctx, t);
        }
    };
}
