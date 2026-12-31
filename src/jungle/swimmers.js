import { makeJoint } from './joint.js';

const clamp = value => Math.max(0, Math.min(1, value));
const reach = 368;
// Mostly even travel with a little easing into the two turns. Distances
// are measured from the centre of the river, in fractions of a crossing.
const track = u => reach * (0.7 * (2 * u - 1) - 0.3 * Math.cos(Math.PI * u));
const midSpeed = reach * (1.4 + 0.3 * Math.PI);

// Pivot and cutting line in the original paintings. The turtles paddle
// with the near foreleg. The other three species propel their tails.
const joints = {
    dolphin: [96, 98, 'M24 22 Q94 100 154 144 V230 H-30 V22 Z'],
    manatee: [80, 111, 'M15 25 Q70 113 126 151 V220 H-30 V25 Z'],
    caiman: [87, 58, 'M75 -20 L101 100 H-20 V-20 Z'],
    turtle: [150, 86, 'M118 91 Q161 80 175 68 V157 H94 Z']
};

// Let a calf follow the same current a body length behind. Hatchlings
// paddle in a looser V, with a different stroke speed for each turtle.
export function planSwimmers(random) {
    const range = (a, b) => a + random() * (b - a);
    const side = random() < 0.5 ? -1 : 1;
    const species = ['dolphin', 'dolphin', 'caiman', 'manatee', 'turtle'][Math.floor(random() * 5)];
    const period = species === 'dolphin' ? range(12.6, 13.6) : range(15, 20);
    const span = { dolphin: 183, manatee: 195, caiman: 237, turtle: 128 }[species];
    const members = species === 'caiman' ? 1 : species === 'turtle' ? 3 + Math.floor(random() * 2) : 2;
    const width = span * range(0.95, 1.07);
    const line = range(376, 390);
    const jump = range(1.24, 1.43);
    return Array.from({ length: members }, (_, i) => ({
        species, side, period,
        width: i ? width * range(0.49, 0.62) : width,
        line: line + [0, 43, -39, 76][i],
        lag: [0, 0.96, 1.2, 1.82][i] * width / midSpeed,
        rate: (i ? 1.23 : 1) * range(0.89, 1.09),
        phase: random() * Math.PI * 2,
        jump: species === 'dolphin' ? jump * (i ? 0.8 : 1) : 0
    }));
}

// The end of each crossing is a dive. While the animal is out of sight it
// can turn around without a sudden flip. Positions depend on elapsed time
// alone so we can look back along the track to place the wake and spray.
export function swimAt(animal, seconds) {
    const { species, side, period, width, line, lag, jump, rate, phase } = animal;
    const trip = 0.12 + Math.max(0, seconds - period * lag) / period;
    const lap = Math.floor(trip);
    const dir = lap % 2 ? -side : side;
    const angle = (trip - lap) * Math.PI;
    const beat = seconds * rate + phase;
    const breath = 0.5 + 0.5 * Math.sin(beat * 1.46);
    let progress = angle;
    let pitch, stroke, depth;
    const along = (trip - lap - 0.5) * period;
    let arc = 0;

    if (species === 'dolphin') {
        // Parabolic leaps, with a flatter return jump. Align the nose with
        // the tangent, allowing for its upward tilt in the original drawing.
        arc = clamp(1 - (along / jump) ** 2);
        const rise = width * (lap % 2 ? 0.32 : 0.46);
        const vx = midSpeed / period;
        const vy = 2 * rise * along / (jump * jump);
        const lift = clamp((jump + 0.72 - Math.abs(along)) / 0.72);
        pitch = 0.2 + Math.atan2(vy, vx) * lift;
        depth = 0.075 - 0.12 * breath - arc * rise / width;
        stroke = 0.23 * Math.sin(beat * 4.2) * (1 - arc) - 0.18 * arc;
    } else if (species === 'turtle') {
        const paddle = beat * 4.5;
        progress += 0.013 * Math.sin(paddle);
        pitch = -0.05 + 0.07 * Math.sin(paddle);
        depth = 0.16 - 0.19 * breath;
        stroke = 0.54 * Math.cos(paddle);
    } else if (species === 'manatee') {
        progress -= 0.04 * Math.sin(4 * angle);
        pitch = 0.12 - 0.23 * breath;
        depth = 0.14 - 0.26 * breath;
        stroke = 0.19 * Math.sin(2 * beat);
    } else {
        // A caiman pushes off, then glides almost motionless, eyes above water.
        progress -= 0.154 * Math.sin(6 * angle);
        pitch = 0.035 * Math.cos(beat);
        depth = 0.12 - 0.11 * breath;
        stroke = Math.sin(3.2 * beat) * (0.05 + 0.15 * Math.sin(3 * angle) ** 2);
    }

    const visible = clamp((Math.sin(angle) - 0.28) * 4);
    const arrival = clamp((seconds - period * lag) / 1.07);
    const alpha = arrival * visible;
    return {
        x: 672 + dir * track(progress / Math.PI),
        y: line + width * (depth + 0.27 * (1 - alpha)),
        pitch: dir * pitch, dir, stroke, along, arc, alpha,
        wake: alpha * visible * (1 - arc)
    };
}

// A short crown breaks into droplets. Each bead has its own flight time
// and keeps travelling after the swimmer has left the point of impact.
function splash(foam, x, y, age, size) {
    if (age < 0 || age >= 1.9) return;
    const t = age / 1.9;
    foam.lineStyle(2, 0xfffcea, (1 - t) * 0.9);
    foam.strokeEllipse(x, y, size * (0.24 + t), size * (0.04 + t * 0.12), 32);
    for (let i = 0; i < 21; i++) {
        const flight = 0.38 + (i * 13 % 21) * 0.033;
        const u = age / flight;
        if (u > 1) continue;
        const dx = (i - 10) * (0.008 + 0.036 * u);
        const lift = 1.54 * u * (1 - u) * flight ** 2;
        const px = x + dx * size;
        const py = y - lift * size;
        const width = 3.5 + i % 3;
        if (u < 0.31) {
            foam.lineStyle(width, 0xf5ffff, 0.69 * (1 - u / 0.31));
            foam.lineBetween(x + dx * size * 0.53, y, px, py);
        }
        foam.fillStyle(0x469eac, 0.62 * (1 - u));
        foam.fillEllipse(px + 0.5, py + 1, width + 1, width + 3, 8);
        foam.fillStyle(0xffffed, 1 - u * u);
        foam.fillEllipse(px, py, width, width + 2, 8);
    }
}

function wake(ink, foam, animal, now, seconds) {
    const { line, width, jump, period } = animal;
    const { x, dir, alpha, along, arc } = now;
    ink.fillStyle(0x1c6e76, alpha * (0.2 - 0.09 * arc));
    ink.fillEllipse(x, line + 6, width * (0.98 - 0.24 * arc), width * 0.13, 24);
    // Each ripple expands where it was made, even when the swimmer dives.
    for (let age = seconds % 0.53; age < 1.59; age += 0.53) {
        const past = swimAt(animal, seconds - age);
        const t = age / 1.59;
        const span = width * (0.86 + t * 0.66);
        const rise = width * (0.06 + t * 0.15);
        // The far rim passes behind the swimmer. Only a few flecks of
        // reflected sky on the near rim cross in front of the body.
        ink.lineStyle(1.8, 0xfffdec, past.wake * (1 - t) * 0.82);
        ink.strokeEllipse(past.x, line, span, rise, 32);
        foam.fillStyle(0xffffed, past.wake * (1 - t) * 0.75);
        foam.fillEllipse(past.x - dir * span * 0.15, line + rise * 0.47, span * 0.14, 2.4, 10);
    }
    foam.fillStyle(0xffffec, 0.84 * now.wake);
    foam.fillEllipse(x + dir * width * 0.34, line + 1, width * 0.29, 3, 12);
    foam.fillEllipse(x + dir * width * 0.12, line + 1, width * 0.08, 2, 8);
    if (jump) {
        const travel = dir * track(0.5 + jump / period);
        splash(foam, 672 - travel, line, along + jump * 0.76, width * 0.72);
        splash(foam, 672 + travel, line, along - jump * 0.55, width);
    }
}

export function addSwimmers(scene, offsetX, ink, foam, family) {
    const { species } = family[0];
    const [px, py, path] = joints[species];
    const key = makeJoint(scene.textures, species, path, 8);

    function puppet(depth, under) {
        const body = scene.add.image(0, 0, key, 'body');
        const { width, height } = body;
        const limb = scene.add.image(px - width / 2, py - height / 2, key, 'joint')
            .setOrigin(px / width, py / height);
        if (under) {
            body.setTint(0x9de9e0);
            limb.setTint(0x9de9e0);
        }
        return { group: scene.add.container(0, 0, [limb, body]).setDepth(depth), limb, width };
    }

    const actors = family.map(animal => {
        // Keep the clip level while the two identical poses pitch together.
        const depth = -5.58 + (animal.line - 340) / 500;
        const under = puppet(depth, true);
        const above = puppet(depth + 0.01, false);
        const clip = scene.make.graphics({ add: false });
        clip.fillRect(offsetX, 0, 1344, animal.line);
        above.group.setMask(clip.createGeometryMask());
        return { animal, above, under, clip, size: animal.width / above.width };
    });

    let leader;
    function sprayAt(x) {
        const { jump, width } = family[0];
        if (!jump) return 0;
        return clamp((1.56 - Math.abs(leader.along) / jump) * 1.8)
            * clamp((width - Math.abs(leader.x - x)) / 85);
    }

    function update(seconds) {
        for (const { animal, under, above, size } of actors) {
            const pose = swimAt(animal, seconds);
            if (animal === family[0]) leader = pose;
            for (const { group, limb } of [under, above]) {
                group.setPosition(offsetX + pose.x, pose.y).setScale(pose.dir * size, size).setRotation(pose.pitch);
                limb.rotation = pose.stroke;
            }
            under.group.setAlpha(pose.alpha * 0.54);
            above.group.setAlpha(pose.alpha);
            wake(ink, foam, animal, pose, seconds);
        }
    }

    function destroy() {
        for (const { under, above, clip } of actors) {
            above.group.clearMask(true).destroy();
            under.group.destroy();
            clip.destroy();
        }
        scene.textures.remove(key);
    }

    return { update, sprayAt, destroy };
}
