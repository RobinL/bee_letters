import { rosette } from './rosettes.js';
import { painting, releasePainting } from './painting.js';
import { gardenRandom } from './planting.js';

// A small chain of the flowers the child grew, in answer order. Append
// just one head and its pair of leaves each time. In landscape, keep only
// the recipes until the phone is turned upright.
export function garland(scene, total, seed, scale) {
    const blooms = [];
    const width = 1240;
    const step = (width - 40) / total;
    const y = x => 54 + Math.sin(x * Math.PI * 6 / width) * 16;
    const random = gardenRandom(seed ^ 0x27a084ec);
    const range = (a, b) => a + (b - a) * random();
    let texture, image, drawn = 0;

    function create() {
        texture = painting(scene.textures, 'match-garland', width, 112, scale);
        image = scene.add.image(0, 0, texture.key).setScale(1 / scale).setDepth(-0.45);
        image.once('destroy', () => releasePainting(scene.textures, texture.key));
        const ctx = texture.context;
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = '#a78e5288';
        ctx.beginPath();
        for (let x = 24; x < width - 22; x += 4) ctx.lineTo(x, y(x));
        ctx.stroke();
        for (let i = 0; i < total; i++) {
            const x = 20 + (i + 0.5) * step;
            ctx.fillStyle = '#faebbd';
            ctx.beginPath();
            ctx.arc(x, y(x), 7, 0, 2 * Math.PI);
            ctx.fill();
            ctx.stroke();
        }
        texture.refresh();
    }

    function paint(forPrint = false) {
        if ((!forPrint && !image?.visible) || drawn === blooms.length) return;
        const ctx = texture.context;
        const leaf = scene.map === 'reef' ? null : scene.textures.get('garden-leaf-rose').getSourceImage();
        while (drawn < blooms.length) {
            const x = 20 + (drawn + 0.5) * step;
            const bloom = blooms[drawn++];
            const size = Math.min(step * 0.98, 63) * range(0.82, 1.03);
            ctx.save();
            ctx.translate(x, y(x));
            if (bloom.shell) {
                ctx.rotate(range(-0.25, 0.25));
                ctx.drawImage(bloom.shell, -size / 2, -size / 2, size, size);
                ctx.restore();
                continue;
            }
            ctx.scale(1, drawn % 2 ? -1 : 1);
            for (const side of [-1, 1]) {
                ctx.save();
                ctx.rotate(side * 0.86);
                ctx.drawImage(leaf, -10, -38, 21, 36);
                ctx.restore();
            }
            ctx.restore();
            rosette('echo', { x, y: y(x), at: 0 }, size, 0, null, bloom, range)(ctx, 1);
        }
        texture.refresh();
    }
    return {
        place(x, y, visible) {
            if (!image && visible) create();
            image?.setVisible(visible).setPosition(x, y);
            paint();
        },
        append(bloom) {
            blooms.push(bloom);
            paint();
        },
        print(ctx, x, y) {
            if (!image) {
                create();
                image.setVisible(false);
            }
            paint(true);
            ctx.drawImage(texture.context.canvas, x, y, width, 112);
        }
    };
}
