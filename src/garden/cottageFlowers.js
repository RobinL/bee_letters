// A hollyhock opens from the bottom of the spire upwards. The upper
// flowers are still folded into their little green cups.
function hollyhock(brush, base, tip, h, size, family) {
    const { shoot, range, leaf, stamp, pick } = brush;
    const bend = { x: base.x + h * range(-0.066, 0.066), y: base.y - h * 0.49 };
    const cane = shoot(base, bend, tip, Math.max(1.75, h * 0.024), 0.61);
    const sign = pick([-1, 1]);
    for (let i = 0; i < 6; i++) {
        const side = i % 2 ? sign : -sign;
        const node = cane(range(0.065, 0.102) + i * 0.092);
        const d = size * (1.03 - i * 0.11);
        const end = { x: node.x + side * d * range(0.34, 0.69), y: node.y - d * range(0.19, 0.63) };
        const joint = shoot(node, { x: node.x + side * d * 0.21, y: end.y }, end, d * 0.046, 0.125)(1);
        leaf('round', joint, d * range(1.45, 2.09), side * range(0.48, 1.61));
    }
    const count = Math.min(5, Math.round(h * 0.79 / size));
    let perch;
    for (let i = 0; i <= count; i++) {
        const u = i / count;
        const node = cane(range(0.441, 0.479) + u * 0.43);
        const side = i % 2 ? sign : -sign;
        const d = size * (1 - u * u * 0.46) * range(0.94, 1.06);
        const end = { x: node.x + side * d * range(0.27, 0.48), y: node.y - d * 0.21 };
        const joint = shoot(node, { x: end.x, y: node.y }, end, Math.max(1, d * 0.06), 0.075)(1);
        leaf('heart', node, d * range(0.51, 0.7), side * range(1.15, 1.79));
        perch = joint;
        if (i === 1 || i === count - 1) brush.nectar(joint);
        const tilt = range(-0.28, 0.28);
        for (let p = -2; p <= 2; p++) {
            const angle = tilt + p * 2 * Math.PI / 5;
            stamp('bloom-' + family + '-petal-' + pick([1, 2, 3]),
                { ...joint, at: joint.at + Math.abs(p) * 0.024 }, d * range(0.44, 0.51),
                { angle, width: d * 0.59, unfold: angle * 0.87, folded: true, duration: 0.24 });
        }
        const centre = { ...joint, at: joint.at + 0.114 };
        stamp('bloom-anemone-centre', centre, d * 0.33, { anchorY: 0.5, duration: 0.13 });
        stamp('bloom-dahlia-centre', { ...centre, at: centre.at + 0.041 }, d * 0.18,
            { angle: side * 0.72, anchorY: 0.77, duration: 0.13 });
    }
    for (let i = 0; i < 3; i++) {
        const node = cane(0.93 + i * 0.035);
        const d = size * (0.34 - i * 0.065);
        const angle = sign * (1 - i * 0.27) * (i % 2 ? 1 : -1);
        stamp('bloom-' + family + '-petal-1', node, d, { width: d * 0.72, angle, folded: true });
        for (const side of [-1, 1]) leaf('lance', node, d * 0.74, angle + side * 0.32);
    }
    return perch;
}

// The translucent squares on a snake's-head fritillary follow each
// folded petal. Paint one at double resolution and reuse it in the clump.
function checkedPetal({ range, pick }) {
    const [ink, colour, light] = pick([
        ['#5a294c', '#af487d', '#ffd6cf'], ['#493769', '#9c73b4', '#f8def4'],
        ['#76435d', '#cc7390', '#fff5df'], ['#7f7859', '#efe5c4', '#ffffed']
    ]);
    const image = document.createElement('canvas');
    image.width = 40;
    image.height = 64;
    const ctx = image.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 20, 2);
    const petal = new Path2D('M0 0C-10 4 -6 15 -8 27Q-5 30 0 28Q5 26 8 28C5 16 10 6 0 0Z');
    const wash = ctx.createLinearGradient(-8, 0, 8, 0);
    wash.addColorStop(0, ink);
    wash.addColorStop(0.41, colour);
    wash.addColorStop(0.76, light);
    wash.addColorStop(1, ink);
    ctx.fillStyle = wash;
    ctx.fill(petal);
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 7; i++) {
        for (let j = -2; j < 2; j++) {
            ctx.fillStyle = (i + j) % 2 ? light + '6c' : ink + '68';
            ctx.fillRect(j * 3.9, i * 4 + range(0, 1), range(3, 4.4), range(3.4, 4.5));
        }
    }
    ctx.strokeStyle = light;
    ctx.stroke(new Path2D('M0 4Q-3 14 -2 26M1 8L3 21'));
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = ink;
    ctx.stroke(petal);
    return image;
}

function fritillary(brush, base, tip, h, size, petal) {
    const { shoot, leaf, custom, range } = brush;
    const side = tip.x < base.x ? -1 : 1;
    const neck = { x: tip.x - side * size * 0.69, y: tip.y + size * 0.75 };
    const stem = shoot(base, { x: neck.x - side * size * 0.24, y: base.y - h * 0.58 },
        neck, Math.max(1.2, h * 0.014), 0.47);
    for (let i = 0; i < 5; i++) {
        leaf('sword', stem(0.13 + i * 0.14), h * range(0.22, 0.36), (i % 2 ? 1 : -1) * range(0.48, 1.24));
    }
    const hook = { x: neck.x + side * size * 0.13, y: tip.y - size * 0.31 };
    const crown = shoot(stem(1), hook, { x: tip.x - side * size * 0.11, y: tip.y + size * 0.13 }, 1.35, 0.12);
    const joint = shoot(crown(1), { x: tip.x, y: tip.y + size * 0.24 },
        { x: tip.x, y: tip.y + size * 0.34 }, 1.2, 0.035)(1);
    const tilt = -side * range(0.07, 0.36);
    brush.nectar({ x: joint.x - Math.sin(tilt) * size, y: joint.y + size * 0.85 });
    custom((ctx, t) => {
        if (t <= joint.at) return;
        const age = Math.min(1, (t - joint.at) / (1 - joint.at));
        const open = Math.max(0, (age - 0.34) / 0.66);
        const scale = size * Math.sin(age * Math.PI / 2) / 32;
        ctx.save();
        ctx.translate(joint.x, joint.y);
        ctx.rotate(tilt * (1.8 - age));
        ctx.scale(scale * (0.56 + 0.44 * open), scale);
        ctx.fillStyle = '#e7a536';
        for (let i = -1; i <= 1; i++) ctx.fillRect(i * 4 - 1, 21 * open, 2.4, 11 * open);
        for (const lobe of [-1, 1, 0]) {
            ctx.save();
            ctx.rotate(lobe * (0.22 + 0.19 * open));
            ctx.drawImage(petal, -10, -1, 20, lobe ? 32 : 34);
            ctx.restore();
        }
        ctx.restore();
    });
    return joint;
}

export function cottageFlowers(brush, type, width, height, x, y) {
    const { range, pick, pivot, tint } = brush;
    const bell = type === 'fritillary';
    const flower = bell ? fritillary : hollyhock;
    const palette = bell ? checkedPetal(brush) : pick(['cosmos', 'geranium', tint > 0 ? 'poppy' : 'anemone']);
    const spread = Math.max(32, height * (bell ? 0.24 : 0.42));
    const count = Math.min(bell ? 5 : 3, Math.max(1, Math.round(width / spread)));
    const spacing = width / count;
    const tall = Math.floor(range(0, count));
    const lean = range(-0.15, 0.15) * spacing;
    const stems = Array.from({ length: count }, (_, i) => {
        const h = height * (i === tall ? 1 : range(0.68, 0.89));
        const dx = (i + range(0.39, 0.61) - count / 2) * spacing;
        const size = Math.min(46, spacing * (bell ? 0.88 : 0.58), h * range(0.2, 0.26));
        const base = { x: x + dx * 0.56, y, at: range(0, 0.09) };
        const tip = { x: x + dx + lean, y: y - h + (bell ? 0 : size * 0.23) };
        return { h, size, base, tip };
    });
    // The shorter flowers sit in front of the leaves on taller stems.
    let perch;
    for (const { base, tip, h, size } of stems.sort((a, b) => b.h - a.h)) {
        pivot(base, h);
        const joint = flower(brush, base, tip, h, size, palette);
        if (!perch) perch = joint;
    }
    return perch;
}
