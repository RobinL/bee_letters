import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

const STEP = 1 / 60;
const TAU = 2 * Math.PI;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const smooth = t => t * t * (3 - 2 * t);

// A gradually descending ceiling carries the school under the volume control.
const ceiling = x => 18 + 56 * smooth(clamp((x - 800) / 180, 0, 1));

// The current gives the shoal a common direction of travel. The rounded
// ends of the run take the school from one depth to another on each return.
function current(s, time, open) {
    const phase = s.start + time * s.pace + 0.18 * Math.sin(time * 0.6 + s.tide);
    const bend = 0.984 * Math.sin(phase);
    const x = WIDTH / 2 + s.span * Math.asin(bend) / Math.asin(0.984);
    const bank = Math.cos(phase) / Math.sqrt(1 - bend * bend);
    const y = 109 + 0.42 * ceiling(x) + 23 * bank + 16 * Math.sin(phase * 2.7 + s.tide);
    return { x, y: y + open * (158 + 104 * Math.sin(phase * 1.67 + s.tide) + 24 * bank) };
}

// Positions are local to the right panel, velocities in pixels per second.
// The renderer reads depth and width for scale, turn for foreshortening
// (-1 faces left, +1 right), and pitch and tail beat in radians.
export function createShoals(seed) {
    const random = randomStream(seed);
    const range = (lo, hi) => lo + random() * (hi - lo);
    const fish = [];
    const schools = [];
    const start = range(0, TAU);
    let time = 0, remainder = 0, finished = Infinity;
    let pointer;

    function school(count, group) {
        const s = {
            start: start + group * Math.PI, tide: range(0, TAU),
            pace: range(0.24, 0.34), span: range(371, 431), fork: 0
        };
        schools.push(s);
        const centre = current(s, 0, 0);
        const sign = Math.sign(current(s, 0.1, 0).x - centre.x);
        // Best of a few candidates leaves space between bodies from the
        // very first frame, including in a completely still reduced-motion game.
        for (let i = 0; i < count; i++) {
            const size = group ? range(30, 38) : range(36, 51);
            const depth = group ? range(0.12, 0.44) : range(0.45, 0.95);
            const width = size * (0.85 + depth * 0.15);
            let x, y, best = -Infinity;
            for (let j = 0; j < 30; j++) {
                const dx = range(-1, 1);
                const u = centre.x + dx * (99 + count * 5);
                const v = clamp(centre.y + range(-57, 57) * Math.sqrt(1 - dx * dx),
                    ceiling(u) + width / 2, 224 - width / 2);
                let space = Infinity;
                for (const n of fish) space = Math.min(space, (u - n.x) ** 2 + 3 * (v - n.y) ** 2);
                if (space > best) {
                    x = u;
                    y = v;
                    best = space;
                }
            }
            fish.push({
                x, y, width, group, depth, size, layer: depth, space: width * 0.68,
                vx: sign * range(48, 85), vy: range(-12, 12),
                turn: sign, pitch: 0, beat: range(0, TAU), alarm: 0, dartX: 0, dartY: 0,
                phase: range(0, TAU), pace: range(0.86, 1.14), flank: 1, lag: range(-1, 1)
            });
        }
    }

    school(Math.floor(range(14, 22)), 0);
    if (random() < 0.54) school(Math.floor(range(5, 9)), 1);

    // Perception is strongest just ahead of the nose. Separation looks
    // ahead a fraction of a second, and applies even across different shoals.
    function steer(f, open, guest) {
        const s = schools[f.group];
        let ax = 0, ay = 0, total = 0, dx = 0, dy = 0, dvx = 0, dvy = 0, alarm = 0;
        for (const n of fish) {
            if (f === n) continue;
            const x = n.x - f.x, y = n.y - f.y;
            const d2 = x * x + y * y;
            if (d2 > 145 ** 2) continue;
            const u = n.vx - f.vx, v = n.vy - f.vy;
            const a = x + 0.13 * u, b = y + 0.13 * v;
            const near = Math.sqrt(a * a + 3 * b * b) || 0.01;
            // They can pass closer in projection at different depths.
            const room = (f.space + n.space + 5) * (1 - 0.31 * Math.abs(f.depth - n.depth));
            if (near < room) {
                const repel = 390 * (1 - near / room) / near;
                ax -= a * repel;
                ay -= b * repel * 1.7;
            }
            if (f.group !== n.group) continue;
            const view = 0.66 + 0.34 * f.turn * x / Math.sqrt(1 + d2);
            const weight = view * (1 - d2 / 145 ** 2) ** 3 * (f.flank === n.flank ? 1 : 1 - s.fork);
            dx += weight * x;
            dy += weight * y;
            dvx += weight * u;
            dvy += weight * v;
            total += weight;
            alarm = Math.max(alarm, n.alarm * 0.77 * weight);
        }
        // Follow the local heading, closing gaps without losing the quiet
        // variation in stride, pitch and the timing of each turn.
        ax += (1.7 * dvx + 0.59 * dx) / (total + 0.35);
        ay += (1.7 * dvy + 0.59 * dy) / (total + 0.35);
        const sway = time * f.pace * 1.2 + f.phase;
        const eddy = Math.cos(0.93 * time - f.x / 78);
        const branch = s.fork * f.flank;
        // The fish at the leading edge take the bend first, with an
        // individual delay before the rest respond to the turning neighbours.
        const lead = clamp((f.x - s.x) * s.heading / 96 + f.lag * 0.85, -1, 1);
        ax += 2.2 * (s.vx + lead * s.turn + 15 * Math.cos(sway) - f.vx)
            + 0.77 * (s.x + 138 * branch - f.x) - 0.44 * eddy * (f.y - s.y);
        ay += 2.6 * (s.vy + 13 * Math.sin(sway) + 13 * Math.sin(f.x / 77 - time) - f.vy)
            + 1.96 * (s.y + (open * 32 + 42) * branch - f.y) + 0.23 * eddy * (f.x - s.x);

        // Measure from the whole drag segment. A quick swipe can cross
        // the whole shoal between two pointer events. A startle briefly
        // travels to nearby fish before each settles back into formation.
        f.dartX *= 0.95;
        f.dartY *= 0.95;
        if (pointer) {
            const px = f.x - pointer.x, py = f.y - pointer.y;
            const t = clamp(-(px * pointer.dx + py * pointer.dy) / (pointer.d2 || 1), 0, 1);
            const x = px + pointer.dx * t, y = py + pointer.dy * t;
            const d = Math.sqrt(x * x + y * y) || 0.01;
            const threat = Math.max(0, 1 - d / (98 + 54 * pointer.speed));
            alarm = Math.max(alarm, threat);
            if (threat > f.alarm && pointer.speed) {
                const impulse = 440 * threat * pointer.speed / d;
                f.dartX = x * impulse;
                f.dartY = y * impulse;
            }
            ax += x * 250 * threat / d;
            ay += y * 250 * threat / d;
        }
        ax += f.dartX;
        ay += f.dartY;
        if (guest) {
            // Anticipate the visitor as an ellipse. Divert around the
            // nearer side so the shoal flows past it without piling up.
            const rx = (guest.width ?? 360) / 2 + 72;
            const ry = (guest.height ?? 200) / 2 + 58;
            const x = (f.x + f.vx * 0.35 - guest.x) / rx;
            const y = (f.y + f.vy * 0.35 - guest.y) / ry;
            const d = Math.sqrt(x * x + y * y) || 0.01;
            const away = Math.max(0, 1.28 - d) / d;
            const tangent = clamp((x * s.vy - y * s.vx) / 28, -1, 1);
            ax += (x * 625 - y * tangent * 320) * away;
            ay += (y * 880 + x * tangent * 380) * away;
        }

        // Anticipatory pressure at the water's edge avoids abrupt bounces.
        const top = ceiling(f.x) + f.width / 2;
        const bottom = 224 + 337 * open - f.width / 2;
        const nextY = f.y + f.vy * 0.32;
        ay += 11 * (clamp(nextY, top + 14, bottom - 14) - nextY);
        const nextX = f.x + f.vx * 0.57;
        ax += 7 * (clamp(nextX, 94, WIDTH - 94) - nextX);

        f.fear = Math.max(alarm, f.alarm * 0.95);
        const limit = Math.max(1, Math.sqrt(ax * ax + ay * ay) / (246 + 282 * f.fear));
        f.ax = ax / limit;
        f.ay = ay / limit;
    }

    function swim(f, open) {
        f.alarm = f.fear;
        f.vx += f.ax * STEP;
        f.vy += f.ay * STEP;
        const speed = Math.hypot(f.vx, f.vy);
        const limit = Math.max(1, speed / (145 * f.pace + 76 * f.alarm));
        f.vx /= limit;
        f.vy /= limit;
        f.depth = clamp(f.layer + 0.13 * Math.sin(time * 0.71 + f.phase), 0.03, 1);
        f.width = f.size * (0.85 + 0.15 * f.depth);
        f.space = f.width * (0.69 + 0.095 * Math.sin(1.34 * time + f.phase));
        const r = f.width / 2;
        f.x = clamp(f.x + f.vx * STEP, r, WIDTH - r);
        f.y = clamp(f.y + f.vy * STEP, ceiling(f.x) + r, 224 + 337 * open - r);

        // Look through a turn, then let the tail catch up. A faster beat
        // accompanies a dart or a change of direction, followed by a glide.
        f.turn += (Math.tanh(f.vx / 11) - f.turn) * 0.16;
        const tilt = Math.atan2(f.vy, Math.abs(f.vx) + 14);
        f.pitch += (f.turn * clamp(tilt, -0.68, 0.68) - f.pitch) * 0.14;
        f.beat += STEP * f.pace * (4.4 + speed * 0.056 + 5 * f.alarm + 1.7 * Math.sin(time * 2 + f.phase));
    }

    function update(delta, point, guest) {
        // Fixed integration keeps the same school on phones and desktops.
        // Don't replay a long backlog after a suspended tab wakes up.
        remainder += Math.min(150, delta) / 1000;
        const steps = Math.floor(remainder / STEP + 1e-9);
        if (!steps) return;
        remainder -= steps * STEP;
        const dx = point && pointer ? point.x - pointer.x : 0;
        const dy = point && pointer ? point.y - pointer.y : 0;
        const d2 = dx * dx + dy * dy;
        pointer = point && {
            x: point.x, y: point.y, dx, dy, d2,
            speed: Math.min(1, Math.sqrt(d2) / (steps * STEP * 560))
        };
        for (let tick = 0; tick < steps; tick++) {
            time += STEP;
            const open = smooth(clamp((time - finished) / 4, 0, 1));
            for (const s of schools) {
                const now = current(s, time, open);
                const next = current(s, time + 0.15, open);
                const vx = (next.x - now.x) / 0.15;
                s.turn = clamp((vx - (s.vx ?? vx)) / STEP * 1.09, -96, 96);
                s.heading = Math.tanh((vx - 1.4 * s.turn) / 27);
                s.x = now.x;
                s.y = now.y;
                s.vx = vx;
                s.vy = clamp((next.y - now.y) / 0.15, -77, 77);
                const fork = smooth(clamp(Math.sin(time * 0.46 + s.tide) * 1.7 - 0.35, 0, 1));
                if (fork && !s.fork) {
                    // Divide the moving shoal along its present shape. The
                    // two flanks are made of different fish on each pass.
                    const line = fish.filter(f => schools[f.group] === s);
                    line.sort((a, b) => (a.y - b.y) + 0.14 * (a.x - b.x));
                    const split = Math.floor(line.length * range(0.38, 0.66));
                    line.forEach((f, i) => f.flank = i < split ? -1 : 1);
                }
                s.fork = fork;
            }
            for (const f of fish) steer(f, open, guest);
            for (const f of fish) swim(f, open);
        }
    }

    return { fish, update, finish() { finished = Math.min(finished, time); } };
}
