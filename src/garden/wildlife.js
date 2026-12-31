import { paintSeeds, seedDrift, seedFrames } from './seeds.js';

const ATLAS = 'garden-wildlife';
const INK = '#453c33';
const WINGS = [
    ['#89c8e1', '#c5e7f3'],
    ['#efaa51', '#ffe991'],
    ['#d59bc7', '#f9d4d2'],
    ['#e87d59', '#ffc086']
];

// Paint the parts once at double resolution. Each wing pivots around the
// centre of its frame, so a flutter only needs to move two small images.
export function paintWildlifeAtlas(textures) {
    const size = 128;
    const atlas = textures.createCanvas(ATLAS, size * (7 + WINGS.length + seedFrames), size);
    const ctx = atlas.context;
    let slot = 0;
    function frame(name) {
        const x = size * slot++;
        atlas.add(name, 0, x, 0, size, size);
        ctx.setTransform(2, 0, 0, 2, x + size / 2, size / 2);
        ctx.lineCap = ctx.lineJoin = 'round';
    }
    function pen(path, fill, stroke = INK, width = 1.1) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        ctx.strokeStyle = stroke;
        ctx.lineWidth = width;
        ctx.stroke(shape);
    }
    function spot(x, y, radius, colour = INK) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
    }

    frame('bee');
    pen('M-19 4l-5 -1 6 4 M-7 12q-2 4 -6 3 M0 11q0 4 -3 5 M6 11q2 4 5 3', INK);
    pen('M-19 6C-21 -6 3 -11 10 1S-12 21 -19 6', '#f6c645');
    pen('M-14 -1Q-17 7 -10 13L-5 13Q-12 4 -8 -4 M-2 -5Q-5 4 1 12L6 10Q1 4 4 -4', INK);
    pen('M12 -3Q10 -13 6 -12 M15 -4Q17 -14 20 -11', null);
    spot(6, -12, 1.45);
    spot(20, -11, 1.45);
    spot(13, 3, 8.6);
    spot(15.5, 1.5, 2.8, '#fffbe5');
    spot(16.3, 2, 1.55);
    spot(13, 5.5, 1.6, '#d88969');
    pen('M-17 2l1 -1 M-7 -1l2 -1', null, '#ffedaf', 1.6);

    frame('bee-wing');
    pen('M0 0C-8 -1 -23 -14 -14 -19C-5 -24 1 -6 0 0', '#f8fcf4df', '#736c59');
    pen('M-2 -3Q-4 -8 -11 -14M-6 -9l-1 -5', null, '#a3bdba', 0.8);

    frame('ladybird');
    pen('M-7 -6l-5 -2 -1 -3M-9 0l-6 1M-8 5l-4 3 1 3M-3 -10l-3 -5', null, INK, 1.6);
    pen('M7 -6l5 -2 1 -3M9 0l6 1M8 5l4 3 -1 3M3 -10l3 -5', null, INK, 1.6);
    spot(0, -8, 5.6);
    spot(-3, -10, 1.5, '#fff5cc');
    spot(3, -10, 1.5, '#fff5cc');
    pen('M0 -8C-13 -10 -14 12 0 12C14 12 13 -10 0 -8', '#e4492b');
    pen('M0 -8L0 12', null, '#722e28');
    spot(0, -6, 2.4);
    for (const side of [-1, 1]) {
        spot(5 * side, -3, 1.9);
        spot(7 * side, 3, 1.8);
        spot(3 * side, 7, 2);
    }
    pen('M-7 0Q-7 -4 -4 -6', null, '#ffe0aa', 1.5);

    frame('dragonfly');
    pen('M-2 4Q-3 17 0 28Q3 17 2 4', '#469baa');
    for (let i = 9; i < 26; i += 4) pen(`M-1.6 ${i}h3.2`, null, '#274656', 1.4);
    pen('M0 -7C-6 -7 -5 6 0 8C5 6 6 -7 0 -7', '#258a89');
    pen('M-2 0L-1 -4M-1 4L-1 6', null, '#bee695', 1.5);
    for (const side of [-1, 1]) {
        spot(side * 2.8, -8, 3.9);
        spot(side * 2.8, -8, 3, '#579e89');
        spot(side * 2.8 - 1, -9, 1.3, '#fefaca');
    }
    frame('dragonfly-wing');
    pen('M0 2C9 1 24 -17 29 -10Q32 -3 0 2M0 3Q26 -1 27 7Q26 14 0 3', '#f3ffffac', '#567879');
    pen('M5 1L28 -9M7 4L25 7M19 -5L22 -3M16 5L20 3', null, '#78a8a8', 0.8);
    pen('M24 -11L27 -11M22 3L24 4', null, '#a9643b', 1.6);

    frame('butterfly');
    pen('M0 -5Q-3 -17 -9 -19M0 -5Q4 -18 9 -19', null);
    spot(-9, -19, 1.4);
    spot(9, -19, 1.4);
    spot(0, -6, 3.1);
    pen('M0 -5C-5 -4 -2 12 0 14C2 12 5 -4 0 -5', INK);
    pen('M-1 -3L-0.6 2', null, '#948565', 0.9);

    WINGS.forEach(([edge, base], i) => {
        frame('wing' + i);
        const wash = ctx.createRadialGradient(3, 0, 0, 3, 0, 27);
        wash.addColorStop(0, base);
        wash.addColorStop(0.79, edge);
        wash.addColorStop(1, '#796251');
        pen('M1 1Q17 -5 19 6Q21 10 17 13Q16 18 11 17Q4 19 1 5Z', wash);
        pen('M1 3C2 -10 19 -21 25 -17Q29 -14 25 -8Q26 -5 22 -3Q21 5 1 3Z', wash);
        pen('M2 2Q10 -5 24 -15M10 -5L21 -7M2 2Q8 6 14 14', null, '#50433280', 0.75);
        spot(20, -12, 2.6);
        spot(20.5, -12.5, 1.1, '#ffefc5');
        spot(18, -3, 1.5);
        spot(14, -1, 1.1);
        spot(10, 12, 1.8);
        spot(14, 9, 1.3);
        spot(12, -9, 1.4, '#ffffffae');
    });
    // A cabbage white for the vegetables. Keep the garden's palette separate.
    frame('white-wing');
    const cream = ctx.createLinearGradient(6, 16, 14, -16);
    cream.addColorStop(0, '#e3db97');
    cream.addColorStop(0.66, '#fffeef');
    cream.addColorStop(1, '#f1ecd5');
    pen('M1 3Q16 -7 20 4C23 14 6 24 1 8Z', cream);
    pen('M1 4C2 -9 19 -22 26 -18Q30 -15 25 -4Q22 4 1 4Z', cream);
    pen('M17 -17Q23 -21 26 -18Q29 -15 26 -7Q25 -15 17 -17', INK);
    pen('M2 3Q11 -5 22 -15M10 -5L25 -6M3 4Q11 6 13 15', null, '#837e644e', 0.8);
    spot(16, -7, 2.2);
    spot(12, 0, 1.6);
    paintSeeds(frame, pen, spot);
    // Fine, broken flecks of light and shade on the painted areas only.
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 1; i <= 3600; i++) {
        spot((i * 163.61) % atlas.width, (i * 57.97) % size, i % 3 + 0.5,
            i % 2 ? '#fffbd41a' : '#47332c11');
    }
    atlas.refresh();
    return ATLAS;
}

export function createWildlife(scene, offsetX, width, height, random, reducedMotion, breeze) {
    const visitors = [];
    const perches = [];
    const choose = list => list[Math.floor(random() * list.length)];
    const pollinators = random() < 0.5 ? ['bee', 'butterfly'] : ['butterfly', 'bee'];
    let nextFlight = 0;
    paintWildlifeAtlas(scene.textures);
    const image = name => scene.add.image(0, 0, ATLAS, name);
    const seed = reducedMotion ? null : image('dandelion').setDepth(-2).setAlpha(0);
    const driftSeeds = seed && seedDrift(seed, offsetX, breeze, random);
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const clear = point => visitors.every(v => distance(v.to, point) > 90);

    // A brief shower as the bough reaches full flower. Keep the drift over
    // the fence, well above the pictures even on a small screen.
    function shedBlossom(patch) {
        const cherry = patch.species === 'cherry';
        const family = cherry || patch.species === 'rose' ? 'cosmos'
            : patch.species === 'wisteria' ? 'flax' : 'daisy';
        const pieces = Array.from({ length: 5 }, () => {
            const x = cherry ? patch.x + (random() - 0.5) * patch.height * 0.58 : 35 + random() * (patch.width - 35);
            const y = cherry ? patch.y - patch.height * (0.6 + random() * 0.26) : 21 + random() * 37;
            const sprite = scene.add.image(offsetX + x, y, 'bloom-' + family + '-petal-' + choose([1, 2, 3]));
            sprite.setScale((9 + random() * 6) / sprite.height).setDepth(-2).setAlpha(0);
            return { sprite, x, y, delay: random() * 0.38, phase: random() * 6.28 };
        });
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 4800,
            onUpdate(tween) {
                for (const { sprite, x, y, delay, phase } of pieces) {
                    const t = Math.max(0, Math.min(1, (tween.getValue() - delay) / 0.62));
                    const wave = Math.sin(phase + t * 8);
                    const drift = 41 + 26 * breeze.wind(x, y);
                    sprite.setPosition(offsetX + x + drift * t + 16 * wave, y + 128 * t);
                    sprite.setRotation(phase + t * 5 + wave).setAlpha(0.85 * Math.sin(t * Math.PI));
                }
            },
            onComplete: () => pieces.forEach(({ sprite }) => sprite.destroy())
        });
    }

    function visit(x, y, progress, patch, plane) {
        if (!reducedMotion && (patch.kind === 'bough' || patch.species === 'cherry')) shedBlossom(patch);
        // Keep flights along one border at a time, clear of the draggable pictures.
        x = Math.max(46, Math.min(x, width - 46));
        y = Math.max(62, Math.min(y - 18, height - 43));
        const side = patch.bed === 'bank' ? 'bank' : y < 192 ? 'top' : y > height - 168 ? 'bottom'
            : x < 105 ? 'left' : x > width - 105 ? 'right' : null;
        if (!side) return;
        if (x > width - 350) y = Math.max(90, y);
        const to = { x, y, side, plane };
        perches.push(to);
        if (!clear(to)) return;

        // A single visitor of each kind. Reserve the new pond for the
        // dragonfly and give the ladybird a real flower to walk on.
        const seen = kind => visitors.some(v => v.kind === kind);
        let kind;
        if (side === 'bank') kind = 'dragonfly';
        else if (progress >= 0.53 && patch.kind === 'flowers' && !seen('ladybird')) kind = 'ladybird';
        else if (progress >= 0.10 && !seen(pollinators[0])) kind = pollinators[0];
        else if (progress >= 0.31) kind = pollinators[1];
        if (!kind || seen(kind)) return;

        const body = image(kind);
        const group = scene.add.container(offsetX + x, y, [body]).setDepth(-1);
        const scale = (0.35 + random() * 0.09) * (side === 'top' ? 0.82 : 1);
        group.setScale(kind === 'ladybird' ? scale * 0.86 : scale);
        let back, front;
        if (kind === 'ladybird') {
            group.y += 18;
        } else {
            const wing = kind === 'butterfly' ? 'wing' + Math.floor(random() * WINGS.length) : kind + '-wing';
            back = image(wing);
            front = image(wing);
            group.addAt(back, 0);
            if (kind === 'bee') {
                back.setPosition(-2, -3).setRotation(0.8);
                front.setPosition(-2, -2);
                group.add(front);
            } else {
                back.setFlipX(true);
                group.addAt(front, 1);
            }
        }
        group.setRotation(random() * 0.6 - 0.3);
        if (!reducedMotion) group.setAlpha(0);
        visitors.push({ group, back, front, kind, from: to, to, age: 0, elapsed: 0,
            phase: random() * 6.28, flight: 0, pause: 2600 + random() * 3600 });
    }

    // Follow a perch as its stem bends, fading the influence of the old
    // perch as the insect flies to the new one.
    function perchX({ x, y, plane }) {
        const stalk = plane.stalk ?? plane.object;
        const reach = plane.y + (plane.stalk?.y ?? 0) - y;
        return x + plane.dx + reach * Math.sin(stalk.rotation);
    }

    function update(delta) {
        if (reducedMotion) return;
        driftSeeds();
        for (const v of visitors) {
            v.elapsed += delta;
            v.age += delta;
            const time = v.age / 1000 + v.phase;
            v.group.setAlpha(Math.min(1, v.age / 1200));
            if (v.kind === 'ladybird') {
                // Take a few tiny steps along the bloom, then rest.
                const step = Math.tanh(3 * Math.sin(time * 0.49));
                v.group.setPosition(offsetX + perchX(v.to) + 4 * step, v.to.y + v.to.plane.dy + 18 - step * 2);
                v.group.rotation = 0.65 + step * 0.4 + 0.12 * Math.sin(17 * time) * (1 - step * step);
                continue;
            }

            const bee = v.kind === 'bee', dragonfly = v.kind === 'dragonfly';
            if (v.elapsed >= v.flight + v.pause && breeze.time >= nextFlight) {
                const nearby = perches.filter(p => p.side === v.to.side && distance(v.to, p) < 440 && clear(p));
                v.from = v.to;
                if (nearby.length) v.to = choose(nearby);
                v.elapsed = 0;
                v.pause = 4200 + random() * 5100;
                v.flight = distance(v.from, v.to) * (dragonfly ? 7 : bee ? 10 : 14);
                if (v.flight) {
                    // Only one insect crosses the garden at once.
                    nextFlight = breeze.time + v.flight / 1000 + 1.2 + random() * 2.2;
                    if (bee) v.group.scaleX = Math.sign(v.to.x - v.from.x || 1) * v.group.scaleY;
                }
            }
            const t = v.flight ? Math.min(1, v.elapsed / v.flight) : 1;
            const arc = Math.sin(t * Math.PI);
            const blend = 0.5 - 0.5 * Math.cos(t * Math.PI);
            const x = perchX(v.from) * (1 - blend) + perchX(v.to) * blend + (1.4 + 3 * arc) * Math.sin(2.7 * time);
            const lift = dragonfly ? 36 : v.to.side === 'bottom' ? 12 : 20;
            // Dip gently below the volume and back controls on the upper right.
            const ceiling = Math.min(87, 87 + (x - width + 350) * 0.4);
            const y = Math.max(ceiling, (v.from.y + v.from.plane.dy) * (1 - blend)
                + (v.to.y + v.to.plane.dy) * blend - arc * lift + (1.5 + 2 * arc) * Math.cos(time * (bee ? 5 : 3)));
            v.group.setPosition(offsetX + x, y);
            const direction = Math.sign(v.to.x - v.from.x);
            if (dragonfly) {
                v.group.rotation = 0.3 * Math.sin(time) + 1.36 * arc * direction;
                const beat = (0.07 + 0.2 * arc) * Math.sin(39 * time);
                v.front.rotation = beat;
                v.back.rotation = -beat;
            } else if (bee) {
                v.group.rotation = -0.15 + 0.12 * Math.sin(3 * time);
                const beat = Math.cos(42 * time) * (0.48 + 0.52 * arc);
                v.front.rotation = 0.38 * beat;
                v.back.rotation = 0.8 + 0.22 * beat;
            } else {
                v.group.rotation = 0.12 * Math.sin(2 * time) + 0.58 * arc * direction;
                v.back.scaleX = v.front.scaleX = 0.80 + 0.14 * Math.sin(2.6 * time) - arc * (0.26 + 0.25 * Math.sin(18 * time));
            }
        }
    }

    function destroy() {
        for (const v of visitors) v.group.destroy();
        seed?.destroy();
        scene.textures.remove(ATLAS);
        visitors.length = perches.length = 0;
    }
    return { visit, update, destroy };
}
