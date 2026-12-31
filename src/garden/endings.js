import { gardenRandom } from './planting.js';
import { makeBlossom } from './finales/blossom.js';
import { makeOrchard } from './finales/orchard.js';
import { makeWindmill } from './finales/windmill.js';

const painters = { blossom: makeBlossom, orchard: makeOrchard, windmill: makeWindmill };
export const ENDING_TIME = 8200;

export function designEnding(textures, kind, seed) {
    const art = key => textures.get(key.startsWith('bloom-') ? key : 'garden-' + key).getSourceImage();
    return painters[kind](gardenRandom(seed ^ 0xa341316c), art);
}

function canvas(garden, key, width, height) {
    const texture = garden.scene.textures.createCanvas(key, width, height);
    garden.textures.push(key);
    return texture;
}

// The rotor has its own texture. Once the field has grown the mill can
// turn in the breeze without redrawing even one stalk of wheat.
function turnSails(garden, group, { x, y, radius, paint }) {
    const texture = canvas(garden, 'garden-sails', 2 * radius, 2 * radius);
    texture.context.translate(radius, radius);
    paint(texture.context);
    texture.refresh();
    const rotor = garden.scene.add.image(x, y, texture.key).setScale(0).setRotation(0.62);
    group.add(rotor);
    let velocity = 0;
    return (delta, progress) => {
        const spread = Math.min(1, Math.max(0, (progress - 0.54) / 0.21));
        rotor.setScale(spread * spread * (3 - 2 * spread));
        if (!garden.breeze || !spread) return;
        const dt = Math.min(delta, 100) / 1000;
        const speed = 0.36 + garden.breeze.wind(x, y) * 0.19;
        velocity += (speed - velocity) * (1 - Math.exp(-dt * 1.8));
        rotor.rotation += velocity * dt * spread;
    };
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
    return (delta, progress) => {
        if (progress < 0.93) return;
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
                p.drift = 0;
            }
            const t = p.age / p.duration;
            const y = p.origin.y + p.drop * t;
            const angle = phase + 3.8 * p.age;
            const gust = garden.breeze.wind(p.origin.x + p.drift, y);
            p.drift += (16 + 44 * gust) * Math.min(delta, 100) / 1000;
            petal.setPosition(p.origin.x + p.drift + Math.sin(angle) * 11, y + Math.cos(angle) * 5)
                .setRotation(phase + 2.2 * p.age + 0.86 * Math.sin(angle))
                .setScale(Math.cos(angle * 0.72) * p.scale, p.scale)
                .setAlpha(0.92 * Math.min(1, t * 9, (1 - t) * 6));
        }
    };
}

// A single painting sits behind the foreground flowers and in front of the
// fence. Crop to the largest possible silhouette to limit texture uploads.
export function revealEnding(garden, kind, seed) {
    const { scene, offsetX, breeze, wildlife } = garden;
    const { paint, flowers, sails, petal } = designEnding(scene.textures, kind, seed);
    const group = scene.add.container(offsetX, 0).setDepth(-4.35);
    breeze?.plane(group, { bed: 'bank' });
    const left = 128, top = 32;
    const texture = canvas(garden, 'garden-ending', 1008, 576);
    const ctx = texture.context;
    ctx.translate(-left, -top);
    group.add(scene.add.image(left, top, texture.key).setOrigin(0));
    const move = sails ? turnSails(garden, group, sails)
        : petal ? driftingBlossom(garden, group, flowers, seed, petal) : null;
    let progress = 0;
    garden.animate(t => {
        progress = t;
        ctx.clearRect(left, top, texture.width, texture.height);
        ctx.save();
        ctx.imageSmoothingQuality = t < 1 ? 'low' : 'high';
        paint(ctx, t);
        ctx.restore();
        texture.refresh();
        if (t === 1) {
            wildlife.visit(flowers, 1, { x: 0, y: 0, bed: 'finale' }, group, []);
            move?.(0, 1);
        }
    }, 540, ENDING_TIME - 540);
    return { update(delta) { move?.(delta, progress); } };
}
