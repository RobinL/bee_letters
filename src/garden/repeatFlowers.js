// A woody rose cane carries compound leaves. The much thinner cornflower
// stem has narrow undivided leaves that clasp it at the joint.
function foliage({ leaf, shoot }, rose, node, angle, length, time) {
    if (!rose) return leaf('sword', node, length, angle);
    const dx = Math.sin(angle) * length, dy = -Math.cos(angle) * length;
    const stalk = shoot(node, { x: node.x + dx * 0.38, y: node.y + dy * 0.22 },
        { x: node.x + dx * 0.59, y: node.y + dy * 0.59 }, 1, time * 0.1);
    for (const side of [-1, 1]) {
        leaf('rose', stalk(0.41), length * 0.42, angle + side * 1.25);
        leaf('rose', stalk(0.86), length * 0.39, angle + side * 0.97);
    }
    leaf('rose', stalk(1), length * 0.51, angle);
}

// The cup splits into five open petals on a rose. A cornflower opens
// a fringe of trumpets around a smaller tuft of dark tubular florets.
function bloom(brush, rose, point, d, colour, lean) {
    const { range, pick, stamp, custom } = brush;
    const time = 1 - point.at;
    const tilt = rose ? range(0.74, 1) : range(0.52, 0.88);
    const phase = range(-0.64, 0.64);
    const count = rose ? 5 : pick([9, 10, 11, 12]);
    const rays = Array.from({ length: count }, (_, i) => {
        const angle = phase + (i + range(-0.045, 0.045)) * 2 * Math.PI / count;
        return { x: Math.sin(angle), y: -Math.cos(angle) };
    });
    for (const { x, y } of rays.sort((a, b) => a.y - b.y)) {
        const angle = Math.atan2(x, -y * tilt) + lean;
        const h = d * Math.hypot(x, y * tilt) * range(0.46, 0.53);
        const width = d * (rose ? range(0.52, 0.61) : range(0.21, 0.29));
        const petal = rose ? colour : 'cornflower-petal-' + pick([1, colour, colour]);
        const at = point.at + time * ((y + 1) * 0.088 + range(0, 0.08));
        stamp('bloom-' + petal, { ...point, at }, h, {
            angle, width, unfold: angle - lean, folded: true, duration: time * 0.72
        });
    }
    const centre = rose ? 'cosmos' : 'cornflower';
    const disk = d * (rose ? 0.26 : 0.48);
    stamp('bloom-' + centre + '-centre', { ...point, at: point.at + time * 0.35 }, disk * tilt,
        { anchorY: 0.5, angle: lean, width: disk, duration: time * 0.44 });

    // Little pollen-tipped filaments extend after the outer petals part.
    const filaments = Array.from({ length: rose ? 17 : 11 }, (_, i) => {
        const a = i * 2.39996;
        const r = range(0.11, 0.19);
        return { x: r * Math.sin(a), y: r * Math.cos(a) * tilt - (rose ? 0 : 0.08) };
    });
    custom((ctx, t) => {
        const open = Math.min(1, ((t - point.at) / time - 0.52) / 0.48);
        if (open <= 0) return;
        ctx.save();
        ctx.translate(point.x, point.y);
        ctx.rotate(lean);
        ctx.scale(d * open, d * open);
        ctx.lineWidth = 0.017;
        ctx.strokeStyle = rose ? '#c57419' : '#403570';
        ctx.fillStyle = rose ? '#ffe758' : '#f3dcff';
        for (const { x, y } of filaments) {
            ctx.beginPath();
            ctx.moveTo(x * 0.38, y * 0.38);
            ctx.lineTo(x, y);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(x, y, rose ? 0.026 : 0.02, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.restore();
    });
}

// A spray may grow on an opening stem or join an established one later.
// All nodes use its remaining time and share the existing stem's pivot.
export function repeatSpray(brush, species, root, tip) {
    const { pick, range, shoot, leaf, stamp, tint = 0 } = brush;
    const time = 1 - (root.at ?? 0);
    const rose = species === 'dogRose';
    // A plant keeps the same wash on later visits, even when its new
    // branches use different seeds.
    const palette = rose ? ['geranium-petal-3', 'poppy-petal-2', 'cosmos-petal-1',
        'anemone-petal-1', 'ranunculus-petal-2'] : [3, 1, 2];
    const index = Math.floor((tint + 1) * 0.5 * palette.length);
    const colour = palette[Math.max(0, Math.min(palette.length - 1, index))];
    const dx = tip.x - root.x, dy = tip.y - root.y;
    const length = Math.hypot(dx, dy);
    const d = Math.min(42, length * range(0.49, 0.56));
    const direction = Math.atan2(dx, -dy);
    // On a lateral shoot, let the outer fork carry the full flower.
    // The inner fork stays in bud beneath the older crown.
    const lateral = Math.abs(dx) > length * 0.31;
    const side = lateral ? Math.sign(dx) : pick([-1, 1]);
    const bow = pick([-1, 1]) * range(0.1, 0.21);
    const bend = { x: root.x + dx * 0.5 - dy * bow, y: root.y + dy * 0.5 + dx * bow };
    const stem = shoot(root, bend, tip, rose ? 2.45 : 1.65, time * 0.44, rose);
    const nodes = rose ? 4 : 6;
    for (let i = 0; i < nodes; i++) {
        const angle = direction + (i % 2 ? side : -side) * range(0.53, 1.39);
        const node = stem(range(0.07, 0.126) + i * 0.68 / nodes);
        const size = lateral && i % 2 === 0 ? range(0.29, 0.43) : range(0.53, 0.81);
        foliage(brush, rose, node, angle, d * size, time);
    }

    const flowers = [{ point: stem(1), size: d, lean: direction * 0.25 }];
    for (let i = 0; i < 2; i++) {
        const sign = i ? -side : side;
        const node = stem(range(0.22, 0.33) + i * 0.19);
        const reach = lateral ? range(0.44, 0.53) : range(0.52, 0.63) + i * 0.12;
        const spread = lateral ? range(0.52, 0.71) - i * 0.25 : range(i ? 0.78 : 0.64, 0.87);
        const offset = sign * d * spread;
        const end = {
            x: root.x + dx * reach - dy / length * offset,
            y: root.y + dy * reach + dx / length * offset
        };
        const fork = shoot(node, { x: end.x, y: node.y + (end.y - node.y) * 0.23 },
            end, rose ? 1.6 : 1.2, time * (0.39 + i * 0.054));
        const lean = direction * 0.3 + sign * range(0.31, 0.58);
        leaf(rose ? 'rose' : 'lance', fork(0.51), d * 0.36, lean + sign * 0.81);
        if (i && (lateral || length < 66 || brush.random() < 0.48)) {
            const petal = rose ? colour : 'cornflower-petal-' + colour;
            stamp('bloom-' + petal, fork(1), d * 0.29, { angle: lean, width: d * 0.17, folded: true });
            for (const s of [-1, 1]) leaf('lance', fork(1), d * 0.24, lean + s * 0.33);
        } else {
            flowers.push({ point: fork(1), size: d * range(0.61, 0.77), lean });
        }
    }
    for (const { point, size, lean } of flowers) bloom(brush, rose, point, size, colour, lean);
    return flowers.map(({ point: { x, y } }) => ({ x, y }));
}
