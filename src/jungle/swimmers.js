import { makeJoint } from './joint.js';
import { Reflection } from './reflections.js';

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

// An ellipse fitted to each body, in units of its painted width.
// The dolphins in particular enter and leave the water almost upright.
const shapes = {
    dolphin: { half: 0.46, radius: 0.133, angle: -0.38, lift: 0.074 },
    manatee: { half: 0.46, radius: 0.19, angle: -0.27, lift: 0.061 },
    turtle: { half: 0.47, radius: 0.185, angle: -0.16, lift: 0.046 },
    caiman: { half: 0.48, radius: 0.092, angle: -0.18, lift: 0.018 }
};

export function waterContact({ species, width, line }, { x, y, dir, pitch }) {
    const { half, radius, angle, lift } = shapes[species];
    const sin = Math.sin(pitch + dir * angle);
    const cos = Math.cos(pitch + dir * angle);
    // Intersect the tilted body with the horizontal waterline. A glint
    // travels from tail to nose as the animal pitches through the surface.
    const dy = (line - y) / width + lift * Math.cos(pitch);
    const height2 = (half * sin) ** 2 + (radius * cos) ** 2;
    const z = 1 - dy ** 2 / height2;
    if (z <= 0) return { x, span: 0 };
    const shift = dy * (half ** 2 - radius ** 2) * cos * sin / height2;
    return {
        x: x + width * (lift * Math.sin(pitch) + shift),
        span: width * 2 * half * radius * Math.sqrt(z / height2)
    };
}

// Let a calf follow the same current a body length behind. Hatchlings
// paddle in a looser V, with a different stroke speed for each turtle.
export function planSwimmers(random, creek = false) {
    const range = (a, b) => a + random() * (b - a);
    const side = random() < 0.5 ? -1 : 1;
    const species = creek ? ['turtle', 'caiman', 'turtle'][Math.floor(random() * 3)]
        : ['dolphin', 'dolphin', 'caiman', 'manatee', 'turtle'][Math.floor(random() * 5)];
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
        pitch: dir * pitch, dir, stroke, lap, along, arc, alpha,
        wake: alpha * visible * (1 - arc)
    };
}

// Locate the last contact before takeoff and the first on return. Cache
// both for this crossing, so even a skipped frame leaves the spray centred
// on the tail or nose instead of following the swimmer across the river.
export function crossings(animal, lap) {
    const apex = (lap + 0.38 + animal.lag) * animal.period;
    return [-1, 1].map(side => {
        let air = 0;
        let water = animal.jump;
        for (let i = 0; i < 8; i++) {
            const mid = (air + water) / 2;
            const pose = swimAt(animal, apex + side * mid);
            if (waterContact(animal, pose).span) water = mid;
            else air = mid;
        }
        const time = apex + side * water;
        const { x } = waterContact(animal, swimAt(animal, time));
        return { x, time, size: animal.width * (side < 0 ? 0.72 : 1) };
    });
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

function wake(ink, foam, actor, now, seconds) {
    const { animal } = actor;
    const { line, width, jump } = animal;
    const { x, dir, alpha, arc } = now;
    const shade = alpha * (0.067 - 0.039 * arc);
    for (let i = 0; i < 3; i++) {
        ink.fillStyle(0x1c6e76, shade);
        ink.fillEllipse(x, line + 6, width * (1.04 - 0.18 * i), width * (0.16 - 0.042 * i), 24);
    }
    // Each ripple expands where it was made, even when the swimmer dives.
    for (let age = seconds % 0.53; age < 1.59; age += 0.53) {
        const past = swimAt(animal, seconds - age);
        if (!past.wake) continue;
        const contact = waterContact(animal, past);
        if (!contact.span) continue;
        const t = age / 1.59;
        const span = contact.span + width * (0.1 + t * 0.66);
        const rise = width * (0.06 + t * 0.15);
        // The far rim passes behind the swimmer. Only a few flecks of
        // reflected sky on the near rim cross in front of the body.
        ink.lineStyle(1.8, 0xfffdec, past.wake * (1 - t) * 0.82);
        ink.strokeEllipse(contact.x, line, span, rise, 32);
        foam.fillStyle(0xffffed, past.wake * (1 - t) * 0.75);
        foam.fillEllipse(contact.x - past.dir * span * 0.15, line + rise * 0.47, span * 0.14, 2.4, 10);
    }
    const contact = waterContact(animal, now);
    if (contact.span) {
        foam.fillStyle(0xffffec, 0.84 * now.wake);
        foam.fillEllipse(contact.x + dir * contact.span * 0.34, line + 1, contact.span * 0.38, 3, 12);
        foam.fillEllipse(contact.x + dir * contact.span * 0.06, line + 1, contact.span * 0.11, 2, 8);
    }
    if (!jump) return;
    if (actor.lap !== now.lap) {
        actor.lap = now.lap;
        actor.hits = crossings(animal, now.lap);
    }
    for (const hit of actor.hits) splash(foam, hit.x, line, seconds - hit.time, hit.size);
}

export function addSwimmers(scene, offsetX, ink, foam, family) {
    const { species } = family[0];
    const [px, py, path] = joints[species];
    const key = makeJoint(scene.textures, species, path, 8);

    function puppet(under) {
        const body = scene.add.image(0, 0, key, 'body');
        const { width, height } = body;
        const limb = scene.add.image(px - width / 2, py - height / 2, key, 'joint')
            .setOrigin(px / width, py / height);
        if (under) {
            body.setTint(0x9de9e0);
            limb.setTint(0x9de9e0);
        }
        return { group: scene.add.container(0, 0, [limb, body]), limb, width };
    }

    // Clip in river coordinates so the water stays level through a leap.
    // Keep the two stencil areas small, just the size of this swimmer.
    function clip(layer, span, below) {
        const guide = scene.make.graphics({ add: false });
        guide.fillRect(-span, below ? 0 : -span, 2 * span, span);
        layer.setMask(guide.createGeometryMask());
        layer.once('destroy', () => {
            layer.clearMask(true);
            guide.destroy();
        });
        return guide;
    }

    const actors = family.map(animal => {
        const depth = -5.58 + (animal.line - 340) / 500;
        const under = puppet(true);
        const above = puppet(false);
        under.group.setAlpha(0.51);
        above.group.setDepth(depth + 0.01);
        const mirror = new Reflection(scene, above.group, 'jungle-' + species, animal.width > 100 ? 11 : 6);
        const water = scene.add.container(0, animal.line, [under.group, mirror.plane]).setDepth(depth);
        const top = clip(above.group, animal.width, false);
        const bottom = clip(water, animal.width, true);
        return { animal, above, under, water, top, bottom, mirror, size: animal.width / above.width };
    });

    let leader;
    function sprayAt(x) {
        const { jump, width } = family[0];
        if (!jump) return 0;
        return clamp((1.56 - Math.abs(leader.along) / jump) * 1.8)
            * clamp((width - Math.abs(leader.x - x)) / 85);
    }

    function update(seconds) {
        for (const actor of actors) {
            const { animal, under, above, water, top, bottom, mirror, size } = actor;
            const pose = swimAt(animal, seconds);
            if (animal === family[0]) leader = pose;
            const x = offsetX + pose.x;
            const depth = pose.y - animal.line;
            top.setPosition(x, animal.line);
            bottom.setPosition(x, animal.line);
            above.group.setPosition(x, pose.y).setScale(pose.dir * size, size).setRotation(pose.pitch);
            under.group.setPosition(x, depth).setScale(pose.dir * size, size).setRotation(pose.pitch);
            above.limb.rotation = under.limb.rotation = pose.stroke;
            // Bend just the submerged silhouette as a crest goes by.
            const wave = seconds * 3.7 + animal.phase;
            water.x = 1.9 * Math.sin(wave);
            water.scaleY = 0.88 + 0.045 * Math.cos(wave);
            above.group.setAlpha(pose.alpha);
            water.setAlpha(pose.alpha);
            mirror.draw({
                x, y: depth, line: 0, angle: pose.pitch, width: pose.dir * animal.width,
                time: seconds, alpha: 0.19 + 0.19 * pose.arc, impulse: pose.wake * 0.48
            });
            wake(ink, foam, actor, pose, seconds);
        }
    }

    function destroy() {
        for (const { above, water } of actors) {
            above.group.destroy();
            water.destroy();
        }
        scene.textures.remove(key);
    }

    return { update, sprayAt, destroy };
}
