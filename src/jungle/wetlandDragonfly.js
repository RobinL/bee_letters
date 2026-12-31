import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';

const KEY = 'creek-dragonfly';

// The two pairs of wings have different shapes and hinge independently.
// A single small sheet holds the ink, translucent cells and body scales.
function paintDragonfly(textures, random) {
    const atlas = textures.createCanvas(KEY, 168, 104);
    const ctx = atlas.context;
    const [light, mid, dark] = random() < 0.5 ?
        ['#a6ffff', '#00add6', '#164477'] : ['#fff698', '#f06a20', '#8b1c39'];
    function line(d, fill, colour = '#192e37', width = 0.84) {
        const part = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(part);
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.stroke(part);
    }
    function dot(x, y, r, fill) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
    }
    atlas.add('body', 0, 0, 0, 148, 64);
    ctx.setTransform(2, 0, 0, 2, 74, 48);
    ctx.lineCap = ctx.lineJoin = 'round';
    line('M-4 -10L-8 -5L-4 0M-1 -9L-3 -4L0 0M2 -9L6 -5L4 0', null, '#432e24', 1.09);
    const wash = ctx.createLinearGradient(0, -16, -1, -8);
    for (const [at, colour] of [[0, light], [0.58, mid], [1, dark]]) wash.addColorStop(at, colour);
    line('M0 -8Q-15 -9 -32 -14Q-34 -16 -31 -16Q-18 -15 1 -14Z', wash);
    for (let i = 0; i < 7; i++) {
        const x = -9 - 3.46 * i;
        line(`M${x} ${-13.9 - 0.23 * i}l-0.4 ${4.15 - 0.37 * i}`, null, '#302c32', 1.3);
    }
    line('M-6 -10C-6 -15 -2 -17 3 -14C8 -11 5 -6 -1 -7Z', wash);
    line('M-3 -13L-4 -10M1 -14L0 -10', null, light, 1.4);
    for (const [x, y] of [[9, -14], [6, -12]]) {
        dot(x, y, 4.1, '#152e3a');
        dot(x, y, 3, dark);
        dot(x - 0.8, y - 1.2, 1.3, '#fff9da');
    }
    for (const hind of [false, true]) {
        const left = hind ? 84 : 0;
        atlas.add(hind ? 'hind' : 'fore', 0, left, 68, 80, 36);
        ctx.setTransform(2, 0, 0, 2, left + 2, 86);
        const glaze = ctx.createLinearGradient(0, 0, 34, 1);
        glaze.addColorStop(0, dark + 'de');
        glaze.addColorStop(0.26, light + 'a6');
        glaze.addColorStop(0.85, '#f8ffedce');
        glaze.addColorStop(1, '#c5f5fbc8');
        line(hind ? 'M0 0Q30 -9 32 -2C34 5 9 12 6 4Z' :
            'M0 0C10 -4 36 -7 36 -2Q36 6 0 0Z', glaze, '#254554');
        line('M2 0L29 -2M6 -1L10 -3M10 -1L15 -4M16 -1L21 -4M18 -1L24 2', null, '#226777c0', 0.56);
        if (hind) line('M4 0L12 7M10 0L17 6M15 0L20 5M6 4Q15 4 28 1', null, '#387560bb', 0.58);
        line('M25 -3L29 -3', null, dark, 1.84);
        dot(29, -1, 0.79, '#fffdf1');
    }
    atlas.refresh();
}

// Accelerate off the stem, stop and hover, then make a shorter approach.
// The plant can sway at either end without a jump as the feet touch down.
export function flightAt(from, hover, to, t) {
    const leaving = t < 0.5;
    const u = leaving ? smooth(0, 0.38, t) : smooth(0.62, 1, t);
    const start = leaving ? from : hover;
    const end = leaving ? hover : to;
    const lift = Math.sin(Math.PI * u);
    return {
        x: start.x + (end.x - start.x) * u,
        y: start.y + (end.y - start.y) * u - 7 * lift,
        tilt: lift * Math.atan2(end.y - start.y, Math.abs(end.x - start.x) + 32)
    };
}

// Leave room for guests that will arrive later, too. The wings reach
// further above the feet than below them. Stay below the rafts and
// between the crowded roots on either side of the creek.
export function flightPaths(plan, random) {
    const animals = plan.answers.flat().filter(p => p.guest && p.y > 600).map(p => ({
        x: p.x, y: p.y - p.height * 0.5 + 10, rx: p.width * 0.51 + 23, ry: p.height * 0.45 + 19
    }));
    const clear = ({ x, y }, margin = 0) => animals.every(o =>
        Math.hypot((x - o.x) / (o.rx + margin), (y - o.y) / (o.ry + margin)) > 1);
    const open = p => p.x > 268 && p.x < 983 && p.y > 636 && p.y < 750 && clear(p, 8);

    function depart(from, spots) {
        const a = from();
        const direction = random() < 0.5 ? -1 : 1;
        // Try visiting another plant. If it is crowded, loop back to the
        // original reed, trying progressively shorter darts on both sides.
        for (let i = 0; i < 12; i++) {
            const loop = i >= 6;
            const to = loop ? from : spots[Math.floor(random() * spots.length)];
            const b = to();
            const distance = Math.hypot(b.x - a.x, b.y - a.y);
            if (!loop && (distance < 79 || distance > 326)) continue;
            const side = loop ? direction * (i % 2 ? 1 : -1) : b.x > a.x ? 1 : -1;
            const scale = i < 8 ? 1 : i < 10 ? 0.56 : 0.28;
            const dx = loop ? scale * (64 + random() * 41) : 12;
            const hover = {
                x: a.x + (b.x - a.x) * 0.58 + side * dx,
                y: Math.max(629, Math.min(a.y, b.y) - scale * (37 + random() * 50))
            };
            if (hover.x > 995) continue;
            let safe = true;
            for (let j = 1; j <= 12 && safe; j++) safe = clear(flightAt(a, hover, b, j / 12));
            if (safe) return { to, hover, side, duration: 1.18 + distance * 0.002 };
        }
    }
    return { open, depart };
}

function perch(group, layers, { stems, roost }, offsetX) {
    const index = stems.findIndex(s => s.roost === roost);
    const image = layers[index + 1].image;
    const matrix = image.getLocalTransformMatrix(), parent = group.getLocalTransformMatrix();
    const point = {};
    return () => {
        image.getWorldTransformMatrix(matrix, parent).transformPoint(
            (roost.x - image.x) / image.scaleX, (roost.y - image.y) / image.scaleY, point);
        return { x: point.x - offsetX, y: point.y };
    };
}

export function createDragonfly(scene, offsetX, seed, reducedMotion, plan) {
    const random = gardenRandom(seed ^ 0x66dc3ec9);
    const paths = flightPaths(plan, random);
    const spots = [];
    let insect, body, wings, from, flight;
    let facing = 1, time = 0, age = 0, wait = 2;
    function assemble() {
        paintDragonfly(scene.textures, random);
        const image = frame => scene.add.image(0, 0, KEY, frame);
        wings = Array.from({ length: 4 }, (_, i) => image(i % 2 ? 'hind' : 'fore')
            .setOrigin(0.025, 0.5).setY(-24));
        body = image('body').setOrigin(0.5, 0.75);
        insect = scene.add.container(0, 0, [...wings.slice(0, 2), body, ...wings.slice(2)])
            .setDepth(-2.94).setScale(0.5);
    }

    function pose({ x, y, tilt = 0 }, air) {
        const wobble = air * Math.sin(time * 15);
        insect.setPosition(offsetX + x, y + wobble * 1.8);
        insect.rotation = facing * (tilt * 0.54 + 0.038 * Math.sin(time * 3.4));
        // Foreshorten the tail as it wheels through a turn. The wings
        // stay spread and beating, even during a reversal in mid-air.
        body.scaleX = Math.sign(facing || 1) * Math.max(0.2, Math.abs(facing));
        for (const [i, wing] of wings.entries()) {
            const near = i > 1;
            const beat = Math.sin(time * 59 + i * 0.71);
            const sweep = Math.PI / 2 + (i % 2 ? 0.38 : -0.41) * facing + 0.045 * Math.sin(time * 4 + i);
            wing.x = facing * (i % 2 ? -5 : 1);
            wing.rotation = (near ? 1 : -1) * (sweep + air * 0.24 * beat);
            const reach = (near ? 0.42 : 0.78) + air * (near ? 0.21 : 0.07);
            wing.setScale(reach + 0.13 * beat * air, 0.86 + air * 0.4 * beat);
        }
    }

    function settle(patch, group, habitat, layers) {
        if (!patch.wetland || !habitat.roost || reducedMotion && insect) return;
        const point = perch(group, layers, habitat, offsetX);
        const start = point();
        if (!paths.open(start)) return;
        spots.push(point);
        if (insect) return;
        assemble();
        from = point;
        facing = start.x < 672 ? 1 : -1;
        // Join the return leg of a loop so the new arrival alights on the
        // first seed head, following the same safe route as later visits.
        if (!reducedMotion) flight = paths.depart(from, [from]);
        if (flight) {
            facing = -flight.side;
            flight.facing = facing;
            age = flight.duration * 0.6;
            pose(flight.hover, 1);
            insect.setAlpha(0);
        } else pose(start, 0);
    }

    function update(delta) {
        if (!insect || reducedMotion) return;
        const dt = Math.min(65, delta) / 1000;
        time += dt;
        age += dt;
        if (insect.alpha < 1) insect.setAlpha(smooth(0, 0.23, time));
        if (!flight && age >= wait) {
            flight = paths.depart(from, spots);
            if (flight) flight.facing = facing;
            wait = 3.4 + random() * 4;
            age = 0;
        }
        if (!flight) return pose(from(), 0);
        const t = Math.min(1, age / flight.duration);
        facing = flight.facing + (flight.side - flight.facing) * smooth(0, 0.11, t);
        if (from === flight.to) facing *= 1 - 2 * smooth(0.44, 0.6, t);
        const point = flightAt(from(), flight.hover, flight.to(), t);
        pose(point, smooth(0, 0.1, t) * (1 - smooth(0.86, 1, t)));
        if (t === 1) {
            from = flight.to;
            flight = null;
            age = 0;
        }
    }
    function destroy() {
        if (!insect) return;
        insect.destroy();
        scene.textures.remove(KEY);
        spots.length = 0;
    }
    return { settle, update, destroy };
}
