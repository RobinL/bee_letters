import { paintSwimmer } from './fish.js';
import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

const arrivals = [0.06, 0.22, 0.37, 0.52, 0.68, 0.8, 0.92];

export function createWildlife(scene, offsetX, seed, reducedMotion) {
    const random = randomStream(seed);
    const range = (a, b) => a + random() * (b - a);
    const atlases = new Map();
    const swimmers = [];
    const residents = [];

    function add(species, size, depth, route, fade = false) {
        if (!atlases.has(species)) atlases.set(species, paintSwimmer(scene.textures, species));
        const { key, frames, width, height } = atlases.get(species);
        const [back, body, front] = frames.map(({ name, x, y }) =>
            scene.add.image(x, y, key, name).setScale(0.5)
                .setOrigin(0.5 + x / width, 0.5 + y / height));
        const group = scene.add.container(offsetX, 0, [back, body, front]).setDepth(depth);
        const phase = range(0, 2 * Math.PI);
        let age = 0;
        function swim(dt) {
            age += dt;
            const { x, y, course, pitch, beat } = route(age);
            const direction = reducedMotion ? Math.sign(course) || 1 : Math.tanh(course * 31);
            group.setPosition(offsetX + x, y).setScale(size * direction, size);
            group.setRotation(pitch * direction);
            if (reducedMotion) return;
            if (fade) group.setAlpha(Math.min(1, age * 1.6));

            const stroke = Math.sin(beat + phase);
            if (species === 'manta') {
                // The far wing follows the near wing through the downstroke.
                back.scaleY = 0.4 + 0.1 * Math.sin(beat + phase - 0.3);
                front.scaleY = 0.39 - 0.11 * stroke;
                front.rotation = back.rotation = 0.045 * stroke;
            } else if (species === 'turtle') {
                front.rotation = 0.27 * stroke;
                back.rotation = 0.24 * stroke;
                front.scaleY = 0.45 + 0.05 * Math.cos(beat + phase);
            } else {
                back.scaleX = 0.45 + 0.05 * Math.cos(beat * 2 + phase);
                back.rotation = 0.09 * stroke;
                front.rotation = 0.14 * stroke;
            }
        }
        swim(0);
        swimmers.push(swim);
    }

    // A small school follows the sunlit strip between controls and pictures.
    // Neighbours follow the same current, with a ripple travelling down the line.
    const school = random() < 0.5 ? 'anthias' : 'chromis';
    const count = Math.floor(range(3, 6));
    const start = range(0, 2 * Math.PI);
    for (let i = 0; i < count; i++) {
        const dx = (i - (count - 1) / 2) * 71;
        const dy = (i % 2 ? 1 : -1) * range(9, 16);
        add(school, range(0.4, 0.63), -2.9, age => {
            const t = start + age * 0.21;
            const wave = 2.8 * t - i * 0.55;
            return {
                x: WIDTH / 2 + dx + 336 * Math.sin(t) + 9 * Math.sin(wave),
                y: 132 + dy + 21 * Math.sin(wave),
                course: Math.cos(t - 0.06 * i),
                pitch: 0.17 * Math.cos(wave),
                beat: age * 9
            };
        });
    }

    // Reserve a short stretch of reef for each resident. With a fixed range
    // around its home a fish can never take a shortcut through the pictures.
    // Leave space at the foot of the reef for the crab and the giant clam.
    const families = ['clown', 'butterfly', 'tang'];
    const first = Math.floor(random() * families.length);
    function visit(patch, progress) {
        const index = residents.length;
        if (index === arrivals.length || progress < arrivals[index]) return;
        const side = patch.y < 599;
        const home = side ? {
            x: patch.x < WIDTH / 2 ? 78 : WIDTH - 78,
            y: Math.max(192, patch.y - patch.height * 0.72)
        } : {
            x: Math.max(117, Math.min(WIDTH - 117, patch.x)),
            y: Math.max(618, Math.min(635, patch.y - patch.height * 0.84))
        };
        if (residents.some(p => Math.hypot(home.x - p.x, home.y - p.y) < 170)) return;
        residents.push(home);
        const family = patch.species === 'anemone' ? 'clown' : families[(first + index) % families.length];
        const phase = range(0, Math.PI * 2);
        const pace = range(0.46, 0.7);
        add(family, range(0.63, 0.85), -2.6, age => {
            const t = phase + pace * age;
            return {
                x: home.x + (side ? 12 : 42) * Math.sin(t),
                y: home.y + (side ? 22 : 9) * Math.sin(1.6 * t) + 4 * Math.sin(3 * t),
                course: Math.cos(t),
                pitch: (side ? 0.28 : 0.14) * Math.cos(t * 1.6),
                beat: age * 6.5
            };
        }, true);
    }

    function finish(guest) {
        const direction = random() < 0.5 ? 1 : -1;
        const pace = guest === 'whaleShark' ? 0.16 : 0.2;
        add(guest, guest === 'turtle' ? 0.88 : 0.92, -2, age => {
            const t = pace * age;
            const wave = t * 2.4;
            return {
                x: WIDTH / 2 + direction * 321 * Math.sin(t),
                y: 348 + 39 * Math.sin(wave) - 6 * Math.sin(1.9 * age),
                course: direction * Math.cos(t),
                pitch: 0.12 * Math.cos(wave),
                beat: age * (guest === 'turtle' ? 1.9 : 1.45)
            };
        }, true);
    }

    function update(delta) {
        if (!reducedMotion) for (const swim of swimmers) swim(delta / 1000);
    }

    function destroy() {
        swimmers.length = residents.length = 0;
        for (const { key } of atlases.values()) scene.textures.remove(key);
        atlases.clear();
    }

    return { visit, finish, update, destroy };
}
