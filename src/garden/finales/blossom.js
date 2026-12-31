import { makeNest } from './nest.js';
import { cherrySkeleton, paintWood } from './blossomWood.js';
import { cherryCanopy } from './blossomPetals.js';

const ease = n => Math.sin(Math.min(1, Math.max(0, n)) * Math.PI / 2);

function shade(ctx, x, y, w, h, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(w, h);
    const fade = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    fade.addColorStop(0, colour);
    fade.addColorStop(1, '#4f4a2600');
    ctx.fillStyle = fade;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

function underTree(random, art, root) {
    const clumps = [];
    for (const side of [-1, 1]) {
        for (let i = 0; i < 9; i++) {
            const x = root.x + side * (i * 17 + random() * 11);
            const y = root.y + random() * 17 + 9;
            const size = (i % 3 === 2 ? 49 : 25) * (0.7 + random() * 0.6);
            clumps.push({ x, y, size, image: art(i % 3 === 2 ? 'fern' : 'grass'), at: 0.15 + i * 0.034 });
        }
    }
    clumps.push({ x: root.x + 96, y: 513, image: art('toadstool'), size: 44, at: 0.47 });
    // Broken patches of light under a broad crown. Paint this wash only
    // once, then let it deepen as the screen of flowers thickens.
    const shadow = document.createElement('canvas');
    shadow.width = 688;
    shadow.height = 140;
    const surface = shadow.getContext('2d');
    shade(surface, 344, 70, 342, 67, '#64662e55');
    for (let i = 0; i < 94; i++) {
        const r = 12 + random() * 48;
        shade(surface, 99 + random() * 476, 46 + random() * 54, r, r * 0.32, '#5b6e3828');
    }
    return {
        below(ctx, t) {
            const spread = ease(t / 0.25);
            if (spread) shade(ctx, root.x, root.y + 5, spread * 173, spread * 33, '#4a2b1b99');
            ctx.save();
            ctx.globalAlpha = ease((t - 0.27) / 0.65);
            ctx.drawImage(shadow, root.x - 306, root.y - 89);
            ctx.restore();
        },
        above(ctx, t) {
            for (const { x, y, at, size, image } of clumps) {
                if (t < at) continue;
                const d = ease((t - at) / 0.25) * size;
                ctx.drawImage(image, x - d / 2, y - d, d, d);
            }
        }
    };
}

export function makeBlossom(random, art, light, variant) {
    const { root, wood, sprays, nest, habit } = cherrySkeleton(random, variant);
    const tree = paintWood(wood, random);
    const canopy = cherryCanopy(sprays, nest, random, art, habit);
    const eggs = makeNest(random, nest);
    const ground = underTree(random, art, root);
    return {
        variant: habit,
        flowers: canopy.flowers,
        petal: canopy.petal,
        nest: eggs,
        paint(ctx, t, live) {
            if (t <= 0) return;
            ground.below(ctx, t);
            canopy.behind(ctx, t);
            tree(ctx, t);
            const s = ease((t - nest.at - 0.21) / 0.23);
            if (s && !live) ctx.drawImage(eggs.still, eggs.x - eggs.width * s / 2, eggs.y - eggs.base * s,
                eggs.width * s, eggs.height * s);
            ground.above(ctx, t);
            canopy.above(ctx, t);
        }
    };
}
