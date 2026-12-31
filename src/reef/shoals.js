import { WIDTH, BUBBLE_RADIUS } from './layout.js';
import { randomStream } from './random.js';
import { dangerAt, escape } from './escape.js';
import { feed, forage } from './forage.js';

const STEP = 1 / 60;
const TAU = 2 * Math.PI;
const clamp = (x, lo, hi) => Math.max(lo, Math.min(x, hi));
const smooth = t => t * t * (3 - 2 * t);
const ceiling = x => 18 + 56 * smooth(clamp((x - 800) / 180, 0, 1));

// Each reef gets a different mix, but always includes runners that stream
// in ribbons, small fish that wheel together and slower, deep-bodied fish.
const runners = ['fusilier', 'snapper', 'wrasse'];
const wheelers = ['anthias', 'chromis', 'cardinal'];
const grazers = ['sergeant', 'sweetlips', 'bannerfish'];

function planSchools(seed) {
    const random = randomStream(seed);
    function choose(family, except) {
        const options = family.filter(kind => kind !== except);
        return options[Math.floor(random() * options.length)];
    }
    const start = random() * TAU;
    const ribbon = choose(runners), wheel = choose(wheelers);
    const grazer = choose(grazers);
    const secondRibbon = choose(runners, ribbon), secondWheel = choose(wheelers, wheel);
    function school(species, width, layer, lane, pace, phase) {
        return {
            species, width, layer, lane, pace, start: start + phase * TAU,
            runner: runners.includes(species), wheeler: wheelers.includes(species),
            tide: random() * TAU, span: 375 + random() * 93, fork: 0, members: []
        };
    }
    const schools = [
        school(ribbon,       46, 0.76, 0.65, 0.31, 0),
        school(wheel,        34, 0.41, 0.25, 0.24, 0.5),
        school(grazer,       51, 0.88, 0.78, 0.16, 0.23),
        school(secondRibbon, 38, 0.26, 0.42, 0.36, 0.74),
        school(secondWheel,  31, 0.55, 0.52, 0.20, 0.39)
    ];

    // At least one recruit per match even with three large picture sets.
    // New species arrive in little groups, then keep growing independently.
    const order = Array.from({ length: 6 }, () => ({ at: 0, group: 0 }));
    const unlock = [0, 0.14, 0.34, 0.56, 0.76];
    for (let group = 1; group < schools.length; group++) {
        for (let i = 0; i < 3; i++) order.push({ at: unlock[group], group });
    }
    for (let i = 1; i <= 36; i++) {
        const at = i / 36;
        const count = unlock.filter(t => t <= at).length;
        // Favour the latest arrivals so the smallest shoals fill out.
        const group = Math.floor(count * random() ** 0.65);
        order.push({ at, group });
    }
    return { schools, order: order.sort((a, b) => a.at - b.at) };
}

// The current takes each school to a new depth on the return leg. Let
// slower grazers pause and drift. The tighter groups wheel at the banks.
function current(s, time, open) {
    const tide = time * (s.wheeler ? 0.46 : 0.6) + s.tide;
    const swell = s.wheeler ? 0.45 * Math.cos(tide) : 0.18 * Math.sin(tide);
    const phase = s.start + time * s.pace + swell;
    const bend = 0.984 * Math.sin(phase);
    const x = WIDTH / 2 + s.span * Math.asin(bend) / Math.asin(0.984);
    const bank = Math.cos(phase) / Math.sqrt(1 - bend * bend);
    const top = ceiling(x) + 37;
    const y = top + (187 - top) * s.lane + 20 * bank + 17 * Math.sin(phase * 2.7 + s.tide);
    const dive = 162 + 128 * Math.sin(phase * 1.67 + s.tide) + 31 * bank;
    return { x, y: y + open * dive, bank, bend };
}

// A still finale also makes use of the open channel. Arrange each school
// in a distinct arc, leaving the guest and the last visitor in clear water.
function restingShoals(schools, guest, visitors, seed) {
    const random = randomStream(seed ^ 0x9bbe);
    const mirror = random() < 0.5;
    const clear = [guest, ...visitors.filter(v => v.alpha)].filter(Boolean);
    const placed = [];
    const banks = [[350, 169], [1075, 315], [631, 519], [973, 140], [262, 388]];
    if (!schools[1].members.length) banks[0] = [615, 336];
    schools.forEach(({ members, runner }, index) => {
        const [x, y] = banks[index];
        const cx = mirror ? WIDTH - x : x;
        const direction = cx < WIDTH / 2 ? 1 : -1;
        for (const f of members) {
            let best = -Infinity;
            for (let i = 0; i < 180; i++) {
                // A large visitor may cut through a whole bank. Widen
                // just the blocked fish's search to either side of it.
                if (i >= 48 && best > 0.8) break;
                const t = random() * 2 - 1;
                const spread = i < 48 ? 1 : 1.77;
                const u = clamp(cx + t * (runner ? 198 : 130) * spread, 153, WIDTH - 153);
                const rise = (random() - 0.5) * (runner ? 119 : 202) * spread + 33 * t * t;
                const v = clamp(y + rise, ceiling(u) + 35, 563);
                let space = 1.4;
                for (const p of placed) {
                    const d2 = (u - p.x) ** 2 + 1.96 * (v - p.y) ** 2;
                    space = Math.min(space, d2 / ((f.width + p.width) * 0.62) ** 2);
                }
                for (const p of clear) {
                    const dx = (u - p.x) / (p.width * 0.5 + 54);
                    const dy = (v - p.y) / (p.height * 0.5 + 38);
                    space = Math.min(space, dx * dx + dy * dy);
                }
                const score = space - 0.16 * t * t - 0.001 * Math.abs(rise);
                if (score > best) {
                    best = score;
                    f.x = u;
                    f.y = v;
                    f.turn = direction;
                    f.pitch = 0.32 * t + 0.09 * f.lag;
                }
            }
            placed.push(f);
        }
    });
}

export function createShoals(seed, reducedMotion = false, migrations, shelters = []) {
    const { schools, order } = planSchools(seed);
    const random = randomStream(seed ^ 0x743e);
    const range = (lo, hi) => lo + random() * (hi - lo);
    const divide = randomStream(seed ^ 0x1b4e);
    const fish = [];
    let time = 0, remainder = 0, open = 0, target = 0;
    let pictures = [];
    let pointer, clear = false, finished = false;

    function recruit(group, delay) {
        const s = schools[group];
        const centre = current(s, time, open);
        const sign = current(s, time + 0.1, open).x > centre.x ? 1 : -1;
        const size = s.width * range(0.85, 1.13);
        const depth = s.layer + range(-0.11, 0.11);
        const width = size * (0.85 + depth * 0.15);
        // Leave space between bodies even in a completely still game.
        // New arrivals swim up from behind the trailing edge.
        let x, y, best = -Infinity;
        for (let j = 0; j < 36; j++) {
            const dx = range(-1, 1);
            const trail = reducedMotion || delay === null ? 0 : sign * 80;
            const u = clamp(centre.x - trail + dx * (85 + s.members.length * 6), 60, WIDTH - 60);
            const v = clamp(centre.y + range(-63, 63) * Math.sqrt(1 - dx * dx),
                ceiling(u) + width / 2, 224 - width / 2);
            let space = Infinity;
            for (const n of fish) space = Math.min(space, (u - n.x) ** 2 + 3 * (v - n.y) ** 2);
            if (space > best) {
                x = u;
                y = v;
                best = space;
            }
        }
        const f = {
            x, y, width, group, species: s.species, depth, size, layer: depth, space: width * 0.68,
            visibility: 1, arrival: reducedMotion || delay === null ? 1 : -delay,
            vx: sign * range(48, 85), vy: range(-12, 12),
            turn: sign, pitch: 0, beat: range(0, TAU), alarm: 0, dartX: 0, dartY: 0,
            flight: 0, flightX: 0, flightY: 0, rally: 0,
            phase: range(0, TAU), pace: range(0.86, 1.14), flank: y > centre.y ? 1 : -1, lag: range(-1, 1)
        };
        s.members.push(f);
        fish.push(f);
    }

    function restoreBank() {
        for (const f of fish) {
            if (f.bank) Object.assign(f, f.bank);
            f.bank = null;
        }
    }

    function stillChannel() {
        for (const f of fish) f.bank = { x: f.x, y: f.y, turn: f.turn, pitch: f.pitch };
        restingShoals(schools, null, migrations?.visitors ?? [], seed);
    }

    function grow(progress, remaining = [], instant = false) {
        if (reducedMotion && clear) restoreBank();
        pictures = clear ? [] : remaining;
        if (pictures.length) target = 1 - pictures.length / 5;
        let added = 0;
        while (fish.length < order.length && order[fish.length].at <= progress) {
            recruit(order[fish.length].group, progress === 0 || instant ? null : Math.min(0.55, 0.09 * added++));
        }
        if (reducedMotion && clear) stillChannel();
    }
    grow(0);

    // Bubbles move below the painting in portrait and disappear in the
    // close view. Reapply their exclusion zones immediately on the way
    // back, including a bubble's reserved position while it is dragged.
    function channel(empty, occupied) {
        if (finished) return;
        pointer = null;
        pictures = empty ? [] : occupied.filter(Boolean);
        target = 1 - pictures.length / 5;
        if (reducedMotion && empty !== clear) {
            if (empty) stillChannel();
            else restoreBank();
        }
        clear = empty;
        for (const f of fish) visibility(f);
    }

    function visibility(f) {
        f.visibility = 1;
        for (const p of pictures) {
            const margin = Math.hypot(f.x - p.x, f.y - p.y) - (p.radius ?? BUBBLE_RADIUS) * 1.05 - f.width / 2;
            f.visibility = Math.min(f.visibility, smooth(clamp(margin / 36, 0, 1)));
        }
    }

    // Perception is strongest just ahead of the nose. Separation looks
    // ahead a fraction of a second, and applies even across different shoals.
    function steer(f, open, guest, visitors) {
        const s = schools[f.group];
        let ax = 0, ay = 0, total = 0, dx = 0, dy = 0, dvx = 0, dvy = 0, alarm = 0;
        for (const n of fish) {
            if (f === n || n.arrival <= 0) continue;
            const x = n.x - f.x, y = n.y - f.y;
            const d2 = x * x + y * y;
            if (d2 > 145 ** 2) continue;
            const u = n.vx - f.vx, v = n.vy - f.vy;
            const a = x + 0.13 * u, b = y + 0.13 * v;
            const near = Math.sqrt(a * a + 2.45 * b * b) || 0.01;
            // They can pass closer in projection at different depths.
            const room = (f.space + n.space + 5) * (1 - 0.31 * Math.abs(f.depth - n.depth));
            if (near < room) {
                const repel = 475 * (1 - near / room) / near;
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
            // A burst of speed travels back down the line. The closest
            // neighbours react before they have seen the cause themselves.
            alarm = Math.max(alarm, n.alarm * 0.86 * (1 - d2 / 145 ** 2));
        }
        // Follow the local heading, closing gaps without losing the quiet
        // variation in stride, pitch and the timing of each turn.
        const separateX = ax, separateY = ay;
        const cohesion = 0.59 + f.rally * 2.25;
        ax += (1.7 * dvx + cohesion * dx) / (total + 0.35);
        ay += (1.7 * dvy + cohesion * dy) / (total + 0.35);
        const sway = time * f.pace * 1.2 + f.phase;
        const across = f.x - s.x, below = f.y - s.y;
        const wave = Math.sin(across / 59 - time * 1.7 + s.tide);
        const burst = f.alarm * 54;
        const branch = s.fork * f.flank;
        // The fish at the leading edge take the bend first, with an
        // individual delay before the rest respond to the turning neighbours.
        const lead = clamp((f.x - s.x) * s.heading / 96 + f.lag * 0.85, -1, 1);
        ax += s.passX;
        ay += s.passY;
        ax += 2.2 * (s.vx + lead * s.turn + 15 * Math.cos(sway) + f.turn * burst - f.vx)
            + 0.77 * (138 * branch - across);
        ay += 2.6 * (s.vy + 13 * Math.sin(sway) - f.vy)
            + 1.96 * ((open * 32 + 42) * branch - below);
        if (s.runner) {
            // A travelling wave bends the ribbon behind its leaders.
            ay += 1.55 * (36 * wave + 32 * branch - below);
            // Gather at a bend before stretching out on the next run.
            ax += (0.28 - 0.78 * s.gather) * across;
        } else if (s.wheeler) {
            // Circulate about the moving centre as the tide slackens,
            // then peel away in the new direction, outside fish first.
            const spin = s.spin * (1 - f.alarm);
            ax -= spin * below * 5.4 + across * Math.abs(spin) * 2.6;
            ay += spin * across * 3.7;
        } else {
            // A few grazers dip out of formation for a short foraging dive.
            const dive = Math.max(0, Math.cos(1.02 * time + f.phase)) ** 5;
            ay += 135 * dive - 34 + 34 * wave;
            ax -= dive * s.vx;
        }

        if (f.food) {
            forage(f, STEP);
            if (f.food) {
                const weight = f.food.weight;
                ax = ax * (1 - weight) + (separateX + f.food.ax) * weight;
                ay = ay * (1 - weight) + (separateY + f.food.ay) * weight;
            }
        }

        // Measure from the whole drag segment. A quick swipe can cross
        // the whole shoal between two pointer events. A startle briefly
        // travels to nearby fish before each settles back into formation.
        f.dartX *= 0.95;
        f.dartY *= 0.95;
        if (pointer?.speed) {
            const px = f.x - pointer.x, py = f.y - pointer.y;
            const t = clamp(-(px * pointer.dx + py * pointer.dy) / (pointer.d2 || 1), 0, 1);
            const x = px + pointer.dx * t, y = py + pointer.dy * t;
            const d = Math.sqrt(x * x + y * y) || 0.01;
            // A child can point steadily at a fish to inspect it. A
            // deliberate sweep, even a fast one, still stirs the water.
            const threat = Math.max(0, 1 - d / (98 + 54 * pointer.speed)) * Math.min(1, 2 * pointer.speed);
            alarm = Math.max(alarm, threat);
            if (threat > f.alarm) {
                const impulse = 440 * threat * pointer.speed / d;
                f.dartX = x * impulse;
                f.dartY = y * impulse;
            }
            ax += x * 250 * threat / d;
            ay += y * 250 * threat / d;
        }
        const top = ceiling(f.x) + f.width / 2;
        const bottom = 224 + 337 * open - f.width / 2;
        for (const v of visitors) {
            if (v.alpha < 0.04) continue;
            const danger = dangerAt(f.x + f.vx * 0.17, f.y + f.vy * 0.17, v);
            if (!danger) continue;
            alarm = Math.max(alarm, danger);
            if (danger > 0.29 + 0.06 * f.lag && !f.flight && f.rally < 0.68) {
                escape(f, s, v, top, bottom, shelters);
            }
            ax += 114 * danger * v.turn;
            ay += 290 * danger * (f.y < v.y || bottom - v.y < 30 ? -1 : 1);
        }
        if (f.flight) {
            // Strong first kick, then an unpowered glide. Restore the
            // influence of the school as the fish rejoins it.
            const kick = f.flight * (s.runner ? 720 : 650);
            const follow = 1 - f.flight * 0.84;
            ax = ax * follow + f.flightX * kick;
            ay = ay * follow + f.flightY * kick;
            alarm = Math.max(alarm, f.flight);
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

        // As the picture pool empties, swim through the vacated slots.
        // Keep the original spot free even while the child drags a bubble.
        for (const p of pictures) {
            const x = f.x + 0.34 * f.vx - p.x, y = f.y + 0.34 * f.vy - p.y;
            const distance = Math.hypot(x, y) || 0.01;
            const clearance = (p.radius ?? BUBBLE_RADIUS) + f.width / 2 + 70;
            if (distance >= clearance) continue;
            const repel = 12 * (clearance - distance) / distance;
            const side = clamp((x * s.vy - y * s.vx) / 2600, -1, 1);
            ax += (x - side * y * 0.6) * repel;
            ay += (y + side * x * 0.6) * repel;
        }

        // Anticipatory pressure at the water's edge avoids abrupt bounces.
        const nextY = f.y + f.vy * 0.32;
        ay += 16 * (clamp(nextY, top + 15, bottom - 15) - nextY);
        const nextX = f.x + f.vx * 0.57;
        ax += 7 * (clamp(nextX, 94, WIDTH - 94) - nextX);

        f.fear = Math.max(alarm, f.alarm * 0.95);
        const limit = Math.max(1, Math.sqrt(ax * ax + ay * ay) / (246 + 282 * f.fear));
        f.ax = ax / limit;
        f.ay = ay / limit;
    }

    function swim(f, open) {
        f.arrival = Math.min(1, f.arrival + STEP * 1.18);
        if (f.flight) {
            f.flight = Math.max(0, f.flight - STEP * 1.52 * f.pace);
            if (!f.flight) f.rally = 1;
        } else f.rally = Math.max(0, f.rally - STEP * 0.54);
        f.alarm = f.fear;
        f.vx += f.ax * STEP;
        f.vy += f.ay * STEP;
        const speed = Math.hypot(f.vx, f.vy);
        const limit = Math.max(1, speed / (145 * f.pace + 76 * f.alarm + 62 * (f.food?.weight || 0)));
        f.vx /= limit;
        f.vy /= limit;
        f.depth = clamp(f.layer + 0.13 * Math.sin(time * 0.71 + f.phase), 0.03, 1);
        f.width = f.size * (0.85 + 0.15 * f.depth);
        f.space = f.width * (0.73 + 0.078 * Math.sin(1.34 * time + f.phase));
        const r = f.width / 2;
        f.x = clamp(f.x + f.vx * STEP, r, WIDTH - r);
        f.y = clamp(f.y + f.vy * STEP, ceiling(f.x) + r, 224 + 337 * open - r);

        // Fish squeezed between two bubbles recede into deeper water.
        // No part of a visible fish should touch a picture's pulsing rim.
        visibility(f);

        // Look through a turn, then let the tail catch up. A faster beat
        // accompanies a dart or a change of direction, followed by a glide.
        const facing = f.food?.turn && f.food.weight > 0.4 ? f.food.turn : Math.tanh(f.vx / 11);
        f.turn += (facing - f.turn) * 0.16;
        const tilt = Math.atan2(f.vy, Math.abs(f.vx) + 14);
        f.pitch += (f.turn * clamp(tilt, -0.68, 0.68) - f.pitch) * 0.14;
        f.beat += STEP * f.pace * (4.4 + speed * 0.056 + 5 * f.alarm + 1.7 * Math.sin(time * 2 + f.phase));
    }

    // Two schools on a collision course pass above and below one
    // another. At similar speeds they also keep a little lateral space.
    function pass(s) {
        let x = 0, y = 0;
        for (const other of schools) {
            if (other === s || !other.members.length) continue;
            const speed = s.vx - other.vx;
            const dx = (s.x - other.x + 0.72 * speed) / 300;
            const dy = (s.y - other.y) / 150;
            const weight = Math.max(0, 1 - dx * dx - dy * dy);
            x += dx * 245 * weight * Math.max(0, 1 - Math.abs(speed) / 100);
            y += 130 * weight * Math.tanh(4 * dy + 1.4 * (s.lane - other.lane));
        }
        s.passX = clamp(x, -118, 118);
        s.passY = clamp(y, -104, 104);
    }

    function update(delta, point, guest, visitors = migrations?.visitors ?? []) {
        if (reducedMotion) return;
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
            migrations?.update(STEP * 1000, fish);
            open = target < open ? Math.max(target, open - STEP / 2) : Math.min(target, open + STEP / 4);
            for (const s of schools) {
                if (!s.members.length) continue;
                const now = current(s, time, open);
                const next = current(s, time + 0.15, open);
                const vx = (next.x - now.x) / 0.15;
                s.turn = clamp((vx - (s.vx ?? vx)) / STEP * 1.09, -96, 96);
                s.heading = Math.tanh((vx - 1.4 * s.turn) / 27);
                s.x = now.x;
                s.y = now.y;
                s.vx = vx;
                s.vy = clamp((next.y - now.y) / 0.15, -77, 77);
                const tide = Math.sin(time * 0.46 + s.tide);
                s.gather = 1 - Math.abs(now.bank) ** 4;
                s.spin = Math.tanh(now.bend * 4) *
                    Math.max(1 - Math.abs(now.bank), smooth(clamp(tide * 1.6 - 0.35, 0, 1)));
                const fork = s.runner ? smooth(clamp(tide * 1.7 - 0.35, 0, 1)) : 0;
                if (fork && !s.fork) {
                    // Divide the moving shoal along its present shape. The
                    // two flanks are made of different fish on each pass.
                    const line = [...s.members];
                    line.sort((a, b) => (a.y - b.y) + 0.14 * (a.x - b.x));
                    const split = Math.floor(line.length * (0.38 + 0.28 * divide()));
                    line.forEach((f, i) => f.flank = i < split ? -1 : 1);
                }
                s.fork = fork;
            }
            for (const s of schools) if (s.members.length) pass(s);
            for (const f of fish) steer(f, open, guest, visitors);
            for (const f of fish) swim(f, open);
        }
        return pointer?.speed > 0.35 ? pointer : null;
    }

    function finish(guest) {
        finished = true;
        target = 1;
        pictures = [];
        if (reducedMotion) {
            for (const f of fish) f.visibility = 1;
            restingShoals(schools, guest, migrations?.visitors ?? [], seed);
        }
    }

    return { fish, grow, update, finish, channel, feed: (cloud, guest) => feed(fish, cloud, reducedMotion, guest) };
}
