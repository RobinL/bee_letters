import { createMemories } from './memories.js';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';

// A stem up the edge of the letter paper records the order of the
// matches. It reaches the top on the last picture of any length round.
const width = 82;
export function garlandNodes(total, seed) {
    const random = gardenRandom(seed ^ 0x4da1c47f);
    const step = 728 / total;
    const phase = random() * Math.PI * 2;
    const direction = random() < 0.5 ? -1 : 1;
    return Array.from({ length: total + 1 }, (_, i) => {
        const y = 771 - step * i;
        const x = 44 + Math.sin(phase + y * 0.039) * 7;
        const side = (i % 2 ? -1 : 1) * direction;
        const size = Math.min(40, step * (0.97 + 0.19 * random()) + 5);
        return { x, y, side, size, seed: Math.floor(random() * 2 ** 32) };
    });
}

function segment(from, to, art, bloom, final) {
    const { x, y, side, size } = to;
    const brush = makeBrush(gardenRandom(to.seed), art, 0, bloom);
    const { range, shoot, stamp, head } = brush;
    const bend = { x: (x + from.x) / 2 - side * 5, y: (y + from.y) / 2 };
    const stem = shoot(from, bend, to, 4.3, 0.55);
    const leaves = Math.ceil((from.y - y) / 31);
    for (let i = 0; i < leaves; i++) {
        const p = stem((i + 0.45) / leaves);
        const d = (i % 2 ? 1 : -1) * side;
        const reach = Math.min(17, (d < 0 ? p.x : width - p.x) - 14);
        const tip = shoot(p, { x: p.x + 3 * d, y: p.y - 6 },
            { x: p.x + d * reach, y: p.y - 7 }, 1.75, 0.16)(1);
        stamp('heart', tip, range(21, 31), {
            angle: -d * range(0.38, 0.86), anchorY: 0.2, folded: true, unfold: d * 0.67
        });
    }
    const p = stem(0.7);
    const tip = shoot(p, { x: p.x + side * 13, y: p.y },
        { x: 42 + side * 15, y: y + 4 }, 2.5, 0.19)(1);
    if (final) {
        for (const d of [-1, 1]) {
            stamp('monstera', stem(1), 31, { angle: d * 0.72, folded: true, unfold: d * 0.59 });
        }
    }
    head('echo', tip, size, side * range(0.08, 0.38));
    return brush.paint;
}

export function createGarland(landscape, total) {
    const { scene, seed, offsetX, reducedMotion } = landscape;
    const nodes = garlandNodes(total, seed);
    const group = scene.add.container(offsetX - width, 0).setDepth(-0.73);
    const art = name => scene.textures.get('jungle-' + name).getSourceImage();
    const matches = [];
    let memories;
    function grow(i, bloom, letter, picture) {
        const from = nodes[i - 1], to = nodes[i];
        // Keep completed segments as small static textures. Only the
        // latest shoot and its unfolding petals ever need repainting.
        const { render } = landscape.layer(group, {
            x: 0, y: 0, paint: segment(from, to, art, bloom, i === total),
            bounds: { left: 0, top: Math.floor(to.y - 41), width, height: Math.ceil(from.y - to.y + 81) }
        });
        if (picture) {
            const { key, name, letter: source } = picture;
            matches.push({ key, name, source, letter, bloom, size: to.size,
                x: offsetX - width + 42 + to.side * 15, y: to.y + 4 });
        }
        if (i === total) memories = createMemories(landscape, matches, offsetX - width);
        if (reducedMotion) render(1);
        else landscape.growing.push({ render, elapsed: 0, duration: 920, nextFrame: 0 });
    }
    return {
        grow,
        touch: (x, y, p) => memories?.touch(x + offsetX, y, p),
        move: p => memories?.move(p)
    };
}
