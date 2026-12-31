import { gardenRandom } from '../planting.js';

// Pick from the flower heads on the upwind side of the wheel. The gust
// reaches them in order, from the edge of the field towards the mill.
function cornflowerDrift(garden, group, x, cornflowers) {
    const random = gardenRandom(garden.seed ^ 0x1bf0a52d);
    const petals = [1, 3, 2, 1].map(tint => {
        const image = garden.scene.add.image(0, 0, 'bloom-cornflower-petal-' + tint).setVisible(false);
        group.add(image);
        return { image };
    });
    let age = 0, last = 0;
    return {
        lift(direction, progress) {
            if (age < last) return;
            const flowers = cornflowers
                .filter(p => (p.x - x) * direction < 0 && p.start + 0.21 <= progress)
                .sort((a, b) => direction * (a.x - b.x));
            if (!flowers.length) return;
            age = last = 0;
            for (let i = 0; i < petals.length; i++) {
                const p = petals[i];
                p.flower = flowers[Math.floor((i + random()) * flowers.length / petals.length)];
                p.delay = i * 0.12;
                p.duration = 2.2 + 0.72 * random();
                p.phase = random() * Math.PI * 2;
                p.height = 146 + 112 * random();
                p.travel = direction * (136 + 102 * random());
                p.drop = 486 + 34 * random() - p.flower.y;
                p.scale = (10 + p.flower.size * 0.42) / p.image.height;
                last = Math.max(last, p.delay + p.duration);
            }
        },
        update(dt) {
            if (age >= last) return;
            age += dt;
            for (const p of petals) {
                const t = (age - p.delay) / p.duration;
                if (t < 0) continue;
                if (t >= 1) {
                    p.image.setVisible(false);
                    continue;
                }
                // The wind lifts each petal quickly, then it turns edge-on
                // and flutters slowly back down to the grass.
                const arc = 6.75 * t * (1 - t) ** 2;
                const sway = 4 * t * (1 - t);
                const roll = p.phase + t * 12;
                const wave = Math.sin(roll);
                const x = p.flower.x + p.travel * t * (1.62 - 0.62 * t) + 17 * sway * wave;
                const y = p.flower.y - p.height * arc + p.drop * t + 11 * sway * Math.cos(roll);
                const size = p.scale * (0.63 + 0.5 * sway);
                p.image.setVisible(true).setPosition(x, y)
                    .setRotation(p.phase + Math.sign(p.travel) * (5.4 * t + wave))
                    .setScale(0.86 * size * Math.cos(roll * 0.72), size)
                    .setAlpha(Math.min(1, 35 * t, 6 * (1 - t)));
            }
        }
    };
}

// Use the painted beam itself for the rotor. The field can stay still
// while the mill turns, without copying the sails to a second canvas.
export function turnSails(garden, group, { x, y, radius, beam, cornflowers, angle }) {
    const key = 'garden-sails';
    garden.scene.textures.addImage(key, beam);
    garden.textures.push(key);
    const rotor = garden.scene.add.image(x, y, key).setRotation(angle);
    group.add(rotor);
    const { breeze } = garden;
    if (!breeze || garden.reducedMotion) return { update() {}, tap: () => false };

    rotor.setScale(0);
    let velocity = 0, gust = 0, progress = 0, loose;
    return {
        tap(worldX, worldY) {
            if (progress < 0.65) return false;
            const dx = (worldX - group.x) / group.scaleX - x;
            const dy = (worldY - group.y) / group.scaleY - y;
            const wheel = dx * dx + dy * dy <= (radius + 18) ** 2;
            // Round the corners, leaving the outer flowers within reach
            // even on the near bank of the canal.
            const field = ((Math.abs(dx) - 192) / 207) ** 4 + ((dy - 173) / 139) ** 4 <= 1;
            if (!wheel && !field) return false;
            // Repeated taps sustain a gust without stacking impulses.
            gust = 1;
            if (progress >= 0.78) {
                const direction = Math.abs(dx) > 54 ? -Math.sign(dx) : Math.sign(breeze.wind(x, y)) || 1;
                loose ??= cornflowerDrift(garden, group, x, cornflowers);
                loose.lift(direction, progress);
            }
            return true;
        },
        update(delta, t) {
            progress = t;
            const spread = Math.min(1, Math.max(0, (t - 0.54) / 0.21));
            rotor.setScale(spread * spread * (3 - 2 * spread));
            if (!spread) return;
            const dt = Math.min(delta, 100) / 1000;
            const speed = 0.36 + breeze.wind(x, y) * 0.19 + 2.65 * gust * gust;
            velocity += (speed - velocity) * (1 - Math.exp(-dt * 1.8));
            rotor.rotation += velocity * dt * spread;
            gust = Math.max(0, gust - 0.4 * dt);
            loose?.update(dt);
        }
    };
}
