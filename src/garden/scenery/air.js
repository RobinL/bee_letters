import { gardenRandom, GARDEN_WIDTH } from '../planting.js';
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

function fireflies(garden, random) {
    const texture = spriteSheet(garden, 'garden-glow', 64);
    const { halo, oval, range } = brushes(texture.context, random);
    halo(32, 32, 32, 32, '#f9c53865');
    halo(32, 32, 16, 16, '#fff6428a');
    halo(32, 32, 9, 9, '#f7ff63ef');
    oval(32, 32, 3.5, 3.5, '#fffec7');
    oval(32, 32, 2, 2, '#fff');
    texture.refresh();
    const swarm = [];
    const glow = (x, y) => garden.scene.add.image(x, y, texture.key).setDepth(-1.4);
    const count = garden.paintScale < 1 ? 16 : 23;
    // Use the positions and order of the actual patches. A saved garden
    // thus receives the same lights whether growth was watched or skipped.
    const sites = [];
    for (const [i, patches] of garden.plan.entries()) {
        for (const p of patches) {
            if (p.bed === 'bank' || !['flowers', 'creeper', 'ornament', 'pots'].includes(p.kind)) continue;
            sites.push({ x: p.x, y: p.y - p.height * 0.79, answer: i + 1 });
        }
    }
    for (let i = 0; i < count && sites.length; i++) {
        const { x, y, answer } = sites[Math.floor((sites.length * i) / count)];
        const sprite = glow(0, 0).setVisible(false);
        swarm.push({
            sprite,
            x: Math.min(1295, Math.max(50, x)),
            y: Math.max(89, y),
            answer,
            phase: range(0, turn),
            speed: range(0.71, 1.3),
            size: range(0.58, 1),
            radius: range(15, 43)
        });
    }
    let time = 0,
        last = -10,
        target;
    function tap(x, y) {
        if (garden.reducedMotion || !garden.bordersVisible || time - last < 5) return;
        if (x < garden.offsetX || x > garden.offsetX + GARDEN_WIDTH) return;
        target = { x, y };
        last = time;
    }
    function draw(now) {
        time = now;
        for (const f of swarm) {
            const { sprite, phase, speed, size, radius } = f;
            if (garden.answered < f.answer || !garden.bordersVisible) {
                sprite.setVisible(false);
                continue;
            }
            const t = time * speed + phase;
            const drift = garden.breeze?.wind(f.x, f.y) ?? 0;
            let x = garden.offsetX + f.x + Math.sin(t) * radius + drift * 17;
            let y = f.y + Math.sin(t * 1.52 + phase) * 21 + 14 * Math.sin(t * 0.53);
            let pulse = 0;
            if (target && time - last < 5 && Math.hypot(f.x + garden.offsetX - target.x, f.y - target.y) < 475) {
                // One brief spiral, then the little crowd disperses.
                const u = Math.max(0, (time - last - phase * 0.054) / 4.6);
                pulse = Math.sin(Math.PI * Math.min(1, u)) ** 2;
                x += (target.x + Math.cos(t * 1.4) * radius - x) * pulse;
                y += (target.y + Math.sin(t * 1.4) * radius - y) * pulse;
            }
            const flash = 0.5 + 0.5 * Math.sin(2.43 * t + Math.sin(t * 0.7));
            const brightness = Math.max(pulse, 0.13 + 0.87 * flash * flash);
            sprite
                .setVisible(true)
                .setPosition(x, y)
                .setAlpha(brightness)
                .setScale(size * (0.6 + 0.48 * brightness));
        }
    }
    return { draw, tap };
}

// Scenery is deliberately on its own clock. Speeding up a chapter, or
// painting an extra branch, never skips a flight or changes a future seed.
export function ambientLife(garden, focus) {
    const random = gardenRandom(garden.seed ^ 0x67eda1ff);
    const { id } = garden.place;
    let draw,
        tap,
        seconds = 0;
    if (id === 'dusk') ({ draw, tap } = fireflies(garden, random));
    else if (id === 'coast' || (id === 'alps' && random() < 0.6)) draw = gulls(garden, random);
    else if ((id === 'downs' || id === 'valley') && random() < 0.66) draw = balloon(garden, random, focus);
    if (!draw) return;
    draw(0);
    return {
        tap,
        update(delta) {
            if (!garden.reducedMotion) {
                seconds += Math.min(80, delta) / 1000;
                draw(seconds);
            }
        },
        refresh() {
            draw(seconds);
        }
    };
}
