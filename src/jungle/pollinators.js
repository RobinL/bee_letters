const ATLAS = 'jungle-pollinators';
const INK = '#272933';
const ARRIVALS = [1, 4, 7, 11, 15];

// A pair of wings share a frame, with the joint at its centre. Paint once at
// twice the drawing resolution and let Phaser articulate the parts in flight.
function paintAtlas(textures) {
    const size = 160;
    const atlas = textures.createCanvas(ATLAS, size * 9, size);
    const ctx = atlas.context;
    let slot = 0;
    function frame(name) {
        const x = size * slot++;
        atlas.add(name, 0, x, 0, size, size);
        ctx.setTransform(2, 0, 0, 2, x + size / 2, size / 2);
        ctx.lineJoin = ctx.lineCap = 'round';
    }
    function wash(colours, x0, y0, x1, y1) {
        const colour = ctx.createLinearGradient(x0, y0, x1, y1);
        colours.forEach((c, i) => colour.addColorStop(i / (colours.length - 1), c));
        return colour;
    }
    function pen(path, fill, stroke = INK, width = 0.9) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (stroke) {
            ctx.lineWidth = width;
            ctx.strokeStyle = stroke;
            ctx.stroke(shape);
        }
    }
    function dot(x, y, radius, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
    }

    frame('butterfly');
    pen('M0-6Q-3-17-10-22M0-6Q3-17 10-22', null, INK, 1.2);
    for (const x of [-10, 10]) dot(x, -22, 1.6, INK);
    dot(0, -6, 3.3, INK);
    pen('M0-5C-6-3-2 12 0 16C2 12 6-3 0-5Z', INK);
    pen('M-1-3L-1 3M-2 6H2M-1 9H1', null, '#c69b61');

    // Two lobes with independent markings: the iridescent blue morpho,
    // scarlet-banded postman and the broken mint markings of a malachite.
    for (const name of ['morpho', 'postman', 'malachite']) {
        frame(name);
        const edge = name === 'postman' ? '#311f30' : '#202334';
        const blue = wash(['#5835b2', '#1f91ea', '#82f7ff', '#0856ab'], 1, 1, 32, -7);
        const green = wash(['#29ae85', '#e4f882', '#57d4ab'], 0, 0, 31, 4);
        pen('M0 1Q20-8 25 6Q26 12 21 17Q18 23 13 22Q8 26 5 20Q1 17 0 1Z', edge);
        if (name === 'morpho') {
            pen('M1 2Q19-3 21 6Q22 15 13 19Q3 23 1 2Z', blue);
            pen('M0 2C1-9 21-26 34-21Q39-19 33-8Q29 7 17 6Q6 5 0 2Z', edge);
            pen('M1 1C4-10 19-19 27-19Q29-12 24-4L18 3Z', blue);
            pen('M2 1L25-17M11-7L26-10M4 1L23-3M1 3L20 8M1 3L15 18M2 4L8 19', null, '#193276a8');
            for (const [x, y] of [[32,-18],[31,-13],[29,-8],[26,-4],[21,13],[17,18]]) {
                dot(x, y, 1.2, '#fff5d0');
            }
        } else if (name === 'postman') {
            pen('M1 1Q16 1 21 10Q16 8 2 6Z', '#f9da62');
            pen('M0 1Q16-27 34-20C40-16 24 10 12 5Z', edge);
            pen('M4-2Q7-8 15-12L22 0Q15 5 4-2Z', '#ff432e');
            pen('M18-15L24-9L22-5L16-13Z', '#ff9654');
            for (const [x, y] of [[28,-16],[29,-12],[26,-9],[24,-5]]) dot(x, y, 1.8, '#ffedb1');
        } else {
            pen('M0 1Q14-30 32-23Q34-17 29-12Q35-2 24 1Q23 7 14 5Z', edge);
            pen('M2 0Q9-15 27-21L19-10Z M6 0L19-7L21-2L15 2Z M23-8L28-10L26-4L24-3Z', green);
            pen('M2 4L21 8L17 13L8 11Z M4 8L14 18L8 20Z M19 4L24 4L23 7Z', green);
            for (const [x, y] of [[22,11],[18,16],[13,20],[26,-15]]) dot(x, y, 1.6, '#e4f882');
        }
    }

    frame('damselfly');
    pen('M0-9Q3-5 1 30Q0 34-1 30Q-3-5 0-9', '#16bada');
    for (let y = 3; y < 29; y += 5) pen(`M-1.4 ${y}h2.8`, null, INK, 2);
    pen('M-2-5L-6-9M2-5L6-9M-2-2L-6 1M2-2L6 1', null);
    pen('M0-10Q7-7 2 1L-2 1Q-7-7 0-10', '#42ead9');
    for (const x of [-2.6, 2.6]) {
        dot(x, -11, 3.1, INK);
        dot(x - 0.8, -12, 1.1, '#edffd8');
    }
    frame('glass');
    pen('M0 0C9-6 30-13 32-7C34 0 14 0 0 0Z',
        wash(['#e2fffe80', '#f4ffced9', '#3178a8'], 6, 0, 29, -6), '#315462');
    pen('M3-1L28-7M12-3L18-8M17-4L24-2', null, '#398982aa', 0.65);
    pen('M24-9Q29-11 31-7Q30-4 24-3Z', '#1a3953');
    dot(28, -8, 1, '#ffffff');

    for (const name of ['woodnymph', 'topaz']) {
        frame(name);
        const emerald = name === 'woodnymph';
        const breast = emerald ? ['#25c498', '#02735f', '#543799'] : ['#ffca47', '#ce4d20', '#9c1743'];
        const bib = emerald ? ['#be7ae7', '#34249c', '#3185eb'] : ['#fff083', '#ff970a', '#d32424'];
        pen('M-6 5Q-14 14-31 19Q-27 22-20 21L-25 28Q-10 25-2 10Z', '#1a4856');
        pen('M-8 10L-24 20M-10 14L-20 24', null, '#70bda7', 1.2);
        pen('M-15 12Q-12 1 0-8C4-20 19-19 18-7Q16-3 13-1C12 13-2 15-15 12Z',
            wash(breast, 1, -13, 8, 12));
        pen('M4 10Q8 5 9 0L13-1Q12 8 4 10Z', '#fff5cf', null);
        pen('M3-4Q13-5 17-9Q15 0 6 5Z', wash(bib, 9, -6, 12, 3), '#244863');
        pen('M17-11Q28-9 37-4Q26-7 17-8Z', '#603933');
        pen('M5-13Q8-16 13-14M4-7L9-8M-2 8L-5 10M2 6L0 9', null, '#d6ff9d', 1.3);
        dot(12, -10, 3.1, '#fffcd3');
        dot(12.5, -10, 2.6, INK);
        dot(13, -11, 0.95, '#fff');
    }
    frame('feathers');
    pen('M-1 5Q-14 2-21-10L-17-9Q-25-15-30-25C-18-21-5-17 2-4Q4 1-1 5Z',
        wash(['#633961', '#386baa', '#29cfa8'], -25, -21, -2, 3));
    pen('M-2-1L-26-22M-4 0L-18-12M-7 0L-17-7M-5-6L-16-16', null, '#acdeddac');

    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 5600; i++) {
        dot((i * 491.17) % atlas.width, (i * 39.71) % size, i % 3 + 0.6,
            i % 2 ? '#fff3ae21' : '#47272c1c');
    }
    atlas.refresh();
}

const clamp = (value, lo, hi) => Math.min(hi, Math.max(lo, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Leave a full wingspan radius between flight centres and each obstacle.
// The sloping ceiling in the canopy guides flights under the sound controls.
function withinBorder(side, x, y) {
    x = clamp(x, side === 'right' ? 1242 : 44, side === 'left' ? 102 : 1300);
    const ceiling = clamp(124 + (x - 956) * 0.5, 44, 124);
    y = clamp(y, side === 'bottom' ? 626 : ceiling, side === 'top' ? 174 : 724);
    return { side, x, y };
}

function flutter(v, t, arc) {
    const { group, left, right, hind, bird, fly } = v;
    if (bird) {
        const beat = Math.sin(45 * t);
        left.rotation = 0.43 + 0.42 * beat;
        right.rotation = -0.31 + 0.52 * beat;
        group.rotation = v.facing * (0.16 * Math.sin(3 * t) + 0.32 * arc);
    } else if (fly) {
        // Hindwings lag a quarter beat; all four fold back when resting.
        const sweep = 0.94 * (1 - arc) + 0.05 * Math.sin(t * 2);
        left.rotation = -(right.rotation = sweep + 0.24 * arc * Math.sin(31 * t));
        hind[0].rotation = -(hind[1].rotation = sweep + 0.39 + 0.24 * arc * Math.cos(31 * t));
        group.rotation = 0.12 * Math.sin(t) + v.heading * arc;
    } else {
        const stretch = 0.85 + 0.15 * Math.sin(3 * t);
        left.scaleX = right.scaleX = stretch + arc * (0.62 + 0.37 * Math.sin(16 * t) - stretch);
        group.rotation = 0.23 * Math.sin(2 * t) + v.facing * arc * 0.65;
    }
}

export function createPollinators(scene, offsetX, random, reducedMotion, clearings) {
    const flowers = [];
    const visitors = [];
    const pick = values => values[Math.floor(random() * values.length)];
    const butterflies = random() < 0.5 ? ['malachite', 'postman'] : ['postman', 'malachite'];
    const birds = random() < 0.5 ? ['woodnymph', 'topaz'] : ['topaz', 'woodnymph'];
    const firstPair = random() < 0.5 ? ['morpho', birds[0]] : [birds[0], 'morpho'];
    const species = [...firstPair, 'damselfly', butterflies[0], pick([birds[1], butterflies[1]])];
    const clear = point => visitors.every(v => distance(v.to, point) > 98);

    function visit(x, y) {
        const side = y <= 230 ? 'top' : y >= 570 ? 'bottom' : x <= 160 ? 'left' : x >= 1184 ? 'right' : null;
        if (!side) return;
        const flower = withinBorder(side, x, y - 12);
        if (clearings.some(guest => distance(guest, flower) < 76)) return;
        flowers.push(flower);
        const index = visitors.length;
        if (index === ARRIVALS.length || flowers.length < ARRIVALS[index]) return;
        const to = clear(flower) ? flower : flowers.find(clear);
        if (!to) return;
        if (!index) paintAtlas(scene.textures);

        const name = species[index];
        const bird = birds.includes(name);
        const fly = name === 'damselfly';
        const image = frame => scene.add.image(0, 0, ATLAS, frame);
        const wing = bird ? 'feathers' : fly ? 'glass' : name;
        const left = image(wing).setFlipX(!bird);
        const right = image(wing);
        const hind = fly ? [image(wing).setFlipX(true), image(wing)] : [];
        const body = image(bird || fly ? name : 'butterfly');
        if (bird) {
            left.setPosition(-4, -6);
            right.setPosition(-4, -4);
        }
        const group = scene.add.container(offsetX + to.x, to.y,
            bird ? [left, body, right] : [...hind, left, right, body]);
        group.setDepth(-3.3).setScale((bird ? 0.43 : 0.32) + random() * 0.05);
        const facing = to.x > 672 ? -1 : 1;
        if (bird) group.scaleX *= facing;
        if (!reducedMotion) group.setAlpha(0);
        const v = { group, bird, fly, left, right, hind, facing, heading: 0, from: to, to,
            age: 0, phase: random() * 6.28, elapsed: 0, flight: 0, pause: 1600 + 2700 * random() };
        flutter(v, v.phase, 0);
        visitors.push(v);
    }

    function update(delta) {
        if (reducedMotion) return;
        for (const v of visitors) {
            v.age += delta;
            v.elapsed += delta;
            if (v.elapsed >= v.flight + v.pause) {
                const near = flowers.filter(p => p.side === v.to.side && distance(p, v.to) < 450 && clear(p));
                v.from = v.to;
                if (near.length) v.to = pick(near);
                v.flight = distance(v.from, v.to) * (v.bird ? 5 : v.fly ? 7 : 12);
                v.pause = 2000 + random() * 3800;
                v.elapsed = 0;
                v.facing = Math.sign(v.to.x - v.from.x) || v.facing;
                v.heading = Math.atan2(v.to.x - v.from.x, v.from.y - v.to.y);
                if (v.bird) v.group.scaleX = v.facing * v.group.scaleY;
            }

            const t = v.phase + v.age / 1000;
            const u = v.flight ? Math.min(v.elapsed / v.flight, 1) : 1;
            const blend = (1 - Math.cos(Math.PI * u)) / 2;
            const arc = Math.sin(Math.PI * u);
            const sway = v.bird ? 5 : 0.8 + arc * 6;
            const x = v.from.x + (v.to.x - v.from.x) * blend + sway * Math.sin(3 * t);
            const y = v.from.y + (v.to.y - v.from.y) * blend + sway * Math.cos(5 * t) - 24 * arc;
            const p = withinBorder(v.to.side, x, y);
            v.group.setPosition(offsetX + p.x, p.y).setAlpha(Math.min(v.age / 650, 1));
            flutter(v, t, arc);
        }
    }

    function destroy() {
        for (const { group } of visitors) group.destroy();
        if (visitors.length) scene.textures.remove(ATLAS);
        visitors.length = flowers.length = 0;
    }

    return { visit, update, destroy };
}
