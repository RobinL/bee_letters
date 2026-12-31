import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';
import { createTrace } from './tracing.js';
import { pointAt, traceSound } from './letters.js';

const KEY = 'jungle-fireflies';
const approach = 0.72;

// One atlas for both the lead beetle and the much smaller pinpricks of
// light. The amber outer halo stays transparent at the edge of the sprite.
function paintLights(textures) {
    const sheet = textures.createCanvas(KEY, 640, 128);
    const ctx = sheet.context;
    function disc(x, y, radius, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
    }
    function glow(leaf, small = false) {
        const colour = leaf ? '#c8f955' : '#ffb51f';
        const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
        grad.addColorStop(0, '#fffac1');
        grad.addColorStop(small ? 0.08 : 0.12, leaf ? '#eeff8ce0' : '#ffde57e0');
        grad.addColorStop(0.26, colour + (small ? '51' : '76'));
        grad.addColorStop(0.64, colour + '18');
        grad.addColorStop(1, colour + '00');
        disc(0, 0, 64, grad);
        disc(0, 0, small ? 5.2 : 8, '#ffffc8');
        disc(-0.5, -1, small ? 3.6 : 4.8, '#fffef6');
    }
    for (let frame = 0; frame < 5; frame++) {
        sheet.add(frame, 0, frame * 128, 0, 128, 128);
        ctx.setTransform(1, 0, 0, 1, frame * 128 + 64, 64);
        if (frame === 4) {
            const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 64);
            shadow.addColorStop(0, '#051332c9');
            shadow.addColorStop(0.5, '#06103985');
            shadow.addColorStop(1, '#06183100');
            disc(0, 0, 64, shadow);
        } else if (frame < 3) glow(frame === 1, frame === 2);
        else {
            // One larger, softly edged firefly shows which way to write.
            glow(false, true);
            ctx.lineWidth = 1;
            for (const sign of [1, -1]) {
                ctx.strokeStyle = '#ffdba5';
                ctx.beginPath();
                ctx.moveTo(5, 0);
                ctx.quadraticCurveTo(8, 1, 12, sign * 5);
                ctx.stroke();
                ctx.fillStyle = '#f1fcffd6';
                ctx.beginPath();
                ctx.ellipse(-1, sign * 8, 9, 3.8, -sign * 0.9, 0, Math.PI * 2);
                ctx.fill();
                ctx.stroke();
            }
            disc(5, 0, 3.8, '#583426');
            disc(6, -1, 1.1, '#fffcbd');
            disc(1, 0, 3.6, '#bc5821');
            disc(-5, 0, 5.7, '#fff57c');
            disc(-6, -1, 3.8, '#fffde1');
        }
    }
    ctx.resetTransform();
    sheet.refresh();
}

// The writing flight pauses in the air between strokes. In particular, the
// lead insect must leave the stem of i before lighting its dot.
export function leaderAt(route, from, time) {
    const { paths, speed } = route;
    let previous = from;
    let lift = -approach;
    for (const path of paths) {
        if (time < path.start) {
            const t = smooth(lift, path.start, time);
            const first = path.points[0];
            const arch = previous === from ? 102 : 17;
            return {
                x: previous.x + (first.x - previous.x) * t,
                y: previous.y + (first.y - previous.y) * t - Math.sin(t * Math.PI) * arch
            };
        }
        if (time < path.end) return pointAt(path, (time - path.start) * speed);
        lift = path.end;
        previous = path.points.at(-1);
    }
    return previous;
}

function sparks(seed) {
    const random = gardenRandom(seed ^ 0xb056403);
    return Array.from({ length: 49 }, (_, i) => {
        // Neighbours share a slow pulse. Their flashes travel along a vine
        // or a sweep of the bank, with some individuals a little early.
        const bank = i < 22;
        const air = i >= 39;
        const x = bank ? 46 + 1230 * random() : air ? 239 + 884 * random()
            : i % 2 ? 43 + 184 * random() : 1301 - 184 * random();
        const y = bank ? 581 + random() * 119 : air ? 145 + 380 * random()
            : 134 + random() * 367;
        return { x, y, air, phase: random() * 6.28, flash: 0.013 * x + 1.5 * random(),
            radius: 11 + random() * (air ? 66 : 32), rate: 0.42 + random() * 0.53,
            size: (air ? 23 : 36) + 29 * random(), frame: random() > 0.66 ? 1 : 0 };
    });
}

// Only the last answer creates this pool. All the sprites are reused by
// the flying formation, ordinary fireflies and trails drawn with a finger.
export function createFireflies(scene, offsetX, seed, reducedMotion, lastFlower) {
    paintLights(scene.textures);
    const meadow = reducedMotion ? [] : sparks(seed);
    const pool = [];
    const ink = scene.add.graphics().setPosition(offsetX, 0).setDepth(3);
    const shadow = scene.add.image(offsetX + 672, 381, KEY, 4).setDepth(-2.1).setVisible(false);
    let used = 0, time = 0;
    let formation, automatic = !reducedMotion;
    const trail = [];
    const hint = scene.add.text(offsetX / 2, 22, '', {
        fontSize: '24px', fontFamily: 'Andika, sans-serif', color: '#4d3824'
    }).setOrigin(0.5).setDepth(170);

    function flash(frame, x, y, width, alpha, height = width, angle = 0) {
        if (alpha < 0.012) return;
        const sprite = pool[used] ??= scene.add.image(0, 0, KEY, frame).setDepth(4);
        used++;
        sprite.setVisible(true).setFrame(frame).setPosition(x + offsetX, y)
            .setDisplaySize(width, height).setRotation(angle).setAlpha(alpha);
    }

    function write(flower, demo = false) {
        const route = traceSound(flower.letter);
        automatic = false;
        trail.length = 0;
        const start = time + approach;
        formation = { route, letter: flower.letter, start,
            trace: createTrace(route.lights), until: start + route.duration + (demo ? 4 : 9),
            from: { x: flower.x - offsetX + flower.radius * 0.74, y: flower.y } };
        const width = 2 * Math.max(...route.lights.map(p => Math.abs(p.x - 672)));
        shadow.setDisplaySize(width + 365, 454);
        if (reducedMotion) update(0, 1);
    }

    function clear() {
        automatic = false;
        if (reducedMotion) {
            formation = null;
            update(0, scene.landscape.sky.dusk);
        } else if (formation) formation.release ??= time;
    }

    function trace(x, y, previous) {
        if (!formation || formation.release != null || formation.done != null) return false;
        const { trace, route, until } = formation;
        if (!reducedMotion && time > until) return false;
        if (!previous && !trace.near(x, y)) return false;
        trace.mark(x, y, previous);
        formation.start = Math.min(formation.start, time - route.duration);
        formation.until = time + 15;
        if (trace.complete) {
            formation.done = time;
            formation.until = time + 2.4;
            scene.voice.speak(formation.letter);
        }
        if (reducedMotion) update(0, 1);
        return true;
    }

    function describe() {
        const { route, start, from, release, until, trace, done } = formation;
        const t = reducedMotion ? route.duration : time - start;
        const after = t - route.duration;
        const scatter = time - (release ?? until);
        const fade = 1 - smooth(0, 0.57, scatter);
        if (scatter > 1.65) {
            formation = null;
            return;
        }
        shadow.setVisible(true).setAlpha(fade * smooth(-approach, 0.16, t));
        // A continuous thread, just behind the insect, keeps all the letters
        // legible on a small screen even when a fish crosses underneath.
        if (fade) {
            for (const path of route.paths) {
                if (path.start > t) break;
                const first = path.points[0];
                const reach = (t - path.start) * route.speed;
                const tip = pointAt(path, reach);
                ink.lineStyle(5.2, trace.lit.size ? 0xa0e5f8 : 0xffe35b, fade * 0.82);
                ink.beginPath().moveTo(first.x, first.y);
                for (const p of path.points) {
                    if (p.at > reach) break;
                    ink.lineTo(p.x, p.y);
                }
                ink.lineTo(tip.x, tip.y).strokePath();
            }
        }
        for (const [i, light] of route.lights.entries()) {
            if (light.at > t) break;
            const drift = smooth(0.18 * (i % 4), 1.64, scatter);
            const angle = i * 2.4 + time;
            const x = light.x + drift * 112 * Math.sin(i * 30);
            const y = light.y - drift * (47 + i % 8 * 17) + drift * Math.sin(angle) * 24;
            const size = light.dot ? 99 : 58 + 6 * Math.cos(angle);
            const alpha = (1 - smooth(0.18, 0.96, drift)) * (0.92 + 0.08 * Math.sin(angle));
            if (trace.lit.has(light)) flash(1, x, y, size * 1.10, alpha);
            else if (trace.lit.size) flash(2, x, y, size * 0.8, alpha * 0.67);
            else flash(0, x, y, size, alpha);
        }
        // A completed letter sends a little swarm out from its own strokes.
        if (!reducedMotion && done != null && time - done < 1.65) {
            const u = (time - done) / 1.65;
            for (let i = 0; i < 25; i++) {
                const p = route.lights[Math.floor(i * route.lights.length / 25)];
                const angle = i * 2.4 + 0.78 * u;
                const reach = (138 + i % 5 * 15) * (1 - (1 - u) ** 3);
                flash(i % 2, p.x + Math.cos(angle) * reach, p.y + Math.sin(angle) * reach - u * 56,
                    68 - 25 * u, (1 - u) * fade);
            }
        }
        if (reducedMotion || after > 0.3 || !fade) return;
        const lead = leaderAt(route, from, t);
        const next = leaderAt(route, from, t + 0.015);
        const angle = Math.atan2(next.y - lead.y, next.x - lead.x);
        const strength = fade * (1 - smooth(0, 0.3, after));
        for (let i = 1; i < 10; i++) {
            const p = leaderAt(route, from, t - i * 0.017);
            flash(2, p.x, p.y, 35, strength * (10 - i) * 0.08);
        }
        flash(3, lead.x, lead.y, 164, strength, 133 + 36 * Math.cos(time * 32), angle);
    }

    function brush(x, y) {
        if (reducedMotion) return;
        clear();
        const end = trail.at(-1);
        const join = end && time - end.t < 0.17;
        const length = join ? Math.hypot(x - end.x, y - end.y) : 0;
        if (join && length < 8) return;
        const n = Math.max(1, Math.min(15, Math.ceil(length / 13)));
        for (let i = 1; i <= n; i++) {
            const f = i / n;
            trail.push({ x: join ? end.x + (x - end.x) * f : x,
                y: join ? end.y + (y - end.y) * f : y, t: time });
        }
        if (trail.length > 72) trail.splice(0, trail.length - 72);
    }

    function update(dt, dusk) {
        time += dt;
        if (automatic && dusk > 0.86) write(lastFlower, true);
        const ready = formation && formation.release == null && time <= formation.until;
        const copy = ready ? (formation.done == null ? 'Trace the lights' : '') : 'Tap a flower or the vine';
        const colour = dusk < 0.58 ? '#4d3824' : '#fff5c6';
        if (copy !== hint.text) hint.setText(copy);
        if (colour !== hint.style.color) hint.setColor(colour);
        hint.setVisible(reducedMotion || time > 4);
        used = 0;
        ink.clear();
        shadow.setVisible(false);
        if (formation) describe();
        if (dusk > 0.02) {
            for (const s of meadow) {
                const phase = time * s.rate + s.phase;
                const x = s.x + Math.sin(phase) * s.radius;
                const y = s.y + 0.56 * Math.cos(phase * 1.83) * s.radius;
                const glow = (0.5 + 0.5 * Math.sin(time * 2.43 - s.flash)) ** 2;
                const alpha = dusk * (0.12 + 0.88 * glow) * (s.air && formation ? 0.16 : 1);
                flash(s.frame, x, y, s.size, alpha);
                if (s.air) flash(s.frame, x, y + 52, s.size * 0.83, alpha * 0.44, s.size * 0.28);
            }
        }
        while (trail.length && time - trail[0].t > 1.66) trail.shift();
        for (const p of trail) {
            const age = time - p.t;
            const lift = smooth(0.52, 1.66, age);
            const x = p.x + Math.sin(p.y * 0.107 + age * 4.5) * (3 + 21 * lift);
            const y = p.y + Math.sin(p.x * 0.037 + age * 5) * 4 - 78 * lift;
            flash(0, x, y, 78 - age * 19, 1 - lift);
        }
        for (let i = used; i < pool.length; i++) pool[i].setVisible(false);
    }

    function destroy() {
        hint.destroy();
        ink.destroy();
        shadow.destroy();
        for (const sprite of pool) sprite.destroy();
        scene.textures.remove(KEY);
    }

    if (reducedMotion) update(0, 0);
    return { update, write, clear, trace, brush, destroy };
}
