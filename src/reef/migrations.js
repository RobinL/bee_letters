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

// At a bank the animal recedes, turns around and returns in a parallel
// lane. Round off the tip of the bend so neither heading nor speed snaps.
function position(pass, t, companion) {
    const { species, phase, direction, reach, low, dive } = pass;
    const u = t + 0.023 * (Math.sin(TAU * t + phase) - Math.sin(phase));
    const turn = reach ? Math.tanh(18 * (0.5 - u)) : 1;
    const bend = (Math.hypot(2 * u - 1, 0.13) - 0.13) / (Math.hypot(1, 0.13) - 0.13);
    const across = reach ? reach * (1 - bend) : u;
    const x = WIDTH / 2 + direction * (WIDTH + 80) * (across - 0.5);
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
    // Leave a little water above the wings beneath the top-right controls.
    const wingRoom = species === 'eagleRay' || species === 'manta' ? 1.32 : 1.17;
    const gap = 74 + pass.size * pass.aspect * wingRoom / 2 - y;
    y += (gap + Math.hypot(gap, 12)) * 0.5 * smooth((x - 700) / 207);
    return { x, y, near, heading };
}

function pose(out, pass, age, fade, companion = false) {
    const t = age / pass.duration;
    if (t <= 0 || t >= 1) return;
    const { x, y, near, heading } = position(pass, t, companion);
    const ahead = position(pass, t + 0.001, companion);
    const size = pass.size * (0.83 + near * 0.21) * (companion ? 0.66 : 1);
    out.x = x;
    out.y = y;
    out.width = size;
    out.height = size * pass.aspect;
    out.turn = heading;
    out.pitch = Math.atan2(ahead.y - y, Math.abs(ahead.x - x) + 0.05) * 0.8 * heading;
    out.beat = pass.phase + pass.beat * age + 0.27 * Math.sin(1.8 * age);
    // Recede into the blue behind the draggable bubbles. A companion trails
    // farther away, with its own wing stroke and a softer silhouette.
    const behind = smooth((Math.min(x, WIDTH - x) - 110) / 180)
        * smooth((y + out.height * 0.3 - 224) / 92) * smooth((550 - y) / 96);
    const edge = smooth(age / 1.15) * smooth((pass.duration - age) / 1.15);
    out.alpha = (0.31 + near * 0.25) * edge * (1 - 0.58 * behind) * fade * (companion ? 0.75 : 1);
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

    function update(delta) {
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
