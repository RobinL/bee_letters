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
        const turns = 4.35 + rand() * 0.24;
        ctx.strokeStyle = ink[1];
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -29);
        ctx.stroke();
        // Draw each turn from the back to the front. The outer halves of
        // the radioles face up and carry a narrow band of lighter pigment.
        for (let i = 0; i < turns; i++) {
            const hairs = 74 - i * 10;
            const bands = Array.from({ length: 6 }, () => new Path2D());
            for (let j = 0; j < hairs; j++) {
                const turn = (i + j / hairs) / turns;
                if (turn > 1) break;
                const a = 2 * Math.PI * j / hairs;
                const x = Math.cos(a), z = Math.sin(a);
                const length = (1 - turn) * 10.4 + 2 + rand() * 1.42;
                const y = -turn * 32;
                for (let k = 0; k < 3; k++) {
                    const r = [0.9, 0.55, 1][k];
                    const from = [0.11, 0.32, 0.9][k];
                    const bright = rand() < (i % 2 ? 0.92 : 0.46);
                    const path = bands[k * 2 + Number(bright)];
                    path.moveTo(x * length * from, y + z * length * 0.3 * from - from * from * 6);
                    path.quadraticCurveTo(x * length * r * 0.96, y + z * length * 0.3 * r - r * 3,
                        x * length * r, y + z * length * 0.3 * r - r * r * 6);
                }
            }
            for (const [j, band] of bands.entries()) {
                const k = Math.floor(j / 2);
                ctx.lineWidth = 1.19 - 0.3 * k;
                ctx.strokeStyle = ink[k + j % 2];
                ctx.stroke(band);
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
        const scale = Math.max(2, reef.paintScale);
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
