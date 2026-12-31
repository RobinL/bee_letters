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

// A few pictures have transparent margins below their feet. Measure at game
// size once, without changing the sprite origin used for dragging and orbits.
function footing(sprite) {
    const canvas = document.createElement('canvas');
    const w = canvas.width = Math.round(sprite.displayWidth);
    const h = canvas.height = Math.round(sprite.displayHeight);
    const ctx = canvas.getContext('2d');
    ctx.drawImage(sprite.texture.getSourceImage(), 0, 0, w, h);
    const pixels = ctx.getImageData(0, 0, w, h).data;
    for (let i = pixels.length - 1; i > 0; i -= 4) {
        if (pixels[i] > 110) return Math.floor(i / (4 * w)) + 1 - h / 2;
    }
    return h / 2;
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

function wake(ink, width, time, splash) {
    const pulse = Math.cos(time * 2.4);
    const r = width * 0.5;
    ink.clear();
    ink.fillStyle(0x166e64, 0.19).fillEllipse(0, 0, width + 13, 15, 28);
    ink.fillStyle(0x164a46, 0.26).fillEllipse(0, -1, width * 0.94, 9, 28);
    ripple(ink, r + 8, 6, -1, -0.38, 1.55 + pulse * 0.35, 0.91, 2.3);
    ripple(ink, r + 9, 6, -1, 1.82 + pulse * 0.35, 3.47, 0.91, 2.1);
    ripple(ink, r + 15 + 4 * pulse, 11, 1, 0.21, 1.17, 0.58 + pulse * 0.22, 1.5);
    ripple(ink, r + 19 - 5 * pulse, 10, 1, 2.13, 3.29, 0.55 - pulse * 0.21, 1.7);
    const glint = 0.5 + Math.sin(time * 1.85) * 0.5;
    ink.fillStyle(0xfffeed, glint * 0.72).fillEllipse(-width * 0.1 + 8 * pulse, 11, 25, 1.8, 12);
    ink.fillStyle(0xfffeed, (1 - glint) * 0.78).fillEllipse(width * 0.23, 16, 15, 2, 12);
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

export class FloatingLog {
    constructor(scene, offsetX, plan, reducedMotion, river) {
        this.plan = plan;
        this.offsetX = offsetX;
        this.reducedMotion = reducedMotion;
        this.river = river;
        this.splash = 1;
        this.time = 0;
        this.unloaded = 0;
        this.departure = 0;
        const { width, texture, flip } = plan;
        this.group = scene.add.container(offsetX + plan.x, plan.y).setDepth(-0.6);
        // The painted top of each trunk is 26 px down in the source image.
        this.trunk = scene.add.image(0, 0, texture).setFlipX(flip).setOrigin(0.5, 0.3);
        this.trunk.setScale(width / this.trunk.width);
        this.reflection = scene.add.image(0, 0, texture).setFlip(flip, true)
            .setDisplaySize(width * 0.97, 15).setTint(0x8ddacb).setAlpha(0.26);
        this.contact = scene.add.ellipse(0, 1, 1, 1, 0x48240e, 0.38);
        this.foam = scene.add.graphics();
        this.group.add([this.reflection, this.trunk, this.contact, this.foam]);
    }

    board(sprite) {
        this.rider = sprite;
        this.foot = footing(sprite);
        this.held = false;
        this.returning = null;
        this.contact.setScale(Math.min(87, sprite.displayWidth * 0.69), 6);
        // Include the log in the hit area, particularly helpful for long, thin
        // pictures. The child still picks up only the picture.
        const half = 78 / sprite.scaleX;
        const top = Math.max(68, 122 - this.foot);
        sprite.input.hitArea.setTo(sprite.width / 2 - half, sprite.height / 2 - top / sprite.scaleY,
            half * 2, (top + this.foot + 27) / sprite.scaleY);
        this.update(0);
    }

    lift() {
        this.held = true;
        this.returning = null;
        this.contact.setVisible(false);
        this.rider.rotation = 0;
        if (!this.reducedMotion) {
            this.splash = 0;
            this.river.disturb(this.group.x - this.offsetX, this.group.y);
        }
    }

    land() {
        this.held = false;
        if (this.reducedMotion) this.update(0);
        else this.returning = { x: this.rider.x, y: this.rider.y, t: 0 };
    }

    release() {
        this.rider = null;
        this.held = false;
        this.returning = null;
        if (!this.reducedMotion) this.splash = 0;
    }

    place(t) {
        const { rider, group, trunk, foot, returning } = this;
        const angle = trunk.rotation;
        let x = group.x + Math.sin(angle) * foot;
        let y = group.y + trunk.y - Math.cos(angle) * foot;
        if (returning) {
            const p = t * t * (3 - 2 * t);
            x += (returning.x - x) * (1 - p);
            y += (returning.y - y) * (1 - p) - Math.sin(t * Math.PI) * 30;
        }
        rider.setRotation(angle * t).setPosition(x, y);
        rider.glowEffect?.setPosition(x, y);
        this.contact.setAlpha(t);
    }

    update(dt) {
        this.time += dt;
        const { plan, group, trunk, time } = this;
        const { x, y, angle } = this.reducedMotion ? { ...plan, angle: 0 } : floatAt(plan, time);
        // A matched picture is replaced on the same log. When there are no
        // pictures left in the pool, let the empty log slip under the water.
        if (!this.rider) {
            this.departure = this.reducedMotion ? 1 : Math.min(1, this.departure + dt / 0.92);
            if (this.departure === 1) {
                group.destroy();
                return;
            }
        }
        const rise = this.held || this.returning || !this.rider ? 1 : 0;
        this.unloaded += (rise - this.unloaded) * Math.min(1, dt * 11);
        this.splash = Math.min(1, this.splash + dt / 0.82);
        const bounce = 4 * Math.sin(this.splash * Math.PI * 4) * (1 - this.splash) ** 2;
        const line = plan.width * 0.117;
        const dy = -this.unloaded * 5 - bounce + this.departure ** 2 * (line + 10);
        group.setPosition(this.offsetX + x, y).setAlpha(1 - this.departure ** 2);
        trunk.setPosition(0, dy).setRotation(angle);
        const waterline = trunk.displayOriginY + (line - dy) / trunk.scaleY;
        trunk.setCrop(0, 0, trunk.width, Math.max(0, Math.min(trunk.height, waterline)));
        this.reflection.setPosition(0, line + 7).setRotation(-angle).setAlpha(0.26 + 0.05 * Math.sin(time * 2));
        this.foam.y = line;
        this.contact.setPosition(0, dy + 1).setRotation(angle).setVisible(!!this.rider && !this.held);
        wake(this.foam, plan.width, time + plan.phase, this.splash);
        if (!this.rider || this.held) return;
        if (this.returning) {
            this.returning.t = Math.min(1, this.returning.t + dt / 0.36);
            this.place(this.returning.t);
            if (this.returning.t === 1) {
                this.returning = null;
                this.splash = 0;
            }
        } else this.place(1);
    }
}
