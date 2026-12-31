import { tau, ink, gold, dark, wash, mark, oval, line, grain, tile, shadow, glow, lantern, windowBox, door, rail } from './windmillBrush.js';
import { gallery, postMill, islandMill } from './windmillBuildings.js';
import { channel, bridge, shocks, terrace, tulips, cypress } from './windmillFields.js';

// A lateen sail has one edge lashed to a radial spar. A line to the
// next spar pulls the outer corner taut and leaves the linen bellied.
function canvasSail(ctx, count, colour) {
    const x = Math.sin(tau / count) * 136;
    const y = -Math.cos(tau / count) * 136;
    line(ctx, 0, -136, x, y, ink, 1.3);
    const w = 0.48 * x, h = -136 + 0.48 * (y + 136);
    const cloth = wash(ctx, 0, -87, w, -59, '#e2c295', '#fff9da', '#fffce9', '#f3d593');
    const sail = `M0 -134Q${w * 0.42} ${h - 4} ${w} ${h}Q21 -77 0 -37Z`;
    const clothPath = mark(ctx, sail, cloth, ink, 1.5);
    ctx.save();
    ctx.clip(clothPath);
    for (let i = 0; i < 3; i++) {
        const y = -117 + 16 * i;
        mark(ctx, `M0 ${y}Q12 ${y + 12} ${w} ${y + 19}`, null, '#ceb78f', 1.1);
    }
    mark(ctx, `M0 -134Q${w * 0.42} ${h - 4} ${w} ${h}`, null, colour, 9);
    mark(ctx, 'M0 -37Q14 -61 33 -72L0 -26Z', '#c1a67777', null);
    ctx.restore();
    line(ctx, 0, -43, w, h, '#95663a80');
    rail(ctx, 0, 0, 0, -138, 3.8);
    for (let y = -33; y > -140; y -= 19) line(ctx, -3, y, 4, y - 1, dark, 2);
    oval(ctx, 0, -137, 3, 3, colour, dark);
}

function blades(ctx, { kind, colour, sails }) {
    // Two tied stocks, each carrying a pair of handed, tapering sweeps.
    // The linen stops short of the leech to expose the lattice behind it.
    for (let i = 0; i < sails.count; i++) {
        ctx.rotate(tau / sails.count);
        if (kind === 'island') {
            canvasSail(ctx, sails.count, colour);
            continue;
        }
        const cloth = wash(ctx, -6, 0, 24, 0, '#ffeab6', '#fffcde', '#f4dfae', '#eac688');
        mark(ctx, 'M-7 -39L-10 -136L23 -136L17 -39Z', '#fff3bf6b', ink, 2.6);
        for (let j = 0; j <= 9; j++) {
            const y = -39 - j * 10.8;
            const x = -8 - j / 3, x1 = 18 + j * 2 / 3;
            line(ctx, x, y, x1, y, ink, 2.8);
            line(ctx, x, y - 0.55, x1, y - 0.55, gold, 1);
        }
        if (kind === 'gallery') {
            mark(ctx, 'M-4 -39L-9 -136H23Q12 -88 17 -39Z', cloth, '#926137', 1.6);
            mark(ctx, 'M-9 -136H23L21 -124H-8Z', colour);
            mark(ctx, 'M-6 -42L-9 -135', null, colour, 3);
        } else if (kind === 'post') {
            mark(ctx, 'M0 -38L0 -136H23L16 -38Z', colour);
            for (let i = 0; i < 11; i++) {
                const y = -40 - 8.7 * i;
                line(ctx, 2, y, 15 + i * 0.58, y - 1, '#fff8d7', 5.8);
            }
        } else {
            mark(ctx, 'M1 -39L1 -136L16 -136Q13 -90 12 -72L11 -39Z', cloth, '#926137', 1.2);
        }
        for (let j = 0; j < 9; j++) {
            const y = -40 - j * 10.8;
            line(ctx, 3, y, 10 + j * 0.6, y - 1, '#b0885266');
            line(ctx, 3, y - 1, 10 + j * 0.6, y - 2, '#fffaf1d9');
        }
        mark(ctx, 'M1 -135L16 -135L15.5 -130L1 -130ZM1 -127L15 -127L15 -124L1 -124Z', kind === 'tower' ? '#bb4933' : gold, null);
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
    const slate = random() < 0.34;
    const cap = slate ?
        'M-65 -174Q-36 -195 -32 -228Q-26 -242 0 -264Q26 -242 32 -228Q36 -195 65 -174Q2 -154 -65 -174Z' :
        'M-65 -174C-48 -193 -61 -234 -15 -251Q-6 -255 0 -264Q6 -255 16 -251C59 -235 49 -192 65 -174Q2 -154 -65 -174Z';
    mark(ctx, 'M-65 -174Q-1 -160 65 -174L56 -166Q0 -148 -56 -166Z', '#673424');
    const tiles = slate ? ['#476269', '#91abb0', '#596b81', '#464456', '#372f30'] :
        ['#b94f32', '#ee8751', '#cb4b32', '#92322e', '#752923'];
    const path = mark(ctx, cap, wash(ctx, -60, -225, 53, -181, ...tiles));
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
            mark(ctx, t, random() < 0.4 ? '#6c271636' : '#ffbb651c', slate ? '#233547a8' : '#661f19aa', 1);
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

function tower(ctx, random, art, { colour, warmth }) {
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
    windowBox(ctx, -6, -91, 1.05, colour, warmth);
    ctx.save();
    ctx.translate(51, -51);
    ctx.transform(0.58, -0.1, 0, 0.79, 0, 0);
    windowBox(ctx, 0, 0, 1, colour, warmth);
    ctx.restore();
    door(ctx, colour, random, warmth);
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
    lantern(ctx, -44, -51, warmth);
}

function yard(ctx, random, art, { kind, width, warmth }) {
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
    shadow(ctx, 8, 5, 124, 23);
    if (kind === 'gallery') {
        channel(ctx, random, art, warmth);
        return;
    }
    if (kind === 'post') {
        ctx.translate(105 * width, 0);
        ctx.scale(-1, 1);
    }
    if (kind === 'island') ctx.scale(0.68, 1);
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
    if (kind === 'island') {
        for (let i = 0; i < 32; i++) {
            const y = 17 + random() * 94;
            const x = (y - 7) * 1.95 - 38 + 78 * random();
            ctx.globalAlpha = Math.min(1, (113 - y) / 25);
            oval(ctx, x, y, 9 + random() * 14, 3 + random() * 5, i % 2 ? '#f9e4c3' : '#d1bc9b', '#957855', 0.08);
        }
    }
    ctx.restore();
    mark(ctx, 'M-29 13C-43 50 79 56 108 82M41 20Q70 39 147 56', null, '#a4824777', 1.4);
    shadow(ctx, 10, 0, 74, 18);
    if (warmth) glow(ctx, 1, 18, 45, 24, warmth * 0.68);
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

function fence(ctx, random, art) {
    const lift = random() * 12 - 6;
    shadow(ctx, -132, 94, 53, 11);
    // Two stretches of split rails frame the bend in the path.
    for (const posts of [[[-346, 26], [-273, 62 + lift], [-180, 83], [-93, 74 + lift]], [[186, 50], [260, 44 - lift], [333, 17 + lift]]]) {
        for (let i = 1; i < posts.length; i++) {
            const [x, y] = posts[i - 1], [x1, y1] = posts[i];
            shadow(ctx, (x + x1) / 2, (y + y1) / 2, 49, 11);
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

// Crop each painting to its width, top and bottom relative to the door.
// Only the chosen mill's panels are made, once, for the reveal.
const panels = {
    tower: {
        body: [tower, 248, -196, 25], cap: [roof, 144, -310, -149], gate: [fence, 742, -54, 112]
    },
    gallery: {
        body: [gallery.body, 248, -206, 24], cap: [gallery.cap, 134, -308, -164], gate: [bridge, 340, -8, 119]
    },
    post: {
        body: [postMill.body, 288, -222, 22], cap: [postMill.cap, 196, -309, -181], gate: [shocks, 742, -152, 74]
    },
    island: {
        body: [islandMill.body, 248, -176, 22], cap: [islandMill.cap, 216, -307, -129], gate: [terrace, 742, -36, 82]
    }
};

export function windmillArt(random, art, plan) {
    const { kind, sails: { radius } } = plan;
    const paper = grain(random);
    function panel(draw, width, top, bottom) {
        const image = tile(width, bottom - top, ctx => {
            ctx.translate(width / 2, -top);
            draw(ctx, random, art, plan);
        }, paper);
        return { image, x: -width / 2, y: top };
    }
    const beam = tile(2 * radius, 2 * radius, ctx => {
        ctx.translate(radius, radius);
        ctx.scale(radius / 143, radius / 143);
        blades(ctx, plan);
    }, paper);
    const house = panels[kind];
    const body = panel(...house.body);
    const cap = panel(...house.cap);
    const earth = panel(yard, 800, -112, 128);
    const gate = panel(...house.gate);
    let crops;
    if (kind === 'gallery') crops = tulips(random, paper);
    else if (kind === 'island') crops = { cypress: cypress(random, paper) };
    else {
        crops = Array.from({ length: 7 }, (_, i) => tile(120, 140, ctx => {
            ctx.translate(60, 137);
            wheat(ctx, random, i >= 2);
        }));
    }
    const corn = tile(28, 28, ctx => {
        ctx.translate(14, 14);
        cornflower(ctx);
    });
    return { beam, body, cap, earth, gate, crops, corn };
}
