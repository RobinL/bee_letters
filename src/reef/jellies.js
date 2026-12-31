import { randomStream } from './random.js';
import { artKey } from './art.js';

// A short stroke of the bell is followed by a longer upward glide.
export function drift(scene, x, seed, still) {
    const rand = randomStream(seed);
    const bounds = [];
    const family = [75, 48, 35].map((height, i) => {
        const jelly = scene.add.image(0, 0, artKey('jelly')).setOrigin(0.5, 0.28).setDepth(-3);
        bounds.push(offsetX => ({
            key: 'jelly', width: jelly.width * height / jelly.height, height,
            get x() { return jelly.x - offsetX; },
            get y() { return jelly.y + height * 0.22; },
            get alpha() { return jelly.alpha; }
        }));
        if (!still) {
            jelly.setAlpha(0);
            scene.tweens.add({ targets: jelly, alpha: 1, duration: 900, delay: i * 340 });
        }
        const phase = rand() * 5;
        const size = height / jelly.height;
        return t => {
            const beat = phase + t * (2 + i * 0.28);
            const pulse = Math.sin(beat);
            jelly.x = x + [0, -61, 59][i] + Math.sin(t * 0.31 + i) * 17;
            jelly.y = [122, 168, 102][i] + pulse * 4 + 8 * Math.cos(beat / 5);
            jelly.rotation = 0.19 * Math.cos(beat * 0.35);
            jelly.setScale(size * (1 + 0.065 * pulse), size * (1 - 0.08 * pulse));
        };
    });
    const update = time => family.forEach(swim => swim(time));
    update.bounds = offsetX => bounds.map(box => box(offsetX));
    update(0);
    return update;
}
