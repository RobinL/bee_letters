// The mill and its sails share a pin 204 units above the doorstep. All
// field coordinates are relative to that doorstep except the insect perches.
import { windmillArt } from './windmillArt.js';

function ease(t, start, duration) {
    const n = Math.min(1, Math.max(0, (t - start) / duration));
    return n * n * (3 - 2 * n);
}

export function windmillLayout(random) {
    const x = Math.round(614 + random() * 24);
    const y = Math.round(418 + random() * 8);
    const colour = random() < 0.5 ? '#508b84' : '#76924e';
    const rows = [], blooms = [];
    // Three staggered rows on either side. The distant ridges catch the
    // same travelling gust, with the shorter stems sheltered by the fence.
    const add = (image, x, y, width, height, start, sway = 0) =>
        rows.push({ image, x, y, width, height, start, sway });
    for (const side of [-1, 1]) {
        const wave = random() * Math.PI * 2;
        for (let row = 0; row < 3; row++) {
            for (let i = 0; i < 20; i++) {
                const u = i / 19;
                const dx = side * (66 + 282 * u + random() * 8);
                const rise = Math.sin(Math.PI * u);
                const dy = -32 + row * 22 + random() * 13 + rise * 22;
                const h = 58 + 72 * rise - row * 11 + 21 * Math.sin(i * 0.52 + wave) + random() * 21;
                const tuft = row + Math.floor(random() * 5);
                add(tuft, dx, dy, Math.min(110, h * 0.87), h,
                    0.11 + u * 0.22 + row * 0.08, 0.05 + 0.26 * Math.sin(i * 0.34 + wave));
                if (row === 2 && i % 2 === 0) add(i % 4 ? 'grass' : 'iris', dx, dy + 12, 72, 38, 0.49 + random() * 0.1);
            }
        }
        for (const [dx, dy] of side < 0 ? [[322, 53], [212, 86], [82, 82]] : [[114, 43], [225, 55], [333, 22]]) {
            add('grass', dx * side, dy + 5, 72, 40, 0.57);
            for (let i = -3; i <= 3; i++) {
                const poppy = i === 0 || random() < 0.26;
                const px = side * dx + i * 10 + random() * 5;
                const py = dy + random() * 6;
                const h = (i ? 31 : 66) + random() * 42;
                const size = (poppy ? 19 : 12) + random() * 12;
                const lean = 5 * i + random() * 9 - 5;
                blooms.push({
                    px, py, h, lean, size, poppy, start: 0.55 + random() * 0.18,
                    x: x + px + lean, y: y + py - h
                });
            }
        }
    }
    const verge = [
        [-364, 31, 67], [-259, 76, 43], [-185, 98, 46], [-111, 103, 42], [-44, 78, 53],
        [84, 42, 48], [170, 63, 64], [304, 44, 56], [372, 21, 38]
    ].map(([x, y, w]) => ({
        x, y, w, image: random() < 0.54 ? 'daisy' : 'buttercup', at: 0.61 + random() * 0.18
    }));
    rows.sort((a, b) => a.y - b.y);
    return { x, y, sails: { x, y: y - 204, radius: 143 }, colour, rows, blooms, verge };
}

export function makeWindmill(random, art) {
    const { x, y, sails, colour, rows, blooms, verge } = windmillLayout(random);
    const { beam, body, cap, earth, gate, sheaves, corn } = windmillArt(random, art, colour, sails.radius);
    for (const p of rows) {
        p.image = typeof p.image === 'number' ? sheaves[p.image] : art(p.image);
    }
    for (const p of verge) p.image = art(p.image);
    for (const p of blooms) {
        p.stem = new Path2D();
        p.stem.moveTo(0, 0);
        p.stem.quadraticCurveTo(-p.lean * 0.5, -p.h * 0.5, p.lean, -p.h);
    }
    const leaf = art('leaf-oak'), poppy = art('head-poppy');
    return {
        flowers: blooms.filter(p => p.poppy).map(({ x, y }) => ({ x, y })),
        sails: {
            ...sails,
            paint(ctx) { ctx.drawImage(beam, -sails.radius, -sails.radius); }
        },
        paint(ctx, t) {
            ctx.save();
            ctx.translate(x, y);
            ctx.globalAlpha = ease(t, 0, 0.19);
            ctx.drawImage(earth, -400, -112);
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
            const rise = ease(t, 0.07, 0.37);
            ctx.save();
            ctx.globalAlpha = Math.min(1, 3 * rise);
            ctx.scale(0.74 + 0.26 * rise, rise);
            ctx.drawImage(body, -128, -192);
            ctx.restore();
            const settle = ease(t, 0.32, 0.22);
            ctx.save();
            // Keep the eaves on the rising wall as the cap unfurls.
            ctx.translate(0, (-188 + 23 * settle) * rise);
            ctx.globalAlpha = Math.min(1, 3 * settle);
            ctx.scale(0.76 + 0.24 * settle, settle);
            ctx.drawImage(cap, -72, -144);
            ctx.restore();
            const posts = ease(t, 0.39, 0.23);
            ctx.save();
            ctx.globalAlpha = posts;
            ctx.drawImage(gate, -371, -48 + 12 * (1 - posts));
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
