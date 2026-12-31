import { gardenRandom } from '../garden/planting.js';
import { makeBrush } from '../garden/botany.js';
import { pinnae } from './flowers.js';
import { cap } from './forest.js';

// Leave a few trunks bare. A separate random stream lets the moss grow
// without moving a single log or changing the rhythm of the current.
export function plantLogs(logs, seed) {
    const random = gardenRandom(Math.imul(seed, 0x64345df7) ^ 0xf19945d);
    const sites = logs.map((_, i) => i);
    for (let i = sites.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [sites[i], sites[j]] = [sites[j], sites[i]];
    }
    const kinds = random() < 0.63 ? ['shelf', 'fern', 'buds'] :
        random() < 0.5 ? ['fern', 'buds'] : ['shelf', 'fern'];
    for (const kind of kinds) {
        // The second painting already has a red flower at the right end.
        // The third has mushrooms, so it only grows a stem above them.
        const shelf = kind === 'shelf';
        const at = sites.findIndex(i => !shelf || logs[i].texture !== 'jungle-log-2');
        const [index] = sites.splice(at, 1);
        const log = logs[index];
        const right = log.texture === 'jungle-log-2' || (shelf && log.texture === 'jungle-log-0');
        const side = right !== log.flip ? 1 : -1;
        log.shoot = {
            kind, side, texture: 'log-garden-' + index,
            x: side * log.width * (0.42 + random() * 0.018), y: shelf ? 5 : -0.9,
            phase: random() * 2 * Math.PI, seed: Math.floor(random() * 4294967296),
            tuft: !shelf && log.texture === 'jungle-log-1'
        };
    }
}

// A light breeze and a much faster flick when the trunk is disturbed.
// The base turns with the bark. Only the fine tips have much give.
export function shootAt(shoot, time, angle, splash) {
    const { x, y, phase, kind, side } = shoot;
    const breeze = 0.062 * Math.sin(phase + time * 1.83) + 0.036 * Math.cos(time * 2.7);
    const flick = side * 0.31 * Math.sin(splash * 17) * (1 - splash) ** 2;
    return {
        x: x * Math.cos(angle) - y * Math.sin(angle),
        y: y * Math.cos(angle) + x * Math.sin(angle),
        rotation: angle + (kind === 'shelf' ? flick * 0.17 : breeze + flick)
    };
}

function fern(brush) {
    const { range, shoot, custom } = brush;
    const height = range(18, 27);
    const x = range(1, 9);
    const radius = range(3.7, 4.85);
    const root = { x: 0, y: 1 };
    pinnae(brush, root, { x: 5, y: range(-10, -17) },
        { x: range(13, 18), y: range(-6, -12) }, 5.6, 5, 0.32);
    const curl = shoot(root, { x: -3, y: -height }, { x, y: -height }, 2.3, 0.3);
    for (let i = 0; i < 3; i++) {
        brush.stamp('banana', curl(i * 0.18 + 0.24), range(4, 7),
            { angle: i % 2 ? 0.94 : -0.76, width: 3.5 });
    }
    custom(ctx => {
        ctx.beginPath();
        for (let i = 0; i <= 36; i++) {
            const a = i * Math.PI / 12 - Math.PI / 2;
            const r = radius * (1 - i / 44);
            ctx.lineTo(x + Math.cos(a) * r, radius - height + Math.sin(a) * r);
        }
        ctx.strokeStyle = '#47621d';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        ctx.strokeStyle = '#bacc42';
        ctx.lineWidth = 1.12;
        ctx.stroke();
    });
}

function buds(brush) {
    const { range, pick, shoot, custom, stamp } = brush;
    const height = range(18, 27);
    const red = pick(['#df3724', '#e44b69', '#f88a27']);
    const cane = shoot({ x: 0, y: 1 }, { x: -3, y: -height + 2 },
        { x: range(5, 9), y: -height }, 2, 0.3);
    for (const side of [-1, 1]) {
        stamp('banana', cane(side < 0 ? 0.21 : 0.27), range(7, 11),
            { angle: side * 0.93, width: range(4, 6) });
        const start = cane(side < 0 ? range(0.57, 0.67) : 1);
        const end = shoot(start, { x: start.x + 7, y: start.y - 3 },
            { x: start.x + (side < 0 ? 6 : 9), y: start.y + range(1, 4) }, 1.38, 0.24)(1);
        const size = side < 0 ? 0.76 : range(0.94, 1.13);
        const tilt = range(-0.39, 0.08);
        custom(ctx => {
            ctx.save();
            ctx.translate(end.x, end.y);
            ctx.rotate(tilt);
            ctx.scale(size, size);
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(-3, 0, -1.3, 4, -3.5, 6);
            ctx.quadraticCurveTo(0, 8, 3.5, 6);
            ctx.bezierCurveTo(1.3, 4, 3, 0, 0, 0);
            const light = ctx.createLinearGradient(-3, 0, 3, 0);
            light.addColorStop(0, '#963823');
            light.addColorStop(0.36, '#ffc16a');
            light.addColorStop(0.65, red);
            light.addColorStop(1, '#9d262f');
            ctx.fillStyle = light;
            ctx.strokeStyle = '#8b391c';
            ctx.lineWidth = 0.7;
            ctx.fill();
            ctx.stroke();
            ctx.fillStyle = '#ffec85';
            ctx.beginPath();
            ctx.ellipse(0, 6.3, 2.5, 0.93, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });
    }
}

function shelf(brush) {
    const hue = brush.pick(['porcelain', 'honey', 'vermilion']);
    const grow = (x, y, r) => cap(brush, { x, y, r, hue, at: 0, root: y + 6, conk: true });
    // A small cousin of the canopy bracket, painted at half size so
    // its pale ridges stay fine against the darker growth rings.
    brush.custom(ctx => ctx.scale(0.5, 0.5));
    grow(0, 9, brush.range(11, 15));
    grow(13, -3, brush.range(16, 21));
    if (brush.random() < 0.54) grow(-1, -9, 10.5);
}

// Paint a miniature with the same leaves and conks as the banks. It moves
// as a single sprite with its pivot at the point where the stem takes root.
export function mountShoot(scene, owner, shoot) {
    const textures = scene.textures;
    const art = name => textures.get('jungle-' + name).getSourceImage();
    const brush = makeBrush(gardenRandom(shoot.seed), art, 0);
    if (shoot.kind === 'fern') fern(brush);
    else if (shoot.kind === 'buds') buds(brush);
    else shelf(brush);
    if (shoot.tuft) {
        for (const side of [-1, 1]) {
            brush.stamp('banana', { x: 0, y: 1 }, 7,
                { width: 4, angle: side * brush.range(0.95, 1.42) });
        }
    }
    const painting = textures.createCanvas(shoot.texture, 104, 100);
    const ctx = painting.context;
    ctx.setTransform(2, 0, 0, 2, 52, 68);
    ctx.imageSmoothingQuality = 'high';
    brush.paint(ctx, 1);
    painting.refresh();
    owner.once('destroy', () => textures.remove(shoot.texture));
    return scene.add.image(0, 0, shoot.texture).setScale(0.5).setOrigin(0.5, 0.68).setFlipX(shoot.side < 0);
}
