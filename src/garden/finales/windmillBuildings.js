import { ink, dark, gold, wash, mark, oval, line, rail, shadow, glow, lantern, door, windowBox } from './windmillBrush.js';

const ivory = '#fff1c6';

function trim(ctx, d, width = 4) {
    mark(ctx, d, null, dark, width + 2);
    mark(ctx, d, null, ivory, width);
}

function pennant(ctx, random, x, y, colour) {
    line(ctx, x, y + 5, x, y - 32, dark, 3);
    oval(ctx, x, y - 32, 3, 3, gold, ink);
    ctx.save();
    ctx.translate(x, y - 30);
    ctx.rotate(0.26 - random() * 0.48);
    mark(ctx, 'M1 0C12 -7 19 6 39 0L31 7L38 13C19 20 17 6 1 14Z', colour, ink, 1.4);
    mark(ctx, 'M2 5Q10 3 18 7T34 6', null, '#ffdf87', 2);
    ctx.restore();
}

function flowerBox(ctx, art, x, y, size) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(size, size);
    mark(ctx, 'M-16 -2H16L13 9H-13Z', '#af593c', ink, 1.5);
    line(ctx, -16, 0, 16, 0, '#ffbc78', 2.6);
    ctx.drawImage(art('primrose'), -18, -17, 36, 17);
    ctx.drawImage(art('head-poppy'), -3, -14, 12, 9);
    ctx.restore();
}

// A brick foot supports an eight-sided wooden smock. The staggered
// clapboards narrow towards the cap and turn at the painted corner boards.
function smock(ctx, random, art, { colour, warmth }) {
    const bricks = mark(ctx, 'M-71 -91H71L84 -2Q0 16 -84 -2Z',
        wash(ctx, -80, 0, 79, -7, '#af5b42', '#e49868', '#c07855', '#894330'), ink, 2);
    ctx.save();
    ctx.clip(bricks);
    for (let j = 0; j < 11; j++) {
        for (let x = -87 + j % 2 * 8; x < 83; x += 16) {
            const y = 8 - j * 8 - x * x * 0.0013;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-x * 0.0026);
            mark(ctx, 'M0 0V-7L15 -7L16 -1Z', random() < 0.6 ? '#802f1e42' : '#f6ac8642', '#efd4a580');
            ctx.restore();
        }
    }
    mark(ctx, 'M-85 -86H85V-67Q-5 -50 -85 -68Z', '#4d2f3277', null);
    ctx.restore();
    ctx.save();
    ctx.scale(0.86, 0.86);
    door(ctx, colour, random, warmth);
    ctx.restore();
    for (const side of [-1, 1]) windowBox(ctx, 49 * side, -25, 0.61, colour, warmth);

    const wall = mark(ctx, 'M-43 -197L-78 -83L-44 -68H44L78 -83L43 -197Z', colour, dark, 2);
    ctx.save();
    ctx.clip(wall);
    for (let j = 0; j < 19; j++) {
        const y = -69 - 7 * j;
        line(ctx, -77, y, 77, y, '#3526329e', 1.4);
        line(ctx, -73, y + 2, 77, y + 2, '#fff8c266');
        for (let i = 0; i < 5; i++) {
            const x = random() * 140 - 70;
            line(ctx, x, y + 4, x + random() * 21, y + 4.2, '#ffe3a128', 1.5);
        }
    }
    mark(ctx, 'M-82 -80L-39 -67L-23 -199H-54Z', '#fff4bf3b', null);
    mark(ctx, 'M82 -80L39 -67L23 -199H54Z', '#1e26377d', null);
    mark(ctx, 'M-62 -198H64V-174Q-1 -161 -62 -173Z', '#20263772', null);
    for (const side of [-1, 1]) {
        line(ctx, side * 22, -190, side * 39, -75, ivory, 4);
        line(ctx, side * 43, -190, side * 72, -77, '#cebb91', 3);
        windowBox(ctx, side * 46, -113, 0.45, '#ab5a3d', warmth);
    }
    ctx.restore();
    windowBox(ctx, 0, -121, 1.06, '#bb6744', warmth);
    flowerBox(ctx, art, 0, -118, 1);
    for (const side of [-1, 1]) {
        rail(ctx, 63 * side, -34, 103 * side, -77, 6);
        rail(ctx, 83 * side, -75, 74 * side, -48, 4);
        ctx.drawImage(art('sage'), 86 * side - 32, -28, 64, 38);
        ctx.drawImage(art('tulip'), 66 * side - 18, -31, 34, 39);
    }
    mark(ctx, 'M-111 -86L-48 -78H48L111 -86V-77L46 -67H-46L-111 -77Z', '#965933', dark, 2);
    trim(ctx, 'M-111 -84L-48 -76H48L111 -84', 3);
    // Project a wraparound gallery, shortening its end panels.
    const posts = [-109, -89, -65, -38, -13, 13, 38, 65, 89, 109];
    let lastY;
    posts.forEach((x, i) => {
        const y = -78 - Math.max(0, Math.abs(x) - 42) * 0.12;
        const prev = posts[i - 1];
        if (i) {
            trim(ctx, `M${prev} ${lastY - 2}L${x} ${y - 23}M${prev} ${lastY - 23}L${x} ${y - 2}`, 1.7);
            trim(ctx, `M${prev} ${lastY - 24}L${x} ${y - 24}`, 3.7);
        }
        trim(ctx, `M${x} ${y}v-28`, 3);
        oval(ctx, x, y - 28, 2.6, 2.6, gold, ink);
        lastY = y;
    });
}

function hood(ctx, random) {
    const shell = 'M-57 -185Q-42 -197 -45 -218C-49 -245 -13 -239 0 -265C13 -239 49 -245 45 -218Q42 -197 57 -185Q0 -170 -57 -185Z';
    mark(ctx, shell, wash(ctx, -47, -245, 38, -202, '#48635f', '#8caba0', '#426464', '#253d47'), dark, 2);
    for (let i = -3; i <= 3; i++) {
        mark(ctx, `M0 -262C${i * 26} -218 ${i * 7} -228 ${i * 15} -184`, null, '#283e44', 2);
        mark(ctx, `M0 -262C${i * 26 + 5} -218 ${i * 7 + 3} -228 ${i * 15 + 2} -184`, null, '#d9e7bcad', 1.4);
    }
    trim(ctx, 'M-57 -185Q0 -171 57 -185', 5);
    mark(ctx, 'M-20 -181L-17 -221Q-3 -244 17 -221L20 -181Z', '#a55234', dark, 2);
    trim(ctx, 'M-23 -216Q0 -248 23 -216', 3);
    line(ctx, -16, -216, -17, -191, '#ffd27b', 2);
    pennant(ctx, random, 0, -259, '#b83e26');
    oval(ctx, 0, -262, 5, 4, gold, ink);
}

export const gallery = { body: smock, cap: hood };

// An English post mill carries the whole mill house on the main post.
// The projecting trestle and raised stair remain open to the light.
function trestle(ctx, random, art, { colour, warmth }) {
    shadow(ctx, 2, 3, 96, 17);
    shadow(ctx, 106, 8, 36, 11);
    for (const side of [-1, 1]) {
        const x = side * 61;
        mark(ctx, `M${x - 19} 3l4 -16h31l4 16Z`, '#bc9972', ink, 1.6);
        line(ctx, x - 12, -6, x + 11, -6, '#ebcb9f', 2);
        rail(ctx, x, -13, 0, -78, 13);
        rail(ctx, -8, -15, 58 * side, -67, 7);
    }
    mark(ctx, 'M-18 -12H18L24 5H-22Z', '#a4875b', ink, 1.5);
    mark(ctx, 'M-24 2L22 1L26 7H-26Z', '#ac986f');
    line(ctx, -17, -5, 17, -5, '#efd29b', 2);
    rail(ctx, -62, -14, 65, -14, 8);
    rail(ctx, 0, -79, 0, -10, 19);
    for (const y of [-29, -35, -57]) line(ctx, -11, y, 11, y, dark, 4);
    ctx.drawImage(art('primrose'), -63, -20, 61, 33);
    ctx.drawImage(art('hawthorn'), -114, -63, 74, 69);

    const cabin = mark(ctx, 'M-85 -218L-54 -206H63V-66H-54L-83 -78Z', colour, dark, 2);
    ctx.save();
    ctx.clip(cabin);
    for (let i = 0; i < 16; i++) {
        const y = -68 - i * 9;
        const seam = `M-88 ${y - 14}L-52 ${y}H67`;
        mark(ctx, seam, null, '#592b1b94', 1.9);
        ctx.save();
        ctx.translate(0, 1.8);
        mark(ctx, seam, null, '#ffe8b286', 1);
        ctx.restore();
        for (let j = 0; j < 8; j++) {
            const x = random() * 113 - 49;
            line(ctx, x, y + 4, x + random() * 17, y + 4.4, '#62312250');
        }
    }
    mark(ctx, 'M-90 -223L-51 -211V-62H-90Z', '#57312455', null);
    mark(ctx, 'M-88 -228H69V-186L-52 -189L-85 -174Z', '#471f184f', null);
    ctx.restore();
    trim(ctx, 'M-53 -207V-67H61V-207', 6);
    trim(ctx, 'M-52 -134H59M-53 -70L5 -133', 4);
    trim(ctx, 'M-84 -206V-79L-54 -67', 4);
    ctx.save();
    ctx.transform(0.52, 0.19, 0, 0.89, -69, -126);
    windowBox(ctx, 0, 0, 1, '#476957', warmth);
    ctx.restore();
    windowBox(ctx, -20, -147, 0.95, '#496964', warmth);
    flowerBox(ctx, art, -20, -143, 0.98);
    windowBox(ctx, 30, -145, 0.82, '#496964', warmth);

    // A boarded grain door with a small glazed light.
    mark(ctx, 'M11 -67V-125H51V-67Z', '#557061', ivory, 4);
    for (let i = 0; i < 5; i++) line(ctx, 17 + i * 7, -122, 17 + i * 7, -70, '#384736', 1.1);
    mark(ctx, 'M20 -98V-118H42V-98Z', '#ffc466', dark, 2);
    mark(ctx, 'M31 -118V-98M20 -108H42', null, ivory, 2);
    if (warmth) glow(ctx, 31, -108, 23, 25, warmth);
    lantern(ctx, -16, -97, warmth);
    oval(ctx, 43, -90, 2.3, 2.3, gold, dark);
    rail(ctx, 9, -65, 69, -65, 6);
    for (const x of [9, 51]) rail(ctx, x, -64, x + 76, 5, 5);
    for (let i = 0; i < 11; i++) {
        const x = 14 + i * 8;
        rail(ctx, x, -59 + i * 7, x + 42, -59 + i * 7, 5);
    }
    for (const x of [16, 56]) {
        for (let i = 0; i < 4; i++) rail(ctx, x + i * 25, -60 + i * 22, x + i * 25, -81 + i * 22, 3);
        rail(ctx, x - 3, -83, x + 80, -10, 3);
    }
    ctx.drawImage(art('grass'), 42, -22, 47, 36);
    ctx.drawImage(art('buttercup'), 110, -16, 33, 29);
}

function gable(ctx, random, art, { colour, warmth }) {
    const lift = Math.round(56 + 24 * random());
    const peak = -201 - lift;
    mark(ctx, `M-55 -202L0 ${peak}L63 -201V-190H-55Z`, colour, dark, 2);
    for (let y = -197; y > peak; y -= 7) {
        const w = (y - peak) * 0.82;
        line(ctx, -w, y, w, y, '#553e33bb', 1.2);
        line(ctx, -w, y + 1, w, y + 1, '#fff0b598');
    }
    const slates = mark(ctx, `M-91 -211L-31 ${peak - 6}L0 ${peak}L-63 -194Z`,
        wash(ctx, -49, peak, -60, -202, '#436269', '#809391', '#324a56'), dark, 2);
    ctx.save();
    ctx.clip(slates);
    for (let i = 0; i < 10; i++) {
        const x = -91 + i * 7, y = -212 - i * lift / 9;
        line(ctx, x, y, x + 40, y + 15, '#294253', 1.6);
        line(ctx, x, y + 1, x + 40, y + 16, '#c2cbaf', 1.2);
        line(ctx, x + 10, y + 3, x + 18, y - 4, '#294253');
    }
    ctx.restore();
    trim(ctx, `M-64 -194L0 ${peak}L70 -193`, 6);
    trim(ctx, 'M-58 -192H65', 4);
    trim(ctx, `M-26 -216L0 ${peak + 19}L29 -217`, 2.6);
    if (warmth) glow(ctx, 0, -224, 19, 19, warmth);
    oval(ctx, 0, -224, 7, 7, warmth ? '#ffd777' : dark, ivory);
    line(ctx, -6, -224, 6, -224, ivory, 1.5);
    line(ctx, 0, -230, 0, -218, ivory, 1.5);
    line(ctx, 0, peak + 4, 0, peak - 16, ink, 4);
    oval(ctx, 0, peak - 14, 5, 5, gold, ink);
}

export const postMill = { body: trestle, cap: gable };

function limestone(ctx, random, art, { colour, warmth }) {
    const wall = mark(ctx, 'M-86 -170H86L91 -4Q7 18 -91 -4Z',
        wash(ctx, -90, -90, 83, -88, '#e4cc9e', '#fffce6', '#fffdf3', '#e4e2d6', '#acc2be'), ink, 1.7);
    ctx.save();
    ctx.clip(wall);
    mark(ctx, 'M-90 -178H90V-136Q10 -112 -90 -138Z', '#8a654438', null);
    for (let i = 0; i < 270; i++) {
        const x = 180 * random() - 90, y = -random() * 157;
        oval(ctx, x, y, 2 + 13 * random(), 1 + 6 * random(), i % 2 ? '#b7987820' : '#ffffed54');
        if (i % 6 === 0) line(ctx, x, y, x + 11, y - 0.8, '#a78f7054', 1);
    }
    mark(ctx, 'M-93 -17Q0 3 93 -17V8H-93Z', colour);
    ctx.restore();
    windowBox(ctx, -3, -91, 1.04, colour, warmth);
    windowBox(ctx, 57, -62, 0.8, colour, warmth);
    flowerBox(ctx, art, 57, -61, 0.83);
    // Two painted doors, a fanlight and shallow limestone steps.
    mark(ctx, 'M-31 5V-49A25 26 0 0 1 19 -49V5Z', colour, '#faf4db', 8);
    mark(ctx, 'M-31 5V-49A25 26 0 0 1 19 -49V5Z', null, '#223c49', 2.5);
    for (let i = 0; i < 9; i++) {
        const x = -26 + i * 5;
        line(ctx, x, -48, x, 4, '#273e54cd');
        line(ctx, x + 1, -46, x + 1, 4, '#92ddd0', 0.85);
    }
    mark(ctx, 'M-29 -50A23 24 0 0 1 17 -50Z', '#f9c852', ink, 1.5);
    for (let i = 1; i < 6; i++) {
        const angle = i * Math.PI / 6;
        line(ctx, -6, -51, -6 + 22 * Math.cos(angle), -50 - 22 * Math.sin(angle), '#344e59', 1.7);
    }
    line(ctx, -6, -49, -6, 4, '#233642', 2.5);
    for (const x of [-12, 0]) oval(ctx, x, -21, 2.8, 2.8, gold, dark);
    for (let i = 0; i < 3; i++) {
        line(ctx, -34 - i * 3, 6 + i * 4, 22 + i * 3, 6 + i * 4, '#94775f', 5);
        line(ctx, -34 - i * 3, 5 + i * 4, 22 + i * 3, 5 + i * 4, '#fffbe4', 2);
    }

    if (warmth) glow(ctx, -6, -59, 38, 28, warmth);
    lantern(ctx, 33, -38, warmth);
    // Bougainvillea climbing the whitewashed wall above a terracotta pot.
    mark(ctx, 'M-72 -5Q-38 -56 -62 -87Q-78 -111 -53 -134', null, '#705033', 4);
    for (let i = 0; i < 50; i++) {
        const y = 31 + random() * 96;
        const x = -66 + Math.sin(y / 27) * 9 + (random() - 0.5) * 33;
        ctx.save();
        ctx.translate(x, -y);
        ctx.rotate(-1.3 + random() * 2.6);
        ctx.drawImage(art('leaf-heart'), -8, -20, 16, 22);
        if (i % 2 === 0) {
            for (let j = 0; j < 4; j++) {
                ctx.rotate(1.57);
                oval(ctx, 2, -4, 3.7, 5, j % 2 ? '#d5476b' : '#f38799', '#952e4c', 0.5);
            }
            oval(ctx, 0, 0, 1.6, 1.6, ivory);
        }
        ctx.restore();
    }
    mark(ctx, 'M-90 -29H-47L-54 4H-83Z',
        wash(ctx, -90, 0, -48, -3, '#a34221', '#f09354', '#bc5135'), ink, 1.4);
    rail(ctx, -90, -27, -47, -27, 6);
    mark(ctx, 'M-85 -17Q-68 -11 -51 -17', null, ivory, 2);
    ctx.drawImage(art('sage'), 44, -39, 75, 47);
    ctx.drawImage(art('lavender'), 34, -29, 49, 39);
}

function thatch(ctx, random, art, { colour }) {
    const peak = -240 - 21 * random();
    const cone = `M-102 -157L0 ${peak}L102 -157Q6 -126 -102 -157Z`;
    mark(ctx, cone, wash(ctx, -72, peak, 78, -167, '#d49939', '#ffe095', '#e4ac51', '#ac672a'), ink, 2.2);
    for (let i = 0; i < 148; i++) {
        const edge = random() * 202 - 101;
        const y = -141 - edge * edge * 0.0015 + random() * 6;
        const f = random();
        line(ctx, edge * f, peak + (y - peak) * f, edge, y, i % 2 ? '#974c26a1' : '#fff1b785', 1.2);
    }
    mark(ctx, 'M-96 -160Q-5 -135 96 -160', null, '#844427', 3);
    mark(ctx, 'M-96 -161Q-5 -136 96 -161', null, '#ffc473', 1.3);
    pennant(ctx, random, 0, peak, colour);
    oval(ctx, 0, peak, 6, 4, '#d16a38', ink);
}

export const islandMill = { body: limestone, cap: thatch };
