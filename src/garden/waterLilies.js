// In pond coordinates the ducks' feet reach y = 59. Float a small bud
// near the front bank and a larger flower beyond their turn at either end.
// Keep the tips of the leaves inside the frog's rock-to-pad crossing.
export function lilySites(random) {
    const side = random() < 0.5 ? -1 : 1;
    return [
        { x: side * (166 + random() * 12), y: -4 + random() * 10, size: 0.85 + random() * 0.15 },
        { x: -side * (34 + random() * 38), y: 78 + random() * 2, size: 0.64 + random() * 0.12, bud: true }
    ];
}

const colours = [
    ['#ac5a62', '#ea716f', '#ffe7cf'],
    ['#836590', '#b481d4', '#f5e5ff'],
    ['#b4713c', '#f8a637', '#fff3ae'],
    ['#af7265', '#feb999', '#fffdf0']
];

function pad(ctx, random, x, y, radius) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(radius, radius * 0.44);
    ctx.fillStyle = '#20555350';
    ctx.beginPath();
    ctx.arc(0.07, 0.27, 1.07, 0, 2 * Math.PI);
    ctx.fill();

    // The split and all the veins turn together in the plane of the water.
    ctx.rotate(random() * 2 * Math.PI);
    const wash = ctx.createRadialGradient(0, 0, 0, -0.1, 0, 1.14);
    wash.addColorStop(0, '#6c8235');
    wash.addColorStop(0.74, random() < 0.5 ? '#bbca60' : '#a5be63');
    wash.addColorStop(1, '#81914c');
    ctx.fillStyle = wash;
    ctx.strokeStyle = '#586330';
    ctx.lineWidth = 1.4 / radius;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, 1, 0.27, 6.04);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    const vein = new Path2D('M0 0Q0.5 -0.12 0.9 0M0.45 -0.07L0.69 -0.31');
    for (let i = 0; i < 8; i++) {
        ctx.rotate(0.69);
        ctx.strokeStyle = i % 2 ? '#ecf29b94' : '#668322a8';
        ctx.lineWidth = 0.9 / radius;
        ctx.stroke(vein);
    }
    ctx.restore();
}

function lily(ctx, random, [ink, base, tip], bud, outer) {
    const path = new Path2D('M0 0C-7 -4 -7 -14 0 -22Q11 -10 0 0Z');
    const highlight = new Path2D('M-1 -4Q-4 -10 -1 -16');
    function petal(angle, length, width) {
        ctx.save();
        ctx.rotate(angle + (random() - 0.5) * 0.13);
        ctx.scale(width, length);
        const wash = ctx.createLinearGradient(0, -3, 2, -22);
        wash.addColorStop(0, base);
        wash.addColorStop(0.82, tip);
        wash.addColorStop(1, '#fff9eb');
        ctx.fillStyle = wash;
        ctx.fill(path);
        ctx.strokeStyle = ink;
        ctx.lineWidth = 0.9;
        ctx.stroke(path);
        ctx.strokeStyle = '#ffffff9e';
        ctx.stroke(highlight);
        ctx.restore();
    }
    if (!outer) {
        for (let i = -2; i <= 2; i++) petal(i * (bud ? 0.13 : 0.42), 1.12 - Math.abs(i) * 0.1, 1);
        if (!bud) {
            for (let i = -3; i <= 3; i++) {
                ctx.beginPath();
                ctx.ellipse(i * 1.65, -10 + i * i * 0.35, 1.25, 3.6, i * 0.22, 0, Math.PI * 2);
                ctx.fillStyle = '#ffd332';
                ctx.fill();
                ctx.lineWidth = 0.75;
                ctx.strokeStyle = '#c4782d';
                ctx.stroke();
            }
        }
    } else {
        for (const side of [-1, 1]) {
            petal(side * (bud ? 0.48 : 1.26), 0.88, 1.04);
            petal(side * (bud ? 0.26 : 0.79), 0.66, 0.96);
        }
        petal(0, bud ? 0.83 : 0.42, 0.82);
    }
}

// The leaves, cup and outer petals share a pivot. Fit two half-width
// flower layers beside each pad in the first two rows of the pond atlas.
export function floatLilies(scene, garden, flock, random, atlas, reducedMotion) {
    const sites = lilySites(random);
    const tint = colours[Math.floor(random() * colours.length)];
    const ctx = atlas.context;
    const plants = sites.map(({ x, y, size, bud }, i) => {
        const cluster = scene.add.container(x, y).setScale(size);
        garden.addAt(cluster, garden.getIndex(flock) + (bud ? 1 : 0));
        function frame(column) {
            const name = i + '-' + column;
            const left = column ? (column + 1) * 96 : 0;
            const width = column ? 96 : 192;
            atlas.texture.add(name, 0, left, i * 96, width, 96);
            ctx.setTransform(2, 0, 0, 2, left + width / 2, i * 96 + 60);
            ctx.lineJoin = 'round';
            const image = scene.add.image(0, 0, atlas.key, name).setOrigin(0.5, 0.625).setScale(0.5);
            cluster.add(image);
        }
        frame(0);
        const direction = Math.sign(x);
        pad(ctx, random, -direction * (19 + 6 * random()), -3, 11 + 4 * random());
        if (random() < 0.7) pad(ctx, random, direction * 17, 4, 8 + 3 * random());
        pad(ctx, random, -1, 1, 15 + 4 * random());
        frame(1);
        lily(ctx, random, tint, bud, false);
        frame(2);
        lily(ctx, random, tint, bud, true);
        return { cluster, direction, y };
    });
    if (reducedMotion) return;
    let growing = true;
    return time => {
        for (let i = 0; i < plants.length; i++) {
            const { cluster, direction, y } = plants[i];
            const swell = 0.5 - 0.5 * Math.cos(time * Math.PI / (1.71 + i * 0.42));
            cluster.y = y + swell * 1.45;
            cluster.rotation = direction * 0.035 * swell;
            if (!growing) continue;
            for (let j = 0; j < cluster.length; j++) {
                const age = Math.max(0, time - 1.25 - i * 0.31 - j * 0.5);
                cluster.list[j].setScale(unfurl(age / 1.26), unfurl(age / 0.81));
            }
        }
        if (time >= 3.82) growing = false;
    };
}

const unfurl = t => 0.25 - 0.25 * Math.cos(Math.PI * Math.min(1, t));
