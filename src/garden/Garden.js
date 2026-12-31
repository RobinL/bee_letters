import { GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom, planGarden } from './planting.js';
import { copyBloom, makePatch } from './plants.js';
import { createWildlife } from './wildlife.js';
import { revealPond } from './pond.js';
import { finishLawn } from './lawn.js';
import { revealEnding } from './endings.js';
import { Breeze } from './breeze.js';
import { createBirds } from './birds.js';
import { painting, releasePainting } from './painting.js';
import { advanceGrowth } from './growth.js';
import { placeFor } from './places.js';
import { paintLandscape } from './scenery/landscape.js';
import { ambientLife } from './scenery/air.js';
import { cottageCat } from './scenery/cat.js';

// The tour uses the same lazy entry as a playable garden.
export { ENDING_TIME } from './endings.js';
export { nextVariant, variations } from './variations.js';

// Measure each painted silhouette once at quarter scale. A flower stem and
// a whole tree can share the same patch, but need very different sizes of
// texture. Leave a small gutter for unfolding leaves and filtered edges.
function measure(ctx, paint, bough) {
    const { width, height } = ctx.canvas;
    const x = bough ? 12 : width / 2;
    const y = bough ? 12 : height - 14;
    ctx.clearRect(0, 0, width, height);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(0.25, 0.25);
    paint(ctx, 1);
    ctx.restore();
    const pixels = ctx.getImageData(0, 0, width, height).data;
    let left = width, right = 0, top = height, bottom = 0;
    for (let row = 0; row < height; row++) {
        for (let col = 0; col < width; col++) {
            if (!pixels[(row * width + col) * 4 + 3]) continue;
            left = Math.min(left, col);
            top = Math.min(top, row);
            right = Math.max(right, col);
            bottom = Math.max(bottom, row);
        }
    }
    // Some privacy modes return an empty readback. In that case keep the
    // whole sampled area, so drawing the garden never depends on trimming.
    if (right < left) return { left: -x * 4, top: -y * 4, width: width * 4, height: height * 4 };
    return {
        left: (left - x) * 4 - 10, top: (top - y) * 4 - 10,
        width: (right - left + 1) * 4 + 20, height: (bottom - top + 1) * 4 + 20
    };
}

// Follow a single painted petal from the new letter flower to the soil.
function carryPetal(scene, flower, x, y) {
    const petal = scene.add.image(0, 0, flower.bloom.upcoming[0].texture).setScale(0).setDepth(2);
    const trail = scene.add.graphics().setDepth(1);
    const start = flower.x + flower.radius * 0.8;
    const size = 36 / petal.height;
    const lift = Math.min(flower.y, 160);
    const atX = t => start + (x - start) * t;
    const atY = t => flower.y + (y - flower.y) * t - Math.sin(Math.PI * t) * lift;
    scene.tweens.addCounter({
        from: 0, to: 1, duration: 960, ease: 'Sine.easeInOut',
        onUpdate(tween) {
            const t = tween.getValue();
            petal.setPosition(atX(t), atY(t)).setRotation(t * 7);
            petal.setScale(size * Math.sin(Math.PI * t) ** 0.4);
            trail.clear();
            for (let i = 1; i <= 13; i++) {
                const p = t - i * 0.012;
                if (p < 0) break;
                const fade = (1 - i / 14) * Math.min(1, (1 - t) * 6);
                const px = atX(p);
                const py = atY(p) + 6 * Math.sin(i * 7);
                trail.fillStyle(0xf5af21, fade).fillCircle(px, py, 5 * fade);
                trail.fillStyle(0xfff6aa, fade).fillCircle(px, py, 3.5 * fade);
            }
        },
        onComplete() {
            petal.destroy();
            trail.destroy();
        }
    });
}

export default class Garden {
    constructor(scene, offsetX, total, { seed = Math.floor(Math.random() * 4294967296), ending,
        paintScale = 1,
        reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches } = {}) {
        this.scene = scene;
        this.offsetX = offsetX;
        this.seed = seed;
        this.paintScale = paintScale;
        this.reducedMotion = reducedMotion;
        this.instant = false;
        this.place = placeFor(seed);
        this.plan = planGarden(total, seed, ending);
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        this.borders = [];
        this.bordersVisible = true;
        this.bank = [];
        this.revisits = new Map();
        this.time = 0;
        this.breeze = this.reducedMotion ? null : new Breeze(offsetX, seed);
        const sample = document.createElement('canvas');
        sample.width = 136;
        sample.height = 96;
        this.sample = sample.getContext('2d', { willReadFrequently: true });
        const cottage = scene.textures.get('garden-cottage').getSourceImage();
        const density = Math.max(1, paintScale);
        const background = painting(scene.textures, 'garden-landscape', GARDEN_WIDTH, GARDEN_HEIGHT, density);
        const lookout = this.plan.flat().find(p => p.kind === 'pots')?.lookout;
        paintLandscape(background.context, cottage, this.place, gardenRandom(seed ^ 0x6e7e52a1), lookout);
        background.refresh();
        this.textures.push(background.key);
        scene.add.image(offsetX, 0, background.key).setOrigin(0).setScale(1 / density).setDepth(-6);
        if (this.place.light === 'gold') {
            scene.add.rectangle(offsetX, 0, GARDEN_WIDTH, GARDEN_HEIGHT, 0xffc040, 0.05)
                .setOrigin(0).setDepth(-1.45);
        }
        this.air = ambientLife(this, lookout);
        // Flights must never advance the random stream used for future plants.
        this.wildlife = createWildlife(scene, offsetX, GARDEN_WIDTH, GARDEN_HEIGHT,
            gardenRandom(seed ^ 0x7f71b9cd), this.reducedMotion, this.breeze, this.place.light);
        this.birds = createBirds(scene, offsetX, gardenRandom(seed ^ 0x5b183ca3), this.reducedMotion);
    }

    grow(flower) {
        const bloom = copyBloom(this.scene.textures, flower.bloom);
        if (!this.reducedMotion) {
            const [first] = this.plan[this.answered];
            const { x, y } = first.kind === 'bough' ? { x: 86, y: 45 } : first;
            carryPetal(this.scene, flower, this.offsetX + x, Math.min(y, GARDEN_HEIGHT - 30));
        }
        this.growBorder(bloom);
        if (this.answered === this.plan.length) this.finish(bloom);
        return bloom;
    }

    // The tour can play just the borders and hold the clearing open until
    // the viewer selects the last piece. In the game these happen together.
    growBorder(bloom) {
        const patches = this.plan[this.answered++];
        const progress = this.answered / this.plan.length;
        const first = patches[0];
        this.lookAt = first.kind === 'bough' ? { x: 125, y: 88 }
            : { x: first.x, y: first.y - (first.height ?? 110) * 0.5 };
        this.revisits.get(this.answered)?.(progress);
        this.revisits.delete(this.answered);
        patches.forEach((patch, i) => {
            if (patch.bed === 'bank') return;
            // Lead with the patch the petal landed on. The rest of the bed
            // follows in a ripple, even if the next answer arrives quickly.
            this.plant(patch, bloom, progress, 820 + i * 360);
        });
    }

    finish(bloom, choice, variant) {
        // A tour may reveal a different ending on exactly the same garden.
        // The lawn and banks are planned after all the permanent borders.
        const last = this.plan.at(-1);
        const patches = choice && last[0].ending !== choice
            ? planGarden(this.plan.length, this.seed, choice).at(-1) : last;
        const { seed, accent, pool, ending } = patches[0];
        this.endingStart = this.textures.length;
        this.lawn = finishLawn(this.scene, this.offsetX, pool, seed, this.reducedMotion, ending,
            this.paintScale, this.place.light);
        if (pool) {
            patches.filter(p => p.bed === 'bank').forEach((patch, i) => this.plant(patch, bloom, 1, 980 + i * 195));
            this.ending = revealPond(this.scene, this.offsetX, this.reducedMotion, gardenRandom(seed), accent, pool,
                this.breeze, this.place.light, variant);
            this.breeze?.plane(this.ending.group, { bed: 'bank' });
        } else {
            this.ending = revealEnding(this, ending, seed, variant);
        }
    }

    clearEnding() {
        if (!this.ending) return;
        this.growing = this.growing.filter(job => !job.ending);
        this.wildlife.leaveEnding();
        this.scene.tweens.killTweensOf(this.lawn);
        this.lawn.destroy();
        this.lawn = null;
        this.ending.group.destroy();
        this.ending = null;
        for (const group of this.bank) group.destroy();
        this.bank.length = 0;
        this.breeze?.prune();
        for (const key of this.textures.splice(this.endingStart)) releasePainting(this.scene.textures, key);
    }

    setBordersVisible(visible) {
        this.bordersVisible = visible;
        for (const group of this.borders) group.setVisible(visible);
        this.wildlife.showVisitors();
        if (!visible) this.birds.update(0);
    }

    plant(patch, bloom, progress, delay) {
        const { scene, offsetX } = this;
        const { x, y, kind } = patch;
        const art = name => scene.textures.get(name.startsWith('bloom-') ? name : `garden-${name}`).getSourceImage();
        const { paint, flowers, stems, buds } = makePatch(patch, art, bloom, !this.reducedMotion);
        const feature = ['ornament', 'pots', 'bough'].includes(kind);
        // The far lip tucks behind the water, the near lip overlaps it.
        const depth = kind === 'visitor' ? -3.95 : kind === 'creeper' ? -4.82 : -5 + y / GARDEN_HEIGHT;
        const group = scene.add.container(offsetX + x, y).setDepth(feature ? -3.9 : depth);
        (patch.bed === 'bank' ? this.bank : this.borders).push(group);
        this.breeze?.plane(group, patch);
        if (!stems.length || kind === 'bough' || kind === 'climber') this.breeze?.hinge(group, patch);

        // Separate the tall stems from the shorter companions. Trusses hang
        // in front of their supporting branches and move with that parent.
        const base = { x: 0, y: 0, paint };
        const aboveLeaves = stems[0]?.length < 0 || kind === 'understory';
        const parts = aboveLeaves ? [base, ...stems] : [...stems, base];
        const stalks = [], layers = [];
        let prepared = false;
        const prepare = instant => {
            do {
                const part = parts[layers.length];
                const layer = this.layer(group, part, kind === 'bough');
                layers.push(layer);
                if (part !== base) {
                    stalks.push(layer.image);
                    this.breeze.hinge(layer.image, patch, part);
                }
                prepared = layers.length === parts.length;
            } while (instant && !prepared);
            return prepared;
        };
        const render = t => {
            for (const layer of layers) layer.render(t);
            if (t === 1 && patch.species === 'birdbath') this.birds.openBath(group);
            if (t === 1 && kind === 'pots') this.cat = cottageCat(this, group, patch);
            if (t === 1) this.wildlife.visit(flowers, progress, patch, group, stalks, null, this.instant);
        };
        const woody = ['tree', 'climber', 'bough', 'arch', 'creeper'].includes(kind);
        const duration = (woody || patch.web ? 3920 : 2420) + 6 * patch.height + 360 * patch.seed / 2 ** 32;
        let ready = this.animate(render, delay, duration, prepare);
        for (const bud of buds) {
            // Add only the new spray. Its sibling image shares the exact
            // pivot and angle of the parent, even when brushed by a finger.
            this.revisits.set(bud.answer, earned => {
                let layer;
                const attach = () => {
                    if (!prepared) return false;
                    const parent = stalks[bud.stem];
                    const part = { x: parent?.x ?? 0, y: parent?.y ?? 0, paint: bud.paint };
                    layer = this.layer(group, part, false);
                    if (parent) this.breeze.follow(parent, layer.image);
                    return true;
                };
                ready = this.animate(t => {
                    layer.render(t);
                    if (t === 1) this.wildlife.visit(bud.flowers, earned, patch, group, [], layer.image, this.instant);
                }, Math.max(450, ready + 150 - this.time), 2810, attach);
            });
        }
    }

    animate(render, delay, duration, prepare) {
        if (this.reducedMotion || this.instant) {
            prepare?.(true);
            render(1);
            // A restored stem is already mature. Its next bud needn't
            // wait for the original growing time all over again.
            return this.time;
        }
        this.growing.push({ render, prepare, elapsed: -delay, duration, untilPaint: 0, ending: !!this.lawn });
        return this.time + delay + duration;
    }

    // Each part stays on its own pivot. Only growth uploads pixels. After
    // that the renderer can move the cached paintings with ordinary transforms.
    layer(group, part, bough) {
        const { left, top, width, height } = measure(this.sample, part.paint, bough);
        const key = `garden-patch-${this.textures.length}`;
        const scale = this.paintScale;
        const texture = painting(this.scene.textures, key, width, height, scale);
        this.textures.push(key);
        const image = this.scene.add.image(part.x, part.y, key)
            .setDisplayOrigin((part.x - left) * scale, (part.y - top) * scale)
            .setScale(1 / scale);
        group.add(image);
        const ctx = texture.context;
        ctx.translate(-left, -top);
        const detail = this.scene.detail?.track(image, pen => {
            pen.translate(-left, -top);
            part.paint(pen, 1);
        });
        return {
            image,
            render(t) {
                ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
                ctx.clearRect(left, top, texture.width, texture.height);
                ctx.save();
                part.paint(ctx, t);
                ctx.restore();
                texture.refresh();
                detail?.(t === 1);
            }
        };
    }

    update(delta, growthDelta = delta) {
        this.time += growthDelta;
        this.breeze?.update(delta, this.scene.input);
        this.air?.update(delta);
        this.cat?.update(delta);
        const compact = this.paintScale < 1;
        advanceGrowth(this.growing, growthDelta, delta, 1000 / (compact ? 24 : 30), compact ? 6 : 9);
        this.ending?.update(delta);
        this.wildlife.update(delta);
        if (this.answered) this.birds.update(delta);
    }

    destroy() {
        this.breeze = null;
        this.air = null;
        this.cat = null;
        this.ending = null;
        this.wildlife.destroy();
        this.birds.destroy();
        this.growing.length = 0;
        this.borders.length = 0;
        this.bank.length = 0;
        this.revisits.clear();
        this.textures.forEach(key => releasePainting(this.scene.textures, key));
        this.sample.canvas.width = 1;
    }
}
