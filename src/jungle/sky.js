import { gardenRandom } from '../garden/planting.js';

const WIDTH = 1344;
const HEIGHT = 768;
const clamp = value => Math.min(1, Math.max(0, value));
export function smooth(start, end, value) {
    const t = clamp((value - start) / (end - start));
    return t * t * (3 - 2 * t);
}

// The clock runs on answers. The child can stop to listen as long as they
// like, and the sun will wait until the river is clear for the final crossing.
export function daylight(progress, finishedFor, choice) {
    if (choice === 'day') return 0;
    if (choice === 'night') return 2;
    const late = smooth(0.58, 1, progress);
    return late + (progress === 1 ? smooth(5.5, 12, finishedFor) : 0);
}

export function skyPosition(seed, { x }, background = 'river') {
    // Keep the disc in the painted gap in the distant forest, even if
    // this round's opening in the near canopy is a little to one side.
    const random = gardenRandom(seed ^ 0x67ecdf3);
    if (background === 'canopy') return { x: 714 + random() * 30, y: 38 + 8 * random(), radius: 18 + random() * 3 };
    if (background === 'creek') return { x: 662 + random() * 24, y: 50 + 11 * random(), radius: 15 + random() * 3 };
    return {
        x: Math.max(618, Math.min(723, 672 + (x - 672) * 0.65 + random() * 38 - 19)),
        y: 23 + 4 * random(),
        radius: 16 + 4 * random()
    };
}

function haze(ctx, x, y, rx, ry, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, colour);
    wash.addColorStop(1, colour.slice(0, 7) + '00');
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

function grade(ctx, stops) {
    const wash = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    for (const [y, colour] of stops) wash.addColorStop(y / HEIGHT, colour);
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

// Use the paper grain, clouds and distant leaves of the original painting.
// Two cached washes are enough for the whole passage from day to night.
function sunset(ctx, { x, y, radius }, forest) {
    grade(ctx, [[0, '#ee666d9a'], [85, '#ff94257a'], [175, '#ffa7472b'],
        [290, '#ffca702c'], [580, '#ffb85415'], [768, '#ff8f4326']]);
    for (const edge of [0, WIDTH]) haze(ctx, edge, 320, 542, 560, '#57335771');
    if (forest) {
        for (let i = 1; i <= 6; i++) {
            haze(ctx, x - 62 * i, 56 * i, 104 + 39 * i, 151, '#ffcf6d41');
        }
    } else haze(ctx, x, 205, 236, 454, '#ffb76182');
    haze(ctx, x, 143, 463, 84, '#ffc7766e');
    haze(ctx, x, y, 111, 89, '#ffea85');
    haze(ctx, x, y, 44, 42, '#fffddc');
    ctx.fillStyle = '#fffdea';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
}

function moonlight(ctx, sky, seed, painting, background) {
    const random = gardenRandom(seed ^ 0x965a978);
    const { x, y, radius } = sky;
    ctx.drawImage(painting, 0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'multiply';
    grade(ctx, [[0, '#25295b'], [68, '#ad89c2'], [123, '#6483c0'],
        [180, '#3c7ab3'], [273, '#214f80'], [482, '#204565'], [660, '#2c6186'], [768, '#565494']]);
    ctx.globalCompositeOperation = 'screen';
    grade(ctx, [[0, '#161647'], [46, '#311947'], [118, '#1b1234'], [185, '#100f33'],
        [355, '#010b26'], [690, '#040c2a'], [768, '#101138']]);
    ctx.globalCompositeOperation = 'source-over';
    const forest = background === 'canopy';
    if (forest) {
        // The light falls diagonally between the trees. Pools of blue
        // collect at their feet and the distant trunks keep their shape.
        ctx.save();
        ctx.translate(x, 0);
        ctx.transform(1, 0, -0.79, 1, 0, 0);
        haze(ctx, 36, 187, 197, 388, '#91e6ff4c');
        for (let i = 0; i < 14; i++) {
            haze(ctx, random() * 276 - 102, 230, 11 + random() * 45, 462, '#adf4ff24');
        }
        ctx.restore();
        for (let i = 0; i < 31; i++) {
            haze(ctx, 200 + random() * 944, 590 + random() * 118, 39 + random() * 91,
                9 + random() * 28, i % 3 ? '#7ed9fe2b' : '#8ef9be45');
        }
    } else {
        haze(ctx, x, 97, 373, 96, '#ffa98752');
        haze(ctx, x, 186, 302, 46, '#addbf553');
    }
    haze(ctx, x, 152, 67, 83, '#ecedff3e');
    haze(ctx, x, 200, 117, 467, '#cef5ff3c');
    for (const edge of [0, WIDTH]) haze(ctx, edge, 351, 513, 651, '#0d153582');
    // Broken bands of light mark the little wavelets closest to the falls.
    for (let i = 0; !forest && i < 131; i++) {
        const reach = random() ** 2;
        const dx = (random() + random() - 1) * (64 + 284 * reach);
        const alpha = Math.round((0.08 + 0.36 * random()) * (1 - reach) * 255);
        haze(ctx, x + dx, 185 + 433 * reach, 3 + random() * 37, 0.6 + random() * 2,
            '#c8ffff' + alpha.toString(16).padStart(2, '0'));
    }
    for (let i = 0; background === 'river' && i < 56; i++) {
        const sx = 389 + random() * 540;
        const sy = random() * 43;
        if (sy > 48 - ((sx - 677) / 45) ** 2 || Math.abs(sx - x) < radius) continue;
        const r = 0.4 + random() ** 3 * 1.25;
        haze(ctx, sx, sy, r * 3, r * 3, '#bee2ff69');
        ctx.fillStyle = '#fffce5bb';
        ctx.beginPath();
        ctx.arc(sx, sy, r, 0, Math.PI * 2);
        ctx.fill();
    }
    haze(ctx, x, y, 128, 87, '#d2ddff5e');
    haze(ctx, x, y, 53, 53, '#fbf8ddbe');
    ctx.save();
    ctx.fillStyle = '#fffadc';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.clip();
    for (let i = 0; i < 70; i++) {
        const r = 0.8 + random() ** 3 * 5;
        const left = x + radius * (random() * 2 - 0.8);
        const top = y + radius * (random() * 2 - 1.1);
        haze(ctx, left, top, r, r, '#99859936');
    }
    ctx.restore();
}

// The animal paintings and the foliage catch a cooler, much lighter wash
// than the water. A little warm light stays around the roots.
function shadeBanks(ctx, sky) {
    ctx.scale(0.5, 0.5);
    grade(ctx, [[0, '#2611507a'], [94, '#25235a53'], [305, '#09254b20'],
        [505, '#23155215'], [672, '#24215c47'], [768, '#110f5367']]);
    for (const edge of [0, WIDTH]) haze(ctx, edge, 307, 259, 754, '#27155135');
    // Leave a window through the blue glaze for the moon and the falls.
    ctx.globalCompositeOperation = 'destination-out';
    haze(ctx, sky.x, sky.y, 252, 244, '#000000');
    ctx.globalCompositeOperation = 'source-over';
    for (const root of [184, 781, 1168]) haze(ctx, root, 707, 139, 78, '#ffbf4925');
}

// Preserve the hand-painted paper grain underneath the three flowers.
function nightPaper(ctx, scene, width, seed) {
    const random = gardenRandom(seed ^ 0x7ab137c);
    ctx.drawImage(scene.textures.get('flower_bg').getSourceImage(), 0, 0, width, HEIGHT);
    ctx.globalCompositeOperation = 'multiply';
    grade(ctx, [[0, '#19225c'], [358, '#354a83'], [690, '#2e3166'], [768, '#211950']]);
    ctx.globalCompositeOperation = 'screen';
    haze(ctx, 0, 623, 238, 192, '#98396c46');
    haze(ctx, width, 193, 167, 408, '#468aa451');
    for (let i = 0; i < 117; i++) {
        const x = random() * width;
        const y = random() * HEIGHT;
        const size = 0.65 + random() ** 4 * 1.6;
        if (size > 1.7) haze(ctx, x, y, size * 5, size * 5, '#ffce7b38');
        ctx.fillStyle = size > 1.65 ? '#fffacd8f' : '#c8edff66';
        ctx.beginPath();
        ctx.arc(x, y, size, 0, Math.PI * 2);
        ctx.fill();
    }
}

export function createSky(landscape, { skylight, answers }) {
    const { scene, seed, offsetX, reducedMotion, background } = landscape;
    const sky = skyPosition(seed, skylight, background);
    const forest = background === 'canopy';
    function place(depth, paint, scale = 1, left = offsetX, width = WIDTH) {
        const group = scene.add.container(left, 0).setDepth(depth);
        const sheet = landscape.layer(group, {
            x: 0, y: 0, paint,
            bounds: { left: 0, top: 0, width: width / scale, height: HEIGHT / scale }
        });
        sheet.render(1);
        return sheet.image.setScale(scale / landscape.paintScale).setVisible(false);
    }
    const random = gardenRandom(seed ^ 0x5de741);
    const dayStar = scene.add.circle(offsetX + sky.x, sky.y, sky.radius, 0xfff9c8)
        .setDepth(-5.89).setAlpha(0);
    const shimmer = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.88);
    const ripples = Array.from({ length: forest ? 0 : 77 }, () => {
        const reach = random() ** 2;
        const dx = (random() - 0.5) * (96 + reach * 218);
        return { x: sky.x + dx, y: 184 + reach * 452,
            width: 7 + random() * 36, speed: 1.3 + random() * 2.7,
            phase: random() * 6.28, opacity: (1 - reach * 0.67) * (0.27 + random() * 0.46) };
    });
    let gold, blue, banks, paper, choice;
    let light = 0, time = 0, finishedFor = 0, progress = 0;
    function update(delta, cloud = 0) {
        if (progress < 0.58) return;
        const dt = delta / 1000;
        if (!reducedMotion) time += dt;
        if (progress === 1) finishedFor += dt;
        const target = daylight(progress, finishedFor, choice);
        const step = dt * (choice ? 1.1 : 0.47);
        light = reducedMotion ? target : Math.max(light - step, Math.min(target, light + step));
        const sun = Math.min(1, light);
        const moon = Math.max(0, light - 1);
        const strength = 1 - 0.9 * cloud;
        dayStar.setAlpha(progress === 1 ? (1 - sun) * 0.89 * strength : 0);
        // Defer each upload until its painting is first needed.
        gold ??= place(-5.93, ctx => sunset(ctx, sky, forest));
        gold.setVisible(light > 0 && moon < 1).setAlpha(strength * sun);
        if (moon || blue) {
            blue ??= place(-5.92, ctx => moonlight(ctx, sky, seed,
                scene.textures.get('jungle-' + background).getSourceImage(), background));
            banks ??= place(-2.4, ctx => shadeBanks(ctx, sky), 2);
            paper ??= place(-0.95, ctx => nightPaper(ctx, scene, offsetX, seed), 1, 0, offsetX);
            paper.setVisible(moon > 0).setAlpha(moon);
            blue.setVisible(moon > 0).setAlpha(moon);
            banks.setVisible(moon > 0).setAlpha(moon);
        }
        shimmer.clear();
        if (!light) return;
        const colour = 0xfff5cd + Math.round(8 * moon) * 256 + Math.round(50 * moon)
            - Math.round(54 * moon) * 65536;
        for (const { x, y, width, speed, phase, opacity } of ripples) {
            const angle = time * speed + phase;
            const wave = Math.cos(angle);
            const fade = (wave * 0.5 + 0.5) ** 2;
            if (fade < 0.05) continue;
            const span = (0.55 + 0.45 * wave) * width;
            const left = x + 5 * Math.sin(phase + time * 1.37);
            const top = y + Math.sin(angle) * 2.1;
            shimmer.fillStyle(colour, strength * sun * fade * opacity);
            shimmer.fillEllipse(left, top, span, 1.8, 8);
            if (width > 24) shimmer.fillEllipse(left + 9, top + 3, span * 0.51, 1.3, 8);
        }
    }
    function grow(answered, instant) {
        progress = answered / answers.length;
        if (instant) light = daylight(progress, 0);
        if (reducedMotion || instant) update(0);
    }
    function choose(phase) {
        choice = phase;
        if (reducedMotion) update(0);
    }
    function touch(x, y) {
        if (progress < 1 || Math.abs(x - sky.x) > 68 || y < 0 || y > Math.max(84, sky.y + 40)) return false;
        choose((choice ? choice === 'night' : light > 1.4) ? 'day' : 'night');
        return true;
    }
    return { grow, update, choose, touch, get dusk() { return Math.max(0, light - 1); } };
}
