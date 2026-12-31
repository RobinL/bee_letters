import { artKey } from './art.js';
import { makeRig, swimmer } from './fish.js';
import { WIDTH } from './layout.js';
import { randomStream } from './random.js';
import { createMigrations } from './migrations.js';
import { createShoals } from './shoals.js';
import { releasePainting } from '../garden/painting.js';

const arrivals = [0.06, 0.22, 0.37, 0.52, 0.68, 0.8, 0.92];

export function createWildlife(scene, offsetX, seed, reducedMotion) {
    const random = randomStream(seed);
    const range = (a, b) => a + random() * (b - a);
    const rigs = new Map();
    const residents = [];
    const shoals = createShoals(seed ^ 0x2b34, reducedMotion);
    const migrations = createMigrations(seed ^ 0x9ac2, reducedMotion);
    let guest;

    function create(species, depth) {
        if (!rigs.has(species)) rigs.set(species, makeRig(scene, species));
        return swimmer(scene, rigs.get(species), offsetX, depth);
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
        shoals.grow(progress, pictures, instant);
        migrations.grow(progress);
        if (reducedMotion || instant) drawBackground();
    }

    // Individual territorial fish settle near their coral. Reserve a short
    // stretch of reef for each and keep away from the picture bubbles.
    const families = ['clown', 'butterfly', 'tang', 'parrot', 'longnose'];
    const first = Math.floor(random() * families.length);
    function visit(patch, progress, instant) {
        const index = residents.length;
        if (index === arrivals.length || progress < arrivals[index]) return;
        const side = patch.y < 599;
        const x = side ? (patch.x < WIDTH / 2 ? 78 : WIDTH - 78) : Math.max(117, Math.min(WIDTH - 117, patch.x));
        const y = side ? Math.max(192, patch.y - patch.height * 0.72)
            : Math.max(620, Math.min(635, patch.y - patch.height * 0.84));
        if (residents.some(p => Math.hypot(x - p.x, y - p.y) < 170)) return;
        // A seahorse sometimes anchors to a sheltered ledge. Its snout
        // stays pointed into the channel as it rocks with the current.
        if (side && index > 0 && seed % 3 === 0 && !residents.some(p => p.horse)) {
            const horse = scene.add.image(offsetX + x, y, artKey('seahorse'))
                .setOrigin(0.5, 0.92).setFlipX(x > WIDTH / 2).setDepth(-2.6);
            const size = 73 / horse.height;
            let age = instant && !reducedMotion ? 1 : 0;
            function swim(dt) {
                age += dt;
                horse.setScale(size * (reducedMotion ? 1 : Math.min(1, age * 1.6)));
                horse.rotation = Math.sin(age * 1.65) * 0.12;
                horse.y = y + 34 + Math.cos(age * 1.2) * 7;
            }
            swim(0);
            residents.push({ x, y, horse, swim });
            return;
        }
        const kind = patch.species === 'anemone' ? 'clown' : families[(first + index) % families.length];
        const pose = create(kind, -2.6);
        const phase = range(0, Math.PI * 2);
        const pace = range(0.37, 0.65);
        const size = range(66, 86);
        let age = instant && !reducedMotion ? 1 : 0;
        function swim(dt) {
            age += dt;
            const t = phase + pace * age;
            const heading = reducedMotion ? Math.sign(Math.cos(t)) : Math.tanh(Math.cos(t) * 18);
            pose(x + (side ? 12 : 42) * Math.sin(t),
                y + (side ? 22 : 9) * Math.sin(1.6 * t) + 4 * Math.sin(3 * t), size, heading,
                heading * (side ? 0.24 : 0.1) * Math.cos(t * 1.6), age * 6.5 + phase,
                reducedMotion ? 1 : Math.min(1, age * 1.6));
        }
        swim(0);
        residents.push({ x, y, swim });
    }

    function finish(kind, instant) {
        shoals.finish();
        const direction = random() < 0.5 ? 1 : -1;
        const pace = kind === 'whaleShark' ? 0.16 : 0.2;
        const size = kind === 'turtle' ? 310 : 370;
        const pose = create(kind, -2);
        let age = instant && !reducedMotion ? 1 : 0;
        guest = { width: size, height: kind === 'manta' ? 234 : 196, swim(dt) {
            age += dt;
            const t = pace * age;
            const wave = t * 2.4;
            this.x = WIDTH / 2 + direction * 321 * Math.sin(t);
            this.y = 359 + 36 * Math.sin(wave) - 6 * Math.sin(1.9 * age);
            const turn = direction * Math.tanh(32 * Math.cos(t));
            pose(this.x, this.y, size, turn, 0.11 * Math.cos(wave) * turn,
                age * (kind === 'turtle' ? 1.9 : 1.45), reducedMotion ? 1 : Math.min(1, age * 1.6));
        }};
        guest.swim(0);
    }

    function update(delta, pointer) {
        if (reducedMotion) return;
        const dt = delta / 1000;
        guest?.swim(dt);
        for (const p of residents) p.swim(dt);
        migrations.update(delta);
        shoals.update(delta, pointer, guest, migrations.visitors);
        drawBackground();
    }

    function destroy() {
        poses.clear();
        residents.length = 0;
        guest = null;
        for (const { key } of rigs.values()) releasePainting(scene.textures, key);
        rigs.clear();
    }

    return { grow, visit, finish, update, destroy };
}
