import { centreTexture, petalSize } from '../flowerBloom.js';
import { makeClimber } from './climber.js';

const phase = (t, start, end) => Math.max(0, Math.min(1, (t - start) / (end - start)));

// Capture the incoming bloom before the orbit starts consuming its petal list.
// One tiny painting can then be reused for a whole spray, even during rapid matches.
export function copyBloom(textures, { style, upcoming }) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 108;
    const ctx = canvas.getContext('2d');
    ctx.translate(54, 54);
    const diameter = 104;
    for (const slot of [...upcoming].sort((a, b) => a.ring - b.ring)) {
        const image = textures.get(slot.texture).getSourceImage();
        const aspect = image.width / image.height;
        const { root, height } = petalSize(style, diameter, slot.ring, aspect, 1);
        ctx.save();
        ctx.rotate(slot.angle + Math.PI / 2);
        ctx.drawImage(image, -height * aspect / 2, -root - height, height * aspect, height);
        ctx.restore();
    }
    const centre = textures.get(centreTexture(style)).getSourceImage();
    const size = diameter * style.centre;
    ctx.drawImage(centre, -size / 2, -size / 2, size, size);
    return (context, x, y, d) => context.drawImage(canvas, x - d / 2, y - d / 2, d, d);
}

// A gently leaning stem with alternating leaves along its quadratic curve.
function flowerStem(random, x, height, diameter, paintBloom, spire) {
    const bend = random() * 44 - 22;
    const base = x * (0.32 + random() * 0.47);
    const tilt = random() * 0.6 - 0.3;
    const green = random() < 0.5 ? '#839849' : '#709053';
    const width = diameter * 0.08;
    const leafAngle = random() * 0.65 - 0.3;
    const count = spire ? 4 : 5 + Math.floor(random() * 3);
    const at = t => base + (x - base) * t + bend * t * (1 - t) * 2;

    return (ctx, growth) => {
        const tip = phase(growth, 0, 0.72);
        const top = -height * tip;
        ctx.beginPath();
        ctx.moveTo(base, 0);
        ctx.quadraticCurveTo(base + ((x - base) / 2 + bend) * tip, top / 2, at(tip), top);
        ctx.strokeStyle = '#506137';
        ctx.lineWidth = width;
        ctx.stroke();
        ctx.strokeStyle = '#afbb63';
        ctx.lineWidth = width * 0.44;
        ctx.stroke();
        for (let i = 0; i < count; i++) {
            const p = 0.1 + i * (spire ? 0.12 : 0.78 / count);
            if (tip <= p) break;
            const length = diameter * (0.66 - p * 0.25) * phase(tip, p, p + 0.2);
            ctx.save();
            ctx.translate(at(p), -p * height);
            ctx.scale(i % 2 ? -length : length, length);
            ctx.rotate(leafAngle + 0.18 * Math.sin(i * 2.4));
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.bezierCurveTo(0, -0.43, 0.4, -0.65, 0.9, -0.71);
            ctx.quadraticCurveTo(0.67, -0.05, 0, 0);
            ctx.fillStyle = green;
            ctx.fill();
            ctx.lineWidth = 0.046;
            ctx.strokeStyle = '#435a35';
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(0.45, -0.46, 0.82, -0.64);
            ctx.moveTo(0.35, -0.33);
            ctx.lineTo(0.39, -0.49);
            ctx.moveTo(0.48, -0.41);
            ctx.lineTo(0.63, -0.39);
            ctx.strokeStyle = '#c9ce7d';
            ctx.stroke();
            ctx.restore();
        }
        if (spire) {
            // Hollyhocks open from the lowest, largest flowers upwards.
            for (let i = 0; i < 6; i++) {
                const p = 0.53 + i * 0.092;
                const open = phase(growth, 0.4 + i * 0.075, 0.62 + i * 0.075);
                const size = diameter * (0.68 - i * 0.081) * open;
                const dx = (i % 2 ? -1 : 1) * size * 0.37;
                if (open) paintBloom(ctx, at(p) + dx, -p * height, size);
            }
            return;
        }
        const open = phase(growth, 0.62, 1);
        if (!open) return;
        ctx.save();
        ctx.translate(at(tip), top);
        ctx.rotate(tilt + (1 - open) * 0.45);
        ctx.scale(1, 0.86 + 0.1 * open);
        paintBloom(ctx, 0, 0, diameter * Math.sin(open * Math.PI / 2));
        ctx.restore();
    };
}

function fruitTree(random, art, height, paintBloom) {
    const crown = random() < 0.5 ? 'oak' : 'lime';
    const spread = 0.64 + random() * 0.18;
    const fruit = random() < 0.5;
    const clusters = [-1, 1, 0].map(side => ({
        x: side * height * spread * 0.22,
        y: -height * (side ? 0.6 + random() * 0.08 : 0.77),
        size: height * (0.42 + random() * 0.08),
        flowers: Array.from({ length: 4 }, (_, i) => ({
            x: (i % 2 - 0.5) * 0.32 + random() * 0.12 - 0.06,
            y: (Math.floor(i / 2) - 0.5) * 0.31 + random() * 0.1 - 0.05
        }))
    }));

    return (ctx, t) => {
        const trunk = phase(t, 0, 0.54);
        const w = height * spread * 0.61 * trunk;
        ctx.drawImage(art('trunk'), -w / 2, -height * 0.61 * trunk, w, height * 0.61 * trunk);
        clusters.forEach(({ x, y, size, flowers }, index) => {
            const leaf = phase(t, 0.24 + index * 0.08, 0.75 + index * 0.07);
            if (!leaf) return;
            ctx.save();
            ctx.translate(x * trunk, y * trunk);
            ctx.scale(leaf * size, leaf * size);
            ctx.drawImage(art(crown), -spread * 0.71, -0.5, spread * 1.42, 1);
            const ripe = phase(t, 0.7 + index * 0.05, 1);
            for (const bud of flowers) {
                if (!ripe) break;
                if (fruit) {
                    ctx.fillStyle = '#ba4935';
                    ctx.strokeStyle = '#843b28';
                    ctx.lineWidth = 0.009;
                    ctx.beginPath();
                    ctx.arc(bud.x, bud.y, 0.057 * ripe, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.stroke();
                    ctx.fillStyle = '#ffbd80';
                    ctx.beginPath();
                    ctx.arc(bud.x - 0.016, bud.y - 0.02, 0.015 * ripe, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    paintBloom(ctx, bud.x, bud.y, 0.155 * ripe);
                }
            }
            ctx.restore();
        });
    };
}

const foliage = ['sage', 'primrose', 'hawthorn', 'lime', 'oak'];
const drifts = ['tulip', 'poppy', 'daisy', 'bluebell', 'lavender', 'buttercup'];

// Each patch is a little depth-ordered painting. Choose every variable up front
// so growth follows the same paths at any frame rate.
export function makePatch({ kind, bed, x, y }, random, art, paintBloom) {
    const draw = [];
    const pick = list => list[Math.floor(random() * list.length)];
    const range = (min, max) => min + random() * (max - min);
    const front = bed === 'front';
    const back = bed === 'back';
    const side = x < 672 ? 1 : -1;
    const scale = front ? 1.28 : back ? 0.85 : 1;
    const landmark = ['shed', 'gate', 'greenhouse'].includes(kind);
    const special = kind === 'hive' || kind === 'toadstool';
    let perch = 70;
    function plant(paint, start = 0, end = 1) {
        draw.push((ctx, t) => {
            if (t > start) paint(ctx, phase(t, start, end));
        });
    }
    function stamp(key, dx, dy, w, h, start, end, flip = random() < 0.5) {
        const image = art(key);
        plant((ctx, t) => {
            const rise = 1 - (1 - t) ** 2;
            const width = w * Math.sqrt(rise);
            ctx.save();
            ctx.translate(dx, dy);
            if (flip) ctx.scale(-1, 1);
            ctx.drawImage(image, -width / 2, -h * rise, width, h * rise);
            ctx.restore();
        }, start, end);
    }
    if (landmark) {
        stamp(kind, 0, 0, kind === 'gate' ? 164 : 198, 187, 0, 0.84, false);
    } else if (kind === 'tree') {
        const height = x > 1010 ? range(154, 186) : range(195, 235);
        plant(fruitTree(random, art, height, paintBloom));
        perch = height * 0.57;
    } else if (kind === 'climber') {
        plant(makeClimber(random, range(116, 150), range(148, 192), paintBloom));
        perch = 110;
    } else if (kind === 'birdhouse') {
        const height = 138;
        stamp('birdhouse', 0, 0, 83, height, 0, 0.66, false);
        stamp('robin', side * 10, -height + 8, 44, 39, 0.72, 1, side === 1);
    } else {
        const bush = pick(foliage);
        const h = range(54, 93) * scale;
        const direction = bed === 'side' ? -side : pick([-1, 1]);
        stamp(bush, direction * 27, -5, h * 1.41, h, 0, 0.6);
        stamp(pick(['fern', 'iris', 'grass']), -direction * 37, -4, 68 * scale, 83 * scale, 0.1, 0.74);
        if (kind === 'flowers' || kind === 'spire') {
            const spire = kind === 'spire';
            const height = (spire ? range(135, 168) : range(119, 155)) * scale;
            const d = range(31, 49) * scale;
            const count = spire ? pick([2, 3]) : d > 39 ? pick([2, 3]) : pick([3, 4]);
            perch = height;
            for (let i = 0; i < count; i++) {
                const dx = (i - (count - 1) / 2) * 37 * scale + range(-6, 6);
                const stemHeight = height - Math.abs(dx) * range(-0.05, 0.65) - range(0, 15);
                plant(flowerStem(random, dx, stemHeight, d * range(0.81, 1.1), paintBloom, spire),
                    i * 0.055, 0.84 + i * 0.05);
            }
        } else if (kind === 'drift') {
            const flower = pick(drifts);
            const height = range(89, 139) * scale;
            stamp(flower, -direction * 21, 0, 91 * scale, height, 0.1, 0.87);
            stamp(flower, direction * 35, 2, 70 * scale, height * 0.75, 0.3, 1);
            perch = height * 0.8;
        }
    }

    // Knit neighbouring patches together with lower, staggered ground cover.
    const edge = landmark ? 82 : range(33, 54);
    for (const direction of [-1, 1]) {
        const size = range(56, 92) * scale;
        stamp(pick(['iris', 'grass', 'fern', ...foliage]), direction * edge, range(1, 9),
            size * 1.24, size * (landmark ? 0.53 : 0.8), range(0.18, 0.42), 0.85);
    }
    if (special) {
        const w = kind === 'hive' ? 105 : 74;
        stamp(kind, side * 6, 5, w, w * 0.9, 0.24, 0.91, false);
    } else if (!landmark) {
        const size = range(39, 73) * scale;
        stamp(pick(drifts), range(-28, 28), 9, size, size * 0.92, 0.49, 1);
    }

    return {
        perch: { x, y: y - perch },
        paint(ctx, t) {
            ctx.save();
            ctx.scale(1, 0.18);
            const radius = (landmark ? 113 : 80) * phase(t, 0, 0.5);
            const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
            shadow.addColorStop(0, '#4e392a8c');
            shadow.addColorStop(1, '#62412600');
            ctx.fillStyle = shadow;
            ctx.fillRect(-radius, -radius, radius * 2, radius * 2);
            ctx.restore();
            for (const paint of draw) paint(ctx, t);
        }
    };
}
