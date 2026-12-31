import { makeJoint } from './joint.js';
import { Reflection } from './reflections.js';
import { gardenRandom } from '../garden/planting.js';
import { makeBrush } from '../garden/botany.js';

const clamp = x => Math.min(1, Math.max(0, x));

// Paint the animal's habitat first. Pad spacing also determines the two
// landing points of the frog so its jumps work on any size of lily.
function pads({ width, guest, side, y: bank }, brush) {
    const { stamp, range, custom } = brush;
    // The side rafts sit further under the tree, clear of drifting logs.
    const far = side * width * (bank < 580 ? 0.25 : 0.49);
    const near = -side * width * (bank < 580 ? 0.43 : 0.19);
    const size = width * range(0.64, 0.74);
    const rim = {};
    const rafts = [[far, -12, size * range(0.58, 0.79)], [near, 0, size]];
    if (width > 119) rafts.unshift([-far, -16, size * 0.44]);
    if (bank > 580 && !guest && brush.random() < 0.64) {
        // A short runner bears younger pads on the sheltered side.
        for (let i = 0; i < 3; i++) {
            rafts.unshift([side * width * (0.15 - 0.19 * i), range(8, 14), size * (0.34 - i * 0.061)]);
        }
    }
    for (const [x, y, w] of rafts) {
        const at = range(0, 0.19);
        custom((ctx, t) => {
            const s = clamp((t - at) * 3);
            if (!s) return;
            ctx.fillStyle = '#17777551';
            ctx.strokeStyle = '#f5fff0b0';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(x, y + w * 0.12, w * 0.61 * s, w * 0.12 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
        const h = w * range(0.32, 0.44);
        stamp('pad', { x, y, at }, h, { width: w, anchorY: 0.5, angle: range(-0.063, 0.063) });
        if (x === near) rim.near = y + h * 0.45;
        if (x === far) rim.far = y + h * 0.45;
    }
    if (!guest) {
        stamp('lily', { x: near, y: 3, at: 0.39 }, size * 0.45, { anchorY: 0.87 });
        if (width > 135) stamp('lily', { x: far, y: -9, at: 0.58 }, size * 0.29);
    }
    return { paint: brush.paint, near, far, rim };
}

export function makeHabitat(patch, art) {
    const brush = makeBrush(gardenRandom(patch.seed), art, 0);
    if (patch.kind === 'pool') return pads(patch, brush);
    const { stamp, range } = brush;
    const { width, kind, side } = patch;
    const rock = kind === 'wader' || patch.guest === 'iguana' || patch.ledge;
    if (rock) {
        // Bed the broad stone in the bank with smaller ones behind it.
        // Let two trailing shoots follow the joints below the animal's feet.
        stamp('moss', { x: -side * 29, y: 41 }, 56, { width: 1.2 * width, duration: 0.44 });
        stamp('moss', { x: 0, y: 23 }, 44, { width, duration: 0.5 });
        for (const dir of [-1, 1]) {
            const x = dir * width * 0.29;
            const tip = { x: x + dir * range(4, 18), y: range(43, 60) };
            const trail = brush.shoot({ x, y: 11, at: 0.23 }, { x: x + 12 * dir, y: 22 }, tip, 1.86, 0.39);
            for (let j = 0; j < 8; j++) {
                stamp('heart', trail(j / 8), range(14, 23) * (1 - j * 0.053),
                    { anchorY: 0.18, angle: (j % 2 ? 1 : -1) * range(0.51, 1.31), folded: true });
            }
        }
    }
    for (let n = 0; n < 9; n++) {
        const dir = n % 2 ? -1 : 1;
        const x = dir * width * range(0.25, 0.41);
        const h = range(18, rock ? 44 : 67);
        stamp(n % 3 ? 'calathea' : 'heart', { x, y: rock ? 13 : 3, at: range(0, 0.34) },
            h, { angle: dir * range(0.1, 1.12), unfold: dir * 0.74 });
    }
    if (!rock) stamp('spray', { x: -side * width * 0.49, y: -10, at: 0.34 }, 35);
    const bounds = rock ? { left: -118, width: 236, top: -78, height: 164 } : undefined;
    return { paint: brush.paint, perch: 0, bounds };
}

const feet = { macaw: 0.85, 'blue-macaw': 0.78, toucan: 0.94, parrot: 0.95, otter: 0.91, iguana: 0.87 };
const footing = { 'blue-macaw': 0.23, macaw: 0.06, monkey: 0.16, capuchin: 0.14 };

// Pivot and neckline, in the original cutouts' pixels. Cut along the shoulder
// or bib so a turn moves the beak, muzzle or ears without moving the feet.
const necks = {
    'blue-macaw': [183, 56, 'M127 -40 L142 49 Q192 44 220 95'],
    macaw: [172, 77, 'M94 -40 L111 40 Q168 46 198 117'],
    toucan: [122, 76, 'M66 -40 L65 79 Q125 74 175 117'],
    parrot: [161, 75, 'M76 -40 L87 64 Q165 73 224 121'],
    capuchin: [151, 82, 'M98 -40 L98 73 Q146 86 219 105'],
    monkey: [154, 83, 'M89 -40 L89 72 Q149 85 219 112'],
    sloth: [146, 73, 'M117 -40 Q94 29 99 78 Q142 103 233 79'],
    egret: [98, 44, 'M65 -40 L65 48 Q97 58 116 34 L175 41'],
    spoonbill: [142, 73, 'M109 -40 L121 43 Q151 64 169 108'],
    armadillo: [175, 78, 'M146 -40 Q174 73 171 107 L230 132'],
    tapir: [147, 71, 'M116 -40 Q119 54 169 116'],
    capybara: [142, 81, 'M78 -40 Q83 65 185 112'],
    fawn: [144, 85, 'M82 -40 L86 50 L124 58 Q140 92 181 104'],
    coati: [164, 97, 'M123 -40 Q132 108 195 146'],
    otter: [155, 78, 'M88 -40 L100 66 Q152 80 216 118'],
    jaguar: [157, 96, 'M86 -40 L91 85 Q145 104 223 113'],
    anteater: [168, 54, 'M214 -40 Q121 78 180 80 L237 146'],
    iguana: [166, 66, 'M135 -40 Q125 76 195 131']
};

function articulate(scene, group, guest) {
    const [px, py, line] = necks[guest];
    const overlap = guest === 'capuchin' || guest === 'egret' ? 5 : 15;
    const key = makeJoint(scene.textures, guest, line + ' H285 V-40 Z', overlap);
    group.once('destroy', () => scene.textures.remove(key));
    return { key, px, py };
}

function ease(t) {
    const u = clamp(t);
    return u * u * (3 - 2 * u);
}

// A gesture has a quiet start and finish. A jump follows a ballistic arc
// between two fixed contacts, with a quick recoil on landing.
function pulse(t, start, duration) {
    return Math.sin(Math.PI * clamp((t - start) / duration)) ** 2;
}

function arc(t) {
    return 4 * t * (1 - t);
}

function ripples(ink, x, y, width, elapsed) {
    if (elapsed < 0 || elapsed > 1.1) return;
    for (const delay of [0, 0.2]) {
        const t = clamp((elapsed - delay) / 0.9);
        if (!t || t === 1) continue;
        const diameter = width * (0.97 + t * 0.88);
        ink.lineStyle(1.7, 0xfffeed, (1 - t) * 0.85);
        ink.strokeEllipse(x, y + width * 0.04, diameter, diameter * 0.39, 32);
    }
    for (const i of [-2, -1, 1, 2]) {
        const t = clamp(elapsed / (0.3 + 0.08 * Math.abs(i)));
        if (t === 1) continue;
        const dx = Math.sign(i) * width * (0.38 + Math.abs(i) * t * 0.16);
        ink.fillStyle(0xfffeed, 0.86 * (1 - t));
        ink.fillEllipse(x + dx, y - arc(t) * (12 + i * 3), 3, 5, 8);
    }
}

// All visitors are children of their own perch, including the shadow and
// the little one in a family. They share its motion in the breeze.
export function addVisitors(scene, group, patch, habitat, reducedMotion) {
    const { guest, kind, side, bed, family, width, height } = patch;
    const random = gardenRandom(patch.seed ^ 0x38ab5e);
    const frog = kind === 'pool' || kind === 'bracket' || kind === 'parasol';
    const perched = kind === 'branch';
    const wading = kind === 'wader';
    const bird = perched && !!feet[guest];
    const rock = wading || guest === 'iguana' || patch.ledge;
    const limit = frog ? width * (patch.y > 580 ? 0.29 : 0.35)
        : perched ? (bed === 'back' ? 130 : 98) : family ? width * 0.68 : width;
    const ceiling = side === 1 ? 7 : 61;
    const rise = perched && bed === 'back' ? Math.min(height + 12, patch.y - ceiling - 9) : height;
    const rig = !reducedMotion && !frog ? articulate(scene, group, guest) : null;
    const ink = kind === 'pool' && !reducedMotion ? scene.add.graphics() : null;
    if (ink) group.add(ink);

    // A shared clock lets a parent answer its young. Other perches wait
    // different lengths of time before stirring, even if planted together.
    const pause = 0.55 + random() * 3;
    const cycle = (frog ? 4.7 : 6.3) + random() * 3.6;
    const speed = 0.88 + random() * 0.27;
    const reach = 0.76 + random() * 0.24;

    function inhabit(child) {
        const shadow = scene.add.ellipse(0, 0, 1, 1, 0x392e1c, 0.29);
        const sprite = rig ? scene.add.image(0, 0, rig.key, 'body') : scene.add.image(0, 0, 'jungle-' + guest);
        const sole = feet[guest] ?? 0.99;
        sprite.setOrigin(0.5, sole);
        const size = Math.min(limit / sprite.width, rise / sprite.height) * (child ? 0.52 : 1);
        const actor = scene.add.container(0, 0, [sprite]);
        let head;
        if (rig) {
            const { px, py } = rig;
            head = scene.add.image(px - sprite.width / 2, py - sole * sprite.height, rig.key, 'joint')
                .setOrigin(px / sprite.width, py / sprite.height);
            actor.add(head);
        }
        const footprint = size * sprite.width;
        const start = child ? 0.75 : 0.54;
        group.add([shadow, actor]);
        const mirror = kind === 'pool' && new Reflection(scene, actor, sprite.texture.key, 5);

        return (t, time, reverse, greeting, seconds) => {
            const arrived = ease((t - start) / (1 - start));
            const entry = 1 - arrived;
            let direction = child ? -side : side;
            let x = frog ? habitat.near : habitat.perch;
            let y = rock ? -9 : child ? 6 : 0;
            let lift = 0;
            let tilt = 0;
            let nod = 0;
            let line;

            if (frog) {
                const jump = clamp((time - 0.35) / 0.48);
                const blend = reverse ? 1 - jump : jump;
                x += (habitat.far - habitat.near) * blend;
                y -= 12 * blend;
                if (mirror) line = habitat.rim.near + (habitat.rim.far - habitat.rim.near) * blend;
                const turn = clamp((time - 2.06) / 0.28);
                if (reverse !== (turn > 0.5)) direction *= -1;
                lift = arc(jump) * (patch.y > 580 ? 13 : 38 + 12 * reach) + arc(turn) * 8;
                tilt = 0.2 * pulse(time, 0, 0.35) + 0.24 * pulse(time, 0.83, 0.25)
                    + arc(jump) * (jump - 0.5) * 1.55 - arc(turn) * (turn - 0.5) * 0.5;
                if (ink) {
                    ink.clear();
                    ripples(ink, x, y, width * (reverse ? 0.71 : 0.51), time - 0.83);
                }
            } else if (perched) {
                const sleepy = guest === 'sloth';
                const duration = bird ? 0.32 : 0.41;
                const out = clamp((time - 0.74) / duration);
                const back = clamp((time - 2.08) / duration);
                const step = sleepy || patch.swing ? 0 : (bed === 'back' ? 32 : 11) * reach;
                const dx = step * side * (out - back) * (reverse ? -1 : 1);
                x += dx;
                const toes = dx + side * footprint * (footing[guest] ?? 0);
                y = (habitat.surface?.(toes) ?? 0) + (bird ? 3 : 2);
                if (step) {
                    const clearance = patch.y - ceiling - size * sprite.height * sole;
                    lift = Math.max(0, Math.min(clearance, bird ? 16 : 22)) * (arc(out) + arc(back));
                    tilt = (reverse ? -0.1 : 0.1) * (arc(out) - arc(back));
                }
                if (sleepy) {
                    nod = 0.14 * pulse(time, 0, 3.4) - 0.1 * pulse(time, 3.5, 1.3);
                } else {
                    nod = -0.25 * pulse(time, 0, 0.64) + 0.29 * pulse(time, 1.14, 0.6)
                        + (bird ? 0.23 : -0.22) * pulse(time, 1.68, 0.38)
                        - 0.14 * pulse(time, 2.56, 0.78);
                }
            } else if (wading) {
                const strike = guest === 'egret'
                    ? ease((time - 0.65) / 0.26) - ease((time - 1.13) / 0.85)
                    : pulse(time, 0.3, 2.33);
                nod = 1.03 * strike - 0.1 * pulse(time, 0, 0.65);
                if (guest === 'spoonbill') nod += 0.18 * pulse(time, 1.7, 0.86);
            } else if (family) {
                const approach = clamp((time - 0.4) / 0.34);
                const away = clamp((time - 1.73) / 0.39);
                if (child) {
                    const distance = guest === 'anteater' ? 9 : guest === 'fawn' ? 24 : 17;
                    x += side * (width * 0.32 - distance * (approach - away));
                    lift = 12 * arc(approach) + 15 * arc(away) + 7 * arc(clamp((time - 2.19) / 0.26));
                    tilt = -0.1 * arc(approach) + 0.13 * arc(away);
                    nod = -0.26 * pulse(time, 0.68, 1.1) + 0.17 * pulse(time, 2.4, 0.45);
                } else {
                    x -= width * side * 0.16;
                    nod = 0.39 * pulse(time, 0.55, 1.32) - 0.15 * pulse(time, 2.12, 0.93);
                }
            } else {
                const rooting = ['armadillo', 'anteater', 'tapir', 'coati'].includes(guest);
                nod = rooting ? 0.34 * pulse(time, 0, 1.3) + 0.28 * pulse(time, 1.12, 1.2)
                    : -0.22 * pulse(time, 0, 1.1) + 0.24 * pulse(time, 1.27, 1.15);
            }

            // A tap starts a short greeting without resetting a jump or
            // interrupting a family visit. The youngster answers a beat later.
            const hello = pulse(greeting, child ? 0.39 : 0, guest === 'sloth' ? 1.48 : 0.61);
            if (frog) {
                const hop = 11 * hello;
                lift += hop;
                tilt -= 0.25 * hello;
                if (ink) ripples(ink, x, y, width * 0.48, greeting - 0.61);
            } else {
                nod -= (bird ? 0.41 : 0.25) * hello;
                tilt -= (child ? 0.15 : 0.054) * hello;
                if (child) lift += 13 * hello;
            }
            if (perched || frog) lift += entry * (perched ? Math.min(27, patch.y - rise - ceiling) : 21);
            if (head) head.rotation = nod * reach - entry * 0.21;
            actor.setScale(direction * size, size).setPosition(x, y - lift).setAlpha(arrived);
            actor.rotation = direction * tilt;
            if (mirror) {
                // The nearer pad has a higher rim. Keep the waterline on
                // the pad even at the top of the frog's leap.
                const foot = size * sprite.height * (sole - 0.5);
                mirror.draw({
                    x: group.x + x + foot * Math.sin(actor.rotation),
                    y: group.y + actor.y - foot * Math.cos(actor.rotation),
                    line: group.y + line, width: direction * footprint, angle: actor.rotation,
                    alpha: arrived * 0.34, time: seconds
                });
            }
            shadow.setPosition(x, y).setAlpha(arrived * clamp(1 - lift / 46));
            shadow.setScale(footprint * (perched ? 0.54 : 0.84), footprint * 0.094);
        };
    }

    const adult = inhabit(false);
    const young = family ? inhabit(true) : null;
    return (t, seconds, greeting = Infinity) => {
        const time = reducedMotion ? 0 : Math.max(0, (seconds - pause) * speed);
        const reverse = Math.floor(time / cycle) % 2 === 1;
        adult(t, time % cycle, reverse, greeting, seconds);
        young?.(t, time % cycle, reverse, greeting, seconds);
    };
}
