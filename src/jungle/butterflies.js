import { gardenRandom } from '../garden/planting.js';
import { planNest } from './nest.js';
import { landing } from './pollinators.js';
import { smooth } from './sky.js';
import { WINGS, broods, paintWings } from './wings.js';

const TAU = Math.PI * 2;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, u) => a + (b - a) * u;

export function planFlight(seed) {
    const random = gardenRandom(seed ^ 0x36b2eae4);
    const range = (a, b) => a + random() * (b - a);
    const primary = Math.floor(random() * broods.length);
    const second = (primary + 1 + Math.floor(random() * (broods.length - 1))) % broods.length;
    const species = [broods[primary], broods[second]];
    const count = 4 + Math.floor(random() * 3);
    const butterflies = Array.from({ length: count }, (_, i) => ({
        type: i % 3 === 2 ? 1 : 0,
        delay: !i ? 0 : 0.32 * i,
        y: !i ? 378 : (i % 2 ? 287 : 484) + range(-19, 19),
        radius: range(376, 456), rise: !i ? 68 : range(37, 53),
        phase: !i ? 0 : range(-0.56, 0.48) + Math.floor(i / 2) * 1.67,
        speed: range(0.51, 0.68),
        beat: range(2.61, 4.1),
        size: !i ? 0.97 : range(0.32, 0.57),
        tilt: range(-0.17, 0.17),
        start: i % 2 ? -1 : 1
    }));
    spaceFlights(butterflies, random);
    return { species, butterflies };
}

// Give each newcomer a route past the others in the first few seconds
// after emergence. Evaluate the same swoops that will be drawn, including
// the staggered take-offs. Avoid pushing them apart abruptly in mid-air.
function spaceFlights(brood, random) {
    const routes = [];
    for (const [i, butterfly] of brood.entries()) {
        let best = -Infinity;
        const start = butterfly.phase;
        for (let j = 0; j < (i ? 32 : 1); j++) {
            const phase = start + j * TAU / 32;
            const speed = j === 0 ? butterfly.speed : 0.51 + random() * 0.17;
            const y = j === 0 ? butterfly.y : (i % 2 ? 282 : 480) + (random() - 0.5) * 40;
            const trial = { ...butterfly, phase, speed, y };
            const route = Array.from({ length: 37 }, (_, k) => circuit(trial, 2.67 + k * 0.21 - trial.delay, 1));
            let room = 180, crowding = 0;
            for (let b = 0; b < i; b++) {
                const span = 80 * (butterfly.size + brood[b].size);
                for (let k = 0; k < route.length; k++) {
                    const p = route[k], q = routes[b][k];
                    const d = Math.hypot(p.x - q.x, p.y - q.y) - span;
                    room = Math.min(room, d);
                    crowding += Math.max(0, 88 - d) ** 2;
                }
            }
            const score = Math.min(88, room) - crowding / 3100 + 7 * Math.cos(phase);
            if (score <= best) continue;
            best = score;
            routes[i] = route;
            Object.assign(butterfly, { phase, speed, y });
        }
    }
}

// A swaying figure of eight between two groves. Use the local tangent to
// bank into each turn. The adult coasts for a few beats near the apex.
export function circuit(b, age, side) {
    const t = b.phase + b.speed * age;
    const direction = b.start * side;
    const wave = 2 * t + b.phase;
    const x = 672 - direction * b.radius * Math.cos(t);
    const y = b.y + b.rise * Math.sin(wave) + 9 * Math.sin(4.8 * age + b.phase);
    const slope = b.radius * 0.00194 * direction * Math.sin(t);
    const bank = 0.18 * direction * Math.cos(t);
    const swoop = Math.sin(wave + 0.42);
    return { x, y, turn: slope * 1.22 + bank + b.tilt, coast: smooth(0.26, 1, swoop) };
}

function createAdult(scene, frame, specimen) {
    const wing = (key, h) => frame(key + specimen.type).setDisplayOrigin(8, h * 2);
    const tail = [-1, 1].map(() => wing('hind', 24));
    const fore = [-1, 1].map(() => wing('fore', 65));
    const thorax = frame('body').setDisplayOrigin(48, 64);
    const wings = scene.add.container(0, 0, [...tail, ...fore, thorax]).setDepth(-2.74).setVisible(false);
    function pose(x, y, angle, phase, opening, coast, size, alpha, flutter) {
        wings.setVisible(alpha > 0 && size > 0);
        if (!wings.visible) return;
        wings.setPosition(x, y).setScale(size * 0.5).setRotation(angle).setAlpha(alpha);
        const tilt = 0.19 * Math.sin(angle);
        // A folded wing foreshortens as the shoulder raises it. The flexible
        // hindwings trail the leading pair by just under an eighth of a beat.
        for (let i = 0; i < 2; i++) {
            const facing = i ? 1 : -1;
            const beat = opening * (1 - coast * 0.79);
            const lift = 0.52 + 0.48 * Math.sin(phase) * flutter;
            const hind = 0.5 + 0.5 * Math.sin(phase - 0.64) * flutter;
            const fold = clamp(1.29 * lift * beat + tilt * facing, 0, 1.42);
            const rear = clamp(1.15 * hind * beat + tilt * facing, 0, 1.37);
            const span = 0.12 + opening * 0.88;
            fore[i].setScale(facing * Math.cos(fold) * span, 0.4 + 0.6 * opening)
                .setRotation((lift * beat * 0.39 - 0.18) * facing);
            tail[i].setScale(facing * Math.cos(rear) * span, 0.39 + 0.61 * opening)
                .setRotation((0.16 - 0.19 * hind * beat) * facing);
        }
    }
    return { pose, wings, destroy: () => wings.destroy() };
}

// Pick a still frame after the last arrival, with the greatest margin
// between silhouettes. A passing overlap must not become a permanent one.
export function portraitAge(brood) {
    let best = -Infinity, age;
    for (let frame = 0; frame < 48; frame++) {
        const at = 3.25 + 0.175 * frame;
        const poses = brood.map(b => circuit(b, at - b.delay, 1));
        let gap = Infinity;
        for (const [i, p] of poses.entries()) {
            for (let j = 0; j < i; j++) {
                const q = poses[j];
                gap = Math.min(gap, Math.hypot(p.x - q.x, p.y - q.y) - 78 * (brood[i].size + brood[j].size));
            }
        }
        if (gap > best) {
            age = at;
            best = gap;
        }
    }
    return age;
}

// Two slow ripples travel through the body as the caterpillar draws up its
// middle feet, advances its head and gradually curls under the leaf to pupate.
export function crawl(i, life, time) {
    const reach = smooth(1, 5.1, life);
    const bend = smooth(4.7, 5.84, life);
    const size = (0.46 + reach * 0.54) * (1 - 0.76 * bend);
    const wave = 0.5 + 0.5 * Math.cos(time * 5.8 - i * 0.78);
    const arch = wave * Math.sin(i * Math.PI / 9);
    const head = i === 9 ? 1 : 0;
    const tail = i === 0 ? 0.64 : 1;
    const x = -38 + 76 * reach - size * (9 - i) * (6.45 - 1.7 * arch) + head * wave * 2;
    const y = -18 - size * (6.9 + 7.1 * arch + head * (3.2 * wave + 2)) + 0.0013 * (x - 2) ** 2;
    return {
        x: mix(x, 27 + 3 * Math.sin(i * 0.62), bend), y: mix(y, -8 + i * 3.7, bend),
        scale: tail * size * smooth(0.6, 1, life), angle: bend * 1.35 + (head ? -0.31 * wave : 0.13 * Math.sin(i + time))
    };
}

// Give each adult a stretch of bank. Take a nectar flower when possible,
// then a fern or leaf, with a gap even when adjacent stems bend together.
export function roostSites(spots, count) {
    const step = 936 / (count - 1);
    return Array.from({ length: count }, (_, i) => {
        const x = 204 + i * step;
        const available = spots.filter(s => Math.abs(s.x - x) < (step - 90) / 2);
        const cost = p => Math.abs(p.x - x) + (p.nectar ? 0 : 60);
        return available.reduce((best, p) => !best || cost(p) < cost(best) ? p : best, null);
    });
}

// Place the host leaf where the other maps reserve a nest. Only this
// short stretch of the trunk is occupied while pictures are still in play.
export function createButterflies(scene, offsetX, seed, plan, reducedMotion) {
    const { species, butterflies } = planFlight(seed);
    const { x, y, side } = planNest(seed, plan);
    const origin = { x: x + side * 28, y: y + 33 };
    const total = plan.answers.length;
    paintWings(scene.textures, seed, species);
    const frame = name => scene.add.image(0, 0, WINGS, name);
    const brood = butterflies.map(b => createAdult(scene, frame, b));
    const host = scene.add.container(offsetX + x, y).setScale(side, 1).setDepth(-3.01);
    const leaf = scene.add.image(-18, -2, 'jungle-banana').setDisplaySize(43, 151).setRotation(1.54);
    const frond = scene.add.image(-72, 1, 'jungle-heart').setDisplaySize(52, 56).setRotation(-0.67);
    const twig = scene.add.image(-61, -5, 'jungle-feather').setDisplaySize(28, 56).setRotation(-0.43);
    const eggs = frame('eggs').setPosition(-41, -23);
    const worm = Array.from({ length: 10 }, (_, i) => frame(i === 9 ? 'head' : 'segment'));
    const shell = [0, 1].map(i => frame('case' + i).setDisplayOrigin(40, 4).setPosition(28, -6));
    host.add([frond, twig, leaf, eggs, ...shell, ...worm]);

    let life = 0, goal = 0, age = 0, time = 0, roost = 0, call;
    const spots = [];
    let perches;

    function settle(patch, group, habitat, layers) {
        if (patch.guest || !['front', 'near'].includes(patch.bed)) return;
        const spot = landing(patch, group, habitat, layers);
        if (spot.x < 135 || spot.x > 1209 || spot.y < 590) return;
        spots.push(spot);
    }

    function metamorphosis() {
        eggs.setScale(0.5 * (1 - smooth(0.56, 0.82, life))).setVisible(life < 0.82);
        for (const [i, piece] of worm.entries()) {
            piece.setVisible(life > 0.6 && life < 5.84);
            if (!piece.visible) continue;
            const { x: px, y: py, scale, angle } = crawl(i, life, time);
            piece.setPosition(px, py).setScale(0.5 * scale).setRotation(angle);
        }
        for (const [i, half] of shell.entries()) {
            const split = smooth(8, 8.68, life);
            const direction = i === 0 ? 1 : -1;
            half.setScale(0.5 * smooth(5.28, 6.24, life)).setVisible(life > 5.28);
            half.setRotation(0.045 * Math.sin(time * 2.21) + direction * 0.58 * split);
            half.setAlpha(1 - 0.74 * split);
        }
    }

    function adults(dusk) {
        if (life < 8) return;
        const waking = call ? smooth(0, 1, call.strength) : 0;
        const asleep = roost * (1 - waking);
        if (!roost) perches = null;
        else perches ??= roostSites(spots, brood.length);
        for (const [i, b] of butterflies.entries()) {
            const primary = i === 0;
            const t = Math.max(0, age - b.delay);
            const launch = smooth(0, primary ? 1.8 : 1.42, t);
            const flight = circuit(b, t, side);
            const arrive = primary ? smooth(8.03, 8.57, life) : smooth(0, 1.27, t);
            const unfold = primary ? smooth(8.09, 9.86, life) : 1;
            const startX = primary ? origin.x : 672 - side * b.start * 572;
            const startY = primary ? origin.y - 23 * (1 - unfold) : 577;
            let px = mix(startX, flight.x, launch);
            let py = mix(startY, flight.y, launch) + Math.sin(Math.PI * launch) * (primary ? 37 : -42);
            let turn = mix(side * 0.68, flight.turn, launch);
            // A finger can call them into a loose wheel. Let the younger
            // ones bank in last so a quick succession of taps stays gentle.
            if (call && waking > 0) {
                const angle = i * TAU / brood.length + call.age * 1.38;
                const r = primary ? 51 : 87 + i * 17;
                const follow = waking * launch * smooth(0.04 * i, 0.48 + i * 0.12, call.age);
                const goalX = clamp(call.x + r * Math.cos(angle), 122, 1222);
                const goalY = clamp(call.y + 0.67 * r * Math.sin(angle), 198, 591);
                px = mix(px, goalX, follow);
                py = mix(py, goalY, follow);
                turn = mix(turn, -Math.sin(angle) * 0.81, follow);
            }
            // The tips of fully grown flowers sway. Follow the same point
            // as the nectar visitors, even when the camera leans after a tap.
            const perch = perches?.[i]?.position();
            const targetX = perch ? perch.x - offsetX : 204 + i * 936 / (brood.length - 1);
            const targetY = perch ? perch.y : 659;
            px = mix(px, targetX, asleep);
            py = mix(py, targetY - b.size * 11, asleep);
            turn = mix(turn, (i % 2 ? -1 : 1) * 0.31, asleep);
            const size = b.size * (primary ? 0.4 + 0.6 * unfold : 1) * (1 - asleep * 0.46);
            const flutter = (1 - asleep) * (1 - 0.36 * dusk);
            const phase = reducedMotion ? -1.3 : (t + life) * TAU * b.beat + b.phase;
            const coast = mix(0.73 + Math.sin(time * 1.75 + i) * 0.23, flight.coast, flutter);
            brood[i].pose(offsetX + px, py, turn, phase, unfold, coast, size, arrive * (1 - 0.25 * asleep), flutter);
        }
    }

    function grow(answered, instant) {
        goal = answered === total ? 10 : answered * 8.1 / total;
        if (reducedMotion || instant) {
            life = goal;
            age = goal === 10 ? portraitAge(butterflies) : 0;
            metamorphosis();
            adults(0);
        }
    }
    function beckon(px, py) {
        if (goal < 10 || reducedMotion) return;
        if (!call) call = { x: px, y: py, age: 0, strength: 0 };
        call.toX = px;
        call.toY = py;
        call.until = time + 2.37;
    }
    function touch(px, py) {
        if (goal < 10 || Math.abs(x - px) > 68 || Math.abs(y - py) > 59) return false;
        beckon(x + side * 124, y + 87);
        return true;
    }
    function update(delta, dusk) {
        const dt = delta / 1000;
        time += dt;
        life = Math.min(goal, life + dt * Math.max(1.14, (goal - life) * 0.89));
        if (life === 10) age += dt;
        if (call) {
            // A second tap prolongs the visit without rewinding the wheel.
            call.age += dt;
            call.strength = clamp(call.strength + (time < call.until ? dt / 0.71 : -dt / 1.86), 0, 1);
            const a = 1 - Math.exp(-dt * 7.6);
            call.x += a * (call.toX - call.x);
            call.y += a * (call.toY - call.y);
            if (time >= call.until && !call.strength) call = null;
        }
        const rest = smooth(0.2, 0.95, dusk) * smooth(1, 3.6, age);
        roost = clamp(rest, roost - dt * 0.54, roost + dt * 0.48);
        metamorphosis();
        adults(dusk);
    }
    function destroy() {
        host.destroy();
        for (const insect of brood) insect.destroy();
        scene.textures.remove(WINGS);
    }
    metamorphosis();
    function closeUp() {
        const wings = brood[0].wings;
        return wings.visible ? { x: wings.x - offsetX, y: wings.y } : null;
    }
    return { grow, settle, beckon, touch, update, destroy, closeUp, clearing: { x, y } };
}
