import { advanceGrowth } from '../garden/growth.js';
import { painting, releasePainting } from '../garden/painting.js';
import { HEIGHT, WIDTH, bubbleSlots, planReef } from './layout.js';
import { makeColony, paintLagoon } from './colonies.js';
import { paintShelf } from './rocks.js';
import { createWildlife } from './wildlife.js';
import { artKey, paintings } from './art.js';
import { paintBubble, paintPanel, paintPearl, createShell, shells } from './shells.js';
import { createFrond } from './current.js';
import { createSunlight, waterScale } from './sunlight.js';
import { drift } from './jellies.js';
import { plankton } from './plankton.js';
import { specimen } from './specimens.js';
import { fieldGuide } from './guide.js';
import { reefDeck, waterFor, waters } from './waters.js';
import { createInvertebrates } from './worms.js';
import { settleClam } from './clam.js';
import { randomStream } from './random.js';

export default class Reef {
    static seedDeck = reefDeck;
    static brushes = [...waters, 'rock', 'boulder', 'pillar', 'anemone', 'brain', 'clam', 'crab', 'fan',
        'finger', 'kelp', 'lavender', 'plate', 'ribbons', 'sponge', 'staghorn', 'table', 'urchin', 'weed'].map(artKey);

    constructor(scene, offsetX, total, { seed, paintScale = 1,
        reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches }) {
        this.scene = scene;
        const art = paintings(scene);
        this.water = waterFor(seed);
        this.art = key => art(key === 'lagoon' ? this.water : key);
        this.offsetX = offsetX;
        this.seed = seed;
        this.paintScale = paintScale;
        this.reducedMotion = reducedMotion;
        this.plan = planReef(total, seed);
        this.slots = bubbleSlots(seed);
        this.occupied = scene.maths ? [] : this.slots.slice(0, total);
        this.shells = new Map();
        this.specimens = [];
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        this.fronds = [];
        this.bubbles = [];
        this.seconds = 0;
        this.wake = 0;
        this.pointerX = null;
        this.beams = [];
        this.waterScale = 0;
        this.paintWater();
        // One pair of brushes serves every letter and bubble, including
        // those already in flight when the board moves between displays.
        const shellScale = this.paintScale < 1 ? 1 : 2;
        this.canvas('reef-pearl', 120, 120, ctx => paintPearl(ctx, this.art), shellScale);
        this.canvas('reef-bubble', 152, 152, paintBubble, shellScale);
        this.worms = createInvertebrates(this);
        for (const p of this.plan.opening) this.settle(p);
        this.wildlife = createWildlife(scene, offsetX, seed ^ 0xab82, this.reducedMotion, this.plan, this.worms, this.specimens);
        this.food = plankton(this);
        this.guide = fieldGuide(this);
        this.ending = this.guide;
        if (!this.reducedMotion) this.startBubbles(seed);
    }

    resize(layout) {
        this.paintWater();
        this.awardY = 768 + (layout.garlandY - 768) * 0.245;
        this.guide.arrange();
        this.channel();
    }

    channel() {
        this.wildlife.channel(this.scene.layout?.portrait || this.scene.explorer?.zoomed, this.occupied);
    }

    canvas(key, width, height, paint, scale = 1) {
        const texture = painting(this.scene.textures, key, width, height, scale);
        this.textures.push(key);
        if (paint) {
            paint(texture.context);
            texture.refresh();
        }
        return texture;
    }

    releaseCanvas(key) {
        const at = this.textures.indexOf(key);
        if (at === -1) return;
        releasePainting(this.scene.textures, key);
        this.textures.splice(at, 1);
    }

    paintWater() {
        const { scene, offsetX, seed } = this;
        const scale = waterScale(scene.displayDensity);
        if (scale <= this.waterScale) return;
        // The board may move onto a Retina monitor mid-round. Upgrade
        // once and retain the result through later resizes. Keep the same
        // sprites so moonlight can still hide and reveal the day layers.
        if (this.ocean) {
            for (const key of ['reef-water', 'reef-panel', 'reef-sunlight']) this.releaseCanvas(key);
        }
        this.waterScale = this.ocean ? 1.5 : scale;
        this.canvas('reef-water', WIDTH, HEIGHT, ctx => {
            if (this.waterScale > 1) ctx.imageSmoothingQuality = 'high';
            paintLagoon(ctx, this.plan, this.art);
            if (!this.reducedMotion) this.shine = createSunlight(this, ctx, this.beams);
        }, this.waterScale);
        if (this.ocean) this.ocean.setTexture('reef-water');
        else this.ocean = scene.add.image(offsetX, 0, 'reef-water').setOrigin(0).setDepth(-6);
        this.ocean.setDisplaySize(WIDTH, HEIGHT);
        if (offsetX > 0) this.canvas('reef-panel', offsetX, HEIGHT,
            ctx => paintPanel(ctx, offsetX, seed, this.art), this.waterScale);
    }

    souvenir(index) {
        return { shell: this.art(shells[index]) };
    }

    target(x, y, index, letter) {
        const shell = createShell(this.scene, x, y, index);
        this.shells.set(letter, shell);
        return shell;
    }

    picture(slot) {
        const { x, y } = this.slots[slot];
        return { x: this.offsetX + x, y };
    }

    grow(flower, item) {
        this.advance(flower, item.slot, this.reducedMotion);
    }

    restoreMatch(bloom, match) {
        this.advance(this.shells.get(match.letter), match.slot, true);
    }

    advance(target, slot, instant) {
        const { answers, finale, guest, jellies } = this.plan;
        const group = answers[this.answered++];
        const progress = this.answered / answers.length;
        const first = group[0];
        this.lookAt = { x: first.x, y: first.y - first.height * 0.65 };
        target?.change?.(first.seed);
        // The same item can move to a portrait tray and back. Always keep
        // its landscape spot clear until the last bubble in that slot pops.
        const remaining = answers.length - this.answered;
        if (remaining < 5) this.occupied[slot] = null;
        this.wildlife.grow(progress, remaining < 5 ? this.occupied.filter(Boolean) : [], instant);
        this.channel();
        if (!instant) this.sendPearl(target, first);
        group.forEach((patch, i) => {
            this.settle(patch, instant ? 0 : 540 + 128 * i,
                i === 0 ? () => this.wildlife.visit(patch, progress, instant) : null);
        });
        if (this.answered === jellies?.arrival) {
            this.drift = drift(this.scene, this.offsetX + jellies.x, this.plan.seed, instant);
        }
        if (progress === 1) {
            // The pictures have gone. Raise the central reef behind the
            // foreground ridge and let a large animal explore the channel.
            this.plan.rocks.forEach((rock, i) => this.raiseRock(rock, instant ? 0 : 240 + 230 * i));
            finale.forEach((patch, i) => this.settle(patch, instant ? 0 : 660 + 115 * i));
            if (instant) {
                this.wildlife.finish(guest, true);
                this.welcome = true;
            }
            else {
                // The final guest takes 625 ms to surface. Its reveal is
                // part of the ending wait, even on a very small reef.
                let arrived = false;
                this.growing.push({ elapsed: -1570, duration: 625, untilPaint: 0, render: t => {
                    if (!arrived) {
                        this.wildlife.finish(guest);
                        arrived = true;
                    }
                    if (t === 1) this.welcome = true;
                } });
            }
        }
    }

    sendPearl(target, patch) {
        const { scene, offsetX } = this;
        const orb = scene.add.image(0, 0, 'reef-bubble').setDepth(2).setScale(0);
        const peak = 0.23 * 152 / orb.width;
        const trail = scene.add.graphics().setDepth(1);
        const portrait = scene.layout?.portrait;
        const startX = target.x + (portrait ? 0 : target.radius);
        const startY = target.y - (portrait ? target.radius : 0);
        const x = p => startX + (offsetX + patch.x - startX) * p;
        const y = p => startY + (Math.min(741, patch.y) - startY) * p - Math.sin(Math.PI * p) * 98;
        const colour = patch.colour;
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 760, ease: 'Sine.easeInOut',
            onUpdate(tween) {
                const t = tween.getValue();
                const size = Math.sin(Math.PI * t) ** 0.45;
                orb.setPosition(x(t), y(t)).setScale(size * peak);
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
        const scale = this.waterScale > 1 ? Math.max(this.waterScale, this.paintScale) : this.paintScale;
        const draw = ctx => paintShelf(ctx, { ...patch, x: width / 2, y: 40 }, this.art);
        this.canvas(key, width, HEIGHT - Math.floor(top), draw, scale);
        const rock = this.scene.add.image(this.offsetX + patch.x, top, key)
            .setOrigin(0.5, 0).setScale(1 / scale).setDepth(-5.9);
        const detail = this.scene.detail?.track(rock, draw);
        if (delay) {
            rock.setY(HEIGHT);
            this.growing.push({ elapsed: -delay, duration: 560, untilPaint: 0,
                render: t => {
                    rock.setY(HEIGHT + (top - HEIGHT) * Math.sin(t * Math.PI / 2));
                    if (t === 1) detail?.(true);
                } });
        } else detail?.(true);
    }

    // Soft colonies bend their cached painting in the current. Only
    // growing colonies need to repaint the texture.
    settle(patch, delay = 0, onComplete) {
        if (patch.species === 'clam') {
            this.clam = settleClam(this, patch, delay, onComplete);
            return;
        }
        const { x, y, width, height } = patch;
        const key = 'reef-colony-' + this.textures.length;
        const w = Math.ceil(width) + 24;
        const h = Math.ceil(height) + 24;
        const scale = this.paintScale;
        const texture = this.canvas(key, w, h, null, scale);
        const ctx = texture.context;
        const cx = ctx.canvas.width / 2, base = ctx.canvas.height - Math.round(12 * scale);
        const image = this.scene.add.image(this.offsetX + x, y, key)
            .setDisplayOrigin(cx, base).setScale(1 / scale).setDepth(patch.worm != null ? -4.66 : -5.8 + y / HEIGHT);
        const paint = makeColony(patch, this.art);
        const sway = !this.reducedMotion && createFrond(this.scene, image, patch, scale);
        const surface = sway ? sway.surface : image;
        // A projection of an existing bitmap has a finite amount of
        // detail. Reserve the largest close-ups for generated branches.
        const ceiling = ['antler', 'harp', 'candelabra', 'carnation', 'porites'].includes(patch.species) ? 5 : 3;
        const detail = this.scene.detail?.track(surface, pen => {
            pen.translate(cx / scale, base / scale);
            paint(pen, 1);
        }, sway ? {
            ceiling, width: ctx.canvas.width / scale, height: ctx.canvas.height / scale,
            bounds: { x: this.offsetX + x - cx / scale, y: y - base / scale, width: w, height: h },
            swap(key) {
                const { width, height } = surface;
                surface.setTexture(key);
                surface.setSize(width, height);
            }
        } : { ceiling });
        const { worms, specimens } = this;
        function render(t) {
            ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
            ctx.clearRect(0, 0, w + 1, h + 1);
            ctx.save();
            ctx.translate(cx / scale, base / scale);
            paint(ctx, t);
            ctx.restore();
            texture.refresh();
            if (t === 1) {
                detail?.(true);
                specimens.push(specimen(patch, surface.depth, ctx.canvas, paint));
                worms.settle(patch);
                onComplete?.();
            }
        }
        if (sway) this.fronds.push({ x: this.offsetX + x, tip: y - height * 0.74, sway });
        if (!delay || this.reducedMotion) render(1);
        else this.growing.push({
            elapsed: -delay, duration: 700 + height * 4, prepare: paint.prepare, render, untilPaint: 0
        });
    }

    startBubbles(seed) {
        const rand = randomStream(seed ^ 0x52ac);
        for (let i = 0; i < 34; i++) {
            const x = this.offsetX + 31 + rand() * (WIDTH - 62);
            const image = this.scene.add.image(x, 0, 'reef-bubble').setDepth(-5.96);
            image.setScale((0.019 + 0.079 * rand() ** 2) * 152 / image.width).setAlpha(0.12 + 0.32 * rand());
            this.bubbles.push({ image, x, phase: rand() * HEIGHT, speed: 16 + 43 * rand() });
        }
    }

    update(delta, growthDelta = Math.min(125, delta)) {
        if (this.welcome) {
            this.welcome = false;
            this.guide.welcome(this.plan.guest);
        }
        if (this.reducedMotion) return this.clam?.update(growthDelta);
        this.guide.update(delta);
        this.food.update(delta);
        this.seconds += delta / 1000;
        this.shine(this.seconds);
        this.drift?.(this.seconds);
        // Neighbouring fans lean into the same swell. A passing finger
        // stirs the water near the tips without taking over drag input.
        const input = this.scene.input;
        const pointer = input.activePointer;
        const active = !this.guide.following && !this.scene.explorer?.panning && (pointer.wasTouch ? pointer.isDown : input.isOver);
        const px = pointer.worldX ?? pointer.x, py = pointer.worldY ?? pointer.y;
        const dx = active && this.pointerX !== null ? px - this.pointerX : 0;
        this.pointerX = active ? px : null;
        this.wake = Math.max(-1, Math.min(1, this.wake * Math.exp(-delta / 215) + dx / 112));
        for (const { x, tip, sway } of this.fronds) {
            const radius = Math.hypot(px - x, py - tip);
            sway(this.seconds, delta, active ? Math.max(0, 1 - radius / 170) * this.wake : 0);
        }
        for (const { image, x, phase, speed } of this.bubbles) {
            image.setPosition(x + 12 * Math.sin(phase + this.seconds), HEIGHT - (phase + this.seconds * speed) % (HEIGHT + 10));
        }
        const compact = this.paintScale < 1;
        advanceGrowth(this.growing, growthDelta, delta, 1000 / (compact ? 24 : 30), compact ? 6 : 9);
        const finger = active ? { x: px - this.offsetX, y: py } : undefined;
        this.clam?.update(growthDelta, finger);
        this.worms.update(delta, finger);
        this.wildlife.update(delta, finger);
    }

    destroy() {
        this.guide.destroy();
        this.wildlife.destroy();
        this.shine = null;
        this.drift = null;
        this.growing.length = this.fronds.length = this.bubbles.length = 0;
        this.shells.clear();
        this.specimens.length = 0;
        for (const key of this.textures) releasePainting(this.scene.textures, key);
        this.textures.length = 0;
    }
}
