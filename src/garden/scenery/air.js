import { gardenRandom } from '../planting.js';
import { painting } from '../painting.js';
import { brushes } from './brush.js';

const turn = 2 * Math.PI;

function spriteSheet(garden, key, size) {
    const texture = painting(garden.scene.textures, key, size, size);
    garden.textures.push(key);
    return texture;
}

// A tiny silk balloon well behind the hedge. The wider centre panels
// narrow near the neck of the envelope. Its basket follows the same tilt.
function balloon(garden, random, focus) {
    const texture = spriteSheet(garden, 'garden-balloon', 76);
    const b = brushes(texture.context, random);
    const { ctx, line, box, trace, oval, wash, pick, range } = b;
    ctx.translate(38, 33);
    ctx.lineJoin = 'round';
    const ink = '#745a4b';
    const [light, shade] = pick([
        ['#ffb385', '#af4d39'],
        ['#88bfcc', '#446781'],
        ['#e08ba3', '#a45063']
    ]);
    for (const side of [-1, 1]) line([8 * side, 15, 4 * side, 30], ink, 1.45);
    trace([-6, 29, 6, 29, 4, 36, -4, 36], '#b78448', ink, 1.25);
    box(-5, 30, 10, 1.8, '#edc481');
    for (const [r, fill] of [
        [23, wash(-26, 24, light, shade)],
        [16, '#fff0c4'],
        [8, wash(-26, 24, light, shade)]
    ]) {
        ctx.fillStyle = fill;
        ctx.strokeStyle = ink;
        ctx.lineWidth = r === 23 ? 1.45 : 0.58;
        ctx.beginPath();
        ctx.moveTo(-r * 0.28, 21);
        ctx.bezierCurveTo(-r * 1.18, 1, -r * 1.47, -27, 0, -27);
        ctx.bezierCurveTo(r * 1.47, -27, r * 1.18, 1, r * 0.28, 21);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
    }
    oval(-11, -15, 6, 2.1, '#fff6cc80', -0.72);
    box(-7, 20, 14, 2.4, ink);
    texture.refresh();
    const image = garden.scene.add.image(0, 0, texture.key).setDepth(-5.91);
    const size = range(0.57, 0.76),
        phase = range(0, turn);
    const start = focus > 350 ? range(89, focus - 165) : range(focus + 170, 624);
    const centre = Math.min(579, Math.max(183, start));
    image.setScale(size);
    return time => {
        const slow = phase + time * 0.083;
        image.setPosition(garden.offsetX + centre + 119 * Math.sin(slow), 32 + 6 * Math.sin(slow * 2));
        image.setRotation(0.07 * Math.cos(slow * 3.5));
    };
}

// Wings fold from the shoulder. Most of the crossing is a glide, with
// short out-of-phase flurries of wing beats.
function gulls(garden, random) {
    const texture = spriteSheet(garden, 'garden-gull-wing', 32);
    const { trace } = brushes(texture.context, random);
    trace([1, 16, 7, 10, 15, 8, 24, 10, 30, 15, 18, 12, 10, 13, 2, 20], '#fbf9e9', '#536774', 1.6);
    texture.refresh();
    const count = 3 + Math.floor(3 * random());
    const flock = Array.from({ length: count }, (_, i) => {
        const wing = () => garden.scene.add.image(0, 0, texture.key).setOrigin(0.04, 0.55).setDepth(-5.88);
        return {
            left: wing(),
            right: wing(),
            dx: i * 22 + random() * 7,
            dy: random() * 13 + i * 2,
            size: 0.19 + random() * 0.19,
            beat: random() * turn
        };
    });
    const start = random() * 580 + 130;
    return time => {
        const lead = ((start + time * 26) % 1110) - 34;
        for (const { left, right, dx, dy, size, beat } of flock) {
            const x = lead - dx;
            const y = 17 + dy + 6 * Math.sin(time * 0.85 + beat);
            const visible = x > 12 && x < 731;
            left.setVisible(visible);
            right.setVisible(visible);
            if (!visible) continue;
            const glide = Math.max(0, Math.sin(beat + time * 1.7));
            const fold = 0.08 + 0.58 * glide * Math.sin(time * 14 + beat);
            const alpha = 0.85 * Math.min(1, (x - 12) / 24, (731 - x) / 38);
            for (const wing of [left, right]) {
                const sign = wing === left ? -1 : 1;
                wing.setPosition(garden.offsetX + x, y)
                    .setAlpha(alpha)
                    .setScale(size * sign, size)
                    .setRotation(sign * fold);
            }
        }
    };
}

// Scenery is deliberately on its own clock. Speeding up a chapter, or
// painting an extra branch, never skips a flight or changes a future seed.
export function ambientLife(garden, focus) {
    const random = gardenRandom(garden.seed ^ 0x67eda1ff);
    const { id } = garden.place;
    let draw,
        seconds = 0;
    if (id === 'coast') draw = gulls(garden, random);
    else if ((id === 'downs' || id === 'valley') && random() < 0.66) draw = balloon(garden, random, focus);
    if (!draw) return;
    draw(0);
    return {
        update(delta) {
            if (!garden.reducedMotion) {
                seconds += Math.min(80, delta) / 1000;
                draw(seconds);
            }
        }
    };
}
