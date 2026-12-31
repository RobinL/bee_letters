import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

// The first visitors patrol the upper water. Further into the round, the
// bottom of the channel opens to a slower shark and deeper, wider sweeps.
const thresholds = [0.20, 0.36, 0.52, 0.68, 0.82];
const animals = [
    { species: 'reefShark',    size: 286, aspect: 190 / 406, seconds: 8.6, beat: 2.9 },
    { species: 'eagleRay',     size: 248, aspect: 276 / 377, seconds: 11,  beat: 1.9 },
    { species: 'leopardShark', size: 277, aspect: 171 / 409, seconds: 12,  beat: 2.4 },
    { species: 'manta',        size: 304, aspect: 266 / 390, seconds: 13,  beat: 1.4 },
    { species: 'dolphin',      size: 251, aspect: 211 / 402, seconds: 8.5, beat: 3.1 }
];

const TAU = 2 * Math.PI;
function smooth(t) {
    const u = Math.max(0, Math.min(1, t));
    return u * u * (3 - 2 * u);
}

// A reef shark aims into a group of small fish. A dolphin cuts in from
// above or below. Both commit to the projected crossing, leaving the fish
// time to split and slip away. Rays and the bottom-feeding leopard shark
// have no pursuit routine.
function approach(pass, age, fish) {
    if (pass.hunt || pass.reach || pass.dive || age < 0.5 || age > pass.duration - 2.7) return;
    const dolphin = pass.species === 'dolphin';
    if (!dolphin && pass.species !== 'reefShark') return;
    const { x, y } = position(pass, (age + 1.32) / pass.duration);
    const nose = x + pass.direction * pass.size * 0.37;
    let weight = 0, rise = 0;
    for (const f of fish) {
        if (f.arrival < 0.5 || !f.visibility) continue;
        // Lead the school without following a startled outlier.
        const dx = (f.x + f.vx * 0.7 - nose) / 160;
        const dy = f.y + f.vy * 0.45 - y;
        const w = 1 - dx * dx - (dy / (dolphin ? 196 : 155)) ** 2;
        if (w <= 0) continue;
        rise += w * dy;
        weight += w;
    }
    if (weight >= 0.95) {
        pass.hunt = { start: age, rise: Math.max(-87, Math.min(87, rise / weight)), stride: dolphin ? 83 : 69 };
    }
}

// Take one slower stroke, accelerate and coast back to the original
// course. These offsets start and end with zero slope.
function sprint(age) {
    return 1.42 * smooth((age - 0.78) / 0.73) - 0.55 * smooth(age / 0.78) - 0.87 * smooth((age - 1.51) / 1.19);
}

// At a bank the animal recedes, turns around and returns in a parallel
// lane. Round off the tip of the bend so neither heading nor speed snaps.
function position(pass, t, companion) {
    const { species, phase, direction, reach, low, dive } = pass;
    const u = t + 0.023 * (Math.sin(TAU * t + phase) - Math.sin(phase));
    const turn = reach ? Math.tanh(18 * (0.5 - u)) : 1;
    const bend = (Math.hypot(2 * u - 1, 0.13) - 0.13) / (Math.hypot(1, 0.13) - 0.13);
    const across = reach ? reach * (1 - bend) : u;
    let x = WIDTH / 2 + direction * (WIDTH + 80) * (across - 0.5);
    const angle = TAU * u + phase;
    const arch = Math.sin(Math.PI * u);
    const near = (0.45 + 0.44 * Math.cos(angle)) * (0.44 + 0.56 * turn * turn);
    const heading = direction * turn * (0.87 + 0.13 * near);
    let y = low ? 512 : 174;
    if (dive) y += 332 * smooth((u - 0.24) / 0.52);
    if (species === 'dolphin') {
        // Shallow, fast porpoising arcs.
        y += 29 * Math.sin(2.4 * angle) + 12 * arch;
    } else if (species === 'leopardShark') {
        y += 15 * Math.sin(1.8 * angle) + 18 * arch;
    } else if (species === 'reefShark') {
        y += 25 * Math.sin(angle) - 9 * Math.sin(2 * angle);
    } else {
        y += 27 * Math.sin(angle) + 14 * Math.sin(2 * angle);
    }
    if (reach) y += turn * 32 * arch;
    if (companion) y += low ? -57 : 55;
    if (pass.hunt) {
        const age = pass.duration * t - pass.hunt.start;
        x += direction * pass.hunt.stride * sprint(age);
        y += pass.hunt.rise * smooth(age / 1.3) * smooth((2.7 - age) / 1.4);
    }
    // Leave a little water above the wings beneath the top-right controls.
    const wingRoom = species === 'eagleRay' || species === 'manta' ? 1.32 : 1.17;
    const gap = 18 + 56 * smooth((x - 700) / 207) + pass.size * pass.aspect * wingRoom / 2 - y;
    y += (gap + Math.hypot(gap, 12)) * 0.5;
    return { x, y, near, heading };
}

function pose(out, pass, age, fade, companion = false) {
    const t = age / pass.duration;
    if (t <= 0 || t >= 1) return;
    const { x, y, near, heading } = position(pass, t, companion);
    const ahead = position(pass, t + 0.001, companion);
    const elapsed = pass.hunt ? age - pass.hunt.start : -1;
    const rush = smooth(elapsed / 1.25) * smooth((2.7 - elapsed) / 1.45);
    const size = pass.size * (0.83 + near * 0.21 + rush * 0.047) * (companion ? 0.66 : 1);
    out.x = x;
    out.y = y;
    out.width = size;
    out.height = size * pass.aspect;
    out.turn = heading;
    out.pitch = Math.atan2(ahead.y - y, Math.abs(ahead.x - x) + 0.05) * 0.8 * heading;
    out.pitch = Math.max(-0.63, Math.min(0.63, out.pitch));
    out.beat = pass.phase + pass.beat * age + 0.27 * Math.sin(1.8 * age);
    out.beat += TAU * smooth((elapsed - 0.46) / 1.26);
    // Recede into the blue behind the draggable bubbles. A companion trails
    // farther away, with its own wing stroke and a softer silhouette.
    const behind = smooth((Math.min(x, WIDTH - x) - 110) / 180)
        * smooth((y + out.height * 0.3 - 224) / 92) * smooth((550 - y) / 96);
    const edge = smooth(age / 1.15) * smooth((pass.duration - age) / 1.15);
    out.alpha = (0.31 + near * 0.25 + rush * 0.23) * edge * (1 - 0.58 * behind) * fade * (companion ? 0.75 : 1);
}

export function createMigrations(seed, reducedMotion) {
    const random = randomStream(seed);
    const range = (lo, hi) => lo + random() * (hi - lo);
    const arrivals = [...animals];
    // Keep the shark and eagle ray first, then surprise the player.
    for (let i = arrivals.length - 1; i > 2; i--) {
        const j = Math.floor(range(2, i + 1));
        [arrivals[i], arrivals[j]] = [arrivals[j], arrivals[i]];
    }
    // Stable slots let Phaser reuse its painted rigs for the whole round.
    const visitors = [...arrivals, arrivals[1]].map(({ species, size, aspect }) => ({
        species, x: 0, y: 0, width: size, height: size * aspect,
        turn: 1, pitch: 0, beat: 0, alpha: 0
    }));
    let available = 0, seen = 0, last = -1;
    let time = 0, next = 0, finale = Infinity;
    let active;

    function start(index, first) {
        const animal = arrivals[index];
        const { species } = animal;
        const delay = species === 'eagleRay' && random() < 0.27 ? range(1.18, 1.57) : 0;
        const reach = !delay && !first && random() < 0.4 ? range(0.49, 0.73) : 0;
        const low = species === 'leopardShark' || (!first && species !== 'dolphin' && random() < 0.27);
        const dive = !reducedMotion && time < finale && !reach && !low && !delay
            && (!first || index > 1) && random() < 0.24;
        const duration = animal.seconds * range(0.9, 1.1) * (reach ? reach * 2 : 1);
        return {
            ...animal, index, size: animal.size * range(0.94, 1.04),
            start: next, duration, delay, reach, low, dive,
            phase: range(0, TAU), direction: random() < 0.5 ? 1 : -1
        };
    }

    function grow(progress) {
        if (progress >= 1 && time < finale) {
            // Let the final guest have the channel to itself on arrival.
            finale = time;
            next = time + 5.4;
        }
        const count = thresholds.filter(at => at <= progress).length;
        if (count <= available) return;
        available = count;
        if (reducedMotion) {
            for (const v of visitors) v.alpha = 0;
            const still = start(count - 1, true);
            pose(visitors[still.index], still, still.duration * range(0.29, 0.42), 1);
        } else if (time < finale && !active) next = time;
    }

    function update(delta, fish) {
        if (reducedMotion || !available) return;
        time += delta / 1000;
        for (const v of visitors) v.alpha = 0;
        if (active && active.start <= finale && time >= finale) {
            if (time < finale + 1) draw(1 - smooth(time - finale));
            else active = null;
            if (time < next) return;
        }
        if (active && time >= active.start + active.duration + active.delay) {
            const rest = seen < available ? range(0.45, 0.9) : range(4, 8) + (available === 1 ? 5 : 0);
            next = active.start + active.duration + active.delay + rest;
            active = null;
        }
        if (!active && time >= next) {
            // Pending first appearances have priority, even if several
            // species were unlocked during one passing shark.
            const first = seen < available;
            let index = seen;
            if (!first) {
                index = Math.floor(random() * (available - 1));
                if (index >= last && available > 1) index++;
            }
            active = start(index, first);
            last = index;
        }
        if (active) {
            if (fish) approach(active, time - active.start, fish);
            // Replay a brief glimpse cut short by the finale.
            if (time - active.start >= 1.5) seen = Math.max(seen, active.index + 1);
            draw(1);
        }
    }

    function draw(visibility) {
        const age = time - active.start;
        pose(visitors[active.index], active, age, visibility);
        if (active.delay) pose(visitors.at(-1), active, age - active.delay, visibility, true);
    }

    return { visitors, grow, update };
}

// After the pictures leave, the guest can use the whole channel. The
// turtle grazes low and rises towards the light. Mantas bank through a
// figure eight. The whale shark makes longer, shallower feeding sweeps.
export function passage(kind, channel, direction) {
    const turtle = kind === 'turtle', whale = kind === 'whaleShark';
    const span = turtle ? 321 : whale ? 388 : 343;
    const pace = turtle ? 0.19 : whale ? 0.15 : 0.21;
    const stroke = turtle ? 1.9 : whale ? 1.4 : 1.55;
    const bias = (channel - WIDTH / 2) * 0.25;
    function path(age) {
        const t = age * pace;
        const bend = t + 0.1 * Math.sin(2.2 * t);
        const sweep = Math.sin(bend);
        const x = WIDTH / 2 + sweep * (direction * span + bias * sweep);
        const rise = turtle ? Math.max(0, -Math.sin(t * 1.2)) ** 3 : 0;
        const dip = turtle ? 68 * Math.max(0, Math.sin(1.2 * t)) ** 2 - 162 * rise
            : whale ? 49 * Math.sin(2.45 * t) : 82 * Math.sin(2 * bend);
        const y = 359 + dip - 5 * Math.sin(age * stroke);
        return { x, y };
    }
    return age => {
        const { x, y } = path(age);
        const next = path(age + 0.05);
        const dx = next.x - x;
        const turn = Math.tanh(dx * 3.4);
        const pitch = 0.37 * turn * Math.atan2(next.y - y, Math.abs(dx) + 1.6);
        const beat = age * stroke + 0.52 * Math.sin(2 * pace * age);
        return { x, y, turn, pitch, beat };
    };
}
