import { cuttlefish } from './cuttlefish.js';
import { octopus } from './octopus.js';
import { artKey } from './art.js';
import { makeRig, swimmer } from './fish.js';
import { WIDTH, HEIGHT } from './layout.js';
import { randomStream } from './random.js';
import { createMigrations, passage } from './migrations.js';
import { createShoals } from './shoals.js';
import { dangerAt } from './escape.js';
import { cleaningStation } from './cleaning.js';
import { clownfish } from './clownfish.js';
import { planResidents } from './residents.js';
import { releasePainting } from '../garden/painting.js';

const branches = new Set(['staghorn', 'fan', 'finger', 'antler', 'candelabra', 'carnation', 'harp', 'anemone']);

function visible(a) {
    return a.alpha >= 0.12 && a.x >= 0 && a.x <= WIDTH && a.y >= 0 && a.y <= HEIGHT;
}

function sighting(a) {
    return { ...a, follow: () => visible(a) ? a : null };
}

// Prefer a direct hit to a near miss, even if the child has a broad touch
// radius. Re-read the same animal's moving bounds after selection rather
// than searching for another fish of that species in each frame.
export function nearestAnimal(animals, x, y, radius = 0) {
    let winner, best = Infinity;
    for (const a of animals) {
        if (!visible(a)) continue;
        const dx = x - a.x, dy = y - a.y;
        const u = dx / (a.width / 2 + radius);
        const v = dy / (a.height / 2 + radius);
        if (u * u + v * v > 1) continue;
        const direct = (2 * dx / a.width) ** 2 + (2 * dy / a.height) ** 2;
        const score = direct < 1 ? direct : 1 + Math.hypot(dx, dy);
        if (score < best) {
            best = score;
            winner = a;
        }
    }
    return winner ? sighting(winner) : null;
}

export function createWildlife(scene, offsetX, seed, reducedMotion, plan, invertebrates, specimens) {
    const random = randomStream(seed);
    const homes = planResidents(plan, seed);
    const station = reducedMotion ? null : cleaningStation(plan, homes);
    const rigs = new Map();
    const residents = [];
    const animals = [];
    const shelters = [];
    const migrations = createMigrations(seed ^ 0x9ac2, reducedMotion);
    const shoals = createShoals(seed ^ 0x2b34, reducedMotion, migrations, shelters);
    let guest, close = false;

    function shelter(p) {
        if (branches.has(p.species)) shelters.push({ x: p.x, y: p.y - p.height * 0.68 });
    }
    plan.opening.forEach(shelter);

    function create(species, depth, bounds = { key: species, alpha: 0 }) {
        if (!rigs.has(species)) rigs.set(species, makeRig(scene, species, reducedMotion));
        animals.push(bounds);
        const rig = rigs.get(species);
        const pose = swimmer(scene, rig, offsetX, depth, bounds);
        if (rig.thumbnail) rig.details.at(-1)(close);
        return pose;
    }

    // Allocate a swimmer once, only when its painting is first needed.
    // Large visitors pass behind both the schools and the rock shelves.
    const poses = new Map();
    function draw(fish, z, alpha) {
        if (!poses.has(fish)) {
            if (alpha <= 0) return;
            poses.set(fish, create(fish.species, z));
        }
        poses.get(fish)(fish.x, fish.y, fish.width, fish.turn, fish.pitch, fish.beat, alpha);
    }

    function drawBackground() {
        for (const v of migrations.visitors) draw(v, -5.93, v.alpha);
        for (const f of shoals.fish) {
            const opacity = (0.39 + f.depth * 0.54) * Math.max(0, f.arrival) * f.visibility;
            draw(f, -3.9 + f.layer * 0.8, opacity);
        }
    }
    drawBackground();

    function grow(progress, pictures, instant) {
        migrations.grow(progress);
        shoals.grow(progress, pictures, instant);
        if (reducedMotion || instant) drawBackground();
    }

    function channel(clear, occupied) {
        shoals.channel(clear, occupied);
        drawBackground();
    }

    function nest(home, instant) {
        const { patch } = home;
        let family;
        function swim(dt, wake, pointer) {
            if (!family) {
                // Another member of the same reward can mature first.
                const host = specimens?.find(a => a.key === 'anemone' && a.x === patch.x && a.y === patch.y - patch.height / 2);
                if (specimens && !host && !reducedMotion) return;
                family = clownfish(home, host?.canvas, reducedMotion, instant);
                const depth = host?.depth ?? -5.8 + patch.y / HEIGHT;
                for (const fish of family.pair) {
                    fish.bounds = { key: 'clown', alpha: 0 };
                    // Immediately behind its own colony, so the actual
                    // moving tentacles screen the fish at both scales.
                    fish.pose = create('clown', depth - 0.0001, fish.bounds);
                }
            }
            if (dt) family.step(dt, pointer, wake, migrations.visitors);
            for (const { pose, bounds, x, y, width, turn, pitch, beat, alpha, cover } of family.pair) {
                pose(x, y, width, turn, pitch, beat, alpha);
                // Follow only the exposed part. A tap on an empty nest
                // should open the anemone card.
                if (cover > bounds.height * 0.8) bounds.alpha = 0;
                else {
                    bounds.height -= cover;
                    bounds.y -= cover / 2;
                }
            }
        }
        swim(0);
        residents.push(swim);
    }

    function visit(first, progress, instant) {
        const group = plan.answers[Math.round(progress * plan.answers.length) - 1];
        group.forEach(shelter);
        const home = homes.get(first);
        if (!home) return;
        const { patch, kind, x, y, side, phase, pace, size } = home;
        if (kind === 'clown') return nest(home, instant);
        // A seahorse sometimes anchors to a sheltered ledge. Its snout
        // stays pointed into the channel as it rocks with the current.
        if (kind === 'seahorse') {
            const horse = scene.add.image(offsetX + x, y, artKey('seahorse'))
                .setOrigin(0.5, 0.92).setFlipX(x > WIDTH / 2).setDepth(-2.6);
            const bounds = { key: 'seahorse', x, width: horse.width * 73 / horse.height, height: 73, alpha: 1 };
            animals.push(bounds);
            const size = 73 / horse.height;
            let age = instant && !reducedMotion ? 1 : 0;
            function swim(dt) {
                age += dt;
                horse.setScale(size * (reducedMotion ? 1 : Math.min(1, age * 1.6)));
                horse.rotation = Math.sin(age * 1.65) * 0.12;
                horse.y = y + 34 + Math.cos(age * 1.2) * 7;
                bounds.y = horse.y - 30;
            }
            swim(0);
            residents.push(swim);
            return;
        }
        const pose = create(kind, -2.6);
        // A resident ducks into its own colony, then peeks back out.
        // Grazers take short bites off the rocks between visits.
        const client = station?.client === home;
        const grazer = kind === 'parrot' || kind === 'tang';
        const refugeX = Math.max(size / 2, Math.min(WIDTH - size / 2, patch.x));
        const refugeY = Math.min(717, patch.y - patch.height * 0.34);
        let age = instant && !reducedMotion ? 1 : 0, hide = 0;
        function swim(dt, pointer) {
            age += dt;
            const ax = client ? x + (station.x - x) * station.mix : x;
            const ay = client ? y + (station.y - y) * station.mix : y;
            const startled = (pointer && Math.hypot(pointer.x - ax, pointer.y - ay) < 85)
                || migrations.visitors.some(v => v.alpha > 0.1 && dangerAt(ax, ay, v) > 0.2);
            if (startled) hide += (1 - hide) * (1 - Math.exp(-dt * 8));
            else hide *= Math.exp(-dt * 1.9);
            const t = phase + pace * age;
            const heading = reducedMotion ? Math.sign(Math.cos(t)) : Math.tanh(Math.cos(t) * 18);
            const bite = grazer ? Math.max(0, Math.cos(3 * t)) ** 6 : 0;
            const px = x + (side ? 12 : 42) * Math.sin(t);
            const py = y + (side ? 22 : 9) * Math.sin(1.6 * t) + 4 * Math.sin(3 * t) + 13 * bite;
            const pitch = (side ? 0.24 : 0.1) * Math.cos(t * 1.6) + 0.42 * bite + 0.33 * hide;
            if (client && invertebrates?.shrimp) {
                const shrimp = invertebrates.shrimp;
                shrimp.visit = station.step(dt, shrimp.ready, startled || hide > 0.3);
                const { mix, face, lift, sway } = station;
                if (mix > 0) {
                    const arc = 4 * mix * (1 - mix);
                    pose(px + (station.x - px) * mix, py + (station.y - py) * mix - 42 * arc + sway,
                        size, heading + (face - heading) * Math.min(1, 3 * mix),
                        heading * pitch * (1 - mix) - 0.24 * face * lift, age * 5.2 + phase, 1);
                    return;
                }
            }
            pose(px + (refugeX - px) * hide, py + (refugeY - py) * hide,
                size * (1 - hide * 0.22), heading, heading * pitch, age * 6.5 + phase + 1.6 * hide,
                reducedMotion ? 1 : Math.min(1, age * 1.6) * (1 - 0.45 * hide), hide > 0.73);
        }
        swim(0);
        residents.push(swim);
    }

    function swimmingGuest(kind, instant, direction) {
        const journey = passage(kind, plan.channel, direction);
        const size = kind === 'turtle' ? 310 : 370;
        const pose = create(kind, -2);
        let age = instant && !reducedMotion ? 1 : 0;
        return { width: size, height: kind === 'manta' ? 234 : 196, swim(dt) {
            age += dt;
            const { x, y, turn, pitch, beat } = journey(age);
            this.x = x;
            this.y = y;
            this.width = size * (0.53 + 0.47 * Math.abs(turn));
            pose(x, y, size, turn, pitch, beat, reducedMotion ? 1 : Math.min(1, age * 1.6));
        }};
    }

    function finish(kind, instant) {
        plan.finale.forEach(shelter);
        const direction = random() < 0.5 ? 1 : -1;
        if (kind === 'octopus' || kind === 'cuttlefish') {
            const createGuest = kind === 'octopus' ? octopus : cuttlefish;
            guest = createGuest(scene, offsetX, seed, plan.channel, direction, reducedMotion);
            animals.push(guest);
            if (close) guest.detail(true);
        } else {
            guest = swimmingGuest(kind, instant, direction);
        }
        guest.swim(0);
        shoals.finish(guest);
        if (reducedMotion) drawBackground();
    }

    function update(delta, pointer) {
        if (reducedMotion) return;
        const dt = Math.min(150, delta) / 1000;
        guest?.swim(dt, pointer);
        const wake = shoals.update(delta, pointer, guest);
        for (const swim of residents) swim(dt, wake, pointer);
        drawBackground();
        // Share one preparation slot across the whole reef.
        for (const rig of rigs.values()) {
            if (!rig.prepare) continue;
            rig.prepare(performance.now() + 1);
            break;
        }
    }

    function present(drift) {
        return drift ? animals.concat(drift.bounds(offsetX)) : animals;
    }

    function feed(cloud) {
        shoals.feed(cloud, guest);
        if (reducedMotion) drawBackground();
    }

    function nearest(x, y, radius, drift) {
        return nearestAnimal(present(drift), x, y, radius);
    }

    function sightings(drift) {
        return present(drift).filter(visible).map(sighting);
    }

    function detail(scale) {
        close = scale > 1;
        guest?.detail?.(close);
        for (const { details } of rigs.values()) for (const show of details) show(close);
    }

    function destroy() {
        poses.clear();
        for (const animal of animals) animal.alpha = 0;
        residents.length = animals.length = 0;
        guest?.destroy?.();
        guest = null;
        for (const { key, thumbnail } of rigs.values()) {
            if (key) releasePainting(scene.textures, key);
            if (thumbnail) releasePainting(scene.textures, thumbnail);
        }
        rigs.clear();
    }

    return { grow, visit, finish, update, nearest, sightings, detail, feed, channel, destroy, visitors: migrations.visitors };
}
