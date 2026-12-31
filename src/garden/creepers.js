import { tendril } from './climber.js';

// Use the same painted petals as the large letter flowers. The broad,
// overlapping petals make a trumpet, the narrow ones a pinwheel of jasmine.
function blossom({ stamp, range, custom }, p, species, size, colour) {
    const jasmine = species === 'jasmine';
    const blue = species === 'morningGlory';
    const family = jasmine ? 'daisy' : blue ? 'flax' : 'marigold';
    const phase = range(0, 2 * Math.PI);
    const tilt = range(0.62, 1);
    for (let i = 0; i < 5; i++) {
        const angle = phase + i * Math.PI * 0.4;
        const h = size * (1 - (1 - tilt) * Math.cos(angle) ** 2);
        const key = jasmine ? 2 : i === 0 && blue ? 1 : colour;
        stamp('bloom-' + family + '-petal-' + key, p, h * range(0.45, 0.54), {
            angle, width: size * (jasmine ? 0.29 : blue ? 0.58 : 0.45),
            anchorX: jasmine ? 0.19 : 0.5, unfold: jasmine ? 1.1 : 0.45,
            folded: true, duration: 0.16
        });
    }
    // Pencilled folds leading into a pale throat and golden stamens.
    custom((ctx, t) => {
        if (t <= p.at + 0.06) return;
        const scale = size * Math.min(1, (t - p.at - 0.06) / 0.1);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.scale(scale, scale * tilt);
        ctx.rotate(phase);
        if (!jasmine) {
            ctx.fillStyle = blue ? '#fffaeaac' : '#b73526b3';
            for (let i = 0; i < 5; i++) {
                ctx.rotate(Math.PI * 0.4);
                ctx.beginPath();
                ctx.moveTo(-0.075, 0);
                ctx.quadraticCurveTo(-0.02, -0.12, 0, blue ? -0.37 : -0.28);
                ctx.quadraticCurveTo(0.02, -0.12, 0.075, 0);
                ctx.fill();
            }
        }
        ctx.fillStyle = blue ? '#fffbdf' : '#bf6425';
        ctx.beginPath();
        ctx.arc(0, 0, 0.12, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = blue ? '#f2b037' : '#ffdf57';
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4);
            ctx.fillRect(-0.02, -0.085, 0.055, 0.07);
        }
        ctx.restore();
    });
}

export function growCreeper(brush, { species, height, west, east }) {
    const { range, pick, shoot, stamp } = brush;
    const jasmine = species === 'jasmine';
    const foliage = jasmine ? 'sprig' : species === 'nasturtium' ? 'round' : 'heart';
    const colour = pick([2, 3]);
    const flowers = [];
    const buds = [];
    function openBuds() {
        for (const { tip, size } of buds) blossom(brush, tip, species, size, colour);
        buds.length = 0;
    }
    const falls = [];

    // The tangent, not the direction of gravity, sets the leaf axis. Each
    // node can send a single flower or a short spray out towards the light.
    function dress(curve, length, bloom) {
        const count = Math.ceil(length / (jasmine ? 12 : 14));
        for (let i = 0; i < count; i++) {
            const u = (i + range(0.31, 0.89)) / count;
            const p = curve(u), q = curve(u + 0.01);
            const angle = Math.atan2(q.x - p.x, p.y - q.y);
            const side = i % 2 ? -1 : 1;
            const h = range(17, 27) * (1 - 0.19 * u);
            for (const sign of [side, -side]) {
                if (sign !== side && range(0, 1) < 0.4) continue;
                stamp('leaf-' + foliage, p, h * range(0.75, 1.1), {
                    angle: angle + sign * range(0.66, 1.72), unfold: sign * 0.87,
                    folded: true, duration: 0.16
                });
            }
            if (!bloom || range(0, 1) < 0.45) continue;
            const a = angle - side * range(0.9, 1.7);
            const x = p.x + Math.sin(a) * 14, y = p.y - Math.cos(a) * 14;
            if (flowers.some(f => Math.hypot(f.x - x, f.y - y) < (jasmine ? 30 : 32))) continue;
            const branch = shoot(p, { x, y: p.y }, { x, y }, 1.2, 0.045);
            const tip = branch(1);
            flowers.push(tip);
            brush.nectar(tip);
            buds.push({ tip, size: jasmine ? range(18, 23) : range(20, 29) });
            if (jasmine) {
                for (const sign of [-1, 1]) {
                    const bud = shoot(branch(0.65), tip, { x: x + sign * 11, y: y + range(-10, 9) }, 0.8, 0.04);
                    buds.push({ tip: bud(1), size: range(11, 16) });
                }
            }
        }
    }

    // A twisting leader climbs the painted post. Side shoots leave at
    // different heights, turn up along plank seams and fork at the rail.
    let node = { x: 0, y: 0, at: 0 };
    const turns = Math.ceil(height / 43);
    const start = pick([-1, 1]);
    const leaders = [];
    for (let i = -2; i <= 2; i++) brush.leaf('lance', node, range(19, 37), i * 0.6);
    for (let i = 1; i <= turns; i++) {
        const side = i % 2 ? start : -start;
        const tip = { x: range(-6, 6), y: -height * i / turns };
        const cane = shoot(node, { x: side * range(14, 29), y: (tip.y + node.y) / 2 },
            tip, 4.1 - i / turns * 1.9, 0.41 / turns);
        node = cane(1);
        leaders.push(cane);
        dress(cane, height / turns, i > 1);
        if (i === turns) continue;
        const reach = (side === 1 ? east : west) * range(0.28, 0.73);
        const fork = cane(range(0.28, 0.82));
        const y = Math.max(-height + 8, fork.y - range(29, 67));
        const spray = shoot(fork, { x: side * reach, y: fork.y + range(-28, 25) },
            { x: side * reach, y }, 2, 0.26);
        dress(spray, Math.hypot(reach, y - fork.y), true);
        tendril(brush, spray(1), -1.5);
    }
    for (const side of [-1, 1]) {
        const reach = side < 0 ? west : east;
        // One runner spills over the cap. Its sibling peels away lower
        // down, sometimes looping back up along a neighbouring plank.
        const high = side === start;
        const root = high ? node : leaders.at(-2)(range(0.2, 1));
        const end = { x: side * reach, y: -height + range(-6, high ? 31 : 55) };
        const bend = { x: end.x * range(0.28, 0.87), y: -height + (high ? range(-35, -6) : range(-19, 53)) };
        const runner = shoot(root, bend, end, 2.6, 0.24);
        if (!high) {
            // On a later match a new shoot rises through the gap above
            // the lower runner, keeping the same flowers and leaf shape.
            const { x, y } = runner(0.33);
            brush.later(next => {
                const tip = { x: end.x * 0.88, y: -height - 15 };
                const shoot = next.shoot({ x, y }, { x: x + side * 8, y: tip.y - 9 }, tip, 2, 0.65);
                for (let i = 1; i <= 7; i++) {
                    const p = shoot(i / 7);
                    next.stamp('leaf-' + foliage, p, next.range(15, 23),
                        { angle: side * (i % 2 ? 1.8 : -0.4), folded: true });
                    if (i % 3 === 1) {
                        next.nectar(p);
                        blossom(next, { ...p, at: p.at + 0.15 }, species, jasmine ? 20 : 27, colour);
                    }
                }
                tendril(next, shoot(1), side > 0 ? -0.75 : -2.4);
            });
        }
        dress(runner, reach, true);
        tendril(brush, runner(1), side > 0 ? 0.6 : 2.6);
        const count = Math.ceil(reach / 57);
        for (let i = 0; i < count; i++) {
            const p = runner((i + range(0.45, 0.95)) / count);
            falls.push({ p, length: range(28, 68) * (1 - i * 0.11) });
        }
    }
    openBuds();
    // Only these loose ends can blow in the wind. Keep all the twining
    // stems fixed to the fence even when the foreground shifts.
    for (const { p, length } of falls) {
        brush.pivot(p, -length);
        const fall = shoot(p, { x: p.x + range(-17, 17), y: p.y + length * 0.4 },
            { x: p.x + range(-12, 12), y: p.y + length }, 1.5, 0.14);
        dress(fall, length, true);
        openBuds();
    }
    return flowers.reduce((top, p) => p.y < top.y ? p : top, node);
}
