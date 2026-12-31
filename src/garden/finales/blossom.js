import { cherrySkeleton, paintWood } from './blossomWood.js';
import { cherryCanopy } from './blossomPetals.js';

const ease = n => Math.sin(Math.min(1, Math.max(0, n)) * Math.PI / 2);

// Tuck the eggs into the bowl between two layers of woven grass.
function makeNest(random) {
    const image = document.createElement('canvas');
    image.width = 160;
    image.height = 104;
    const ctx = image.getContext('2d');
    ctx.setTransform(2, 0, 0, 2, 80, 77);
    ctx.lineCap = 'round';
    function oval(x, y, rx, ry, a, colour) {
        ctx.fillStyle = colour;
        ctx.strokeStyle = '#62402a';
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, a, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
    }
    oval(0, -8, 25, 10, 0, '#a3703c');
    oval(0, -15, 26, 6, 0, '#58342a');
    for (let i = -1; i <= 1; i++) {
        const x = i * 11, y = i ? -17 : -20;
        const wash = ctx.createRadialGradient(x - 2, y - 4, 0, x, y, 9);
        wash.addColorStop(0, '#fffef1');
        wash.addColorStop(0.55, '#99d5d5');
        wash.addColorStop(1, '#489094');
        oval(x, y, 5.8, 8.6, i * 0.34, wash);
        ctx.fillStyle = '#75473491';
        for (let k = 0; k < 12; k++) {
            ctx.fillRect(x + random() * 7 - 3.5, y + random() * 9 - 5, 1.1, 1.1);
        }
    }
    for (let i = 0; i < 78; i++) {
        const depth = random(), w = 22 + random() * 13 - depth * 8;
        const y = -17 + 11 * depth;
        ctx.lineWidth = 0.7 + random() * 1.35;
        ctx.strokeStyle = ['#593728', '#d6a461', '#90713e', '#763c20', '#ffdf89'][i % 5];
        ctx.beginPath();
        ctx.moveTo(-w, y + random() * 9 - 5);
        ctx.quadraticCurveTo(0, y + 8 + random() * 7, w, y + random() * 13 - 7);
        ctx.stroke();
    }
    return image;
}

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

export function makeBlossom(random, art) {
    const { root, wood, sprays, nest, habit } = cherrySkeleton(random);
    const tree = paintWood(wood, random);
    const canopy = cherryCanopy(sprays, nest, random, art, habit);
    const eggs = makeNest(random);
    const ground = underTree(random, art, root);
    return {
        flowers: canopy.flowers,
        petal: canopy.petal,
        paint(ctx, t) {
            if (t <= 0) return;
            ground.below(ctx, t);
            canopy.behind(ctx, t);
            tree(ctx, t);
            const s = ease((t - nest.at - 0.21) / 0.23);
            if (s) ctx.drawImage(eggs, nest.x - 40 * s, nest.y - 9 - 38 * s, 80 * s, 52 * s);
            ground.above(ctx, t);
            canopy.above(ctx, t);
        }
    };
}
