import { support, limb } from './orchard.js';
import { tendril } from './climbers.js';

const phase = (t, start, stop) => Math.min(1, Math.max(0, (t - start) / (stop - start)));

// A loose, branching panicle of tiny green flowers sets a compact bunch.
// The early berries are green on both varieties. Colour breaks first on
// the older bunches, with the attachment to the shoot staying fixed.
function bunch(brush, joint, size, key, young, ripe) {
    const { range } = brush;
    const angle = range(-0.16, 0.16);
    const { x, y } = joint;
    const bloom = range(0.515, 0.568);
    const set = bloom + 0.119;
    const colour = set + range(0.168, 0.217);
    const stems = Array.from({ length: 9 }, (_, i) => ({
        dx: (i % 2 ? 1 : -1) * size * (0.23 - i * 0.019),
        dy: size * (0.14 + 0.052 * i),
        tilt: range(-1.4, 1.4)
    }));
    const fruit = {
        key, angle, height: size,
        x: x - size * 0.47 * Math.sin(angle),
        y: y + size * 0.47 * Math.cos(angle)
    };
    function draw(ctx, t) {
        if (t <= joint.at) return;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        if (t < set + 0.08) {
            const p = phase(t, joint.at, bloom);
            ctx.globalAlpha = 1 - phase(t, set, set + 0.08);
            ctx.save();
            ctx.scale(p, p);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(0, size * 0.58);
            ctx.lineWidth = 1.4;
            ctx.strokeStyle = '#7e8b32';
            ctx.stroke();
            for (const { dx, dy, tilt } of stems) {
                ctx.beginPath();
                ctx.moveTo(0, dy - 3);
                ctx.lineTo(dx, dy);
                ctx.stroke();
                for (const sign of [-1, 1]) {
                    ctx.beginPath();
                    ctx.ellipse(dx + sign * 1.8, dy + tilt * sign, 2.1, 2.3, 0, 0, Math.PI * 2);
                    ctx.fillStyle = t > bloom && t < set + 0.013 ? '#ffec9a' : '#9db449';
                    ctx.fill();
                }
            }
            ctx.restore();
        }
        if (t > set) {
            const swell = phase(t, set, colour + 0.055);
            const change = phase(t, colour, 1);
            const h = size * (0.55 + 0.45 * swell);
            const w = h * ripe.width / ripe.height * (0.56 + 0.44 * swell);
            ctx.globalAlpha = phase(t, set, set + 0.048);
            if (change < 1) ctx.drawImage(young, -w / 2, -0.03 * h, w, h);
            if (change > 0) {
                ctx.globalAlpha = change;
                ctx.drawImage(ripe, -w / 2, -0.03 * h, w, h);
            }
        }
        ctx.restore();
    }
    return { fruit, draw };
}

// A pair of permanent cordons carry short pruned spurs. Fruit clusters
// hang opposite a leaf on this year's shoots. Above them, the opposite
// structures become forked tendrils that reach for the higher wires.
export function grapevine({ width, height, cultivar }, brush, art) {
    const { range, pick, stamp, shoot } = brush;
    const ripe = art(cultivar), young = art('young-' + cultivar);
    const tiers = [range(0.32, 0.39), 0.59, 0.82];
    const tie = support(brush, width, height, tiers);
    const grip = (x, y) => {
        if (Math.abs(x) > width * 0.41) return;
        for (const level of tiers) {
            const delta = -height * level - y;
            if (Math.abs(delta) < 13) return delta;
        }
    };
    const fork = { x: range(-5, 5), y: -tiers[0] * height };
    limb(brush, { x: 0, y: 2 }, { x: range(-18, 18), y: fork.y * 0.53 }, fork, 11, 7);
    const spurs = [], ties = [];
    for (const side of [-1, 1]) {
        const arm = limb(brush, fork, { x: side * width * 0.16, y: fork.y + 8 },
            { x: side * width * 0.407, y: fork.y - 2 }, 7.2, 4.2);
        ties.push(arm.at(-2));
        for (const u of [0.28, 0.78]) {
            const node = arm[Math.round((arm.length - 1) * u)];
            const spur = limb(brush, node, { x: node.x, y: node.y - 4 },
                { x: node.x + side * 4, y: node.y - 9 }, 5, 2);
            spurs.push({ ...spur.at(-1), side, at: range(0.045, 0.096) });
        }
    }
    tie(ties);
    const clusters = [];
    for (const spur of spurs) {
        let from = spur;
        const drift = range(-0.044, 0.044) * width;
        const top = height * range(0.79, 0.88);
        let sign = pick([-1, 1]);
        for (let n = 1; n <= 6; n++, sign *= -1) {
            const u = n / 6;
            const tip = { x: spur.x + drift * u + sign * 3, y: spur.y * (1 - u) - top * u };
            const node = shoot(from, { x: from.x + sign * 8, y: tip.y + 6 }, tip, 3.15, 0.078)(1);
            const out = node.x * sign > width * 0.31 ? 0.61 : 1;
            const size = range(0.185, 0.25) * width * out * (n === 6 ? 0.74 : 1);
            const leaf = shoot(node, { x: node.x + 4 * sign, y: node.y },
                { x: node.x + sign * 10 * out, y: node.y - 7 }, 1.65, 0.041);
            const tilt = sign * range(0.69, 1.81);
            stamp('grape-leaf', leaf(1), size, {
                angle: tilt, anchorX: 0.47, duration: 0.17, unfold: tilt, folded: true
            });
            if (n === 3) {
                const end = { x: spur.x - sign * 3, y: node.y + 2 };
                const point = shoot({ ...node, at: 0.392 },
                    { x: node.x - sign * 11, y: node.y - 5 }, end, 2.35, 0.068)(1);
                clusters.push(bunch(brush, point, width * range(0.24, 0.292), cultivar, young, ripe));
            } else if (n >= 4) {
                tendril(brush, node, -sign, range(19, 31), grip);
            }
            from = node;
        }
    }
    const picks = clusters.map(c => c.fruit).sort((a, b) => a.y - b.y);
    return {
        harvest: picks[0], picks,
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const { fruit, draw } of clusters) if (!picked?.has(fruit)) draw(ctx, t);
        }
    };
}
