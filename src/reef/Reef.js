import { HEIGHT, WIDTH, planReef } from './layout.js';
import { makeColony, paintLagoon } from './colonies.js';
import { paintShelf } from './rocks.js';
import { createWildlife } from './wildlife.js';
import { paintings } from './art.js';
import { paintBubble, paintPanel, paintPearl, createShell } from './shells.js';
import { drift } from './jellies.js';
import { randomStream } from './random.js';

const soft = new Set(['anemone', 'fan', 'ribbons', 'kelp']);

export default class Reef {
    constructor(scene, offsetX, total) {
        this.scene = scene;
        this.art = paintings(scene);
        this.offsetX = offsetX;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const seed = Math.floor(Math.random() * 4294967296);
        this.plan = planReef(total, seed);
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        this.fronds = [];
        this.bubbles = [];
        this.seconds = 0;
        this.wake = 0;
        this.pointerX = null;
        this.canvas('reef-water', WIDTH, HEIGHT, ctx => paintLagoon(ctx, this.plan, this.art));
        scene.add.image(offsetX, 0, 'reef-water').setOrigin(0).setDepth(-6);
        this.canvas('reef-panel', offsetX, HEIGHT, ctx => paintPanel(ctx, offsetX, seed, this.art));
        scene.add.image(0, 0, 'reef-panel').setOrigin(0).setDepth(-1.5);
        this.canvas('reef-pearl', 120, 120, ctx => paintPearl(ctx, this.art));
        this.canvas('reef-bubble', 152, 152, paintBubble);
        for (const p of this.plan.opening) this.settle(p);
        this.wildlife = createWildlife(scene, offsetX, seed ^ 0xab82, this.reducedMotion);
        if (!this.reducedMotion) this.startBubbles(seed);
    }

    canvas(key, width, height, paint) {
        const texture = this.scene.textures.createCanvas(key, width, height);
        this.textures.push(key);
        if (paint) {
            paint(texture.context);
            texture.refresh();
        }
        return texture;
    }

    target(x, y, index) {
        return createShell(this.scene, x, y, index);
    }

    addBubble(item) {
        const bubble = this.scene.add.image(item.x, item.y, 'reef-bubble').setDepth(-1);
        if (!this.reducedMotion) {
            this.scene.tweens.add({
                targets: bubble, scale: 1.045, alpha: 0.84,
                duration: 1650, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
            });
        }
        return bubble;
    }

    grow(target) {
        const { answers, finale, guest, jellies } = this.plan;
        const group = answers[this.answered++];
        const progress = this.answered / answers.length;
        const first = group[0];
        target.change(first.seed);
        // A slot stays reserved while the pool still has a replacement.
        const remaining = answers.length - this.answered;
        const pictures = remaining > 0 && remaining < 5
            ? this.scene.items.map(item => ({ x: item.originalX - this.offsetX, y: item.originalY }))
            : [];
        this.wildlife.grow(progress, pictures);
        if (!this.reducedMotion) this.sendPearl(target, first);
        group.forEach((patch, i) => {
            this.settle(patch, 540 + 128 * i, i === 0 ? () => this.wildlife.visit(patch, progress) : null);
        });
        if (this.answered === jellies?.arrival) {
            this.drift = drift(this.scene, this.offsetX + jellies.x, this.plan.seed, this.reducedMotion);
        }
        if (progress === 1) {
            // The pictures have gone. Raise the central reef behind the
            // foreground ridge and let a large animal explore the channel.
            this.plan.rocks.forEach((rock, i) => this.raiseRock(rock, 240 + 230 * i));
            finale.forEach((patch, i) => this.settle(patch, 660 + 115 * i));
            if (this.reducedMotion) this.wildlife.finish(guest);
            else this.scene.time.delayedCall(1570, () => this.wildlife.finish(guest));
        }
    }

    sendPearl(target, patch) {
        const { scene, offsetX } = this;
        const orb = scene.add.image(0, 0, 'reef-bubble').setDepth(2).setScale(0);
        const trail = scene.add.graphics().setDepth(1);
        const x = p => target.x + target.radius + (offsetX + patch.x - target.x - target.radius) * p;
        const y = p => target.y + (Math.min(741, patch.y) - target.y) * p - Math.sin(Math.PI * p) * 98;
        const colour = patch.colour;
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 760, ease: 'Sine.easeInOut',
            onUpdate(tween) {
                const t = tween.getValue();
                const size = Math.sin(Math.PI * t) ** 0.45;
                orb.setPosition(x(t), y(t)).setScale(size * 0.23);
                trail.clear();
                trail.fillStyle(colour, 1).fillCircle(x(t), y(t), 15 * size);
                for (let i = 1; i < 15; i++) {
                    const p = t - i * 0.013;
                    if (p < 0) break;
                    const fade = (1 - i / 15) * size;
                    const py = y(p) - Math.sin(i * 4) * i;
                    trail.fillStyle(i % 2 ? colour : 0xffffff, fade).fillCircle(x(p), py, 6 * fade);
                }
            },
            onComplete() {
                orb.destroy();
                trail.destroy();
            }
        });
    }

    raiseRock(patch, delay) {
        const key = 'reef-rock-' + this.textures.length;
        const width = Math.ceil(patch.width * 1.45);
        const top = patch.y - 40;
        this.canvas(key, width, HEIGHT - Math.floor(top), ctx =>
            paintShelf(ctx, { ...patch, x: width / 2, y: 40 }, this.art));
        const rock = this.scene.add.image(this.offsetX + patch.x, top, key).setOrigin(0.5, 0).setDepth(-5.9);
        if (!this.reducedMotion) {
            rock.setY(HEIGHT);
            this.scene.tweens.add({ targets: rock, y: top, delay, duration: 560, ease: 'Sine.easeOut' });
        }
    }

    // Paint growing colonies into tight local textures. Once mature only
    // the transform changes, including for sea fans moving in the current.
    settle(patch, delay = 0, onComplete) {
        const { x, y, width, height, species } = patch;
        const key = 'reef-colony-' + this.textures.length;
        const w = Math.ceil(width) + 24;
        const h = Math.ceil(height) + 24;
        const texture = this.canvas(key, w, h);
        const image = this.scene.add.image(this.offsetX + x, y, key)
            .setDisplayOrigin(w / 2, h - 12).setDepth(-5.8 + y / HEIGHT);
        const paint = makeColony(patch, this.art);
        const ctx = texture.context;
        function render(t) {
            ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
            ctx.clearRect(0, 0, w, h);
            ctx.save();
            ctx.translate(w / 2, h - 12);
            paint(ctx, t);
            ctx.restore();
            texture.refresh();
            if (t === 1) onComplete?.();
        }
        if (!this.reducedMotion && soft.has(species)) {
            this.fronds.push({ image, tip: y - height * 0.74, phase: (x + y * 0.5) / 135, bend: species === 'fan' ? 0.021 : 0.059 });
        }
        if (!delay || this.reducedMotion) render(1);
        else this.growing.push({ elapsed: -delay, duration: 700 + height * 4, render, next: 0 });
    }

    startBubbles(seed) {
        const rand = randomStream(seed ^ 0x52ac);
        for (let i = 0; i < 34; i++) {
            const x = this.offsetX + 31 + rand() * (WIDTH - 62);
            const image = this.scene.add.image(x, 0, 'reef-bubble').setDepth(-5.96);
            image.setScale(0.019 + 0.079 * rand() ** 2).setAlpha(0.12 + 0.32 * rand());
            this.bubbles.push({ image, x, phase: rand() * HEIGHT, speed: 16 + 43 * rand() });
        }
    }

    update(delta) {
        if (this.reducedMotion) return;
        this.seconds += delta / 1000;
        this.drift?.(this.seconds);
        // Neighbouring fans lean into the same swell. A passing finger
        // stirs the water near the tips without taking over drag input.
        const input = this.scene.input;
        const pointer = input.activePointer;
        const active = pointer.wasTouch ? pointer.isDown : input.isOver;
        const dx = active && this.pointerX !== null ? pointer.x - this.pointerX : 0;
        this.pointerX = active ? pointer.x : null;
        this.wake = Math.max(-1, Math.min(1, this.wake * Math.exp(-delta / 215) + dx / 112));
        for (const { image, phase, bend, tip } of this.fronds) {
            const radius = Math.hypot(pointer.x - image.x, pointer.y - tip);
            const push = Math.max(0, 1 - radius / 170) * this.wake;
            const rotation = bend * (Math.sin(this.seconds * 1.32 + phase)
                + 0.38 * Math.sin(this.seconds * 2.2 + phase * 2) + 1.75 * push);
            image.rotation += (rotation - image.rotation) * (1 - Math.exp(-delta / 94));
        }
        for (const { image, x, phase, speed } of this.bubbles) {
            image.setPosition(x + 12 * Math.sin(phase + this.seconds), HEIGHT - (phase + this.seconds * speed) % (HEIGHT + 10));
        }
        for (let i = this.growing.length - 1; i >= 0; i--) {
            const patch = this.growing[i];
            patch.elapsed += delta;
            if (patch.elapsed < patch.next) continue;
            const t = Math.min(1, patch.elapsed / patch.duration);
            patch.render(t);
            patch.next = patch.elapsed + 1000 / 30;
            if (t === 1) this.growing.splice(i, 1);
        }
        this.wildlife.update(delta, active ? { x: pointer.x - this.offsetX, y: pointer.y } : null);
    }

    destroy() {
        this.wildlife.destroy();
        this.drift = null;
        this.growing.length = this.fronds.length = this.bubbles.length = 0;
        for (const key of this.textures) this.scene.textures.remove(key);
    }
}
