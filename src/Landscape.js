import { Breeze } from './garden/breeze.js';

// Measure each painted silhouette once at quarter scale. A flower stem and
// a whole tree can share the same patch, but need very different sizes of
// texture. Leave a small gutter for unfolding leaves and filtered edges.
function measure(ctx, part, bough) {
    const { paint } = part;
    const { width, height } = ctx.canvas;
    // A pendant can be attached anywhere along a wide branch. Centre
    // the sample on its pivot and leave most of the room below it.
    const hanging = part.length < 0;
    const x = bough ? 12 : width / 2 - (hanging ? Math.round(part.x / 4) : 0);
    const y = hanging ? 16 - Math.round(part.y / 4) : bough ? 12 : height - 14;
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
export function carryPetal(scene, flower, x, y, duration = 810) {
    const petal = scene.add.image(0, 0, flower.bloom.upcoming[0].texture).setScale(0).setDepth(2);
    const trail = scene.add.graphics().setDepth(1);
    const start = flower.x + flower.radius * 0.8;
    const size = 36 / petal.height;
    const lift = Math.min(flower.y, 160);
    const atX = t => start + (x - start) * t;
    const atY = t => flower.y + (y - flower.y) * t - Math.sin(Math.PI * t) * lift;
    scene.tweens.addCounter({
        from: 0, to: 1, duration, ease: 'Sine.easeInOut',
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

// Shared painting and motion for one round. All scenery uses local coordinates
// to the right of the letter column. Phaser owns the display objects on shutdown.
export default class Landscape {
    constructor(scene, offsetX, chooseSeed) {
        this.scene = scene;
        this.offsetX = offsetX;
        this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.seed = Math.floor(Math.random() * 4294967296);
        if (chooseSeed) this.seed = chooseSeed(this.seed);
        this.answered = 0;
        this.textures = [];
        this.growing = [];
        this.breeze = this.reducedMotion ? null : new Breeze(offsetX, this.seed);
        const sample = document.createElement('canvas');
        sample.width = 136;
        sample.height = 96;
        this.sample = sample.getContext('2d', { willReadFrequently: true });
    }

    // Each part stays on its own pivot. Only growth uploads pixels. After
    // that the renderer can move the cached paintings with ordinary transforms.
    layer(group, part, bough = false) {
        const { left, top, width, height } = part.bounds ?? measure(this.sample, part, bough);
        const key = `landscape-patch-${this.textures.length}`;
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
    }

    destroy() {
        this.breeze = null;
        this.growing.length = 0;
        this.textures.forEach(key => this.scene.textures.remove(key));
    }
}
