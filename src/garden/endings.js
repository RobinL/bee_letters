import { gardenRandom } from './planting.js';
import { painting, releasePainting } from './painting.js';
import { hatch } from './finales/nest.js';
import { makeBlossom } from './finales/blossom.js';
import { makeOrchard } from './finales/orchard.js';
import { turnSails } from './finales/millBreeze.js';
import { orchardPicking } from './finales/harvest.js';
import { makeWindmill } from './finales/windmill.js';

const painters = { blossom: makeBlossom, orchard: makeOrchard, windmill: makeWindmill };
export const ENDING_TIME = 8200;

export function designEnding(textures, kind, seed, light, variant) {
    const art = key => textures.get(key.startsWith('bloom-') ? key : 'garden-' + key).getSourceImage();
    return painters[kind](gardenRandom(seed ^ 0xa341316c), art, light, variant);
}

function canvas(garden, key, width, height, scale) {
    const texture = painting(garden.scene.textures, key, width, height, scale);
    garden.textures.push(key);
    return texture;
}

// Start each loose petal on an actual spray, then let the gust, the
// petal's curl and the distance to the ground determine its flight.
function driftingBlossom(garden, group, flowers, seed, [rim, pink, light]) {
    const random = gardenRandom(seed ^ 0x31afd7a1);
    const sprays = flowers.filter(p => p.y < 345);
    if (!sprays.length || !garden.breeze) return;
    const texture = canvas(garden, 'garden-loose-petal', 28, 36);
    const ctx = texture.context;
    const wash = ctx.createLinearGradient(0, 3, 0, 33);
    wash.addColorStop(0, light);
    wash.addColorStop(0.65, pink);
    wash.addColorStop(1, rim);
    const shape = new Path2D('M12 34C9 29 -7 6 10 2L14 6Q24 -3 26 11C26 23 17 31 12 34Z');
    ctx.fillStyle = wash;
    ctx.fill(shape);
    ctx.strokeStyle = rim;
    ctx.stroke(shape);
    ctx.stroke(new Path2D('M12 31Q10 19 13 11M13 26L20 13'));
    texture.refresh();
    const loose = Array.from({ length: 19 }, (_, index) => {
        const petal = garden.scene.add.image(0, 0, texture.key).setAlpha(0);
        group.add(petal);
        return { petal, age: -index * 0.46, phase: random() * Math.PI * 2, duration: 0 };
    });
    // A tap loosens a small local shower from the actual branch. Reuse
    // the oldest drifting petals so repeated touches cannot add particles.
    let flowering = false;
    function tap(x, y) {
        if (!flowering) return false;
        const sites = sprays.filter(p => Math.hypot(p.x + group.x - x, p.y + group.y - y) < 130);
        if (!sites.length) return false;
        const gust = x < group.x + 610 ? 1 : -1;
        const picked = loose.slice().sort((a, b) => (b.age - b.duration) - (a.age - a.duration));
        for (let i = 0; i < 7; i++) {
            const petal = picked[i];
            petal.origin = sites[Math.floor(random() * sites.length)];
            petal.age = -0.045 * i;
            petal.drop = 485 + random() * 45 - petal.origin.y;
            petal.duration = 3.2 + random() * 1.7;
            petal.scale = (13 + random() * 8) / petal.petal.height;
            petal.drift = 0;
            petal.push = gust * (random() * 124 - 42);
            petal.petal.setAlpha(0);
        }
        return true;
    }
    function update(delta, progress) {
        if (progress < 0.93) return;
        flowering = true;
        for (const p of loose) {
            p.age += Math.min(delta, 100) / 1000;
            if (p.age < 0) continue;
            const { petal, phase } = p;
            if (p.age >= p.duration) {
                p.age = 0;
                p.origin = sprays[Math.floor(random() * sprays.length)];
                p.drop = 486 + random() * 56 - p.origin.y;
                p.duration = p.drop / (40 + random() * 22);
                p.scale = (9 + random() * 6) / petal.height;
                p.drift = p.push = 0;
            }
            const t = p.age / p.duration;
            const y = p.origin.y + p.drop * t;
            const angle = phase + 3.8 * p.age;
            const gust = garden.breeze.wind(p.origin.x + p.drift, y);
            p.drift += (16 + 44 * gust) * Math.min(delta, 100) / 1000;
            petal.setPosition(p.origin.x + p.drift + Math.sin(angle) * 11 + p.push * Math.sin(t * Math.PI / 2),
                y + Math.cos(angle) * 5 - Math.abs(p.push) * 0.25 * Math.sin(t * Math.PI * 2))
                .setRotation(phase + 2.2 * p.age + 0.86 * Math.sin(angle))
                .setScale(Math.cos(angle * 0.72) * p.scale, p.scale)
                .setAlpha(0.92 * Math.min(1, t * 9, (1 - t) * 6));
        }
    }
    return { update, tap };
}

// A single painting sits behind the foreground flowers and in front of the
// fence. Crop to the largest possible silhouette to limit texture uploads.
export function revealEnding(garden, kind, seed, requested) {
    const { scene, offsetX, breeze, wildlife } = garden;
    let { paint, flowers, sails, petal, harvest, nest, variant } =
        designEnding(scene.textures, kind, seed, garden.place.light, requested);
    const group = scene.add.container(offsetX, 0).setDepth(-4.35);
    breeze?.plane(group, { bed: 'bank' });
    const left = 128, top = 32;
    // The finale spans most close views. Finish it once at 1.5× or higher so
    // panning can reuse the same bark, flowers and foliage at every zoom.
    // Growing frames keep the smaller texture and its incremental tree layers.
    const finalScale = Math.max(1.5, garden.paintScale);
    const scale = garden.reducedMotion || garden.instant ? finalScale : Math.min(1, garden.paintScale);
    let texture = canvas(garden, 'garden-ending', 1008, 576, scale);
    const image = scene.add.image(left, top, texture.key).setScale(1 / scale).setOrigin(0);
    group.add(image);
    const live = !garden.reducedMotion;
    const chicks = live && nest ? hatch(garden, group, nest) : null;
    const movable = live && !!(harvest || nest);
    const feature = sails ? turnSails(garden, group, sails)
        : petal ? driftingBlossom(garden, group, flowers, seed, petal)
        : live && harvest ? orchardPicking(garden, group, harvest) : null;
    let progress = 0;
    garden.animate(t => {
        progress = t;
        if (t === 1 && scale !== finalScale) {
            // Keep one backing store and the same key in garden.textures.
            releasePainting(scene.textures, texture.key);
            texture = painting(scene.textures, texture.key, texture.width, texture.height, finalScale);
            image.setTexture(texture.key).setScale(1 / finalScale).setOrigin(0);
        }
        const ctx = texture.context;
        ctx.clearRect(0, 0, texture.width, texture.height);
        ctx.save();
        ctx.translate(-left, -top);
        ctx.imageSmoothingQuality = t < 1 ? 'low' : 'high';
        paint(ctx, t, t === 1 && movable);
        ctx.restore();
        texture.refresh();
        if (t === 1) {
            // Keep the live parts and the finished image. The many little
            // source canvases for bark, flowers and grain can now be freed.
            paint = null;
            wildlife.visit(flowers, 1, { x: 0, y: 0, bed: 'finale' }, group, []);
            chicks?.update(0, 1);
            feature?.update(0, 1);
        }
    }, 540, ENDING_TIME - 540);
    return {
        variant,
        group,
        tap: chicks ? (x, y) => chicks.tap(x, y) || feature?.tap(x, y) : feature?.tap,
        update(delta) {
            chicks?.update(delta, progress);
            feature?.update(delta, progress);
        }
    };
}
