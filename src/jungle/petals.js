import { gardenRandom } from '../garden/planting.js';

const clamp = u => Math.min(1, Math.max(0, u));

// Turn a petal edge-on as it tumbles. The same petal flattens against
// the surface, then drifts in the current while the tetras come to it.
export function drift(p, age) {
    const u = clamp(age / p.duration);
    const rest = Math.max(0, age - p.duration);
    const wet = p.forest ? 0 : rest;
    const angle = u * 3.5 * Math.PI;
    const flutter = Math.sin(angle + p.phase) * Math.sin(u * Math.PI);
    const breeze = Math.cos(angle * 0.58 + p.phase);
    const settle = 1 - Math.exp(-rest * 4);
    return {
        x: p.x + p.dx * u + 31 * flutter + p.side * wet * 6,
        y: p.y + p.dy * (0.25 * u + 0.75 * u * u) + 17 * flutter + 2 * Math.sin(wet * 3),
        turn: p.side * (breeze + u * 3 + wet * 0.26),
        fold: 1 - 0.86 * Math.abs(flutter),
        tilt: 1 - settle * 0.74,
        alpha: clamp(u * 8) * clamp(3 - rest)
    };
}

export function createPetalFall(scene, offsetX, seed, clearing, forest = false) {
    const random = gardenRandom(seed ^ 0x3ff1c81a);
    const petals = [];
    let wait = 0;
    let demo;
    let colours;

    function shake(x, y) {
        if (wait > 0 || petals.length > 6) return;
        wait = 0.6;
        const side = x < 672 ? 1 : -1;
        const landing = Math.max(211, Math.min(1133, x + side * (36 + random() * 88)));
        const depth = forest ? 656 + random() * 31 : 286 + random() * 182;
        for (let i = 0; i < 3; i++) {
            const key = colours[i % colours.length];
            const image = scene.add.image(offsetX + x, y, key).setDepth(-4.9).setAlpha(0);
            const shadow = scene.add.ellipse(offsetX, 0, 24, 6, 0x206966).setDepth(-4.96).setAlpha(0);
            petals.push({
                image, shadow, x, y, side, dx: landing - x + (i - 1) * 27, dy: depth - y + (i - 1) * 9,
                phase: random() * 6.28, duration: (forest ? 2.46 : 1.36) + random() * 0.42, forest,
                age: -0.14 * i, size: (20 + random() * 12) / image.height, splash: i === 1
            });
        }
    }

    function touch(x, y) {
        if (!colours || x < 0 || x > 1344 || (y < 71 && x > 1010)) return;
        demo = null;
        if (y < 211) shake(x, Math.max(22, y));
        else if (x >= 146 && x <= 1198 && y <= 582) clearing.disturb(x, y);
    }

    function finish(keys, first) {
        colours = keys;
        demo = { ...first, delay: 4.2 };
    }

    function update(dt) {
        wait -= dt;
        if (demo) demo.delay -= dt;
        if (demo && demo.delay <= 0) {
            shake(demo.x, demo.y);
            demo = null;
        }
        for (let i = petals.length - 1; i >= 0; i--) {
            const p = petals[i];
            p.age += dt;
            if (p.age < 0) continue;
            if (p.age >= p.duration + 3) {
                p.image.destroy();
                p.shadow.destroy();
                petals.splice(i, 1);
                continue;
            }
            if (p.splash && p.age >= p.duration) {
                clearing.disturb(p.x + p.dx, p.y + p.dy);
                p.splash = false;
            }
            const { x, y, turn, fold, tilt, alpha } = drift(p, p.age);
            p.image.setPosition(x + offsetX, y).setRotation(turn).setAlpha(alpha)
                .setScale(p.size * fold, p.size * tilt);
            p.shadow.setPosition(offsetX + x, p.y + p.dy + 4)
                .setAlpha(alpha * clamp(1 - (p.y + p.dy - y) / 91) * 0.25);
        }
    }

    return { finish, touch, update };
}
