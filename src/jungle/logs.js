import { Reflection } from './reflections.js';
import { plantLogs, mountShoot, shootAt } from './logShoots.js';
import { gardenRandom } from '../garden/planting.js';

// Alternate two depths of water. Give each log its own current, but reserve
// room for a full picture and its wake even at the extremes of the drift.
export function planLogs(seed) {
    const random = gardenRandom(seed);
    const range = (a, b) => a + (b - a) * random();
    const nearFirst = random() < 0.5;
    const first = Math.floor(random() * 4);
    const current = range(0, Math.PI * 2);
    const logs = [];
    for (let i = 0; i < 5; i++) {
        const near = (i % 2 === 0) === nearFirst;
        logs.push({
            x: 672 + (i - 2) * 199 + range(-6, 6),
            y: near ? range(496, 531) : range(356, 394),
            width: near ? range(174, 188) : range(160, 176),
            current: current + 0.55 * i,
            phase: range(0, Math.PI * 2), speed: range(0.37, 0.54),
            texture: 'jungle-log-' + (first + i) % 4,
            flip: i === 4 || (i > 0 && random() < 0.5)
        });
    }
    plantLogs(logs, seed);
    return logs;
}

export function floatAt(log, time) {
    const { x, y, phase, current, speed } = log;
    // Adjacent logs ride the same current, with a smaller independent eddy.
    // The sum of their relative excursions stays below 25 game pixels.
    const drift = 16 * Math.sin(time * 0.32 + current) + 8 * Math.sin(time * speed + phase);
    const swell = time * 2.1 + x * 0.013;
    const wave = time * 1.43 + phase;
    return {
        x: x + drift,
        y: y + 3.1 * Math.sin(swell) + 2.2 * Math.sin(wave),
        angle: 0.024 * Math.cos(swell) + 0.012 * Math.sin(wave)
    };
}

// Spot the feet, wheels or tail of the drawing in the last few opaque
// rows. Even very asymmetric pictures need the shadow on the right spot.
export function footprint(pixels, w, h) {
    let bottom = h, left = w, right = -1;
    for (let y = h - 1; y >= 0; y--) {
        if (right >= 0 && y < bottom - 8) break;
        for (let x = 0; x < w; x++) {
            if (pixels[4 * (y * w + x) + 3] <= 110) continue;
            if (right < 0) bottom = y + 1;
            left = Math.min(left, x);
            right = Math.max(right, x);
        }
    }
    const width = right < 0 ? Math.min(87, w * 0.69) : Math.min(96, Math.max(19, right - left + 10));
    return { foot: bottom - h / 2, x: (left + right + 1 - w) / 2, width };
}

// Measure at game size once without changing the sprite origin used for
// dragging and orbits. Hanging seats only need the height.
export function footing(sprite, shadow) {
    const canvas = document.createElement('canvas');
    const w = canvas.width = Math.round(sprite.displayWidth);
    const h = canvas.height = Math.round(sprite.displayHeight);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sprite.texture.getSourceImage(), 0, 0, w, h);
    const { foot, x, width } = footprint(ctx.getImageData(0, 0, w, h).data, w, h);
    shadow?.setX(x).setScale(width, 6);
    return foot;
}

// Include the platform in the hit area, particularly helpful for thin
// pictures. The child still picks up only the picture.
export function platformHitArea(sprite, foot, width, below) {
    const half = width / (2 * sprite.scaleX);
    const top = Math.max(68, 122 - foot);
    sprite.input.hitArea.setTo(sprite.width / 2 - half, sprite.height / 2 - top / sprite.scaleY,
        half * 2, (top + foot + below) / sprite.scaleY);
}

// Exact step of a damped spring. Swinging vines and floating platforms
// can settle at different speeds, independent of the frame rate.
export function dampedStep(value, speed, centre, rate, damping, dt) {
    const offset = value - centre;
    const sine = Math.sin(rate * dt) / rate;
    const cosine = Math.cos(rate * dt);
    const decay = Math.exp(-damping * dt);
    const lifted = (speed + damping * offset) * sine + offset * cosine;
    return {
        height: centre + decay * lifted,
        velocity: decay * (speed * cosine - (damping * speed + (rate ** 2 + damping ** 2) * offset) * sine)
    };
}

// Taking the weight off makes a platform rise. A landing drives it down
// into the water before it settles.
export function bobAt(height, velocity, empty, dt) {
    return dampedStep(height, velocity, empty ? -4.5 : 0, 13, 6.8, dt);
}

// Curved, broken strokes catch the light only on the near edge of each wave.
function ripple(ink, rx, ry, y, a, b, alpha, thickness) {
    ink.lineStyle(thickness, 0xfffdea, alpha);
    ink.beginPath();
    for (let n = 0; n <= 18; n++) {
        const t = a + (b - a) * n / 18;
        const x = rx * Math.cos(t);
        const dy = y + ry * Math.sin(t);
        if (n) ink.lineTo(x, dy);
        else ink.moveTo(x, dy);
    }
    ink.strokePath();
}

function wake(ink, width, time, splash, departure) {
    const pulse = Math.cos(time * 2.4);
    const r = width * 0.5;
    const rim = r + 8 + departure ** 2 * 21;
    const spread = 6 + departure ** 2 * 13;
    ink.clear();
    ink.fillStyle(0x166e64, 0.19).fillEllipse(0, 0, width + 13, 15, 28);
    ink.fillStyle(0x164a46, 0.26).fillEllipse(0, -1, width * 0.94, 9, 28);
    ripple(ink, rim, spread, -1, -0.38, 1.55 + pulse * 0.35, 0.91, 2.3);
    ripple(ink, rim + 1, spread, -1, 1.82 + pulse * 0.35, 3.47, 0.91, 2.1);
    ripple(ink, r + 15 + 4 * pulse, 11, 1, 0.21, 1.17, 0.58 + pulse * 0.22, 1.5);
    ripple(ink, r + 19 - 5 * pulse, 10, 1, 2.13, 3.29, 0.55 - pulse * 0.21, 1.7);
    const glint = 0.5 + Math.sin(time * 1.85) * 0.5;
    ink.fillStyle(0xfffeed, glint * 0.72).fillEllipse(-width * 0.1 + 8 * pulse, 11, 25, 1.8, 12);
    ink.fillStyle(0xfffeed, (1 - glint) * 0.78).fillEllipse(width * 0.23, 16, 15, 2, 12);
    ink.fillStyle(0xfaffee, 0.41 * glint).fillEllipse(13 * pulse, 26, 30 + pulse * 17, 1.7, 10);
    if (departure) {
        for (let i = 0; i < 9; i++) {
            const age = (departure - i * 0.055) * 2.15;
            if (age <= 0 || age >= 1) continue;
            const x = r * Math.cos(i * 8.3) * (0.64 + age * 0.44);
            const y = 8 - age * 33;
            const size = 3 + 6 * age + i % 3;
            ink.lineStyle(1.5, 0xf7fff4, 1 - age);
            ink.strokeEllipse(x, y, size, size, 10);
            ink.fillStyle(0xfdffff, 1 - age).fillEllipse(x - size * 0.18, y - size * 0.19, 2, 2, 6);
        }
    }
    if (splash >= 1) return;
    ripple(ink, r + 9 + 40 * splash, 5 + 18 * splash, 0, 0, Math.PI * 2, 0.92 * (1 - splash), 2);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 4; i++) {
            const t = splash * (1.32 + i * 0.28);
            if (t > 1) continue;
            const x = side * (r * 0.93 + t * (17 + i * 8));
            const y = (t * t - t) * (76 + i * 21);
            ink.fillStyle(i % 2 ? 0xedfffb : 0x79cfcb, 1 - t).fillEllipse(x, y, 5, 6 + i, 8);
        }
    }
}

// A log and a lily pad carry the same pictures. They share the pickup,
// return flight, weight transfer and reflected rider, but each draws its
// own waterline and follows its own current.
export class FloatingPlatform {
    constructor(scene, offsetX, plan, reducedMotion, river) {
        this.plan = plan;
        this.offsetX = offsetX;
        this.reducedMotion = reducedMotion;
        this.river = river;
        this.splash = 1;
        this.time = 0;
        this.draft = 0;
        this.velocity = 0;
        this.departure = 0;
        this.touchWidth = 156;
        this.touchBelow = 27;
        this.group = scene.add.container(offsetX + plan.x, plan.y).setDepth(-0.6);
        this.contact = scene.add.ellipse(0, 1, 1, 1, 0x48240e, 0.38);
    }

    board(sprite) {
        this.rider = sprite;
        if (this.picture) this.picture.use(sprite.texture.key);
        else this.picture = new Reflection(sprite.scene, this.group, sprite.texture.key, 9);
        this.foot = footing(sprite, this.contact);
        this.held = false;
        this.returning = null;
        platformHitArea(sprite, this.foot, this.touchWidth, this.touchBelow);
        this.update(0);
    }

    lift() {
        this.held = true;
        this.returning = null;
        this.contact.setVisible(false);
        this.rider.rotation = 0;
        if (this.reducedMotion) {
            this.picture.plane.setAlpha(0);
        } else {
            this.splash = 0;
            this.velocity = -26;
            this.river.disturb(this.group.x - this.offsetX, this.group.y + this.line);
        }
    }

    land() {
        this.held = false;
        if (this.reducedMotion) this.update(0);
        else {
            // A tap selects a picture in place. Reserve the high arc and
            // second splash for one that has travelled some distance.
            const { x, y } = this.rider;
            const distance = Math.hypot(x - this.group.x, y + this.foot - this.group.y);
            this.returning = { x, y, t: 0, travel: Math.min(1, distance / 120) };
        }
    }

    release() {
        this.rider = null;
        this.held = false;
        this.returning = null;
        this.picture.plane.setAlpha(0);
        if (!this.reducedMotion) {
            this.splash = 0;
            this.velocity = 42;
        }
    }

    place(t, angle, dy) {
        const { rider, group, foot, returning } = this;
        let x = group.x + Math.sin(angle) * foot;
        let y = group.y + dy - Math.cos(angle) * foot;
        if (returning) {
            const p = t * t * (3 - 2 * t);
            x += (returning.x - x) * (1 - p);
            y += (returning.y - y) * (1 - p) - Math.sin(t * Math.PI) * (7 + 23 * returning.travel);
        }
        rider.setRotation(angle * t).setPosition(x, y);
        rider.glowEffect?.setPosition(x, y);
        this.contact.setAlpha(t);
    }

    advance(dt, duration) {
        this.time += dt;
        // The next rider boards immediately. If the pool ran out of
        // pictures, allow this empty platform to leave the scene.
        if (!this.rider) {
            this.departure = this.reducedMotion ? 1 : Math.min(1, this.departure + dt / duration);
            if (this.departure === 1) {
                this.group.destroy();
                return false;
            }
        }
        const spring = bobAt(this.draft, this.velocity, this.held || !!this.returning, dt);
        this.draft = spring.height;
        this.velocity = spring.velocity;
        this.splash = Math.min(1, this.splash + dt / 0.82);
        this.impulse = (1 - this.splash) ** 2;
        this.contact.setVisible(!!this.rider && !this.held);
        return true;
    }

    carry(dt, angle, dy) {
        const { group, rider, line, time, impulse } = this;
        if (!rider) return;
        if (this.returning) {
            this.returning.t = Math.min(1, this.returning.t + dt / 0.36);
            this.place(this.returning.t, angle, dy);
            if (this.returning.t === 1) {
                const { travel } = this.returning;
                this.returning = null;
                this.velocity = 20 + 22 * travel;
                if (travel > 0.2) {
                    this.splash = 0;
                    this.river.disturb(group.x - this.offsetX, group.y + line);
                }
            }
        } else if (!this.held) this.place(1, angle, dy);
        const away = Math.hypot(rider.x - group.x, rider.y + this.foot - group.y - dy);
        this.picture.draw({
            x: rider.x, y: rider.y, line: group.y + line, width: rider.displayWidth,
            angle: rider.rotation, time, impulse,
            alpha: 0.39 * Math.max(0, 1 - away / 54)
        });
    }
}

export class FloatingLog extends FloatingPlatform {
    constructor(scene, offsetX, plan, reducedMotion, river) {
        super(scene, offsetX, plan, reducedMotion, river);
        const { width, texture, flip } = plan;
        // The painted top of each trunk is 26 px down in the source image.
        this.trunk = scene.add.image(0, 0, texture).setFlipX(flip).setOrigin(0.5, 0.3);
        this.trunk.setScale(width / this.trunk.width);
        this.line = width * 0.117;
        this.below = scene.add.image(0, 0, texture).setFlipX(flip).setOrigin(0.5, 0.3)
            .setScale(this.trunk.scaleX).setTint(0x73dacf);
        this.bark = new Reflection(scene, this.group, texture, 4);
        this.foam = scene.add.graphics();
        this.group.add([this.below, this.trunk, this.contact, this.foam]);
        if (plan.shoot) {
            this.shoot = mountShoot(scene, this.group, plan.shoot);
            this.group.addAt(this.shoot, 2);
        }
    }

    update(dt) {
        if (!this.advance(dt, 0.92)) return;
        const { plan, group, trunk, time, impulse, line, departure } = this;
        const { x, y, angle } = this.reducedMotion ? { ...plan, angle: 0 } : floatAt(plan, time);
        const dy = Math.max(350 - y, this.draft) + departure ** 2 * (line + 12);
        group.setPosition(this.offsetX + x, y).setAlpha(1 - departure ** 2);
        trunk.setPosition(0, dy).setRotation(angle);
        if (this.shoot) {
            const plant = shootAt(plan.shoot, time, angle, this.splash);
            this.shoot.setPosition(plant.x, dy + plant.y).setRotation(plant.rotation);
            if (departure) {
                const visible = this.shoot.displayOriginY + (line - this.shoot.y) / this.shoot.scaleY;
                this.shoot.setCrop(0, 0, this.shoot.width, Math.max(0, Math.min(this.shoot.height, visible)));
            }
        }
        const waterline = Math.max(0, Math.min(trunk.height, trunk.displayOriginY + (line - dy) / trunk.scaleY));
        if (this.cut !== waterline) {
            trunk.setCrop(0, 0, trunk.width, waterline);
            this.below.setCrop(0, waterline, trunk.width, trunk.height - waterline);
            this.cut = waterline;
        }
        // Below the waterline the same bark is dulled and refracted by the wave.
        this.below.setPosition(Math.sin(time * 2.4 + plan.phase) * 1.8, dy)
            .setRotation(angle).setAlpha(0.29 - 0.15 * departure);
        this.bark.draw({
            x: group.x, y: y + dy + (trunk.height / 2 - trunk.displayOriginY) * trunk.scaleY,
            line: y + line, width: plan.flip ? -plan.width : plan.width, angle, time, impulse,
            alpha: 0.38 * group.alpha
        });
        this.foam.setPosition(0, line).setRotation(angle * 0.69);
        this.contact.setY(dy + 1 + this.contact.x * Math.sin(angle)).setRotation(angle);
        wake(this.foam, plan.width, time + plan.phase, this.splash, departure);
        this.carry(dt, angle, dy);
    }
}
