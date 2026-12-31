import { gardenRandom } from '../garden/planting.js';

// The trail follows the near face of a limb, below the bird's feet. Use
// distance along the branch for the gait and its local slope for footing.
function trailAt(patch, surface, u) {
    const { width, side } = patch;
    const x = side * width * u;
    const dx = x - side * width * 0.68;
    const slope = (surface(dx + 3) - surface(dx - 3)) / 6;
    return { x, y: surface(dx) + 18 - 10 * u, angle: Math.atan(slope) };
}

// Three frames share the same body. The front and hind leg on one side
// step in time with the middle leg on the opposite side.
function workers(scene, group) {
    const key = 'jungle-leafcutters';
    const atlas = scene.textures.createCanvas(key, 72 * 6, 100);
    const ctx = atlas.context;
    ctx.lineCap = 'round';
    for (let frame = 0; frame < 6; frame++) {
        const x = frame * 72;
        atlas.add(frame, 0, x, 0, 72, 100);
        ctx.setTransform(2, 0, 0, 2, x + 36, 82);
        const step = frame % 3 - 1;
        ctx.strokeStyle = '#38251c';
        ctx.lineWidth = 1.1;
        for (const sign of [-1, 1]) {
            for (let i = -1; i <= 1; i++) {
                const foot = (i ? step : -step) * sign;
                ctx.beginPath();
                ctx.moveTo(i * 1.6, -0.6);
                ctx.lineTo(i * 4.1 + foot, -2 + sign);
                ctx.lineTo(i * 6 + foot * 1.7, 3 + sign * 1.1);
                ctx.stroke();
            }
            ctx.beginPath();
            ctx.moveTo(-5, -2);
            ctx.quadraticCurveTo(-8, -6, -9 + sign * 2, -5 + sign * 2);
            ctx.stroke();
        }
        for (const [cx, r] of [[5, 3], [0, 2], [-4.6, 2.7]]) {
            ctx.beginPath();
            ctx.ellipse(cx, -1, r, r * 0.77, 0.1, 0, Math.PI * 2);
            ctx.fillStyle = '#a44220';
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#efae5a';
            ctx.fillRect(cx - 1, -2.35, 1.7, 0.85);
        }
        // A strip of leaf with a scalloped cut edge, balanced in the jaws.
        ctx.translate(-6, -2);
        ctx.rotate((frame < 3 ? 0.82 : 0.35) + step * 0.055);
        ctx.strokeStyle = '#294719';
        ctx.fillStyle = frame < 3 ? '#91c938' : '#c0ce3d';
        const leaf = new Path2D('M0 0Q-11 -12 -5 -23Q-4 -20 0 -22Q0 -19 4 -20Q6 -17 8 -17Q7 -6 0 0Z');
        ctx.fill(leaf);
        ctx.stroke(leaf);
        ctx.strokeStyle = '#fcf594';
        ctx.lineWidth = 0.83;
        ctx.stroke(new Path2D('M0 -1L-1 -20M0 -8L5 -13M0 -12L-4 -16'));
    }
    atlas.refresh();
    group.once('destroy', () => scene.textures.remove(key));
    return key;
}

export function addLeafcutters(scene, group, patch, surface, still) {
    const key = workers(scene, group);
    const random = gardenRandom(patch.seed ^ 0xa530f36);
    const team = Array.from({ length: 4 }, (_, i) => {
        const image = scene.add.image(0, 0, key, 0).setOrigin(0.5, 0.82).setVisible(false);
        const size = 0.39 + random() * 0.13;
        image.setScale(patch.side * size, size);
        group.add(image);
        return { image, form: random() < 0.5 ? 0 : 3, delay: i * 0.11 + random() * 0.02 };
    });
    const duration = patch.width / 37;
    const cycle = duration * 1.3 + 12 + 6 * random();
    return seconds => {
        const t = still ? 0.49 : (seconds - 1.75) % cycle / duration;
        for (const { image, form, delay } of team) {
            const u = 0.96 - t + delay;
            image.setVisible(u > 0.07 && u < 0.96);
            if (!image.visible) continue;
            const stride = Math.sin(u * patch.width * 0.72);
            const pos = trailAt(patch, surface, u);
            image.setPosition(pos.x, pos.y + Math.abs(stride) * 0.7).setRotation(pos.angle)
                .setAlpha(Math.min(1, (0.96 - u) * 19, (u - 0.07) * 12))
                .setFrame(form + 1 + Math.round(stride));
        }
    };
}
