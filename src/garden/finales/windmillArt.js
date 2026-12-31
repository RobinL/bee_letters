const tau = 2 * Math.PI;
const ink = '#67432d';
const gold = '#ffd98e';
const dark = '#49352b';

function wash(ctx, x, y, x1, y1, ...colours) {
    const colour = ctx.createLinearGradient(x, y, x1, y1);
    colours.forEach((c, i) => colour.addColorStop(i / (colours.length - 1), c));
    return colour;
}

function mark(ctx, d, fill, stroke = ink, width = 1) {
    const path = typeof d === 'string' ? new Path2D(d) : d;
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(path);
    }
    return path;
}

function oval(ctx, x, y, w, h, colour, edge, tilt = 0) {
    const p = new Path2D();
    p.ellipse(x, y, w, h, tilt, 0, tau);
    mark(ctx, p, colour, edge || null, 0.85);
}

function line(ctx, x, y, x1, y1, colour, size = 1) {
    ctx.strokeStyle = colour;
    ctx.lineWidth = size;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x1, y1);
    ctx.stroke();
}

// Layer dry pencil and speckled highlights over the wash, once per tile.
// Vary the length of the marks to suggest crumbling plaster and wood grain.
function grain(ctx, random, width, height) {
    const paper = tile(53, 59, surface => {
        for (let i = 0; i < 450; i++) {
            surface.fillStyle = i % 2 ? '#fffcda42' : '#58271129';
            surface.fillRect(random() * 53, random() * 59, 0.8 + random() ** 3 * 3, 1.3);
        }
    });
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(paper, 'repeat');
    ctx.fillRect(0, 0, width, height);
}

function tile(width, height, draw, random) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save();
    draw(ctx);
    ctx.restore();
    if (random) grain(ctx, random, width, height);
    return canvas;
}

function blades(ctx) {
    // Two tied stocks, each carrying a pair of handed, tapering sweeps.
    // The linen stops short of the leech to expose the lattice behind it.
    for (let i = 0; i < 4; i++) {
        ctx.rotate(Math.PI / 2);
        const cloth = wash(ctx, -6, 0, 24, 0, '#ffeab6', '#fffcde', '#f4dfae', '#eac688');
        mark(ctx, 'M-7 -39L-10 -136L23 -136L17 -39Z', '#fff3bf6b', ink, 2.6);
        for (let j = 0; j <= 9; j++) {
            const y = -39 - j * 10.8;
            const x = -8 - j / 3, x1 = 18 + j * 2 / 3;
            line(ctx, x, y, x1, y, ink, 2.8);
            line(ctx, x, y - 0.55, x1, y - 0.55, gold, 1);
        }
        mark(ctx, 'M1 -39L1 -136L16 -136Q13 -90 12 -72L11 -39Z', cloth, '#926137', 1.2);
        for (let j = 0; j < 9; j++) {
            const y = -40 - j * 10.8;
            line(ctx, 3, y, 10 + j * 0.6, y - 1, '#b0885266');
            line(ctx, 3, y - 1, 10 + j * 0.6, y - 2, '#fffaf1d9');
        }
        mark(ctx, 'M1 -135L16 -135L15.5 -130L1 -130ZM1 -127L15 -127L15 -124L1 -124Z', '#bb4933', null);
        const pole = wash(ctx, -4, 0, 4, 0, '#6d3822', '#df9955', '#a66238', '#865232');
        mark(ctx, 'M-5 0L-2 -138L2 -138L5 0Z', pole, '#52321f', 1.6);
        mark(ctx, 'M-3 -14L-1 -132', null, '#ffe7a7', 1);
        for (const y of [-16, -20, -31, -37]) line(ctx, -5, y, 5, y, dark, 2);
    }
    oval(ctx, 0, 0, 14, 14, dark, ink);
    oval(ctx, 0, -1, 12, 12, wash(ctx, -10, -10, 10, 7, gold, '#c47934', '#753d20'), dark);
    for (let i = 0; i < 8; i++) {
        ctx.rotate(tau / 8);
        oval(ctx, 0, -9, 1.4, 1.4, dark);
    }
    oval(ctx, 0, 0, 6, 6, '#69503a', dark);
    oval(ctx, -1, -1, 4.2, 4.2, '#ecc161', dark);
    oval(ctx, -2, -3, 2.4, 1, '#fffbd5');
}

function roof(ctx, random) {
    // A flared cap with curved courses of overlapping pantiles.
    const cap = 'M-65 -174C-48 -193 -61 -234 -15 -251Q-6 -255 0 -264Q6 -255 16 -251C59 -235 49 -192 65 -174Q2 -154 -65 -174Z';
    mark(ctx, 'M-65 -174Q-1 -160 65 -174L56 -166Q0 -148 -56 -166Z', '#673424');
    const path = mark(ctx, cap, wash(ctx, -60, -225, 53, -181, '#b94f32', '#ee8751', '#cb4b32', '#92322e', '#752923'));
    ctx.save();
    ctx.clip(path);
    for (let i = 0; i < 8; i++) {
        const y = -161 - i * 12;
        const w = 12 - i * 0.91;
        for (let j = -12; j < 13; j++) {
            const x = (j + (i % 2) / 2) * w;
            const y1 = y - x * x * 0.003 + random();
            const dx = -x * 0.05;
            const t = new Path2D();
            t.moveTo(x + dx, y1 - 12);
            t.lineTo(x, y1);
            t.quadraticCurveTo(x + w * 0.5, y1 + 3, x + w, y1 - 0.5);
            t.lineTo(x + w + dx, y1 - 12);
            mark(ctx, t, random() < 0.4 ? '#6c271636' : '#ffbb651c', '#661f19aa', 1);
            line(ctx, x + 2, y1 - 1, x + 2 + dx, y1 - 10, '#ffe29574', 1.8);
        }
    }
    ctx.restore();
    mark(ctx, cap, null, ink, 1.7);
    mark(ctx, 'M-64 -175Q0 -155 64 -175', null, '#ffb571', 1.8);

    // A gilded cockerel weather vane above the ridge.
    line(ctx, 0, -259, 0, -284, ink, 2.7);
    line(ctx, -19, -277, 14, -277, ink, 1.8);
    mark(ctx, 'M-25 -277L-15 -280L-15 -274ZM12 -277L9 -281H18L22 -277L18 -273H9Z', '#e4b24d');
    oval(ctx, 0, -264, 5, 5, gold, ink);
    mark(ctx, 'M-10 -291Q-9 -301 -3 -298Q1 -298 2 -291Q5 -299 12 -296Q19 -294 17 -286Q14 -291 11 -291Q15 -288 13 -284L9 -287Q6 -277 -4 -282Q-10 -285 -8 -291L-14 -292Z', '#e9af45');
    mark(ctx, 'M-9 -297Q-10 -303 -6 -300Q-5 -305 -3 -300Q1 -301 0 -297Z', '#b93327');
    mark(ctx, 'M-5 -289Q-3 -284 3 -287', null, '#93532b');
    oval(ctx, -6, -294, 1.2, 1.2, dark);
}

function windowBox(ctx, x, y, scale, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    mark(ctx, 'M-13 0V-24A13 13 0 0 1 13 -24V0Z', '#f5dcaa', ink, 1.8);
    mark(ctx, 'M-10 -2V-23A10 10 0 0 1 10 -23V-2Z',
        wash(ctx, 0, -26, 9, -2, '#3c4448', '#789799', '#c8e1d8'), ink);
    mark(ctx, 'M0 -34V0M-10 -23H10M-10 -13H10', null, '#fff1c1', 2.3);
    mark(ctx, 'M-10 -15L-4 -21M3 -6L7 -10', null, '#fffbea90', 1.2);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        mark(ctx, 'M14 -27L24 -25V-2L14 -3Z', colour);
        mark(ctx, 'M19 -25V-4M15 -22H23M15 -7H23', null, '#365548');
        mark(ctx, 'M16 -23L23 -22M16 -8L23 -7', null, '#ffeebb');
        ctx.restore();
    }
    mark(ctx, 'M-17 -2H17L14 3H-15Z', '#c38352');
    mark(ctx, 'M-14 -1H13', null, '#ffda86');
    ctx.restore();
}

function door(ctx, colour, random) {
    ctx.save();
    ctx.translate(-6, 6);
    const arch = 'M-23 0V-42A23 23 0 0 1 23 -42V0Z';
    mark(ctx, arch, null, '#83634b', 21);
    mark(ctx, arch, null, '#d8ae7a', 18);
    for (let i = 0; i < 10; i++) {
        const a = Math.PI * i / 9;
        line(ctx, 22 * Math.cos(a), -42 - 22 * Math.sin(a), 33 * Math.cos(a), -42 - 33 * Math.sin(a), ink);
    }
    for (const sign of [-1, 1]) {
        for (let i = -32; i < 0; i += 11) {
            line(ctx, 21 * sign, i, 32 * sign, i + random(), ink);
            line(ctx, 23 * sign, i + 1, 31 * sign, i + 1, '#ffedbe', 1.5);
        }
    }
    mark(ctx, 'M-7 -78L7 -78L4 -64H-4Z', '#f4d49a');
    const hole = mark(ctx, arch, colour, '#59412c', 3.7);
    ctx.save();
    ctx.clip(hole);
    for (let i = -18; i <= 22; i += 8) {
        line(ctx, i, 0, i, -65, '#354a40', 1.1);
        line(ctx, i + 1, 0, i + 1, -65, '#efe7ac88', 1.6);
        for (let j = 0; j < 5; j++) {
            const x = i + random() * 6, y = -55 * random();
            line(ctx, x, y, x + 0.5, y - 12, '#2f513966');
        }
    }
    mark(ctx, arch, null, '#31373066', 11);
    for (const y of [-37, -9]) {
        line(ctx, -23, y, -8, y, dark, 3.3);
        oval(ctx, -8, y, 2.6, 2.6, dark);
        oval(ctx, -17, y, 0.8, 0.8, gold);
    }
    mark(ctx, 'M0 -58L9 -49L0 -40L-9 -49Z', '#fac658', ink, 2);
    mark(ctx, 'M0 -57V-41M-8 -49H8', null, '#926941', 1.5);
    oval(ctx, 14, -24, 4.3, 4.3, dark);
    oval(ctx, 13, -25, 3.2, 3.2, '#dc9b31');
    oval(ctx, 12, -26, 1.5, 1.5, '#ffefab');
    ctx.restore();
    mark(ctx, 'M-43 4L25 4L33 12L33 15H-47L-47 11Z', '#aa9070');
    mark(ctx, 'M-43 4L25 4L33 11H-47Z', '#ead5a7');
    ctx.restore();
}

function tower(ctx, random, art, colour) {
    const wall = 'M-47 -189L-53 -139Q-63 -65 -88 -4Q-10 18 88 -4Q67 -59 53 -139L47 -189Z';
    const stone = wash(ctx, -70, -118, 69, -110, '#dac291', '#fff4cf', '#fff1c9', '#ead8b3', '#bc9f7d', '#927160');
    const path = mark(ctx, wall, stone, ink, 1.8);
    ctx.save();
    ctx.clip(path);
    for (let i = 0; i < 420; i++) {
        const x = random() * 170 - 85, y = -random() * 180;
        oval(ctx, x, y, 5 + random() * 12, 2 + random() * 6, i % 2 ? '#fffbd719' : '#a77e5012', null, random() * 0.5);
    }
    for (let row = 0; row < 22; row++) {
        for (let x = row % 2 ? -80 : -87; x < 87; x += 15) {
            if (row >= 3 && random() < 0.79) continue;
            const y = 8 - row * 8 - x * x * 0.0018;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-x * 0.0036);
            mark(ctx, 'M0 0L1 -6Q6 -8 14 -6L13 0Z', row < 3 ? '#c18e5866' : '#a9683d47', '#80502e6b', 0.7);
            line(ctx, 1, -6, 12, -6, '#fff9d993');
            ctx.restore();
        }
    }
    mark(ctx, 'M-66 -186H62V-151Q8 -129 -66 -145Z', '#622d233f', null);
    ctx.restore();
    windowBox(ctx, -6, -91, 1.05, colour);
    ctx.save();
    ctx.translate(51, -51);
    ctx.transform(0.58, -0.1, 0, 0.79, 0, 0);
    windowBox(ctx, 0, 0, 1, colour);
    ctx.restore();
    door(ctx, colour, random);
    // Small glossy leaves creep up the sunlit edge of the plaster.
    mark(ctx, 'M-68 -27Q-43 -54 -55 -86Q-60 -106 -38 -128', null, '#706337', 2);
    for (let i = 0; i < 27; i++) {
        ctx.save();
        const dy = i * 3.3;
        const dx = -56 + Math.sin(dy / 9) * 3 + Math.max(0, dy - 63) * 0.53;
        ctx.translate(dx, -39 - dy);
        ctx.rotate((i % 2 ? 1 : -1) * (0.64 + 0.91 * random()));
        const length = 11 + 6 * random() - dy / 11;
        ctx.drawImage(art('leaf-heart'), -length / 2, -length, length, length);
        ctx.restore();
    }
    ctx.drawImage(art('hawthorn'), -108, -56, 68, 64);
    ctx.drawImage(art('primrose'), 41, -36, 77, 46);
    ctx.drawImage(art('poppy'), 33, -47, 47, 56);
    ctx.drawImage(art('grass'), -76, -20, 43, 34);
}

function yard(ctx, random, art) {
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shade.addColorStop(0, '#7e732c99');
    shade.addColorStop(0.7, '#94a53a85');
    shade.addColorStop(1, '#889f3700');
    for (const [x, y, w, h] of [[-190, 11, 209, 109], [196, -4, 200, 85], [12, 3, 225, 74]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(w, h);
        ctx.fillStyle = shade;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.restore();
    }
    const trail = 'M-30 5C-68 54 66 57 105 82Q146 103 135 122L267 117C241 61 44 46 24 6Z';
    const dirt = wash(ctx, 0, 0, 0, 122, '#a57b45', '#e2be88', '#f1d1a0', '#ecc286da', '#ecc28600');
    const path = mark(ctx, trail, dirt, null);
    ctx.save();
    ctx.clip(path);
    for (let i = 0; i < 280; i++) {
        const y = 8 + random() * 102;
        const x = -40 + (y - 7) * 1.96 + random() * 78;
        ctx.globalAlpha = Math.min(1, (110 - y) / 32);
        oval(ctx, x, y, random() * 3.7, random() * 1.8, i % 2 ? '#85461c4d' : '#fff7cf92', null, random() * 0.38);
    }
    ctx.restore();
    mark(ctx, 'M-29 13C-43 50 79 56 108 82M41 20Q70 39 147 56', null, '#a4824777', 1.4);
    oval(ctx, 18, -2, 119, 20, '#644b293e');
    // Grass softens the two verges, running out into the lawn in pairs.
    for (const [x, y, w] of [[23, 62, 23], [56, 74, 29], [86, 89, 20], [121, 109, 34],
        [187, 64, 26], [237, 88, 17], [268, 103, 41], [-156, 101, 53], [-113, 102, 38]]) {
        ctx.drawImage(art('grass'), x - w / 2, y - w * 0.73, w, w * 0.74);
    }
}

// Stagger each pair of grains along the ear, with longer awns at its tip.
// A handful of different tufts can be repeated further back in the field.
function wheat(ctx, random, ripe) {
    const stalk = ripe ? '#bf8634' : '#888138';
    const light = ripe ? '#ffe795' : '#d0b84f';
    for (let i = 0; i < 5; i++) {
        const x = (random() - 0.5) * 30;
        const lean = (random() - 0.5) * 38;
        const h = 60 + 32 * random();
        const p = new Path2D();
        p.moveTo(x, 0);
        p.quadraticCurveTo(x - 6, -h * 0.6, x + lean, -h);
        mark(ctx, p, null, stalk, 2.8);
        mark(ctx, p, null, light, 1.5);
        ctx.save();
        ctx.translate(x, 0);
        ctx.rotate(lean * 0.005);
        mark(ctx, 'M-2 -2Q-4 -43 -29 -52Q-9 -48 -2 -2M1 -8Q2 -40 17 -59Q8 -43 1 -8', i % 2 ? '#849037' : '#d3bc50', '#826e36', 0.7);
        ctx.restore();
        ctx.save();
        ctx.translate(x + lean, -h);
        ctx.rotate((lean + 6) / 44);
        line(ctx, 0, 0, 0, -30, stalk, 1.7);
        for (let j = 0; j < 12; j++) {
            const side = j % 2 ? 1 : -1;
            const x1 = side * (2.4 - j * 0.08), y = -j * 2 - 1;
            line(ctx, x1, y, side * 6, y - 10 - j * 0.25, '#ac7d39bd', 0.8);
            oval(ctx, x1, y, 2, 4.8, side > 0 ? light : ripe ? '#ffc950' : '#d2bb55', '#966332bf', side * 0.58);
            line(ctx, x1, y - 1, x1 + side * 1.5, y - 3, '#ffefad', 1.3);
        }
        ctx.restore();
    }
}

function rail(ctx, x, y, x1, y1, size) {
    line(ctx, x, y, x1, y1, '#65452b', size + 2.6);
    line(ctx, x, y, x1, y1, '#b9814d', size);
    const angle = Math.atan2(y1 - y, x1 - x);
    for (const [offset, colour] of [[-0.34, '#fbd29b'], [0.33, '#824920']]) {
        const dx = -Math.sin(angle) * offset * size, dy = Math.cos(angle) * offset * size;
        line(ctx, x + dx, y + dy, x1 + dx, y1 + dy, colour, 1.9);
    }
    line(ctx, x, y, x1, y1, '#825636', 0.9);
}

function fence(ctx, art) {
    for (const [x, y, w] of [[-161, 93, 68], [-220, 86, 43], [305, 42, 65], [185, 49, 32]]) {
        oval(ctx, x, y, w, 8, '#62401b36');
    }
    // Two stretches of split rails frame the bend in the path.
    for (const posts of [[[-346, 26], [-273, 62], [-180, 83], [-93, 74]], [[186, 50], [260, 44], [333, 17]]]) {
        for (let i = 1; i < posts.length; i++) {
            const [x, y] = posts[i - 1], [x1, y1] = posts[i];
            for (const offset of [22, 43]) rail(ctx, x - 6, y - offset, x1 + 6, y1 - offset + 2, 7);
            if (i === 2) rail(ctx, x, y - 22, x1, y1 - 41, 6.5);
        }
        for (const [x, y] of posts) {
            oval(ctx, x + 7, y, 16, 4, '#58482644');
            rail(ctx, x, y - 2, x - 2, y - 53, 11.5);
            oval(ctx, x - 2, y - 55, 6.4, 3.8, '#d5995a', ink);
            oval(ctx, x - 2, y - 55, 3.6, 1.4, '#e6b477', '#98683a');
            for (const offset of [20, 42]) oval(ctx, x - 1, y - offset, 1.5, 1.5, dark);
            ctx.drawImage(art('grass'), x - 21, y - 23, 47, 33);
        }
    }
    // A worn cartwheel propped up against the left gate.
    ctx.translate(-136, 64);
    ctx.transform(0.95, -0.13, 0.16, 1, 0, 0);
    for (let i = 0; i < 10; i++) {
        ctx.rotate(tau / 10);
        rail(ctx, 0, 0, 0, -32, 2.7);
    }
    const wheel = new Path2D();
    wheel.arc(0, 0, 31, 0, tau);
    for (const [colour, size] of [[dark, 8], ['#c47b42', 5], ['#efae63', 2]]) mark(ctx, wheel, null, colour, size);
    oval(ctx, 0, 0, 7, 7, '#c88043', dark);
    oval(ctx, 0, 0, 3, 3, dark);
}

function cornflower(ctx) {
    for (let i = 0; i < 10; i++) {
        ctx.rotate(tau / 10);
        mark(ctx, 'M0 0L-3 -10L-1 -9L0 -12L1 -9L3 -10Z', i % 2 ? '#638ce5' : '#819dfc', '#374186', 0.75);
        line(ctx, 0, -5, 0, -9, '#bdd5ff', 0.82);
    }
    oval(ctx, 0, 0, 3.7, 3.7, '#423175');
    for (let i = 0; i < 6; i++) {
        ctx.rotate(tau / 6);
        oval(ctx, 0, 2.5, 0.83, 0.92, '#fef5c2');
    }
}

// Cache the costly washes and inkwork once. Only the sheaves and flower
// stems move individually during the reveal.
export function windmillArt(random, art, colour, radius) {
    const beam = tile(2 * radius, 2 * radius, ctx => {
        ctx.translate(radius, radius);
        blades(ctx);
    }, random);
    const body = tile(260, 216, ctx => {
        ctx.translate(128, 192);
        tower(ctx, random, art, colour);
    }, random);
    const cap = tile(144, 160, ctx => {
        ctx.translate(72, 309);
        roof(ctx, random);
    }, random);
    const earth = tile(800, 240, ctx => {
        ctx.translate(400, 112);
        yard(ctx, random, art);
    }, random);
    const gate = tile(742, 162, ctx => {
        ctx.translate(371, 48);
        fence(ctx, art);
    }, random);
    const sheaves = Array.from({ length: 7 }, (_, i) => tile(120, 140, ctx => {
        ctx.translate(60, 137);
        wheat(ctx, random, i >= 2);
    }));
    const corn = tile(28, 28, ctx => {
        ctx.translate(14, 14);
        cornflower(ctx);
    });

    return { beam, body, cap, earth, gate, sheaves, corn };
}
