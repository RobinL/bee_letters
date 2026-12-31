const ATLAS = 'garden-wildlife';
const INK = '#453c33';
const ARRIVALS = [0.10, 0.28, 0.48, 0.70, 0.92];
const WINGS = [
    ['#89c8e1', '#c5e7f3'],
    ['#efaa51', '#ffe991'],
    ['#d59bc7', '#f9d4d2'],
    ['#e87d59', '#ffc086']
];

// Paint the parts once at double resolution. Each wing pivots around the
// centre of its frame, so a flutter only needs to move two small images.
function paintAtlas(textures) {
    const size = 128;
    const atlas = textures.createCanvas(ATLAS, size * (3 + WINGS.length), size);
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
    // Fine, broken flecks of light and shade on the painted areas only.
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 1; i <= 3600; i++) {
        spot((i * 163.61) % atlas.width, (i * 57.97) % size, i % 3 + 0.5,
            i % 2 ? '#fffbd41a' : '#47332c11');
    }
    atlas.refresh();
}

// A tiny pair of dandelion seeds drifts over the fence, even while the
// garden is bare. Keep their flight well above the picture area.
function dandelions(scene, offsetX, breeze) {
    const seeds = [0, 1].map(i => {
        const seed = scene.add.graphics().setDepth(-2).setAlpha(0);
        seed.lineStyle(1.25, 0x735332, 0.8).lineBetween(0, 0, 0, 10);
        seed.fillStyle(0x905333).fillEllipse(0, 12, 3.4, 6);
        for (let j = -6; j <= 6; j++) {
            const x = Math.sin(j * 0.235) * 12, y = -Math.cos(j * 0.19) * 9;
            seed.lineStyle(1, 0xfffcec, 0.85).lineBetween(0, 0, x, y);
            seed.fillStyle(0xfffcec, 0.88).fillCircle(x, y, 1.2);
        }
        return seed.setScale(1 - i * 0.24);
    });
    return () => {
        const t = breeze.time;
        for (const [i, seed] of seeds.entries()) {
            const age = (t + i * 1.5) % 22;
            if (age > 14) {
                seed.setVisible(false);
                continue;
            }
            const x = 49 + age * 47 + i * 17;
            const y = 103 + 4 * age - 33 * i + 23 * Math.sin(age * 0.69 + i + breeze.phase);
            const gust = breeze.wind(x, y);
            seed.setVisible(true).setPosition(offsetX + x + 16 * gust - 4 * breeze.lookX, y)
                .setRotation(0.42 + 0.45 * gust + 0.24 * Math.sin(1.85 * age))
                .setAlpha(0.8 * Math.min(1, age / 2, (14 - age) / 3));
        }
    };
}

export function createWildlife(scene, offsetX, width, height, random, reducedMotion, breeze) {
    const visitors = [];
    const perches = [];
    const driftSeeds = reducedMotion ? null : dandelions(scene, offsetX, breeze);
    const colours = Math.floor(random() * WINGS.length);
    const choose = list => list[Math.floor(random() * list.length)];
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const clear = point => visitors.every(v => distance(v.to, point) > 90);

    // A brief shower as the bough reaches full flower. Keep the drift over
    // the fence, well above the pictures even on a small screen.
    function shedBlossom(patch) {
        const cherry = patch.species === 'cherry';
        const family = cherry || patch.species === 'rose' ? 'cosmos'
            : patch.species === 'wisteria' ? 'flax' : 'daisy';
        const pieces = Array.from({ length: 9 }, () => {
            const x = cherry ? patch.x + (random() - 0.5) * patch.height * 0.58 : 35 + random() * (patch.width - 35);
            const y = cherry ? patch.y - patch.height * (0.6 + random() * 0.26) : 21 + random() * 37;
            const sprite = scene.add.image(offsetX + x, y, 'bloom-' + family + '-petal-' + choose([1, 2, 3]));
            sprite.setScale((9 + random() * 6) / sprite.height).setDepth(-2).setAlpha(0);
            return { sprite, x, y, delay: random() * 0.38, phase: random() * 6.28 };
        });
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 3900,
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
        const side = y < 192 ? 'top' : y > height - 168 ? 'bottom'
            : x < 105 ? 'left' : x > width - 105 ? 'right' : null;
        if (!side) return;
        if (x > width - 350) y = Math.max(90, y);
        const to = { x, y, side, plane };
        perches.push(to);
        const index = visitors.length;
        if (index === ARRIVALS.length || progress < ARRIVALS[index] || !clear(to)) return;

        if (!index) paintAtlas(scene.textures);
        const bee = index % 2 === 1;
        const wing = bee ? 'bee-wing' : 'wing' + ((colours + index / 2) % WINGS.length);
        const image = name => scene.add.image(0, 0, ATLAS, name);
        const back = image(wing);
        const front = image(wing);
        const body = image(bee ? 'bee' : 'butterfly');
        const group = scene.add.container(offsetX + x, y, bee ? [back, body, front] : [back, front, body]);
        group.setDepth(-1).setScale((0.37 + random() * 0.14) * (side === 'top' ? 0.8 : 1));
        if (bee) {
            back.setPosition(-2, -3).setRotation(0.8);
            front.setPosition(-2, -2);
        } else {
            back.setFlipX(true);
        }
        group.setRotation(random() * 0.6 - 0.3);
        if (!reducedMotion) group.setAlpha(0);
        visitors.push({ group, back, front, bee, from: to, to, age: 0, elapsed: 0,
            phase: random() * 6.28, flight: 0, pause: 900 + random() * 1700 });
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
            if (v.elapsed >= v.flight + v.pause) {
                const nearby = perches.filter(p => p.side === v.to.side && distance(v.to, p) < 580 && clear(p));
                v.from = v.to;
                if (nearby.length) v.to = choose(nearby);
                v.elapsed = 0;
                v.pause = 1800 + random() * 2700;
                v.flight = distance(v.from, v.to) * (v.bee ? 8 : 11);
                if (v.bee && v.flight) v.group.scaleX = Math.sign(v.to.x - v.from.x || 1) * v.group.scaleY;
            }
            const t = v.flight ? Math.min(1, v.elapsed / v.flight) : 1;
            const arc = Math.sin(t * Math.PI);
            const blend = 0.5 - 0.5 * Math.cos(t * Math.PI);
            const time = v.age / 1000 + v.phase;
            const x = perchX(v.from) * (1 - blend) + perchX(v.to) * blend + 5 * Math.sin(3 * time);
            const lift = v.to.side === 'bottom' ? 15 : 24;
            // Dip gently below the volume and back controls on the upper right.
            const ceiling = Math.min(87, 87 + (x - width + 350) * 0.4);
            const y = Math.max(ceiling, (v.from.y + v.from.plane.dy) * (1 - blend)
                + (v.to.y + v.to.plane.dy) * blend - arc * lift + 4 * Math.cos(time * (v.bee ? 6 : 4)));
            v.group.setPosition(offsetX + x, y).setAlpha(Math.min(1, v.age / 600));
            v.group.rotation = 0.18 * Math.sin(3 * time) + (v.bee ? -0.15 : 0.58 * arc * Math.sign(v.to.x - v.from.x));
            if (v.bee) {
                const beat = Math.cos(42 * time);
                v.front.rotation = 0.38 * beat;
                v.back.rotation = 0.8 + 0.22 * beat;
            } else {
                v.back.scaleX = v.front.scaleX = 0.80 + 0.18 * Math.sin(4 * time) - arc * (0.26 + 0.25 * Math.sin(18 * time));
            }
        }
    }

    function destroy() {
        for (const v of visitors) v.group.destroy();
        if (visitors.length) scene.textures.remove(ATLAS);
        visitors.length = perches.length = 0;
    }
    return { visit, update, destroy };
}
