import { windmillArt } from './windmillArt.js';
import { variantFor } from '../variations.js';

// Coordinates are relative to the step of the mill. Each roof has its own
// bearing height, so keep the hub on its pin as the house proportions vary.
const mills = {
    tower: {
        pin: 204, eaves: 174, paints: ['#508b84', '#76924e', '#946044'],
        drifts: [[-322, 53], [-212, 86], [-82, 82], [114, 43], [225, 55], [333, 22]]
    },
    gallery: {
        pin: 209, eaves: 188, paints: ['#32655f', '#49774b', '#415977'],
        drifts: [[-310, 42], [-213, 76], [-88, 99], [169, 89], [307, 60]]
    },
    post: {
        pin: 197, eaves: 198, paints: ['#ac4f37', '#719894', '#c98641'],
        drifts: [[-331, 31], [-230, 64], [-68, 54], [186, 58], [332, 29]]
    },
    island: {
        pin: 174, eaves: 152, paints: ['#327a99', '#387d77', '#4767a3'],
        drifts: [[-312, 58], [-182, 76], [-77, 46], [123, 59], [279, 69]]
    }
};

// The far ridge, its slope and the density of sowing differ on either bank.
// Use the same travelling gust through all stages of growth.
function growBank(random, kind, side, rows) {
    const bulbs = kind === 'gallery';
    const lavender = kind === 'island';
    const count = bulbs ? 13 : lavender ? 9 : 18;
    const wave = random() * Math.PI * 2;
    const crest = 0.32 + random() * 0.36;
    const slope = 32 * random() - 16;
    const height = 56 + 24 * random();
    if (lavender) {
        const trees = 1 + Math.floor(3 * random());
        const grove = 181 + 75 * random();
        for (let i = 0; i < trees; i++) {
            const h = (i ? 74 : 124) + 30 * random();
            rows.push({ image: 'cypress', x: side * (grove + i * 32), y: -35 + 3 * i,
                width: h * (0.3 + random() * 0.16), height: h, start: 0.1 + i * 0.04, sway: -0.05 + random() * 0.1 });
        }
    }
    const inner = kind === 'post' && side > 0 ? 104 : 66;
    for (let row = 0; row < 3; row++) {
        for (let i = 0; i < count; i++) {
            const u = (i + random() * 0.45) / (count - 0.55);
            const rise = Math.sin(Math.PI * (u < crest ? u / crest : (1 - u) / (1 - crest)) / 2);
            const x = side * (inner + (344 - inner) * u);
            const y = -31 + row * 21 + random() * 12 + rise * (bulbs ? 1 : 17) + slope * (u - 0.5);
            const bend = Math.sin(i * 0.58 + wave);
            const h = 61 + height * rise - row * 11 + 17 * bend + random() * 16;
            const cropHeight = lavender ? Math.max(49, h * 0.73) : bulbs ? h * 0.76 : h;
            const width = lavender ? Math.min(92, cropHeight * 1.38) : bulbs ? 69 : Math.min(110, h * 0.89);
            let image;
            if (lavender) image = row === 2 && random() < 0.4 ? 'sage' : 'lavender';
            else if (bulbs) image = row * 2 + i % 2;
            else image = row + Math.floor(random() * 5);
            rows.push({ image, x, y, width, height: cropHeight, start: 0.11 + u * 0.22 + row * 0.08,
                sway: (lavender ? 0.09 : bulbs ? 0.13 : 0.27) * Math.sin(i * 0.34 + wave) });
            if (!lavender && row === 2 && i % 2 === 0) {
                rows.push({ image: i % 4 ? 'grass' : 'iris', x, y: y + 5, width: 68,
                    height: 35, start: 0.49 + random() * 0.1, sway: 0 });
            }
        }
    }
}

export function windmillLayout(random, variant) {
    const x = Math.round(612 + random() * 34);
    const y = Math.round(414 + random() * 10);
    const kind = variantFor('windmill', random, variant);
    const { pin, eaves, paints, drifts } = mills[kind];
    const colour = paints[Math.floor(random() * paints.length)];
    const facing = random() < 0.5 ? -1 : 1;
    const width = 0.91 + random() * 0.16;
    const height = 0.94 + random() * 0.1;
    const hub = y - pin * height;
    const radius = Math.floor(Math.min(hub - 66, (kind === 'island' ? 121 : 135) + 14 * random()));
    const count = kind === 'island' ? (random() < 0.5 ? 6 : 8) : 4;
    const sails = { x, y: hub, radius, count, angle: (0.82 + random() * 0.4) * Math.PI / count };
    const rows = [], blooms = [], verge = [];
    for (const side of [-1, 1]) growBank(random, kind, side, rows);

    // Leave an apron for each mill's entrance. Keep open flowers beyond
    // the rotating tips even on the shortest tower or tallest stems.
    for (const [cx, cy] of drifts) {
        const dx = cx + 22 * random() - 11;
        const dy = cy + 8 * random() - 4;
        const spread = 2 + Math.floor(random() * 2);
        for (let i = -spread; i <= spread; i++) {
            const poppy = !i || (i !== 1 && random() < 0.22);
            const px = dx + i * 10 + random() * 5;
            const py = dy + random() * 6;
            const size = (poppy ? 18 : 12) + random() * 11;
            const lean = 5 * i + random() * 9 - 5;
            const reach = Math.sqrt(Math.max(0, (radius + size / 2 + 4) ** 2 - (px + lean) ** 2));
            const h = Math.min((i ? 32 : 64) + random() * 38, y + py - hub - reach);
            blooms.push({
                px, py, h, lean, size, poppy, start: 0.55 + random() * 0.18,
                x: x + facing * (px + lean), y: y + py - h
            });
        }
        verge.push({ x: dx, y: dy + 10, w: 72, image: 'grass', at: 0.53 });
        verge.push({ x: dx + Math.sign(cx) * 28, y: dy + 15, w: 36 + random() * 28,
            image: random() < 0.54 ? 'daisy' : 'buttercup', at: 0.61 + random() * 0.18 });
    }
    rows.sort((a, b) => a.y - b.y);
    return { x, y, sails, kind, eaves, colour, facing, width, height, rows, blooms, verge };
}

function ease(t, start, duration) {
    const n = Math.min(1, Math.max(0, (t - start) / duration));
    return n * n * (3 - 2 * n);
}

export function makeWindmill(random, art, light, variant) {
    const plan = windmillLayout(random, variant);
    plan.warmth = light === 'dusk' ? 1 : light === 'gold' ? 0.52 : 0;
    const { x, y, sails, facing, width, height, eaves, rows, blooms, verge } = plan;
    const { beam, body, cap, earth, gate, crops, corn } = windmillArt(random, art, plan);
    for (const p of rows) {
        p.image = crops[p.image] ?? art(p.image);
    }
    for (const p of verge) p.image = art(p.image);
    for (const p of blooms) {
        p.stem = new Path2D();
        p.stem.moveTo(0, 0);
        p.stem.quadraticCurveTo(-p.lean * 0.5, -p.h * 0.5, p.lean, -p.h);
    }
    const leaf = art('leaf-oak'), poppy = art('head-poppy');
    return {
        variant: plan.kind,
        flowers: blooms.filter(p => p.poppy).map(({ x, y }) => ({ x, y })),
        sails: {
            ...sails, beam,
            cornflowers: blooms.filter(p => !p.poppy)
        },
        paint(ctx, t) {
            ctx.save();
            ctx.translate(x, y);
            ctx.scale(facing, 1);
            ctx.globalAlpha = ease(t, 0, 0.19);
            ctx.drawImage(earth.image, earth.x, earth.y);
            ctx.globalAlpha = 1;
            const gust = 1 - ease(t, 0.84, 0.16);
            for (const p of rows) {
                const f = ease(t, p.start, 0.28);
                if (!f) continue;
                ctx.save();
                ctx.translate(p.x, p.y);
                const breeze = Math.sin(t * 15 + p.x / 63) * gust;
                ctx.rotate(p.sway * f + breeze * p.height * 0.0007);
                ctx.scale(Math.sqrt(f), f);
                ctx.drawImage(p.image, -p.width / 2, -p.height, p.width, p.height);
                ctx.restore();
            }
            ctx.save();
            ctx.scale(width, height);
            const rise = ease(t, 0.07, 0.37);
            ctx.save();
            ctx.globalAlpha = Math.min(1, 3 * rise);
            ctx.scale(0.74 + 0.26 * rise, rise);
            ctx.drawImage(body.image, body.x, body.y);
            ctx.restore();
            const settle = ease(t, 0.32, 0.22);
            ctx.save();
            // Keep the eaves on the rising wall as the cap unfurls.
            ctx.translate(0, -eaves * rise);
            ctx.globalAlpha = Math.min(1, 3 * settle);
            ctx.scale(0.76 + 0.24 * settle, settle);
            ctx.drawImage(cap.image, cap.x, cap.y + eaves);
            ctx.restore();
            ctx.restore();
            const posts = ease(t, 0.39, 0.23);
            ctx.save();
            ctx.globalAlpha = posts;
            ctx.drawImage(gate.image, gate.x, gate.y + 12 * (1 - posts));
            ctx.restore();
            for (const p of blooms) {
                const f = ease(t, p.start, 0.17);
                if (!f) continue;
                const r = ease(t, p.start + 0.14, 0.13) * p.size;
                ctx.save();
                ctx.translate(p.px, p.py);
                ctx.scale(1, f);
                ctx.strokeStyle = '#52632b';
                ctx.lineWidth = 1.8;
                ctx.stroke(p.stem);
                ctx.rotate(-0.3 * Math.sign(p.lean));
                ctx.drawImage(leaf, -8, -p.h * 0.5, 16, p.h * 0.51);
                ctx.restore();
                if (!r) continue;
                ctx.save();
                ctx.translate(p.lean + p.px, p.py - p.h * f);
                ctx.rotate(p.lean / 52);
                if (p.poppy && p.lean < 0) ctx.scale(-1, 1);
                if (p.poppy) ctx.drawImage(poppy, -r * 0.5, -r * 0.38, r, r * 0.79);
                else ctx.drawImage(corn, -r / 2, -r / 2, r, r);
                ctx.restore();
            }
            for (const { x, y, w, image, at } of verge) {
                const size = w * ease(t, at, 0.2);
                if (size) ctx.drawImage(image, x - size / 2, y - size * 0.85, size, size * 0.85);
            }
            ctx.restore();
        }
    };
}
