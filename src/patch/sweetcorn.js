const stage = (t, at, duration) => Math.max(0, Math.min(1, (t - at) / duration));

// Male spikelets stand high above the last leaves. The tassels and the
// silks below are wind-pollinated, so they aren't added to nectar sites.
function tassel(brush, tip, length) {
    const { range, custom } = brush;
    for (let i = -4; i <= 4; i++) {
        const x = length * (i + range(-0.5, 0.5)) * 0.17;
        const y = -length * (1 - Math.abs(i) * range(0.1, 0.16));
        const lean = range(-0.33, 0.33);
        custom((ctx, t) => {
            const p = stage(t, tip.at, 0.11);
            if (!p) return;
            const dry = t > 0.78;
            ctx.save();
            ctx.translate(tip.x, tip.y);
            ctx.scale(p * p, p);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(x * 0.29, y, x, y);
            ctx.lineWidth = 1.45;
            ctx.strokeStyle = dry ? '#ac784d' : '#837435';
            ctx.stroke();
            for (let j = 1; j < 10; j++) {
                const u = j / 10;
                const dx = x * u * (0.58 + 0.42 * u);
                const dy = y * u * (2 - u);
                ctx.beginPath();
                ctx.ellipse(dx, dy, 1.05, 2.3, lean + (j % 2 ? 0.57 : -0.57), 0, 2 * Math.PI);
                ctx.fillStyle = dry ? '#d7a563' : j % 2 ? '#efc552' : '#f7dfa1';
                ctx.fill();
            }
            ctx.restore();
        });
    }
}

function ear(brush, art, node, side, length, peelAt) {
    const angle = side * brush.range(0.29, 0.52);
    const joint = brush.shoot(node, { x: node.x + side * 4, y: node.y },
        { x: node.x + side * 7, y: node.y - 7 }, 4.7, 0.068)(1);
    const husk = art('corn-husk');
    const cob = art('sweetcorn');
    return {
        key: 'sweetcorn', angle, height: length,
        x: joint.x + Math.sin(angle) * length * 0.46,
        y: joint.y - Math.cos(angle) * length * 0.46,
        draw(ctx, t) {
            if (t <= joint.at) return;
            const h = length * stage(t, joint.at, 0.28) ** 0.71;
            const peel = stage(t, peelAt, 0.14);
            ctx.save();
            ctx.translate(joint.x, joint.y);
            ctx.rotate(angle);
            if (peel < 1) {
                const w = h * husk.width / husk.height * (0.75 + 0.43 * stage(t, joint.at + 0.16, 0.18));
                ctx.globalAlpha = Math.min(1, (1 - peel) * 3);
                ctx.drawImage(husk, -w / 2, -h * 0.96, w, h);
            }
            // Part the husk of just the harvest ear to show the kernels.
            if (peel > 0) {
                const w = h * cob.width / cob.height;
                ctx.globalAlpha = peel;
                ctx.drawImage(cob, -w / 2, -h * 0.96, w, h);
            }
            ctx.restore();
        }
    };
}

// Grow in a block with staggered stems. Each new sheath wraps the culm
// on the other side, followed by the spreading blade above its collar.
export function sweetcorn({ height, width }, brush, art) {
    const { range, shoot, stamp, pick } = brush;
    const side = pick([-1, 1]);
    const ears = [];
    // One of the shorter stems sometimes ripens just behind the leader.
    // Choose the opposite side so both ears can be seen and picked.
    const second = pick([0, 0, -side]);
    for (const i of [-1, 1, 0]) {
        const x = i * width * range(0.18, 0.24);
        const h = height * (i ? range(0.62, 0.78) : 0.83);
        const start = i ? range(0.037, 0.09) : 0.036;
        const stem = shoot({ x, y: 0, at: start }, { x, y: -h * 0.46 },
            { x: x + range(-7, 7), y: -h }, 5.8, 0.46);
        for (let j = 0; j < 9; j++) {
            const sign = (j % 2 ? -1 : 1) * (i || side);
            const point = stem(0.056 + j * 0.106);
            const size = h * (0.27 + Math.sin(j * Math.PI / 8) * 0.17);
            const angle = range(0.07, 0.4) + (8 - j) * 0.087;
            stamp('corn-leaf', point, size, {
                angle: sign * angle, anchorX: 0.105, anchorY: 0.99, flip: sign < 0,
                duration: 0.162, folded: true, unfold: sign * angle
            });
        }
        tassel(brush, stem(1), height * range(0.117, 0.155));
        const node = { ...stem(range(0.32, 0.4)), at: i ? range(0.489, 0.558) : 0.44 };
        const peelAt = !i ? 0.83 : i === second ? 0.86 : 2;
        ears.push(ear(brush, art, node, i || side, h * (i ? 0.38 : 0.46), peelAt));
    }
    const harvest = ears.at(-1);
    const picks = second ? [harvest, ears[second < 0 ? 0 : 1]] : [harvest];
    return {
        harvest, picks,
        paint(ctx, t, picked) {
            brush.paint(ctx, t);
            for (const ear of ears) if (!picked?.has(ear)) ear.draw(ctx, t);
        }
    };
}
