import { randomStream } from './random.js';
import { WIDTH } from './layout.js';

// A tap releases a small, short-lived patch of plankton. Each copepod
// keeps its own phase and position relative to the same wandering centre
// that the shoal can see. Bites remove the nearest real speck.
export function bloom(x, y, seed) {
    const random = randomStream(seed);
    const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
    x = clamp(x, 70, WIDTH - 70);
    y = clamp(y, 92, 520);
    const direction = x > WIDTH / 2 ? -1 : 1;
    const dots = Array.from({ length: 26 }, (_, i) => {
        const angle = i * 2.4 + random() * 0.42;
        const r = Math.sqrt(i / 26) * 49;
        return { dx: r * Math.cos(angle), dy: r * Math.sin(angle) * 0.72,
            phase: random() * 6.28, size: 0.5 + 0.6 * random(), eaten: false };
    });
    const cloud = {
        x, y, life: 1, age: 0, dots,
        step(dt) {
            this.age += dt;
            this.life = Math.max(0, 1 - this.age / 6300);
            const t = this.age / 1000;
            const spread = 0.28 + 0.72 * (1 - Math.exp(-6 * t)) + 0.06 * t;
            this.x = x + direction * (6 * t + 7 * Math.sin(t));
            this.y = Math.min(520, y + t * 4.8);
            for (const dot of dots) {
                dot.x = this.x + dot.dx * spread + 6 * Math.sin(t * 2.3 + dot.phase);
                dot.y = this.y + dot.dy * spread + 4 * Math.cos(t * 3.8 + dot.phase);
            }
        },
        bite(px, py) {
            let best = 56 ** 2, target;
            for (const dot of dots) {
                if (dot.eaten) continue;
                const d = (px - dot.x) ** 2 + (py - dot.y) ** 2;
                if (d < best) { best = d; target = dot; }
            }
            if (target) target.eaten = true;
        }
    };
    cloud.step(0);
    return cloud;
}

export function plankton(reef) {
    const key = 'reef-plankton';
    let cloud, count = 0;
    const dots = [];

    function prepare() {
        reef.canvas(key, 40, 40, ctx => {
            ctx.translate(20, 20);
            ctx.strokeStyle = '#91713e';
            ctx.lineWidth = 1.6;
            ctx.stroke(new Path2D('M0 0 Q-5 -16 -15 -15 M0 0 Q5 -16 15 -15 M0 3 L-4 16 M0 3 L4 16'));
            ctx.beginPath();
            ctx.ellipse(0, -2, 7, 11, 0, 0, 2 * Math.PI);
            ctx.fillStyle = '#ffc458';
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffffd6';
            ctx.beginPath();
            ctx.arc(-2, -5, 3.8, 0, Math.PI * 2);
            ctx.fill();
        });
        for (let i = 0; i < cloud.dots.length; i++) {
            dots.push(reef.scene.add.image(0, 0, key).setDepth(-3.94));
        }
    }
    function paint() {
        const alpha = Math.min(1, 4 * cloud.life);
        dots.forEach((image, i) => {
            const dot = cloud.dots[i];
            image.setVisible(!dot.eaten);
            if (dot.eaten) return;
            image.setPosition(reef.offsetX + dot.x, dot.y).setScale(dot.size * 0.43)
                .setRotation(dot.phase + cloud.age * 0.001).setAlpha(alpha);
        });
    }
    function clear() {
        if (!cloud) return;
        for (const image of dots) image.setVisible(false);
        reef.wildlife.feed(null);
        cloud = null;
    }
    return {
        clear,
        scatter(x, y) {
            cloud = bloom(x, y, reef.seed + count++);
            if (!dots.length) prepare();
            if (reef.reducedMotion) cloud.step(460);
            paint();
            reef.wildlife.feed(cloud);
        },
        update(delta) {
            if (!cloud) return;
            cloud.step(Math.min(125, delta));
            if (cloud.life) paint();
            else clear();
        }
    };
}
