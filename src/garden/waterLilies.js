// Put the large lotus opposite the frog, a smaller cup behind its landing
// pad and a little bud in the slack water ahead of the ducks.
export function lilySites(random, { side, bank, shallows }) {
    const large = -side * (191 + random() * 26);
    const small = side * (165 + random() * 12);
    const bud = -side * (34 + random() * 58);
    return [
        { x: large, y: 29 + random() * 22, size: 1.16 + random() * 0.23 },
        { x: small, y: Math.max(-6, bank(small, false) + 22), size: 0.83 + random() * 0.18 },
        { x: bud, y: shallows(bud, 20), size: 0.61 + random() * 0.18, bud: random() < 0.7, front: true }
    ];
}

const colours = [
    ['#ac5a62', '#ea716f', '#ffe7cf'],
    ['#836590', '#b481d4', '#f5e5ff'],
    ['#b4713c', '#f8a637', '#fff3ae'],
    ['#af7265', '#feb999', '#fffdf0'],
    ['#a55b72', '#e14e87', '#ffcbb9'],
    ['#817657', '#ffde7e', '#fffeed']
];

export function paintPad(ctx, random, x, y, radius) {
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
    wash.addColorStop(0.74, random() < 0.5 ? '#c8cc65' : '#9abd6d');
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
    ctx.strokeStyle = '#fff3a8b0';
    ctx.lineWidth = 1.3 / radius;
    ctx.beginPath();
    ctx.arc(0, 0, 0.91, 1.32, 3.2);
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

function lily(ctx, random, [ink, base, tip], form, bud, outer) {
    const star = form === 'star', cup = form === 'cup';
    const path = new Path2D(star ? 'M0 0Q-8 -9 2 -22Q7 -11 0 0Z'
        : cup ? 'M0 0C-7 -5 -10 -18 -2 -21C5 -22 9 -9 0 0Z'
        : 'M0 0C-7 -4 -7 -14 0 -22Q11 -10 0 0Z');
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
        const count = star && !bud ? 4 : 2;
        const spread = bud ? 0.13 : star ? 0.35 : 0.42;
        for (let i = -count; i <= count; i++) {
            petal(i * spread, 1.12 - Math.abs(i) * (star ? 0.042 : 0.1), 1);
        }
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
            petal(side * (bud ? 0.48 : 1.26), 0.88, cup ? 0.93 : 1.04);
            petal(side * (bud ? 0.26 : 0.79), cup && !bud ? 0.53 : 0.66, 0.96);
            if (star && !bud) petal(side * 0.39, 0.51, 0.83);
        }
        petal(0, bud ? 0.83 : cup ? 0.34 : 0.42, 0.82);
    }
}

// The leaves, cup and outer petals share a pivot. Fit two half-width
// flower layers beside each pad in the upper rows of the pond atlas.
export function floatLilies(scene, garden, flock, random, atlas, sites, reducedMotion) {
    const tint = colours[Math.floor(random() * colours.length)];
    const form = ['star', 'cup', 'lotus'][Math.floor(random() * 3)];
    const ctx = atlas.context;
    const plants = sites.map(({ x, y, size, bud, front }, i) => {
        const cluster = scene.add.container(x, y).setScale(size);
        garden.addAt(cluster, garden.getIndex(flock) + (front ? 1 : 0));
        const tintHere = i && random() < 0.35 ? colours[5] : tint;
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
        paintPad(ctx, random, -direction * (19 + 6 * random()), -3, 11 + 4 * random());
        if (random() < 0.7) paintPad(ctx, random, direction * 17, 4, 8 + 3 * random());
        paintPad(ctx, random, -1, 1, 15 + 4 * random());
        frame(1);
        lily(ctx, random, tintHere, form, bud, false);
        frame(2);
        lily(ctx, random, tintHere, form, bud, true);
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
        if (time >= 4.14) growing = false;
    };
}

const unfurl = t => 0.25 - 0.25 * Math.cos(Math.PI * Math.min(1, t));
