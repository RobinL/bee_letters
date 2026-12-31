import { addSwimmers, planSwimmers } from './swimmers.js';
import { gardenRandom } from '../garden/planting.js';
import { createBackwater } from './backwater.js';
import { addVictoria } from './victoria.js';

// The painted falls meet the river at (676, 178). Keep all glints faint, so
// the only things that glow brightly over this water are the draggable pictures.
function fallingWater(ink, time) {
    for (let i = 0; i < 17; i++) {
        const x = 657 + (i * 17 % 38);
        const t = (time * 1.8 + i * 0.37) % 1;
        const y = 124 + 42 * t * t;
        ink.lineStyle(1.5, 0xfffff4, 0.58 * Math.sin(Math.PI * t));
        ink.lineBetween(x, y, x + Math.sin(i) * 2, y + 3 + 9 * t);
        // A little spray drifts outwards at the foot of the falls.
        const puff = (time * 0.85 + i * 0.63) % 1;
        ink.fillStyle(0xfffff6, 0.22 * (1 - puff));
        ink.fillEllipse(x + (x - 676) * puff, 176 - puff * 11, 6 + 12 * puff, 5 + 10 * puff, 10);
    }
}

// Follow the three bends in the little sunlit reach between the reeds.
// Flecks of foam spread out as the channel widens into the pool.
export function streamAt(t) {
    const y = 132 + 67 * t;
    const x = 688 + 21 * Math.sin(7.6 * t - 1.14) - 32 * t;
    return { x, y };
}

function creekWater(ink, time) {
    for (let i = 0; i < 21; i++) {
        const t = ((time * 0.22 + 0.618 * i) % 1) ** 1.3;
        const { x, y } = streamAt(t);
        const left = x + Math.sin(i * 36) * (6 + t * 13);
        ink.fillStyle(0xffffeb, 0.69 * Math.sin(t * Math.PI));
        ink.fillEllipse(left, y, 4 + 18 * t, 1.5, 8);
    }
}

function surface(ink, glints, time, creek) {
    if (creek) creekWater(ink, time);
    else fallingWater(ink, time);
    for (const { x, y, phase, width } of glints) {
        const wave = Math.sin(time * 1.7 + phase);
        const height = 0.5 + 0.5 * Math.sin(time * 2.3 + phase);
        ink.fillStyle(0xffffea, 0.58 * height);
        ink.fillEllipse(x + 6 * wave, y, width * (1.2 + wave), 2.1, 10);
        ink.fillEllipse(x + width * 0.48 - 4 * wave, y + 4, width * 0.4, 1.6, 8);
    }
}

const clamp = t => Math.max(0, Math.min(1, t));
const radiusAt = t => 7 + 92.5 * t;
const aspect = 0.32;
const duration = 1.35;
const echo = 0.25;

// The front of each ring lifts a floating leaf, followed by a small
// trough. Measure the distance along the ellipse drawn on the river.
export function rippleAt(dx, dy, age) {
    const t = age / duration;
    if (t <= 0 || t >= 1) return 0;
    const q = (Math.hypot(dx, dy / aspect) - radiusAt(t)) / 23;
    if (Math.abs(q) >= 1) return 0;
    return Math.cos(q * Math.PI * 0.5) * Math.sin(Math.PI * (q + 0.4)) * (1 - t) * clamp(12 * t);
}

// Tiny neon tetras follow the same winding current a fraction of a second
// apart. Their two ranks fan out on the bends and close up on the straights.
function createTetras(scene, offsetX, ink, start) {
    const school = [0, 13, -9, 7, -16, 14, -5].map((lane, i) => {
        const sprite = scene.add.image(0, 0, 'jungle-tetra').setDepth(-5.75);
        const width = 25 + 4 * Math.cos(i * 2.6 + start);
        sprite.setScale(width / sprite.width);
        return { sprite, width, lane, dx: 0, dy: 0, kickX: 0, kickY: 0 };
    });

    function disturb(x, y) {
        for (const fish of school) {
            const dx = fish.sprite.x - offsetX - x;
            const dy = fish.sprite.y - y;
            const room = clamp((51 - Math.hypot(fish.dx, fish.dy)) / 26);
            const strength = room * 530 * (1 - Math.hypot(dx, dy) / 190);
            if (strength <= 0) continue;
            const away = Math.atan2(dy, dx) + fish.lane * 0.025;
            fish.kickX = strength * Math.cos(away);
            fish.kickY = strength * Math.sin(away);
        }
    }

    // Once the logs are gone a touch or a fallen seed draws the tetras
    // back up from deep water. Let a second ripple steer the existing
    // school so rapid taps neither teleport fish nor multiply sprites.
    let eddy;
    function visit(x, y, pad) {
        // Swim around the giant pad when a petal falls on it.
        const lily = Math.hypot(x - pad.x, (y - pad.y) * 1.9) < pad.width * 0.57;
        x = lily ? pad.x : Math.max(180, Math.min(1164, x));
        y = lily ? pad.y : Math.max(247, Math.min(545, y));
        const radius = lily ? pad.width * 0.7 : 45;
        eddy ??= { x, y, age: 0, radius: radius + 46 };
        eddy.radiusGoal = radius;
        eddy.toX = x;
        eddy.toY = y;
        eddy.remaining = 3.2;
    }

    function circle(time, dt) {
        const e = eddy;
        const dx = e.toX - e.x;
        const dy = e.toY - e.y;
        const step = Math.min(1 - Math.exp(-7 * dt), 440 * dt / (Math.hypot(dx, dy) || 1));
        e.x += dx * step;
        e.y += dy * step;
        e.age += dt;
        e.remaining -= dt;
        const spread = 54 * clamp(1 - e.remaining);
        e.radius += (e.radiusGoal + spread - e.radius) * (1 - Math.exp(-3 * dt));
        for (const [i, { sprite, lane }] of school.entries()) {
            const angle = start + 2.3 * time + i * 2 * Math.PI / school.length;
            const radius = e.radius + lane * 0.66;
            const x = e.x + Math.cos(angle) * radius;
            const y = e.y + Math.sin(angle) * radius * 0.55;
            const vx = dx * step - Math.sin(angle) * radius * 2.3 * dt;
            const vy = dy * step + Math.cos(angle) * radius * 1.27 * dt;
            const alpha = clamp(e.age * 2.3 - i * 0.06) * clamp(e.remaining * 1.2);
            sprite.setPosition(offsetX + x, y).setFlipX(vx < 0).setAlpha(alpha * 0.82);
            sprite.rotation = Math.atan2(vy, Math.abs(vx) + 20 * dt) * Math.sign(vx);
            ink.fillStyle(0x175a6d, alpha * 0.15).fillEllipse(x + 2, y + 7, 22, 4, 10);
        }
        if (e.remaining <= 0) eddy = null;
    }

    function update(time, dt, alpha) {
        if (eddy) return circle(time, dt);
        if (!alpha) {
            for (const { sprite } of school) sprite.setAlpha(0);
            return;
        }
        const decay = Math.exp(-4.6 * dt);
        for (const [i, fish] of school.entries()) {
            const { sprite, width, lane } = fish;
            // A short kick away from a lifted picture, then a damped return
            // to the moving shoal. Keep position continuous on repeated taps.
            fish.dx = (fish.dx + fish.kickX * dt) * decay;
            fish.dy = (fish.dy + fish.kickY * dt) * decay;
            fish.kickX *= decay;
            fish.kickY *= decay;

            const t = time - i * 0.08;
            const burst = 2.1 * t + start;
            const angle = start + 0.21 * t + 0.09 * Math.sin(burst) - i * 0.045;
            const rate = 0.21 + 0.189 * Math.cos(burst);
            const beat = t * 6 + i * 1.6;
            // Measure the lane across the current, including at a tight turn.
            const tx = 382 * Math.sin(angle);
            const ty = 176 * Math.cos(2 * angle);
            const across = lane / Math.hypot(tx, ty);
            const x = 672 - 382 * Math.cos(angle) - across * ty + fish.dx;
            const y = 392 + 88 * Math.sin(2 * angle) + across * tx
                + 11 * Math.sin(t * 0.42) + 2 * Math.sin(beat) + fish.dy;
            const vx = tx * rate + fish.kickX - 4.6 * fish.dx;
            const vy = ty * rate + fish.kickY - 4.6 * fish.dy;
            const pitch = Math.atan2(vy, Math.abs(vx) + 16) * Math.sign(vx);
            const shimmer = Math.max(0, Math.sin(t * 3.2 - i * 0.71)) ** 6;
            const light = alpha * (0.46 + 0.15 * Math.abs(Math.sin(angle)) + 0.22 * shimmer);
            sprite.setPosition(offsetX + x, y).setFlipX(vx < 0).setAlpha(light);
            sprite.rotation = 0.72 * pitch + 0.06 * Math.cos(beat);
            ink.fillStyle(0x175a6d, light * 0.22);
            ink.fillEllipse(x + 3, y + 8, width * 0.94, 5, 10);
        }
    }

    function destroy() {
        for (const fish of school) fish.sprite.destroy();
        school.length = 0;
    }

    update(0, 0, 1);
    return { disturb, visit, update, destroy };
}

export function createRiver(landscape) {
    const { scene, offsetX, seed, reducedMotion, background } = landscape;
    const random = gardenRandom(seed ^ 0x94514f34);
    const creek = background === 'creek';
    const backwater = creek && createBackwater(landscape);
    const pick = values => values[Math.floor(random() * values.length)];
    const glints = Array.from({ length: 19 }, (_, i) => ({
        x: 200 + random() * 944, y: 204 + i * 20, phase: random() * 6.28, width: 10 + random() * 24
    }));
    const ink = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.8);
    const foam = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.1);
    const objects = [ink, foam];
    const animations = [];
    let time = 0;
    let elapsed = 0;
    surface(ink, glints, 0, creek);
    const start = random() * Math.PI * 2;
    let swimmers, victoria;
    const tetras = reducedMotion ? null : createTetras(scene, offsetX, ink, start);

    const rings = [];
    function swell(x, y) {
        let height = 0;
        for (const ring of rings) {
            const age = time - ring.start;
            const dx = x - ring.x;
            const dy = y - ring.y;
            height += rippleAt(dx, dy, age) + rippleAt(dx, dy, age - echo);
        }
        return Math.max(-1, Math.min(1, height));
    }

    function disturb(x, y) {
        if (reducedMotion) return;
        // Keep the whole trail while a moving finger makes a ring every
        // fifth of a second, including the last echo under the lily.
        if (rings.length >= 8) rings.shift();
        rings.push({ x, y, start: time });
        if (victoria) tetras.visit(x, y, victoria.pad);
        else tetras.disturb(x, y);
    }

    function animal(species, width, depth) {
        const image = scene.add.image(0, 0, 'jungle-' + species).setDepth(depth);
        image.setScale(width / image.width);
        objects.push(image);
        return image;
    }

    // One current per shoal. Stagger neighbours down a shallow S bend, and
    // let each fish dip into deeper, hazier water to change direction.
    function shoal(species, count, width, y, side) {
        const speed = (count > 1 ? 0.16 : 0.1) + random() * 0.06;
        const bend = random() * Math.PI * 2;
        const reach = 370 + random() * 52;
        // The far shoal enters later, clear of the congratulations message.
        const delay = y < 300 ? 2.7 : 0;
        for (let i = 0; i < count; i++) {
            const size = width * (0.82 + random() * 0.24);
            const fish = animal(species, size, -5.7);
            const phase = random() * Math.PI * 2;
            const drift = (i - (count - 1) / 2) * width * 1.36 / reach;
            const lane = count > 1 ? (i % 2 ? 1 : -1) * (9 + random() * 7) : 0;
            const bubblePeriod = 2.1 + random() * 2.8;

            function position(t) {
                // A shared burst of speed travels back along the shoal.
                const burst = (t - i * 0.1) * 2.2 + bend;
                const current = speed * (t - delay) + (delay ? 0.44 : 1.07) + 0.039 * Math.sin(burst);
                const angle = (reducedMotion ? (delay ? 0.89 : 1.32) : current) + drift;
                const turn = Math.sin(angle);
                const depth = Math.sin(2 * angle + bend);
                const beat = phase + t * 3.3;
                const x = 672 - side * reach * Math.cos(angle);
                const bob = y + lane * (0.72 + 0.36 * Math.abs(turn)) + depth * 16 + Math.sin(beat) * 3;
                const arrival = reducedMotion ? 1 : clamp((t - 0.15 * i - delay) / 1.12);
                const alpha = arrival * clamp(Math.abs(turn) * 1.91) * (0.74 + depth * 0.1);
                const tilt = side * (0.11 * Math.cos(2 * angle + bend) + 0.05 * Math.cos(beat));
                return { x, y: bob, alpha, tilt, dir: side * Math.sign(turn) };
            }

            animations.push(t => {
                const pose = position(t);
                // Dive clear of the splash as a dolphin breaks the surface.
                const dive = y < 300 ? swimmers.sprayAt(pose.x) : 0;
                pose.alpha *= 1 - dive;
                fish.setPosition(offsetX + pose.x, pose.y - 12 * dive).setFlipX(pose.dir < 0).setAlpha(pose.alpha);
                fish.rotation = pose.tilt;
                ink.fillStyle(0x175a6d, pose.alpha * 0.19);
                ink.fillEllipse(pose.x + 3, fish.y + fish.displayHeight * 0.42, size * 0.94, size * 0.18, 16);
                // Bubbles rise independently from where the mouth was.
                const age = (t + phase) % bubblePeriod;
                if (age < 1.1) {
                    const past = position(t - age);
                    const px = past.x + past.dir * size * 0.44 + Math.sin(7 * age) * 2;
                    const py = past.y - age * 36;
                    const diameter = 2.8 + age * 5;
                    foam.lineStyle(1.5, 0xffffed, past.alpha * (1 - age / 1.1) * (1 - dive));
                    foam.strokeEllipse(px, py, diameter, diameter, 10);
                }
            });
        }
    }

    function finish() {
        if (animations.length) return;
        const family = planSwimmers(random, creek);
        const { side, period } = family[0];
        swimmers = addSwimmers(scene, offsetX, ink, foam, family);
        animations.push(swimmers.update);

        const far = pick(['angelfish', 'discus', 'tetra']);
        shoal(far, 3 + Math.floor(random() * 3), 41, 267, -side);
        // Leave the creek shallows to the nursery, from spawn to froglets.
        if (!creek) {
            const visitor = pick(['arapaima', 'stingray', 'tetra', 'discus'].filter(name => name !== far));
            if (visitor === 'arapaima' || visitor === 'stingray') {
                shoal(visitor, 1, 126, 522, side);
            } else {
                shoal(visitor, 5 + Math.floor(random() * 3), 45, 521, side);
            }
        }
        victoria = addVictoria(scene, offsetX, ink, random, swell);
        animations.push(victoria.update);
        // A complete, still scene with the family in midstream.
        elapsed = reducedMotion ? period * 0.38 : 0;
        for (const animate of animations) animate(elapsed);
    }

    function update(delta, dusk) {
        if (backwater) backwater(time, dusk, swell);
        if (reducedMotion) return;
        time += delta / 1000;
        surface(ink.clear(), glints, time, creek);
        if (animations.length) elapsed += delta / 1000;
        tetras.update(time, delta / 1000, clamp(1 - elapsed / 0.6));
        foam.clear();
        while (rings.length && time - rings[0].start > duration + echo) rings.shift();
        for (const ring of rings) {
            for (const delay of [0, echo]) {
                const t = clamp((time - ring.start - delay) / duration);
                if (!t || t === 1) continue;
                const w = 2 * radiusAt(t);
                foam.lineStyle(2.2 - t, 0xffffed, (1 - t) * 0.88);
                foam.strokeEllipse(ring.x, ring.y, w, w * aspect, 36);
                ink.fillStyle(0x168f87, (1 - t) * 0.09);
                ink.fillEllipse(ring.x, ring.y + 1, w, w * aspect, 36);
            }
        }
        for (const animate of animations) animate(elapsed);
    }

    function destroy() {
        tetras?.destroy();
        swimmers?.destroy();
        victoria?.destroy();
        for (const object of objects) object.destroy();
        rings.length = animations.length = objects.length = 0;
    }

    return { disturb, finish, update, destroy };
}
