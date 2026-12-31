import { gardenRandom } from '../garden/planting.js';
import { painting, releasePainting } from '../garden/painting.js';

const RIM = 'harvest-rim';
const SHADE = 'harvest-shade';
const CENTRE = 672;
const FLOOR = 515;
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => t * t * (3 - 2 * t);

// In the painting the handle passes behind the vegetables on the left,
// and in front on the right. Trace the near half and the lip just once.
function paintLayers(textures) {
    const trug = textures.get('patch-trug').getSourceImage();
    const rim = painting(textures, RIM, trug.width, trug.height);
    const ctx = rim.context;
    ctx.save();
    ctx.scale(trug.width / 383, trug.height / 337);
    ctx.clip(new Path2D(`M3 176 Q7 231 185 229 Q230 228 271 222
        C274 120 252 25 184 18 L185 1 L260 0 L287 63 L300 125
        Q307 169 305 214 Q366 201 375 172 L382 181 L382 337 H3 Z`));
    ctx.drawImage(trug, 0, 0, 383, 337);
    ctx.restore();
    rim.refresh();

    const shade = painting(textures, SHADE, 128, 128);
    const wash = shade.context.createRadialGradient(64, 64, 0, 64, 64, 64);
    wash.addColorStop(0, '#49321591');
    wash.addColorStop(0.64, '#66452154');
    wash.addColorStop(1, '#72512100');
    shade.context.fillStyle = wash;
    shade.context.fillRect(0, 0, 128, 128);
    shade.refresh();
}

function guest(scene, random, key, side) {
    const rabbit = key === 'rabbit';
    const mouse = key === 'mouse';
    const x = side * (rabbit ? 193 : 177);
    const y = FLOOR - 10 - random() * 10;
    const height = rabbit ? 132 : mouse ? 53 : 74;
    // A mouse's tail curls below its toes in the painting.
    const body = scene.add.image(x, y, 'patch-' + key).setOrigin(0.5, mouse ? 0.86 : 0.98).setFlipX(side < 0);
    const scale = height / body.height;
    const shade = scene.add.image(x, y, SHADE).setDisplaySize(height * 1.1, height * 0.16);
    const phase = random() * 6.28;
    let nextHop = 6 + 5 * random();
    function pose(time, impact, still) {
        if (time > nextHop + 0.58) nextHop = time + 6 + random() * 9;
        const hop = still ? 0 : Math.sin(Math.PI * clamp((time - nextHop) / 0.58));
        const breathe = still ? 0 : 0.012 * Math.sin(3.1 * time + phase);
        const peer = still ? 0 : Math.max(0, Math.cos(time * 1.16 + phase)) ** 8;
        const tilt = (rabbit ? 0.06 : mouse ? 0.1 : 0.24) * peer - impact * 0.065;
        // The rabbit stays seated and sits up to listen. Its smaller
        // companion makes an occasional hop, lifting away from its shadow.
        const heightChange = 1 + breathe - impact * 0.05 + (rabbit ? 0.06 * hop : 0);
        body.setScale(scale, scale * heightChange);
        body.setRotation(-side * tilt).setPosition(x, y - (rabbit ? 0 : hop * 10));
        if (!rabbit) shade.setAlpha(0.9 - hop * 0.35);
    }
    return { shade, body, pose };
}

// Six places across each tier, leaving a gap for the handle. Pack a
// whole truss into one place, fanning the pods and nestling the berries
// together. The basket stays the same size even on a very prolific seed.
function packBasket(random) {
    const places = new Map();
    return plot => {
        const { species } = plot;
        if (!places.has(plot)) {
            const index = places.size;
            const row = Math.floor(index / 6);
            const x = [-18, 15, -52, 89, -87, 43][index % 6] + (row % 2 ? -4 : 3) + random() * 6 - 3;
            const y = 427 - row * 19 + (row - 2) * x * x * 0.00068 + random() * 5 - 2;
            places.set(plot, { x, y, count: 0 });
        }
        const place = places.get(plot);
        const i = place.count++;
        const radius = Math.min(16, 8 * Math.sqrt(i));
        const x = place.x + Math.cos(i * 2.4) * radius;
        const y = place.y + Math.sin(i * 2.4) * radius * 0.7 - Math.min(i * 3, 12);
        const long = ['carrot', 'parsnip', 'leek', 'pea', 'bean', 'sweetcorn',
            'aubergine', 'courgette', 'cucumber'].includes(species);
        const angle = x * (long ? 0.006 : 0.003) + (random() - 0.5) * (long ? 1.05 : 0.56);
        const height = long ? 58 : ({ pumpkin: 54, watermelon: 57, radish: 39, tomato: 34,
            strawberry: 29, raspberry: 24, blueberry: 19, redcurrant: 16, cherry: 35, plum: 35, potato: 24 })[species] ?? 44;
        return { x, y, angle, height: height * (i ? 0.87 : 1) + random() * 4 - 2 };
    };
}

export function rabbitSide(seed) {
    return gardenRandom(seed ^ 0xd28fc3ab)() > 0.5 ? 1 : -1;
}

export function createHarvest(scene, offsetX, seed, reducedMotion) {
    const random = gardenRandom(seed ^ 0x73b86961);
    const soil = gardenRandom(seed ^ 0xcd81a561);
    const packing = gardenRandom(seed ^ 0x5a8164b2);
    let place = packBasket(packing);
    paintLayers(scene.textures);
    const group = scene.add.container(offsetX + CENTRE, 0).setDepth(-2.5);
    const side = rabbitSide(seed);
    const friends = [guest(scene, random, 'rabbit', side),
        guest(scene, random, ['mouse', 'robin', 'thrush'][Math.floor(random() * 3)], -side)];
    const basket = key => {
        const part = scene.add.image(0, FLOOR, key).setOrigin(0.5, 1);
        return part.setScale(257 / part.width);
    };
    const pile = scene.add.container();
    const air = scene.add.container();
    const earth = scene.add.graphics();
    group.add([scene.add.image(0, FLOOR - 5, SHADE).setDisplaySize(282, 43),
        basket('patch-trug'), pile, basket(RIM), ...friends.flatMap(g => [g.shade, g.body]), air, earth]);

    const flights = [];
    let time = 0, impact = 0;

    function pose(item, t, bounce) {
        const { from, to, crop } = item;
        // Finish the horizontal motion early so roots pulled from the
        // front bed clear the wicker edge before dropping into the trug.
        const rise = item.dug ? 0.16 : 0;
        const f = ease(clamp((t - rise) / (0.88 - rise)));
        const arc = Math.sin(Math.PI * t);
        const x = (from.x - CENTRE) * (1 - f) + to.x * f + item.spread * arc;
        const lift = Math.min(150, Math.max(0, from.y - 44));
        const u = 1 - t;
        const y = u ** 3 * from.y + 3 * u * t * (u * (from.y - lift) + t * (to.y - 185))
            + t ** 3 * to.y - 4 * bounce;
        const turn = from.angle * (1 - f) + to.angle * f;
        crop.setRotation(turn + item.roll * arc + 0.055 * bounce);
        const size = from.height * (1 - f) + to.height * f;
        crop.setPosition(x, y).setScale((size + item.zoom * arc ** 2) / to.height);
        if (t >= 0.78 && crop.parentContainer !== pile) {
            // Depth is decided at picking time, independent of flight order.
            pile.add(crop);
            pile.sort('restY');
        }
    }

    function pick(from, plot, single) {
        const { key } = from;
        const to = place(plot);
        const fruit = scene.add.image(0, 0, 'patch-' + key);
        fruit.setFlipX(!!from.flipX);
        fruit.setScale(to.height / fruit.height);
        const shade = scene.add.image(1, 6, SHADE).setDisplaySize(fruit.displayWidth * 1.45, to.height * 1.23);
        const crop = scene.add.container(0, 0, [shade]);
        crop.restY = to.y;
        if (from.leaf) {
            // Keep a pair of leaves attached at the shoulder after lifting.
            for (const sign of [-1, 1]) {
                const leaf = scene.add.image(0, -0.43 * to.height, 'patch-' + from.leaf);
                leaf.setOrigin(0.5, 1).setRotation(sign * 0.43).setScale((15 + 3 * sign) / leaf.height);
                crop.add(leaf);
            }
        }
        crop.add(fruit);
        air.add(crop);
        const dug = plot.row && (from.y > plot.y || key === 'leek');
        const item = { from, to, crop, dug, age: 0, roll: (packing() - 0.5) * 1.2,
            spread: single ? 0 : (packing() - 0.5) * 81,
            zoom: single ? Math.max(15, 90 - (from.height + to.height) * 0.5) : 0,
            duration: (single ? 0.87 : 0.59 + packing() * 0.28) + Math.hypot(from.x - CENTRE, from.y - to.y) / 1800 };
        if (dug && !reducedMotion) {
            // Time the crumbs to the root breaking through the soil line.
            item.crumbs = Array.from({ length: single ? 11 : 4 }, () => ({
                start: Math.max(0, from.y - plot.y) * item.duration / 450 + soil() * 0.06,
                x: from.x - CENTRE + (soil() - 0.5) * plot.width * 0.46,
                y: plot.y, vx: soil() * 144 - 72, vy: 82 + soil() * 116,
                radius: 1.4 + soil() * 2.3
            }));
        }
        pose(item, reducedMotion ? 1 : 0, 0);
        if (!reducedMotion) flights.push(item);
    }

    function update(delta) {
        const dt = Math.min(80, delta) / 1000;
        time += dt;
        impact *= Math.exp(-7 * dt);
        if (flights.length) earth.clear();
        for (let i = flights.length - 1; i >= 0; i--) {
            const item = flights[i];
            item.age += dt;
            if (item.crumbs) {
                for (const c of item.crumbs) {
                    const t = item.age - c.start;
                    if (t < 0 || t * 540 > c.vy) continue;
                    const x = c.x + t * c.vx, y = c.y + t * (540 * t - c.vy);
                    earth.fillStyle(0x60381e).fillCircle(x, y, c.radius);
                    earth.fillStyle(0xc4804a).fillCircle(x, y - 1, c.radius * 0.6);
                }
                if (item.age > 0.75) item.crumbs = null;
            }
            const landed = item.age - item.duration;
            if (landed >= 0 && landed < dt) impact = 1;
            const settle = clamp(landed / 0.25);
            pose(item, clamp(item.age / item.duration), 4 * settle * (1 - settle));
            if (settle === 1) flights.splice(i, 1);
        }
        const open = reducedMotion ? 1 : ease(clamp(time / 0.68));
        group.setAlpha(open).setY(10 * (1 - open));
        for (const friend of friends) friend.pose(time, impact, reducedMotion);
    }

    update(0);
    return {
        pick, update, side,
        empty() {
            flights.length = 0;
            earth.clear();
            pile.removeAll(true);
            air.removeAll(true);
            place = packBasket(packing);
        },
        destroy() {
            flights.length = 0;
            group.destroy();
            releasePainting(scene.textures, RIM);
            releasePainting(scene.textures, SHADE);
        }
    };
}
