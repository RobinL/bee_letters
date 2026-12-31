import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';
import { paintFlock, FRAMES, FLOCK } from './plumage.js';

// These are distant birds in the gap behind the lianas. Plan the flock
// in flight order so the same birds can fly home after the shower.
export function planFlock(seed, background) {
    const random = gardenRandom(seed ^ 0x959de73c);
    const range = (a, b) => a + random() * (b - a);
    const wet = background === 'creek', forest = background === 'canopy';
    const direction = random() < 0.5 ? -1 : 1;
    const formation = random() < 0.45 ? 'pairs' : random() < 0.5 ? 'arc' : 'trail';
    const speed = wet ? range(146, 166) : range(175, 203);
    const period = wet ? 0.6 : forest ? 0.292 : 0.384;
    const count = (forest ? 4 : 3) + Math.floor(random() * 3);
    const side = random() < 0.5 ? -1 : 1;
    const birds = [];
    let behind = 0;
    for (let i = 0; i < count; i++) {
        const rank = formation === 'arc' ? Math.cos(Math.PI * i / (count - 1)) :
            formation === 'pairs' ? (i % 2 ? -1 : 1) : range(-1, 1);
        const high = (1 + rank * side) / 2;
        const span = (forest ? 0.82 : 1) * range(0.94, 1.04) * (0.89 - high * 0.26);
        if (i) behind += formation === 'pairs' && i % 2 ? range(56, 69) : range(78, 99);
        birds.push({
            behind, span, rise: 48 * high, phase: random(), beat: period * range(0.91, 1.11),
            beats: Math.floor(range(2.4, 3.8) / period), coast: range(0.63, 1.36)
        });
    }
    return { direction, speed, birds, formation, duration: (1180 + behind) / speed, bend: range(-10, 11) };
}

export function birdPose(plan, bird, elapsed, returning) {
    const facing = plan.direction * (returning ? -1 : 1);
    const travel = elapsed * plan.speed - bird.behind;
    const x = 672 + facing * (travel - 590);
    const p = travel / 1180;
    const arc = Math.PI * p;
    // A few wingbeats, then a glide. Ease into the spread-wing frame
    // without changing the ground speed of the flock.
    const age = elapsed + bird.phase;
    const cycle = age % (bird.beats * bird.beat + bird.coast);
    // Only stop after a whole number of strokes. Frame eleven has both
    // wings outstretched, just before the upsweep.
    const stroke = 0.55 + Math.min(bird.beats, cycle / bird.beat);
    const bob = Math.sin(stroke * Math.PI * 2);
    const y = 155 - bird.rise + plan.bend * Math.sin(arc * 2)
        - 8 * Math.sin(arc) + 3 * Math.cos(3.4 * age) + 1.8 * bob;
    const tilt = Math.PI / 1180 * (plan.bend * 2 * Math.cos(arc * 2) - 8 * Math.cos(arc));
    const frame = (FRAMES + Math.round(stroke * FRAMES)) % FRAMES;
    const opacity = smooth(0, 0.21, p) * (1 - smooth(0.79, 1, p));
    const drop = smooth(801, 973, x) * Math.max(0, 111 - y);
    return { facing, frame, x, y: y + drop, angle: facing * (tilt + 0.034 * bob),
        alpha: opacity * (0.28 + 0.64 * bird.span) };
}

export function createFlock(landscape, total) {
    const { scene, offsetX, background, seed, reducedMotion } = landscape;
    const plan = planFlock(seed, background);
    const first = Math.ceil(total * 0.18);
    let wings, returning = false, elapsed = Infinity, lastWeather = 0;
    function paint() {
        paintFlock(scene.textures, background);
        return plan.birds.map(({ span }) =>
            scene.add.image(0, 0, FLOCK, 0).setDepth(-5.875).setScale(span * 0.5).setVisible(false));
    }
    function draw(light) {
        wings ??= paint();
        for (const [i, sprite] of wings.entries()) {
            const pose = birdPose(plan, plan.birds[i], elapsed, returning);
            const alpha = pose.alpha * light;
            sprite.setVisible(alpha > 0.004);
            if (!sprite.visible) continue;
            sprite.setFrame(pose.frame).setPosition(offsetX + pose.x, pose.y)
                .setRotation(pose.angle).setAlpha(alpha).setFlipX(pose.facing < 0);
        }
    }
    return {
        grow(answered) {
            if (answered === first) {
                elapsed = reducedMotion ? plan.duration / 2 : -0.38;
                if (reducedMotion) draw(1);
            } else if (reducedMotion && answered === Math.ceil(total * 0.54)) {
                wings?.forEach(bird => bird.setVisible(false));
            }
        },
        update(delta, shade, dusk) {
            // Leave the storm to the rain. Cross back in the clear sky
            // just as the sun breaks through and the rainbow appears.
            if (lastWeather >= 0.4 && shade < 0.4 && elapsed >= plan.duration && dusk < 0.15) {
                returning = !returning;
                elapsed = 0;
            }
            lastWeather = shade;
            if (elapsed >= plan.duration) return;
            elapsed += delta / 1000;
            if (elapsed >= 0) draw((1 - shade) * (1 - dusk));
        },
        destroy() {
            if (!wings) return;
            wings.forEach(bird => bird.destroy());
            scene.textures.remove(FLOCK);
        }
    };
}
