import { centreTexture, petalSize } from '../flowerBloom.js';
import { makeBrush, flowerGroup } from './botany.js';
import { growArch, growBough, growClimber } from './climber.js';
import { growCreeper } from './creepers.js';
import { grove, meadow } from './meadow.js';
import { gardenRandom } from './planting.js';
import { makeTree } from './trees.js';
import { addOrnament } from './scenery/ornaments.js';
import { makeWeb } from './web.js';
import { dandelion, fern } from './groundCover.js';

// Save the layout before the bee starts consuming its petal list. Measurements
// are fractions of the final diameter, shared by big blooms and tiny copies.
export function copyBloom(textures, { style, upcoming }) {
    const petals = upcoming.map(({ texture, ring, angle }) => {
        const image = textures.get(texture).getSourceImage();
        const aspect = image.width / image.height;
        const { root, height } = petalSize(style, 1, ring, aspect, 1);
        return { image, angle, ring, root, height, width: height * aspect };
    });
    const centre = textures.get(centreTexture(style)).getSourceImage();
    return { petals, centre, disk: style.centre };
}

// Plants inside the pots and a window box.
// The attachment points are the painted rims in cottage.webp.
function plantShed(brush, { species, light }) {
    const { head, leaf, range, shoot, pick } = brush;
    flowerGroup(brush, species, 31, 51, -36, -24);
    flowerGroup(brush, 'echo', 41, 62, 78, -26);
    const flowers = {
        day: ['rose', 'daisy'], sea: ['bluebell', 'daisy'], mist: ['poppy', 'rose'],
        shade: ['rose', 'bluebell'], gold: ['iris', 'daisy'], dusk: ['daisy', 'bluebell']
    }[light];
    // Trails of ivy spill over the wooden sill, leaving the pots visible.
    for (const side of [-1, 1]) {
        const x = -81 + side * 14;
        const vine = shoot({ x, y: -74 }, { x: x + side * 14, y: -66 },
            { x: x + side * 6, y: range(-60, -42) }, 1.5, 0.57);
        for (let i = 1; i <= 6; i++) {
            leaf('heart', vine(i / 6), range(7, 12), (i % 2 ? -1 : 1) * 2.1);
        }
    }
    for (let i = 0; i < 8; i++) {
        const x = -101 + i * 6;
        leaf('sprig', { x, y: -73, at: i * 0.04 }, range(13, 25), range(-0.7, 0.7));
        head(pick(flowers), { x, y: range(-92, -82), at: 0.39 + i * 0.043 }, range(7, 13));
    }
}

function undergrowth(brush, patch) {
    const { pick, range, stamp, leaf } = brush;
    const { bed, ground, width, height, web } = patch;
    const near = bed === 'near';
    const span = Math.min(182, width);
    const h = Math.min(height, near ? 135 : 87);
    for (let i = -1; i <= 1; i++) {
        const x = i * span * 0.36;
        const size = h * range(0.68, 1.14);
        stamp(web ? 'sage' : i ? ground : pick(['hawthorn', 'sage', 'primrose', 'fern']),
            { x, y: range(-5, 7), at: range(0, 0.26) }, size, { width: size * range(1.04, 1.4), duration: 0.58 });
    }
    if (web) {
        stamp('sage', { x: 68 - patch.x, y: 768 - patch.y + 35 }, 160, { width: 207 });
        return;
    }
    if (patch.detail === 'fern') return fern(brush, patch.shift, h);
    if (patch.detail === 'clock') return dandelion(brush, patch.shift, h);
    const type = pick(['fern', 'round', 'sword', 'sprig', 'wheat']);
    for (let i = 0; i < 9; i++) {
        const x = range(-span / 2, span / 2);
        leaf(type, { x, y: 0, at: range(0.08, 0.5) }, h * range(0.66, 1.42), range(-0.82, 0.82));
    }
    if (range(0, 1) < 0.53) {
        flowerGroup(brush, 'echo', span * 0.58, h * range(0.78, 1.14), range(-17, 17));
    } else {
        stamp(patch.accent, { x: range(-28, 28), y: 0, at: 0.44 }, h * 0.85);
    }
}

function companions(brush, patch) {
    const { width, height, accent, ground, kind, bed } = patch;
    const { stamp, range, pick, leaf } = brush;
    const scale = Math.min(height / 139, bed === 'back' ? 0.81 : bed === 'front' ? 1.16 : 0.94);
    const side = pick([-1, 1]);
    const x = side * Math.min(47, width * 0.34);
    const shade = kind === 'tree' || kind === 'climber' || kind === 'arch';
    const leaves = shade ? pick(['fern', 'round', 'sprig']) : pick(['lance', 'sword', 'wheat', 'round']);
    stamp(ground, { x, y: 3 }, range(54, 88) * scale, { duration: 0.56 });
    if (shade || range(0, 1) < 0.34) {
        stamp(pick(['grass', 'iris', 'fern', 'primrose', 'sage']),
            { x: -x, y: 7, at: 0.21 }, range(43, 74) * scale, { duration: 0.55 });
    }
    // A spray of leaves hugs one side of the plant. Keep the upper part of
    // the stems and the silhouettes of low flowers visible.
    const fan = range(-0.48, 0.48);
    for (let i = -4; i <= 4; i++) {
        leaf(leaves, { x: -x * 0.61 + range(-14, 14), y: 3, at: range(0.1, 0.42) },
            range(31, 73) * scale, fan + i * range(0.13, 0.32));
    }
    if (patch.spray) {
        flowerGroup(brush, patch.spray.species, width * 0.43, height * range(0.56, 0.72),
            patch.spray.side * width * 0.42);
    } else if (patch.species !== 'echo' && range(0, 1) < 0.32) {
        flowerGroup(brush, 'echo', 55 * scale, range(52, 81) * scale, -x * 0.55);
    } else {
        stamp(accent, { x: -x * 0.18, y: 8, at: 0.41 }, range(41, 68) * scale, { duration: 0.55 });
    }
}

function shadow(ctx, radius) {
    ctx.save();
    ctx.scale(1, 0.18);
    const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    shade.addColorStop(0, '#44342094');
    shade.addColorStop(1, '#5b412100');
    ctx.fillStyle = shade;
    ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
    ctx.restore();
}

// All choices are made once, including the order of brush strokes. A patch
// can be painted at any point in its life without changing its neighbours.
export function makePatch(patch, art, bloom, animated) {
    const { kind, x, y, height, width, species, insect } = patch;
    const random = gardenRandom(patch.seed);
    const brush = makeBrush(random, art, patch.tint, bloom);
    const { stamp, range } = brush;
    let tree, crop, web;
    let stems = [];
    const grounded = kind !== 'bough' && kind !== 'pots' && kind !== 'grove';
    if (kind === 'creeper') {
        growCreeper(brush, patch);
        if (animated) stems = brush.takeStems();
    } else if (kind === 'bough') {
        growBough(brush, patch);
        if (animated) stems = brush.takeStems();
    } else if (kind === 'pots') {
        plantShed(brush, patch);
    } else if (kind === 'understory') {
        undergrowth(brush, patch);
        if (animated && patch.detail) stems = brush.takeStems();
        if (patch.web) web = makeWeb(random, 138, 116);
    } else if (kind === 'drift') {
        flowerGroup(brush, species, width, height);
    } else if (kind === 'meadow') {
        meadow(brush, width, height);
    } else if (kind === 'grove') {
        grove(brush, patch);
    } else if (kind === 'ornament') {
        addOrnament(brush, patch);
    } else if (kind === 'visitor') {
        const facesRight = species !== 'squirrel';
        const side = x < 672 ? 1 : -1;
        stamp('fern', { x: -side * 39, y: -2 }, 51);
        stamp(species, { x: 0, y: 3, at: 0.25 }, height, { flip: (side === 1) !== facesRight });
        stamp('grass', { x: -side * 21, y: 10, at: 0.55 }, 30);
    } else {
        if (kind === 'tree') {
            const crown = makeTree(random, art, height, species, !!patch.again);
            brush.flowers.push(...crown.flowers);
            crop = crown.later;
            tree = crown.paint;
        }
        if (kind === 'climber') growClimber(brush, patch);
        if (kind === 'arch') growArch(brush, patch);
        if (kind === 'flowers') flowerGroup(brush, species, width, height);
        if (animated) {
            if (tree) {
                stems.push({ x: 0, y: 0, length: height, paint: tree });
                tree = null;
            } else if (height > 84) {
                stems = brush.takeStems();
            }
        }
        const mainFlowers = brush.flowers.length;
        companions(brush, patch);
        if (patch.skirt) meadow(brush, width * 1.16, 39, 10);
        // Small companion plants share the ground layer, not the stem
        // pivots of the taller flowers that insects can visit.
        brush.flowers.length = mainFlowers;
    }
    if (insect) {
        stamp(insect, { x: range(-36, 36), y: -range(34, 54), at: 0.78 }, range(19, 25),
            { angle: range(-0.5, 0.5), flip: x > 672 });
    }
    return {
        stems,
        flowers: brush.flowers,
        buds: (patch.again ?? []).map((answer, i) => {
            if (crop) return { answer, stem: 0, ...crop };
            const { grow, stem } = brush.buds[i];
            const next = makeBrush(gardenRandom(patch.seed ^ (answer * 0x45d9f3b)), art, patch.tint, bloom);
            grow(next);
            return { answer, stem, paint: next.paint, flowers: next.flowers };
        }),
        paint(ctx, t) {
            if (grounded) shadow(ctx, (kind === 'creeper' ? 32 : Math.min(width * 0.8, 106)) * Math.min(1, t * 2));
            tree?.(ctx, t);
            brush.paint(ctx, t);
            if (web) {
                ctx.save();
                ctx.translate(-x + 4, 768 - y - 2);
                web(ctx, (t - 0.27) / 0.73);
                ctx.restore();
            }
        }
    };
}
