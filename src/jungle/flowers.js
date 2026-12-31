// Leaflets open in pairs from the base of a frond towards the tip. The
// angle of each pair follows the bend of the midrib.
export function pinnae(brush, from, bend, tip, breadth, pairs, duration) {
    const { shoot, stamp, range } = brush;
    const midrib = shoot(from, bend, tip, Math.max(1, breadth * 0.075), duration);
    for (let i = 0; i < pairs; i++) {
        for (const side of [-1, 1]) {
            const u = 0.13 + (i + 0.38 + side * 0.13) / pairs * 0.85;
            const at = midrib(u);
            const next = midrib(u + 0.01);
            const tilt = Math.atan2(next.x - at.x, at.y - next.y);
            const angle = tilt + side * range(1.21, 1.49) * (1 - 0.55 * u);
            const size = breadth * (0.15 + 0.9 * Math.sin(u * Math.PI) ** 0.76);
            stamp('banana', at, size, {
                width: size * (pairs > 7 ? 0.38 : 0.5), folded: true,
                angle, unfold: angle - tilt, duration: 0.17
            });
        }
    }
    const apex = midrib(0.91);
    const angle = Math.atan2(tip.x - apex.x, apex.y - tip.y);
    stamp('banana', apex, Math.hypot(tip.x - apex.x, tip.y - apex.y) + breadth * 0.36,
        { angle, width: breadth * 0.35, folded: true, duration: 0.15 });
    return midrib;
}

// Powder puffs are made of stamens. Distribute their tips on a sphere with
// a golden-angle spiral, then spread the filaments from a shared bud.
function puff(brush, tip, radius, palette) {
    const { range, pick, custom } = brush;
    const [shadow, mid, rim] = palette;
    const count = Math.round(radius * 3 + 27);
    const filaments = Array.from({ length: count }, (_, i) => {
        const z = 2 * i / count - 1;
        const ring = Math.sqrt(1 - z * z) * range(0.84, 1.06);
        const angle = i * 2.39996;
        return {
            x: ring * Math.cos(angle), y: ring * Math.sin(angle),
            ink: pick([mid, mid, z < 0 ? shadow : rim]), bend: range(-0.18, 0.18),
            delay: range(0, 0.18) + (1 - ring) * 0.12
        };
    });
    custom((ctx, t) => {
        if (t <= tip.at) return;
        const age = Math.min(1, (t - tip.at) / Math.min(0.42, 1 - tip.at));
        ctx.save();
        ctx.translate(tip.x, tip.y);
        ctx.scale(radius, radius);
        const r = 0.12 + 0.77 * Math.sin(age * Math.PI / 2);
        const shade = ctx.createRadialGradient(-0.15 * r, -0.26 * r, 0, 0, 0, r);
        shade.addColorStop(0, rim);
        shade.addColorStop(0.55, mid);
        shade.addColorStop(0.81, shadow);
        shade.addColorStop(1, shadow + '00');
        ctx.fillStyle = shade;
        ctx.fillRect(-r, -r, r * 2, r * 2);
        ctx.lineWidth = 0.051;
        for (const hair of filaments) {
            if (age <= hair.delay) continue;
            const u = (age - hair.delay) / (1 - hair.delay);
            const x = hair.x * Math.sin(u * Math.PI / 2);
            const y = hair.y * u - 0.19 * Math.sin(u * Math.PI);
            ctx.strokeStyle = hair.ink;
            ctx.beginPath();
            ctx.moveTo(0, 0.19);
            ctx.quadraticCurveTo(x * 0.54 + hair.bend, y * 0.41, x, y);
            ctx.stroke();
            if (u < 0.54) continue;
            ctx.fillStyle = '#fff1b4';
            ctx.beginPath();
            ctx.arc(x, y, 0.04 * u, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    });
}

export function powderPuff(brush, w, h) {
    const { pick, range, shoot, pivot } = brush;
    const palette = pick([
        ['#88183b', '#ed2949', '#ffc4a0'],
        ['#a02d67', '#ee4c93', '#ffd7e6'],
        ['#bb634a', '#ffa76a', '#fffbd4']
    ]);
    const r = Math.min(w * 0.159, h * range(0.15, 0.205));
    const lean = range(-0.12, 0.12);
    let nectar;
    for (const side of [0, -1, 1]) {
        const height = side ? h * range(0.58, 0.81) : h;
        const radius = side ? r * range(0.62, 0.91) : r;
        const x = w * (side ? side * range(0.28, 0.36) : lean);
        const root = { x: x * 0.17, y: 0, at: range(0.01, 0.12) };
        pivot(root, height);
        const cane = shoot(root, { x: root.x - w * lean, y: -height * 0.61 },
            { x, y: -height + radius }, 2.4, 0.46, true);
        for (let j = 1; j <= 5; j++) {
            const p = cane(j * 0.14);
            const direction = (j % 2 ? 1 : -1) * (side || 1);
            const dx = direction * Math.min(w * 0.48 - direction * p.x, w * range(0.17, 0.31));
            pinnae(brush, p, { x: p.x + dx * 0.56, y: p.y - h * 0.18 },
                { x: p.x + dx, y: p.y - h * range(0.02, 0.17) },
                Math.min(13, h * 0.088), 6, 0.19);
        }
        const tip = cane(1);
        puff(brush, tip, radius, palette);
        if (!side) nectar = { x, y: tip.y };
    }
    return nectar;
}

// A waxy bract, painted once per plant. The folded seam curls away from
// the highlight and the fine wash follows the veins out to the pale edge.
function bract(palette, range) {
    const [shade, colour, light] = palette;
    const canvas = document.createElement('canvas');
    canvas.width = 48;
    canvas.height = 76;
    const ctx = canvas.getContext('2d');
    const wash = ctx.createLinearGradient(0, 0, 0, 76);
    wash.addColorStop(0, light);
    wash.addColorStop(0.32, colour);
    wash.addColorStop(1, shade);
    ctx.beginPath();
    ctx.moveTo(25, 75);
    ctx.bezierCurveTo(-6, 60, -3, 22, 29, 2);
    ctx.bezierCurveTo(27, 21, 67, 42, 25, 75);
    ctx.fillStyle = wash;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = light;
    ctx.stroke();
    ctx.clip();
    for (let i = 0; i < 27; i++) {
        ctx.strokeStyle = i % 2 ? '#fff8be33' : '#68112f21';
        ctx.lineWidth = range(0.4, 2.4);
        ctx.beginPath();
        ctx.moveTo(24, 75);
        ctx.quadraticCurveTo(range(-16, 72), range(21, 66), 29, range(-8, 14));
        ctx.stroke();
    }
    return canvas;
}

function gingerCone(brush, tip, diameter, lean, image) {
    const { range, custom } = brush;
    // Paint inner rings first so the outer bracts overlap them. Stagger the
    // opening in the opposite order, starting with the lowest bracts.
    for (let row = 3; row >= 0; row--) {
        const count = 7 + row;
        const spin = range(0, Math.PI * 2);
        const ring = Array.from({ length: count }, (_, i) => {
            const angle = 2 * Math.PI * i / count + spin;
            return { side: Math.sin(angle), depth: Math.cos(angle) };
        });
        for (const { side, depth } of ring.sort((a, b) => a.depth - b.depth)) {
            const at = tip.at + row * 0.048 + range(0, 0.034);
            const tilt = side * (1.52 - row * 0.37);
            const h = diameter * range(0.37, 0.46) * (1 - Math.abs(depth) * 0.27);
            const w = diameter * range(0.24, 0.33);
            custom((ctx, t) => {
                if (t <= at) return;
                const p = Math.min(1, (t - at) / Math.min(1 - at, 0.24));
                ctx.save();
                ctx.translate(tip.x, tip.y);
                ctx.rotate(lean);
                ctx.translate(side * diameter * 0.075 * p, (depth * 0.064 - row * 0.116) * diameter * p);
                ctx.rotate(tilt * p);
                ctx.scale(p * p, Math.sin(p * Math.PI / 2));
                ctx.drawImage(image, -w / 2, -h, w, h);
                ctx.restore();
            });
        }
    }
}

export function torchGinger(brush, w, h) {
    const { pick, range, shoot, pivot, stamp } = brush;
    const image = bract(pick([
        ['#97103e', '#ff3563', '#ffdaa7'],
        ['#962637', '#ff5e27', '#ffeb80'],
        ['#b41664', '#f55c91', '#fff6e8']
    ]), range);
    const lean = range(-0.17, 0.17);
    const count = w < h * 1.06 ? 2 : 3;
    const spread = pick([-1, 1]);
    let nectar;
    for (let i = 0; i < count; i++) {
        const side = i ? (i === 1 ? spread : -spread) : 0;
        const height = side ? h * range(0.59, 0.83) : h;
        const diameter = Math.min(w * (side ? 0.29 : 0.39), height * range(0.38, 0.51));
        const x = w * (side * 0.32 + lean * 0.33);
        const root = { x: x * 0.22, y: 0, at: i * 0.061 };
        const tilt = side * 0.23 + lean;
        pivot(root, height);
        const cane = shoot(root, { x: root.x, y: -height * 0.56 },
            { x, y: -height + diameter * 0.74 }, diameter * 0.091, 0.44);
        for (let j = 0; j < 4; j++) {
            const dir = (side || 1) * (j % 2 ? 1 : -1);
            stamp('banana', cane(j * 0.16 + 0.05), Math.min(w * 0.28, h * range(0.24, 0.46)), {
                width: Math.min(w, h) * range(0.069, 0.119), folded: true,
                angle: dir * (1.01 - 0.16 * j), unfold: dir * 0.47
            });
        }
        const tip = cane(1);
        gingerCone(brush, tip, diameter, tilt, image);
        if (!side) nectar = { x: x + diameter * 0.36 * Math.sin(tilt), y: tip.y - diameter * 0.36 };
    }
    return nectar;
}
