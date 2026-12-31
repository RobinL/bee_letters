import { GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom, planGarden } from './planting.js';
import { copyBloom, makePatch } from './plants.js';
import { createWildlife } from './wildlife.js';
import { revealPond } from './pond.js';
import { finishLawn } from './lawn.js';
import { Breeze } from './breeze.js';
import { createBirds } from './birds.js';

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
    constructor(scene, offsetX, total) {
        this.scene = scene;
        this.offsetX = offsetX;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const seed = Math.floor(Math.random() * 4294967296);
        this.plan = planGarden(total, gardenRandom(seed));
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        this.revisits = new Map();
        this.time = 0;
        this.breeze = this.reducedMotion ? null : new Breeze(offsetX, seed);
        const sample = document.createElement('canvas');
        sample.width = 136;
        sample.height = 96;
        this.sample = sample.getContext('2d', { willReadFrequently: true });
        scene.add.image(offsetX, 0, 'garden-cottage').setOrigin(0).setDepth(-6);
        // Flights must never advance the random stream used for future plants.
        this.wildlife = createWildlife(scene, offsetX, GARDEN_WIDTH, GARDEN_HEIGHT,
            gardenRandom(seed ^ 0x7f71b9cd), this.reducedMotion, this.breeze);
        this.birds = createBirds(scene, offsetX, gardenRandom(seed ^ 0x5b183ca3), this.reducedMotion);
    }

    grow(flower) {
        const patches = this.plan[this.answered++];
        const progress = this.answered / this.plan.length;
        const bloom = copyBloom(this.scene.textures, flower.bloom);
        this.revisits.get(this.answered)?.(progress);
        this.revisits.delete(this.answered);
        if (!this.reducedMotion) {
            const { x, y } = patches[0].kind === 'bough' ? { x: 86, y: 45 } : patches[0];
            carryPetal(this.scene, flower, this.offsetX + x, Math.min(y, GARDEN_HEIGHT - 30));
        }
        patches.forEach((patch, i) => {
            // Lead with the patch the petal landed on. The rest of the bed
            // follows in a ripple, even if the next answer arrives quickly.
            const lag = patch.bed === 'bank' ? 195 : 360;
            this.plant(patch, bloom, progress, 820 + i * lag);
        });
        if (progress === 1) {
            const { seed, accent, pool } = patches[0];
            finishLawn(this.scene, this.offsetX, pool, seed, this.reducedMotion);
            const pond = revealPond(this.scene, this.offsetX, this.reducedMotion, gardenRandom(seed), accent, pool, this.breeze);
            this.breeze?.plane(pond, { bed: 'bank' });
        }
    }

    plant(patch, bloom, progress, delay) {
        const { scene, offsetX } = this;
        const { x, y, kind } = patch;
        const art = name => scene.textures.get(name.startsWith('bloom-') ? name : `garden-${name}`).getSourceImage();
        const { paint, flowers, stems, buds } = makePatch(patch, art, bloom, !this.reducedMotion);
        const feature = ['hive', 'toadstool', 'pots', 'bough'].includes(kind);
        // The far lip tucks behind the water, the near lip overlaps it.
        const depth = kind === 'visitor' ? -3.95 : kind === 'creeper' ? -4.82 : -5 + y / GARDEN_HEIGHT;
        const group = scene.add.container(offsetX + x, y).setDepth(feature ? -3.9 : depth);
        this.breeze?.plane(group, patch);
        if (!stems.length || kind === 'bough' || kind === 'climber') this.breeze?.hinge(group, patch);

        // Separate the tall stems from the shorter companions. Trusses hang
        // in front of their supporting branches and move with that parent.
        const base = { x: 0, y: 0, paint };
        const aboveLeaves = stems[0]?.length < 0 || kind === 'understory';
        const parts = aboveLeaves ? [base, ...stems] : [...stems, base];
        const stalks = [];
        const layers = parts.map(part => {
            const layer = this.layer(group, part, kind === 'bough');
            if (part !== base) {
                stalks.push(layer.image);
                this.breeze.hinge(layer.image, patch, part);
            }
            return layer;
        });
        const render = t => {
            for (const layer of layers) layer.render(t);
            if (t === 1) this.wildlife.visit(flowers, progress, patch, group, stalks);
        };
        const woody = ['tree', 'climber', 'bough', 'arch', 'creeper'].includes(kind);
        const duration = (woody || patch.web ? 3920 : 2420) + 6 * patch.height + 360 * patch.seed / 2 ** 32;
        let ready = this.animate(render, delay, duration);
        for (const bud of buds) {
            // Add only the new spray. Its sibling image shares the exact
            // pivot and angle of the parent, even when brushed by a finger.
            this.revisits.set(bud.answer, earned => {
                const parent = stalks[bud.stem];
                const part = { x: parent?.x ?? 0, y: parent?.y ?? 0, paint: bud.paint };
                const layer = this.layer(group, part, false);
                if (parent) this.breeze.follow(parent, layer.image);
                ready = this.animate(t => {
                    layer.render(t);
                    if (t === 1) this.wildlife.visit(bud.flowers, earned, patch, group, [], layer.image);
                }, Math.max(450, ready + 150 - this.time), 2810);
            });
        }
    }

    animate(render, delay, duration) {
        if (this.reducedMotion) render(1);
        else this.growing.push({ render, elapsed: -delay, duration, nextFrame: 0 });
        return this.time + delay + duration;
    }

    // Each part stays on its own pivot. Only growth uploads pixels. After
    // that the renderer can move the cached paintings with ordinary transforms.
    layer(group, part, bough) {
        const { left, top, width, height } = measure(this.sample, part.paint, bough);
        const key = `garden-patch-${this.textures.length}`;
        const texture = this.scene.textures.createCanvas(key, width, height);
        this.textures.push(key);
        const image = this.scene.add.image(part.x, part.y, key)
            .setDisplayOrigin(part.x - left, part.y - top);
        group.add(image);
        const ctx = texture.context;
        ctx.translate(-left, -top);
        return {
            image,
            render(t) {
                ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
                ctx.clearRect(left, top, texture.width, texture.height);
                ctx.save();
                part.paint(ctx, t);
                ctx.restore();
                texture.refresh();
            }
        };
    }

    update(delta) {
        this.time += delta;
        this.breeze?.update(delta, this.scene.input);
        for (let i = this.growing.length - 1; i >= 0; i--) {
            const patch = this.growing[i];
            patch.elapsed += delta;
            if (patch.elapsed < patch.nextFrame) continue;
            const t = Math.min(1, patch.elapsed / patch.duration);
            patch.render(t);
            patch.nextFrame = patch.elapsed + 1000 / 30;
            if (t === 1) this.growing.splice(i, 1);
        }
        this.wildlife.update(delta);
        if (this.answered) this.birds.update(delta);
    }

    destroy() {
        this.breeze = null;
        this.wildlife.destroy();
        this.birds.destroy();
        this.growing.length = 0;
        this.revisits.clear();
        this.textures.forEach(key => this.scene.textures.remove(key));
    }
}
