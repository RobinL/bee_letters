import { GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom, planGarden } from './planting.js';
import { copyBloom, makePatch } from './plants.js';
import { createWildlife } from './wildlife.js';
import { revealPond } from './pond.js';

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
        from: 0, to: 1, duration: 810, ease: 'Sine.easeInOut',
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
        this.random = gardenRandom(seed);
        this.plan = planGarden(total, this.random);
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        scene.add.image(offsetX, 0, 'garden-ground').setOrigin(0).setDepth(-6);
        // Flights must never advance the random stream used for future plants.
        this.wildlife = createWildlife(scene, offsetX, GARDEN_WIDTH, GARDEN_HEIGHT,
            gardenRandom(seed ^ 0x7f71b9cd), this.reducedMotion);
    }

    grow(flower) {
        const patches = this.plan[this.answered++];
        const progress = this.answered / this.plan.length;
        const paintBloom = copyBloom(this.scene.textures, flower.bloom);
        if (!this.reducedMotion) {
            const { x, y } = patches[0];
            carryPetal(this.scene, flower, this.offsetX + x, Math.min(y, GARDEN_HEIGHT - 30));
        }
        patches.forEach((patch, i) => {
            this.plant(patch, paintBloom, progress, 580 + i * 180);
        });
        if (progress === 1) revealPond(this.scene, this.offsetX, this.reducedMotion, this.random);
    }

    plant(patch, paintBloom, progress, delay) {
        const { scene, offsetX } = this;
        const { x, y, bed, kind } = patch;
        const art = name => scene.textures.get(`garden-${name}`).getSourceImage();
        const { paint, perch } = makePatch(patch, this.random, art, paintBloom);
        // Only upload this small rectangle while the plant is growing. Once it
        // matures Phaser draws it as a single, static, non-interactive image.
        const left = Math.max(0, Math.floor(x - 146));
        const right = Math.min(GARDEN_WIDTH, Math.ceil(x + 146));
        const top = Math.max(0, Math.floor(y - (bed === 'side' ? 186 : 250)));
        const bottom = Math.min(GARDEN_HEIGHT, Math.ceil(y + 24));
        const key = `garden-patch-${this.textures.length}`;
        const texture = scene.textures.createCanvas(key, right - left, bottom - top);
        this.textures.push(key);
        const feature = kind === 'hive' || kind === 'toadstool';
        scene.add.image(offsetX + left, top, key).setOrigin(0)
            .setDepth(feature ? -3.9 : -5 + y / GARDEN_HEIGHT);
        const ctx = texture.context;
        ctx.imageSmoothingQuality = 'high';
        const render = t => {
            ctx.clearRect(0, 0, texture.width, texture.height);
            ctx.save();
            ctx.translate(x - left, y - top);
            paint(ctx, t);
            ctx.restore();
            texture.refresh();
            if (t === 1) this.wildlife.visit(perch.x, perch.y, progress);
        };
        if (this.reducedMotion) {
            render(1);
        } else {
            const duration = kind === 'tree' || kind === 'climber' ? 1860 : 1280;
            this.growing.push({ render, elapsed: -delay, duration, nextFrame: 0 });
        }
    }

    update(delta) {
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
    }

    destroy() {
        this.wildlife.destroy();
        this.growing.length = 0;
        this.textures.forEach(key => this.scene.textures.remove(key));
    }
}
