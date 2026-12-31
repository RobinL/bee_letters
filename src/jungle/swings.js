import { gardenRandom } from '../garden/planting.js';
import { footing, platformHitArea, dampedStep } from './logs.js';
import { paintSwings } from './swingsArt.js';

// Each fork in the canopy carries the two ends of neighbouring hammocks.
// Keep the forks over the gaps, even on rounds with fewer than five pictures.
export function planSwings(seed, total = 5) {
    const random = gardenRandom(seed ^ 0x97c1569b);
    const range = (a, b) => a + random() * (b - a);
    const count = Math.min(total, 5);
    const lowFirst = random() < 0.5;
    const gust = range(0, 2 * Math.PI);
    const start = Math.floor(random() * 5);
    const arch = count === 5 && random() < 0.42;
    const forks = Array.from({ length: count + 1 }, (_, i) => ({
        x: 672 + (i - count / 2) * 198 + range(-2, 2),
        y: range(117, 147)
    }));
    const seats = Array.from({ length: count }, (_, i) => {
        const left = forks[i], right = forks[i + 1];
        // Alternate lengths, or follow a broad hanging or rising arc.
        const level = arch ? Math.abs(i - 2) / 2 : 1 - i % 2;
        const x = (left.x + right.x) / 2;
        const y = range(377, 393) + 119 * (lowFirst ? level : 1 - level);
        // Trail the outside sprigs inwards, away from the side visitors.
        const side = i === 0 || (i < count - 1 && (i + start) % 2 === 0) ? 1 : -1;
        return {
            x, y, length: y - (left.y + right.y) / 2,
            phase: range(0, 2 * Math.PI), gust: gust + 0.43 * i,
            side, colour: (start + 3 * i) % 5
        };
    });
    return { forks, seats };
}

// The longer vines have a slower natural period. Neighbours ride the same
// passing gust, but releasing or loading a seat only excites its own swing.
export function swingAt(seat, time, swing = 0, stretch = 0) {
    const { x, y, phase, gust, length } = seat;
    const breeze = 10 * Math.sin(time * 0.78 + gust) + 4 * Math.sin(time * 1.39 + phase);
    const shift = 14 * Math.tanh((breeze + swing) / 14);
    const angle = -Math.asin(shift / length);
    return {
        x: x + shift,
        y: y + stretch - length * (1 - Math.cos(angle)),
        angle: angle * 0.52
    };
}

// The fast spring is stretch in the vines. The slower oscillation
// follows the arc of a pendulum with this particular drop.
export function suspension(plan) {
    const frequency = Math.sqrt(1280 / plan.length);
    let time = 0;
    let sway = { height: 0, velocity: 0 };
    let stretch = { height: 0, velocity: 0 };
    let bend = { height: 0, velocity: 0 };
    return {
        lift() {
            stretch.velocity = -28;
            sway.velocity = plan.side * 18;
        },
        land(travel, direction) {
            stretch.velocity = 14 + 52 * travel;
            sway.velocity = 24 * travel * direction;
        },
        step(dt, light) {
            time += dt;
            sway = dampedStep(sway.height, sway.velocity, 0, frequency, 0.98, dt);
            stretch = dampedStep(stretch.height, stretch.velocity, light ? -8 : 0, 13, 6.3, dt);
            const pose = swingAt(plan, time, sway.height, stretch.height);
            // The spray of flowers lags behind a landing, then nods back.
            const flutter = 0.082 * Math.sin(time * 2.46 + plan.phase);
            const target = flutter - pose.angle * 2 - stretch.velocity * plan.side * 0.0034;
            bend = dampedStep(bend.height, bend.velocity, target, 8.7, 3.2, dt);
            pose.bend = bend.height;
            return pose;
        }
    };
}

// Project a knot in seat coordinates onto the taut line below the fork.
// Once the empty seat reaches the high foliage the whole shoot reels in.
export function sling(seat, fork, side) {
    const { x, y, angle } = seat;
    const sin = Math.sin(angle), cos = Math.cos(angle);
    const endX = x + side * 76 * cos + 9 * sin;
    const endY = y + side * 76 * sin - 9 * cos;
    const dx = fork.x - endX;
    const dy = endY - Math.min(fork.y, y - 112);
    return { x: endX, y: endY, angle: Math.atan2(dx, dy), length: Math.hypot(dx, dy) };
}

class Swing {
    constructor(scene, offsetX, plan, reducedMotion, image, forks) {
        this.plan = plan;
        this.offsetX = offsetX;
        this.reducedMotion = reducedMotion;
        this.departure = 0;
        if (!reducedMotion) this.motion = suspension(plan);
        this.group = scene.add.container(offsetX + plan.x, plan.y).setDepth(-0.6);
        this.sprig = image('sprig').setPosition(73 * plan.side, -5);
        this.contact = scene.add.ellipse(0, 1, 1, 1, 0x2e2108, 0.37);
        this.group.add([image('seat'), this.contact, this.sprig]);
        this.cords = forks.map((fork, i) => {
            fork.seats.push(this.group);
            const vine = image('cord' + i).setDepth(-4.8);
            this.group.once('destroy', () => {
                vine.destroy();
                if (!fork.seats.some(s => s !== this.group && s.active)) fork.image.destroy();
            });
            return { vine, fork, side: i ? 1 : -1 };
        });
    }

    board(sprite) {
        const next = this.foot !== undefined;
        this.rider = sprite;
        this.foot = footing(sprite, this.contact);
        this.held = false;
        // Include the woven lip even during a new picture's 16px drop.
        platformHitArea(sprite, this.foot, 156, 46);
        if (next && !this.reducedMotion) this.returning = { t: 0, fresh: true, travel: 1 };
        this.update(0);
    }

    lift() {
        this.held = true;
        this.returning = null;
        this.contact.setVisible(false);
        this.rider.setRotation(0).setAlpha(1);
        this.motion?.lift();
    }

    land() {
        this.held = false;
        const { x, y } = this.rider;
        const distance = Math.hypot(x - this.group.x, y + this.foot - this.group.y);
        if (this.reducedMotion || distance < 5) this.update(0);
        else this.returning = { x, y, t: 0, travel: Math.min(1, distance / 124) };
    }

    release() {
        this.rider = null;
        this.held = false;
        this.returning = null;
        this.contact.setVisible(false);
    }

    place(dt) {
        const { rider, group, foot, returning } = this;
        let angle = group.rotation;
        let x = group.x + Math.sin(angle) * foot;
        let y = group.y - Math.cos(angle) * foot;
        this.contact.setVisible(true);
        if (returning) {
            const { fresh, travel } = returning;
            const t = returning.t = Math.min(1, returning.t + dt / (fresh ? 0.24 : 0.36));
            if (fresh) {
                // A new picture drops the last little distance under gravity.
                y -= 16 * (1 - t * t);
                rider.setAlpha(Math.min(1, 0.16 + 1.65 * t));
            } else {
                const remaining = 1 - t * t * (3 - 2 * t);
                x += (returning.x - x) * remaining;
                y += (returning.y - y) * remaining - 31 * travel * Math.sin(Math.PI * t);
                angle *= t;
            }
            this.contact.setAlpha(t ** 3);
            if (t === 1) {
                this.motion.land(travel, fresh ? -this.plan.side : Math.sign(x - returning.x));
                this.returning = null;
            }
        } else this.contact.setAlpha(1);
        rider.setRotation(angle).setPosition(x, y);
        rider.glowEffect?.setPosition(x, y);
    }

    update(dt) {
        const { plan, group, reducedMotion } = this;
        // A correct match boards its replacement synchronously. Only start
        // hauling the basket away if it's still empty on the next frame.
        if (!this.rider) {
            this.departure = reducedMotion ? 1 : Math.min(1, this.departure + dt / 0.96);
            if (this.departure === 1) return group.destroy();
        }
        const light = this.held || this.returning || !this.rider;
        const pose = reducedMotion ? { ...plan, angle: 0, bend: 0 } : this.motion.step(dt, light);
        if (this.departure) {
            pose.y -= (plan.y + 90) * this.departure ** 2;
            if (pose.y < 258 && group.depth !== -4.7) group.setDepth(-4.7);
        }
        group.setPosition(this.offsetX + pose.x, pose.y).setRotation(pose.angle);
        this.sprig.setRotation(pose.bend);
        for (const { vine, fork, side } of this.cords) {
            const end = sling(pose, fork, side);
            let h = vine.height;
            if (this.departure) {
                // Keep the leaves at their natural size as the vine winds up.
                h = Math.min(h, end.length * 2);
                vine.setCrop(0, vine.height - h, vine.width, h);
                const lowest = Math.max(...fork.seats.map(s => s.active ? s.y : -Infinity));
                fork.image.y = Math.min(fork.y, lowest - 112);
            }
            vine.setPosition(this.offsetX + end.x, end.y).setRotation(end.angle).setScale(0.5, end.length / h);
        }
        if (this.rider && !this.held) this.place(dt);
    }
}

export function createSwings(scene, offsetX, seed, total, reducedMotion) {
    const { forks, seats } = planSwings(seed, total);
    let active = seats.length;
    if (!active) return [];
    const key = paintSwings(scene.textures, seed, seats, forks);
    const image = name => scene.add.image(0, 0, key, name).setScale(0.5);
    for (const [i, fork] of forks.entries()) {
        fork.seats = [];
        fork.image = image('fork' + i).setPosition(offsetX + fork.x, fork.y).setDepth(-4.79);
    }
    return seats.map((seat, i) => {
        const swing = new Swing(scene, offsetX, seat, reducedMotion, name => image(name + i), forks.slice(i, i + 2));
        swing.group.once('destroy', () => {
            if (!--active) scene.textures.remove(key);
        });
        return swing;
    });
}
