import { frame, tendril } from './climbers.js';

const phase = (t, from, to) => Math.min(1, Math.max(0, (t - from) / (to - from)));

// Paint a flower on the end of a stalk or at the blossom end of a young
// fruit. Its pollen is available only while the petals are spread.
function flower(crop, point, size, angle, close) {
    const { bloom, flowers } = crop;
    const { x, y, at } = point;
    const open = at + 0.055;
    const trumpet = crop.species === 'courgette' || crop.species === 'pumpkin';
    const neck = trumpet ? 0.43 : 0.09;
    flowers.push({ x: x + Math.sin(angle) * size * neck,
        y: y - Math.cos(angle) * size * neck, open, close });
    return (ctx, t, offsetX = 0, offsetY = 0) => {
        if (t <= at || t >= close + 0.04) return;
        const spread = phase(t, at, open);
        const fall = phase(t, close, close + 0.04);
        const h = size * spread * (1 - fall);
        const w = h * bloom.width / bloom.height * (0.3 + 0.7 * spread);
        ctx.save();
        ctx.translate(x + offsetX, y + offsetY);
        ctx.rotate(angle + 1.46 * fall);
        ctx.drawImage(bloom, -w * 0.5, -h * (0.5 + neck), w, h);
        ctx.restore();
    };
}

// The ovary is already visible behind a female flower. After flowering
// it lengthens, then puts on girth. The attachment point, painted fruit
// and the centre used when lifting it all come from this same joint.
function setFruit(crop, joint, length, angle, side, mature) {
    const { species, key, green, ripe, fruits } = crop;
    const hanging = species === 'cucumber';
    const round = species === 'pumpkin' || species === 'watermelon' || key === 'pattypan';
    const { x, y, at } = joint;
    const close = at + 0.146;
    const swell = close + (mature ? 0.173 : 0.24);
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const neck = (0.5 - (hanging ? 0.76 : key === 'courgette' ? 0.69 : 0.5)) * ripe.width / ripe.height;
    const dx = neck * cos - 0.46 * sin, dy = neck * sin + 0.46 * cos;
    const end = length * (round ? 0.19 : 0.24);
    const petals = flower(crop, {
        x: x + (round ? side * end * 0.43 : -sin * end),
        y: y + cos * end, at: at + 0.014
    }, hanging ? 24 : species === 'watermelon' ? 27 : 38,
    round ? side * 1.12 : hanging ? 0.19 * side : side * 1.21, close);
    fruits.push({
        key, x: x + length * dx, y: y + length * dy, height: length, angle, mature,
        draw(ctx, t) {
            if (t <= at) return;
            const first = phase(t, at, at + 0.058);
            const fill = phase(t, close, swell);
            const h = end * first + (length - end) * fill;
            const w = h * ripe.width / ripe.height * (round ? 1 : 0.68 + fill * 0.32);
            const colour = phase(t, swell - 0.02, swell + 0.085);
            ctx.save();
            ctx.translate(x + h * dx, y + h * dy);
            ctx.rotate(angle);
            if (round && fill > 0.64) {
                ctx.globalAlpha = phase(fill, 0.64, 1);
                ctx.fillStyle = '#4b2a1877';
                ctx.beginPath();
                ctx.ellipse(0, h * 0.46, w * 0.55, h * 0.096, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.globalAlpha = 1;
            }
            if (colour < 1) ctx.drawImage(green, -w / 2, -h / 2, w, h);
            if (colour > 0) {
                ctx.globalAlpha = colour;
                ctx.drawImage(ripe, -w / 2, -h / 2, w, h);
            }
            ctx.restore();
            const extension = h - end;
            petals(ctx, t, (round ? side * 0.43 : -sin) * extension, cos * extension);
        }
    });
}

function male(crop, node, x, y, at, angle, size, close) {
    const { shoot } = crop.brush;
    const stalk = shoot({ ...node, at: Math.max(node.at, at) },
        { x: node.x, y: y + 9 }, { x, y }, 2.2, 0.078);
    crop.blooms.push(flower(crop, stalk(1), size, angle, close));
}

// Cucumbers use single, unbranched tendrils. Take one vine up each
// side of the mesh with the leaves and short flower stalks alternating.
function cucumber(crop, width, height) {
    const { brush } = crop;
    const { range, stamp, shoot } = brush;
    const net = frame(brush, false, width, height);
    brush.custom(net.paint);
    const scale = height / 196;
    for (const side of [crop.early, -crop.early]) {
        const pole = net.poles[side + 1];
        const base = pole(0);
        stamp('cotyledons', { ...base, at: 0.06 }, 23 * scale, { duration: 0.12 });
        let from = { ...base, at: 0.1 };
        const reach = range(0.76, 0.86);
        for (let i = 0; i < 8; i++) {
            const sign = i % 2 ? side : -side;
            const next = pole(reach * (i + 1) / 8);
            next.x += side * range(-26, 3);
            const bend = { x: from.x + sign * 12, y: (next.y + from.y) / 2 };
            const node = shoot(from, bend, next, 3.2, 0.061)(1);
            from = node;
            const size = height * range(0.195, 0.25) * (i > 5 ? 0.78 : 1);
            const stalkLength = Math.min(size * 0.51, Math.max(3, width * 0.39 - sign * node.x - size * 0.64));
            const stalk = shoot(node, { x: node.x + sign * 7, y: node.y },
                { x: node.x + sign * stalkLength, y: node.y - size * range(0.16, 0.51) }, 2.1, 0.053);
            const angle = sign * range(0.55, 1.46);
            stamp('cucumber-leaf', stalk(1), size, { angle, unfold: angle, folded: true, duration: 0.16 });
            if (i > 0) tendril(brush, node, -sign, size * 0.68, net.grip, false);
            if (i === 4 || i === 6) {
                const at = Math.max(node.at, i === 4 ? 0.43 : 0.49) + (side !== crop.early ? 0.014 : 0);
                // Keep the pair that hangs towards the middle of the net on
                // opposite sides, even where both stems wind inwards.
                const reach = (i === 6 ? 1 : -1) * range(13, 22) * scale;
                const x = side * Math.max(17 * scale, side * node.x + reach);
                const tip = shoot({ ...node, at }, { x, y: node.y - 7 }, { x, y: node.y + 5 }, 2, 0.056)(1);
                const length = Math.min(height * range(0.31, 0.38), -tip.y + 3);
                setFruit(crop, tip, length, sign * range(-0.33, 0.04), sign, true);
            } else if (i === 2 || i >= 4) {
                male(crop, node, node.x + sign * 14, node.y - 17, 0.33 + i * 0.044,
                    sign * 0.3, range(20, 28) * scale, i === 2 ? 0.67 : 2);
            }
        }
    }
}

// Courgettes have very short internodes. Long, stiff petioles radiate
// from the crown and the fruit pushes out between them near the ground.
function courgette(crop, width, height) {
    const { brush, early } = crop;
    const { range, shoot, stamp } = brush;
    const crown = shoot({ x: 0, y: 0, at: 0.09 }, { x: 0, y: -21 }, { x: 8 * early, y: -29 }, 8, 0.33);
    for (let i = 0; i < 11; i++) {
        const sign = i % 2 ? early : -early;
        const outside = 1 - i / 12;
        const x = sign * outside * width * range(0.28, 0.38);
        const y = -height * (0.25 + 0.32 * (1 - outside)) * range(0.82, 1.18);
        const node = crown(0.08 + i * 0.086);
        const leaf = shoot(node, { x: x * 0.38, y: y + 5 }, { x, y }, 4, 0.135);
        const angle = sign * outside * range(0.5, 1.55);
        stamp('courgette-leaf', leaf(1), height * range(0.39, 0.55),
            { folded: true, duration: 0.23, angle, unfold: angle });
        if (i === 1 || i === 4 || i === 8) {
            male(crop, node, x * 0.79, y - range(6, 14), 0.34 + i * 0.047,
                sign * 0.52, range(36, 51), i === 1 ? 0.72 : 2);
        }
    }
    for (const side of [early, -early]) {
        const node = crown(side === early ? 0.3 : 0.65);
        const at = side === early ? 0.44 : 0.616;
        if (crop.key === 'pattypan') {
            const h = height * (side === early ? range(0.39, 0.48) : range(0.24, 0.3));
            const tip = shoot({ ...node, at }, { x: side * 17, y: -37 },
                { x: side * range(34, 49), y: 20 - h * 0.95 }, 5, 0.058)(1);
            setFruit(crop, tip, h, side * range(-0.16, 0.16), side, side === early);
            continue;
        }
        const tip = shoot({ ...node, at }, { x: side * 8, y: -35 },
            { x: side * 15, y: -33 }, 5, 0.058)(1);
        setFruit(crop, tip, width * (side === early ? range(0.28, 0.33) : range(0.2, 0.265)),
            -side * range(0.96, 1.32), side, side === early);
    }
}

// Rest the two large fruits on the soil, each on its own trailing vine.
// Watermelon leaves are more deeply divided and carried on shorter stalks.
function runners(crop, width, height) {
    const { brush, early, species } = crop;
    const { range, shoot, stamp } = brush;
    const melon = species === 'watermelon';
    for (const side of [early, -early]) {
        const end = { x: width * side * range(0.34, 0.41), y: range(-23, 2) };
        const vine = shoot({ x: 0, y: 0, at: 0.1 }, { x: end.x * 0.53, y: -34 }, end, 5, 0.42);
        for (let i = 0; i < 6; i++) {
            const node = vine(0.044 + i * 0.19);
            const x = node.x + side * range(-19, 10);
            const y = node.y - height * range(0.14, melon ? 0.31 : 0.42);
            const petiole = shoot(node, { x: node.x, y: y + 15 }, { x, y }, 3.4, 0.11);
            const angle = side * range(-0.41, 1.23);
            stamp(species + '-leaf', petiole(1), height * range(0.36, 0.54),
                { angle, unfold: angle, folded: true, duration: 0.23 });
            if (i === 1 || i === (melon ? 3 : 4)) {
                male(crop, node, x + 15 * side, y - 14, node.at + 0.19, side * 0.37,
                    melon ? range(23, 33) : range(38, 54), i === 1 ? 0.73 : 2);
            }
            if (i === 3 || i === 5) tendril(brush, node, side, 18, () => undefined);
        }
        const length = height * (crop.key === 'butternut' ? 1.09 : 1) * (side === early ? range(0.55, 0.63) : range(0.34, 0.43));
        const node = vine(range(0.38, 0.51));
        const x = end.x * range(0.39, 0.54);
        const tilt = crop.key === 'butternut' ? side * range(0.43, 0.71) : range(-0.16, 0.16);
        const y = 28 - length * 0.94 * Math.cos(tilt);
        const at = side === early ? 0.46 : 0.635;
        const stem = shoot({ ...node, at }, { x: x - side * 22, y: y - 12 }, { x, y }, 4.5, 0.06);
        setFruit(crop, stem(1), length, tilt, side, side === early);
    }
}

export function cucurbit({ species, cultivar = species, width, height, pickSide = 0 }, brush, art) {
    const green = cultivar === 'pumpkin' ? 'green-pumpkin' : 'young-' + cultivar;
    const crop = {
        brush, species, key: cultivar, early: brush.pick([-1, 1]),
        bloom: art(species + '-flower'), ripe: art(cultivar), green: art(green),
        flowers: [], fruits: [], blooms: []
    };
    if (species === 'cucumber') cucumber(crop, width, height);
    else if (species === 'courgette') courgette(crop, width, height);
    else runners(crop, width, height);
    const rank = f => f.y - pickSide * f.x * 0.5;
    const picks = crop.fruits.filter(f => f.mature).sort((a, b) => rank(a) - rank(b));
    const harvest = picks[0];
    return {
        harvest, picks, flowers: crop.flowers,
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const bloom of crop.blooms) bloom(ctx, t);
            for (const fruit of crop.fruits) {
                if (fruit !== harvest && !picked?.has(fruit)) fruit.draw(ctx, t);
            }
            if (!picked?.has(harvest)) harvest.draw(ctx, t);
        }
    };
}
