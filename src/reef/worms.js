import { randomStream } from './random.js';
import { cleaner } from './shrimp.js';

// A Christmas tree worm filters the water with two spirals of feathered
// radioles. It can vanish into its tube much faster than it opens up.
const plumes = [
    ['#134267', '#2376a7', '#79cbe5', '#efffff'],
    ['#823325', '#d34d26', '#ff9850', '#ffedb8'],
    ['#7d4939', '#dc8741', '#ffcc4e', '#fff8cb'],
    ['#553262', '#904675', '#ee96a1', '#ffead9']
];
const colours = ['#d4a28b', '#fff8cd', '#694835'];

export function drawPlumes(ctx, seed, colour) {
    const rand = randomStream(seed);
    const ink = plumes[colour];
    ctx.lineCap = 'round';
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(side * 4, -1);
        ctx.rotate(side * (0.27 + rand() * 0.076));
        ctx.scale(side, 0.91 + 0.09 * rand());
        const turns = 4.28 + rand() * 0.31;
        ctx.strokeStyle = ink[1];
        ctx.lineWidth = 3.7;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -29);
        ctx.stroke();
        // The back half of each turn shows through the fringes of the
        // front. Short, pale side branches catch the light at the tips.
        for (let i = 0; i < turns; i++) {
            const hairs = 68 - i * 10;
            for (const back of [1, 0]) {
                const strokes = Array.from({ length: 7 }, () => new Path2D());
                for (let j = back * hairs / 2; j < (1 + back) * hairs / 2; j++) {
                    const turn = (i + j / hairs) / turns;
                    if (turn > 1) break;
                    const a = 2 * Math.PI * j / hairs;
                    const x = Math.cos(a), z = Math.sin(a);
                    const length = (1 - turn) * 10.3 + 1.79 + rand() * 1.98;
                    const y = -turn * 32;
                    const bend = rand() * 1.6 - 0.8;
                    const rise = 5.5 + 1.4 * rand();
                    const strand = (path, start, end, offset = 0) => {
                        const mid = (start + end) / 2;
                        const dx = x * length, dy = z * length * 0.31;
                        path.moveTo(dx * start, y + dy * start - rise * start * start);
                        path.quadraticCurveTo(dx * mid + bend, y + dy * mid - rise * start * end,
                            dx * end + offset, y + dy * end - rise * end * end);
                    };
                    strand(strokes[rand() < 0.48 ? 0 : 1], 0.04, 0.95);
                    strand(strokes[rand() < (i % 2 ? 0.21 : 0.76) ? 2 : 3], 0.19, 0.78);
                    strand(strokes[rand() < (i % 2 ? 0.28 : 0.57) ? 4 : 5], 0.7 + 0.25 * rand(), 1);
                    if (rand() < (i % 2 ? 0.58 : 0.3)) strand(strokes[6], 0.62, 1.08, rand() - 0.5);
                }
                ctx.globalAlpha = back ? 0.74 : 0.94;
                for (const [j, stroke] of strokes.entries()) {
                    ctx.lineWidth = [1.19, 1.06, 0.72, 0.68, 0.55, 0.48, 0.27][j];
                    ctx.strokeStyle = ink[Math.floor(j / 2) + j % 2];
                    ctx.stroke(stroke);
                }
                ctx.globalAlpha = 1;
            }
        }
        ctx.restore();
    }
}

function opening(worm, delta, pointer) {
    if (pointer && (pointer.x - worm.x) ** 2 + (pointer.y - worm.y) ** 2 < 48 ** 2) {
        worm.wait = worm.pause;
    }
    if (worm.wait > 0) {
        worm.open = Math.max(0, worm.open - delta / 110);
        worm.wait -= delta;
    } else {
        worm.open = Math.min(1, worm.open + delta / 1020);
    }
    return worm.open * worm.open * (3 - 2 * worm.open);
}

export function createInvertebrates(reef) {
    const residents = [];
    let shrimp;
    function settle(patch) {
        if (patch.worm == null) return;
        const { scene, reducedMotion, offsetX } = reef;
        const { x, width, height, seed } = patch;
        const y = patch.y - 0.6 * height;
        const key = 'reef-plumes-' + seed;
        const scale = Math.max(3, reef.paintScale);
        reef.canvas(key, 64, 44, ctx => {
            ctx.translate(32, 43);
            drawPlumes(ctx, seed, patch.worm);
        }, scale);
        const image = scene.add.image(offsetX + x, y, key).setOrigin(0.5, 43 / 44).setDepth(-4.6);
        const size = Math.min(1.06, width / 92) / scale;
        image.setScale(reducedMotion ? size : 0);
        residents.push({
            species: 'worm', x, y: y - 15, open: reducedMotion ? 1 : 0, visible: reducedMotion,
            pause: 790 + seed % 360, wait: 0,
            portrait(ctx) {
                ctx.save();
                ctx.translate(180, 183);
                ctx.scale(4.35, 4.35);
                tube(ctx, 0);
                drawPlumes(ctx, seed, patch.worm);
                ctx.restore();
            },
            update(delta, pointer) {
                const old = this.open;
                const p = opening(this, delta, pointer);
                this.visible = this.open > 0.8;
                if (this.open !== old) image.setScale(size * Math.sqrt(p), size * p);
            }
        });
        // The same mound hosts the cleaner even after a fast replay.
        if (patch.cleaner) {
            shrimp = cleaner(reef, patch);
            residents.push(shrimp);
        }
    }
    function update(delta, pointer) {
        if (reef.reducedMotion) return;
        // Let a mouse user aim at the animal before it retreats. The
        // field guide records the target at the start of a press.
        const mouse = reef.scene.input?.activePointer;
        if (mouse && !mouse.wasTouch && !mouse.isDown) pointer = null;
        for (const animal of residents) animal.update(delta, pointer);
    }
    return { settle, update, residents, get shrimp() { return shrimp; } };
}

// The tube stays on the host coral even when the plumes are tucked away.
export function tube(ctx, height) {
    for (const [i, r] of [6.4, 5.3, 4.4].entries()) {
        ctx.fillStyle = colours[i];
        ctx.beginPath();
        ctx.ellipse(0, -height * 0.6 + (1 - i) * 0.84, r, r * 0.56, 0, 0, Math.PI * 2);
        ctx.fill();
    }
}
