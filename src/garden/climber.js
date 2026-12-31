// Follow the stems out from the root. Each leaf, tendril and bloom inherits
// its node's arrival time so that even a hanging spray opens from the base.
export function tendril({ custom, range }, p, angle) {
    const length = range(13, 24);
    const turns = range(1.2, 1.85);
    const curl = range(4, 7);
    const path = new Path2D();
    path.moveTo(0, 0);
    path.quadraticCurveTo(2, -length * 0.6, length, -curl);
    for (let i = 1; i <= 30; i++) {
        const a = turns * i / 30 * Math.PI * 2;
        const r = curl * (1 - 0.88 * i / 30);
        path.lineTo(length + Math.sin(a) * r, -Math.cos(a) * r);
    }
    custom((ctx, t) => {
        if (t <= p.at) return;
        const scale = Math.min(1, (t - p.at) / 0.24);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(angle);
        ctx.scale(scale, scale);
        ctx.lineWidth = 1.05;
        ctx.strokeStyle = '#576f34';
        ctx.stroke(path);
        ctx.restore();
    });
}

// Open six to eight pointed petals in two staggered whorls.
function clematis({ stamp, range, pick }, p, size, colour) {
    const count = pick([6, 6, 7, 8]);
    const phase = range(0, Math.PI);
    const tilt = range(0.64, 1);
    for (const layer of [0, 1]) {
        for (let i = layer; i < count; i += 2) {
            const angle = phase + (i + range(-0.07, 0.07)) * Math.PI * 2 / count;
            const h = size * range(0.48, 0.55) * (1 - (1 - tilt) * Math.cos(angle) ** 2);
            const key = layer && colour === 1 && tilt > 0.85 ? 3 : colour;
            stamp('bloom-clematis-petal-' + key, { ...p, at: p.at + layer * 0.04 }, h,
                { angle, width: size * 0.31, unfold: range(-0.9, 0.9), duration: 0.15 });
        }
    }
    stamp('bloom-clematis-centre', { ...p, at: p.at + 0.08 }, size * 0.35 * tilt,
        { width: size * 0.35, anchorY: 0.5, duration: 0.12 });
}

// Pea flowers have an upright, fan-shaped standard, two folded wings and a
// pale keel. The small flowers and buds at the tip of the spray open last.
function sweetPeas({ stamp, range, shoot }, p, size, colour, side, hanging) {
    const y = p.y + (hanging ? 1 : -1) * size * 0.92;
    const stem = shoot(p, { x: p.x, y }, { x: p.x + size * side * 0.35, y }, 1.2, 0.1);
    for (let i = 0; i < 3; i++) {
        const sign = i % 2 ? -side : side;
        const root = stem(0.21 + i * 0.39);
        const h = size * (0.56 - i * 0.102);
        const tip = shoot(root, { x: root.x + sign * h * 0.45, y: root.y },
            { x: root.x + sign * h * 0.53, y: root.y - h * 0.24 }, 1, 0.035)(1);
        const angle = sign * range(0.48, 1.06);
        stamp('bloom-' + (colour === 1 ? 'ranunculus' : 'cosmos') + '-petal-' + colour, tip, h,
            { angle, width: h * 1.12, unfold: angle, duration: 0.14 });
        for (const s of [-1, 1]) {
            stamp('bloom-' + (colour === 2 ? 'ranunculus' : 'geranium') + '-petal-' + colour, tip, h * 0.77,
                { angle: angle + s * 0.86, width: h * 0.53, unfold: s * 0.8, duration: 0.15 });
        }
        stamp('bloom-anemone-petal-3', tip, h * 0.51, { angle: angle + sign * 0.28, width: h * 0.28 });
    }
}

const grapes = [
    ['#d1b9db', '#796094', '#483f65'],
    ['#ffbdaf', '#b95374', '#6e3856'],
    ['#fff7ae', '#c6ca51', '#778340']
];

// Stagger the berries on a tapering, off-centre spine. Paint the deeper
// berries first, letting the plumper ones overlap them in the light.
function bunch({ shoot, range, custom, pick }, p, size, colour) {
    const dx = range(-6, 6);
    const stem = shoot(p, { x: p.x + dx, y: p.y + 4 }, { x: p.x + dx, y: p.y + 10 }, 1.7, 0.07);
    const origin = stem(1);
    const tilt = range(-0.26, 0.26);
    const rows = pick([5, 6, 7]);
    const berries = [];
    for (let row = 0; row < rows; row++) {
        const count = row === 0 ? 3 : Math.round(1 + (rows - 1 - row) * 3 / (rows - 2));
        for (let i = 0; i < count; i++) {
            berries.push({
                x: (i - (count - 1) / 2 + range(-0.15, 0.15)) * 6,
                y: row * 4.9 + range(-1.7, 1.7),
                radius: range(3.4, 4.4), at: origin.at + row * 0.017, shade: range(0.28, 0.61)
            });
        }
    }
    const [light, mid, edge] = grapes[colour];
    custom((ctx, t) => {
        if (t <= origin.at) return;
        ctx.save();
        ctx.translate(origin.x, origin.y);
        ctx.rotate(tilt);
        ctx.scale(size / 30, size / 30);
        // The bunch lengthens from its stalk as each new row swells.
        for (const berry of berries) {
            if (t <= berry.at) continue;
            const growth = Math.min(1, (t - berry.at) / 0.13);
            const x = berry.x * growth;
            const y = berry.y * growth;
            const r = berry.radius * growth;
            const wash = ctx.createRadialGradient(x - r / 3, y - r / 3, 0, x, y, r);
            wash.addColorStop(0, light);
            wash.addColorStop(berry.shade, mid);
            wash.addColorStop(1, edge);
            ctx.fillStyle = wash;
            ctx.beginPath();
            ctx.ellipse(x, y, r, r * 1.09, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fffee5bc';
            ctx.fillRect(x - r * 0.47, y - r * 0.48, r * 0.28, r * 0.23);
        }
        ctx.restore();
    });
}

function raceme({ shoot, stamp, head, range }, origin, length, type) {
    const dx = range(-9, 9);
    const line = shoot(origin, { x: origin.x + dx, y: origin.y + length * 0.54 },
        { x: origin.x + dx * 0.56, y: origin.y + length }, 1.5, 0.21);
    const count = Math.ceil(length / 4.4);
    for (let i = 0; i < count; i++) {
        const t = (i + 1) / count;
        const p = line(t);
        const sign = i % 2 === 0 ? -1 : 1;
        const size = range(11, 16) * (1.1 - t * 0.64);
        if (type === 'wisteria') {
            stamp('head-bluebell', p, size, { flip: sign < 0, anchorX: 0.1, anchorY: 0.1,
                angle: sign * (t - 0.6), duration: 0.14 });
        } else {
            head('daisy', { ...p, x: p.x + sign * size * 0.33 }, size * 0.84);
        }
    }
}

// Branches can cross as they search for light. Leave room around each flower
// or long, pendulous cluster, even when it grows on a neighbouring stem.
function dress(brush, branches, species, hanging) {
    const { pick, range, random, tint, leaf, head } = brush;
    const grape = species === 'grape';
    const pea = species === 'sweetPea';
    const cascade = species === 'wisteria' || (hanging && species === 'honey');
    const colour = grape ? pick([0, 0, 1, 2]) : tint > 0.38 ? 2 : pick([1, 3]);
    const foliage = grape ? 'heart' : pea ? 'lance' : species === 'rose' ? 'rose' : 'sprig';
    const clusters = [];
    for (const { curve, length } of branches) {
        const n = Math.ceil(length / (grape ? 19 : 15));
        for (let i = 0; i < n; i++) {
            const t = (i + range(0.55, 0.97)) / n;
            const p = curve(t);
            const prev = curve(t - 0.05);
            const direction = Math.atan2(p.x - prev.x, prev.y - p.y);
            const side = i % 2 ? -1 : 1;
            const d = range(20, 32) * (1 - t * 0.28);
            leaf(foliage, p, d, direction + side * range(0.48, 1.36));
            leaf(foliage, p, d * 0.81, direction - side * range(0.73, 1.63));
            if ((pea || grape || species === 'clematis') && random() < 0.31) {
                tendril(brush, p, direction - Math.PI / 2 - side * range(0.54, 1.4));
            }
            if (random() < 0.22 || (!hanging && p.y > (cascade || grape ? -86 : -55))) continue;
            const gap = cascade ? 22 : pea ? 27 : 31;
            const drop = cascade ? 60 : grape || pea ? 44 : gap;
            if (clusters.some(q => Math.hypot((p.x - q.x) / gap, (p.y - q.y) / drop) < 1)) continue;
            clusters.push({ ...p, at: p.at + 0.04, side });
        }
    }
    for (const p of clusters) {
        if (cascade) {
            const length = range(39, hanging ? 94 : 61);
            brush.pivot(p, -length);
            raceme(brush, p, length, species);
        } else if (grape) {
            brush.pivot(p, -44);
            bunch(brush, p, range(23, 32), colour);
        } else if (pea) sweetPeas(brush, p, range(22, 33), colour, p.side, hanging);
        else if (species === 'clematis') clematis(brush, p, range(26, 40), colour);
        else head(species === 'rose' ? 'rose' : 'echo', p, range(18, 34), range(-0.54, 0.54));
    }
}

export function growClimber(brush, { width, height, species }) {
    const { shoot, range, pick, random } = brush;
    const branches = [];
    const span = width * 0.42;
    const limit = x => Math.min(span, Math.max(-span, x));
    function cane(from, bendX, bendY, x, y, thickness, duration) {
        const curve = shoot(from, { x: limit(bendX), y: bendY }, { x: limit(x), y },
            thickness, duration, thickness > 3);
        branches.push({ curve, length: Math.hypot(from.x - x, from.y - y) });
        return curve;
    }

    if (species === 'grape' || species === 'wisteria') {
        // A woody trunk forks into two horizontal cordons. Fruit hangs from
        // the arms, while young vertical shoots reach over the fence.
        const rise = height * range(0.5, 0.66);
        const trunk = cane({ x: 0, y: 0 }, range(-29, 29), -rise * 0.6,
            range(-13, 13), -rise, 6, 0.22);
        const leader = pick([-1, 1]);
        for (const side of [-1, 1]) {
            const x = span * side;
            const arm = cane(trunk(range(0.86, 1)), x * 0.35, -rise - range(30, 51),
                x, -height * range(0.58, 0.82), 3.8, 0.18);
            for (const u of [range(0.08, 0.34), range(0.62, 0.96)]) {
                const node = arm(u);
                const h = side === leader && u < 0.5 ? height : height * range(0.78, 0.95);
                cane(node, node.x - x * 0.3, node.y - range(25, 45),
                    node.x + side * range(0, 23), -h, 2.2, 0.16);
            }
        }
    } else {
        // Peas twine upwards in slender parallel stems. Longer rose and
        // clematis canes throw side sprays part way up their arch.
        const pea = species === 'sweetPea';
        const count = Math.max(3, Math.ceil(width / (pea ? 39 : 54)));
        const leader = Math.floor(random() * count);
        for (let i = 0; i < count; i++) {
            const x = span * (i * 2 / (count - 1) - 1);
            const reach = (height - (pea ? 18 : 0)) * (i === leader ? 1 : range(0.63, 0.96));
            const sway = pick([-1, 1]) * range(13, 36);
            const base = { x: x * (pea ? 0.74 : 0.21), y: 0, at: i * 0.012 };
            const joint = cane(base, x * 0.66 + sway, -reach * 0.33,
                x * 0.74 - sway * 0.46, -reach * range(0.46, 0.66), species === 'rose' ? 3.7 : 2, 0.26);
            cane(joint(1), x - sway, -reach * 0.81, x, -reach, 1.85, 0.23);
            if (pea) continue;
            const bud = joint(range(0.52, 0.95));
            const dx = (i === 0 ? -1 : i === count - 1 ? 1 : pick([-1, 1])) * range(21, 47);
            cane(bud, bud.x + dx, bud.y - 6, bud.x + dx, bud.y - range(28, 54), 1.7, 0.19);
        }
    }
    dress(brush, branches, species, false);
}

export function growBough(brush, { width, species }) {
    const { shoot, range } = brush;
    const limb = shoot({ x: -8, y: range(20, 63) }, { x: width * 0.46, y: -17 },
        { x: width - 14, y: range(18, 57) }, 7, 0.35, true);
    const branches = [{ curve: limb, length: width }];
    const count = Math.ceil(width / 76);
    for (let i = 0; i < count; i++) {
        const root = limb((i + range(0.08, 0.55)) / (count + 1));
        const length = Math.min(width - root.x, range(48, 112));
        const branch = shoot(root, { x: root.x + length * 0.56, y: root.y + range(-21, 17) },
            { x: root.x + length, y: root.y + range(21, 68) }, 3.1, 0.24, true);
        branches.push({ curve: branch, length });
    }
    dress(brush, branches, species, true);
}

// Two bent willow rods meet in a living arch. Runners curl away from the
// frame towards the light. The opening stays clear under the flower trusses.
export function growArch(brush, { width, height, species }) {
    const { shoot, range, leaf } = brush;
    const branches = [];
    const crown = range(-0.07, 0.07) * width;
    for (const side of [-1, 1]) {
        for (const rail of [0, 1]) {
            const x = side * width * (0.42 - rail * 0.072);
            const y = -height + rail * 11;
            const base = { x, y: 0, at: rail * 0.04 };
            const root = shoot(base, { x: x + range(-6, 6), y: y * 0.38 },
                { x, y: y * 0.63 }, rail ? 2.1 : 4.2, 0.32, true);
            const curve = shoot(root(1), { x, y }, { x: crown, y }, rail ? 2.1 : 3.6, 0.3, true);
            if (rail) continue;
            branches.push({ curve: root, length: height * 0.63 }, { curve, length: width * 0.7 });
            for (const stem of [root, curve]) {
                for (let i = 0; i < 3; i++) {
                    const node = stem((i + range(0.35, 0.84)) / 3);
                    const dx = side * range(-24, 12);
                    const h = stem === root ? range(29, 51) : range(12, 24);
                    const shootTip = shoot(node, { x: node.x - side * 27, y: node.y - h / 2 },
                        { x: node.x + dx, y: node.y - h }, 1.8, 0.12);
                    leaf('sprig', shootTip(0.41), 19, -side * 0.85);
                    branches.push({ curve: shootTip, length: h });
                }
            }
        }
    }
    // The fence vines normally carry flowers above their lower branches.
    // The arch also allows the upper trusses to trail into the opening.
    dress(brush, branches, species, false);
}
