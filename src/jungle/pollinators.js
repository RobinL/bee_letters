import { ATLAS, butterflies, damselflies, hummingbirds, paintAtlas } from './pollinatorArt.js';

const clamp = (value, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, value));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const mix = (a, b, t) => a + (b - a) * t;

// Each family has its own shuffled bag. A bird can return even when
// the butterflies have nowhere to land, without skipping a butterfly.
export function visits(species, random) {
    const bag = [];
    let last;
    return () => {
        if (!bag.length) bag.push(...species);
        const choices = bag.filter(name => name !== last);
        last = choices[Math.floor(random() * choices.length)];
        bag.splice(bag.indexOf(last), 1);
        return last;
    };
}

function rotate({ x, y }, pivot) {
    const dx = x - pivot.x, dy = y - pivot.y;
    const s = Math.sin(pivot.rotation), c = Math.cos(pivot.rotation);
    return { x: pivot.x + dx * c - dy * s, y: pivot.y + dx * s + dy * c };
}

function perch({ kind, width, height, side }, habitat) {
    if (habitat.nectar) return habitat.nectar;
    if (kind === 'pool') return { x: habitat.near, y: 0 };
    if (kind === 'crown') return { x: side * width * 0.25, y: height * 0.6 };
    return { x: 0, y: kind === 'vine' ? height * 0.81 : -height * 0.66 };
}

// Follow the individual spray as well as the movement of its parent in the wind.
export function landing(patch, group, habitat, layers) {
    const { nectar, stems = [] } = habitat;
    const index = nectar ? stems.findIndex(s => s.nectar === nectar) : -1;
    const stalk = index < 0 ? null : layers[index + 1].image;
    const point = perch(patch, habitat);
    const x = patch.x + point.x, y = patch.y + point.y;
    const side = y <= 230 ? 'top' : y >= 570 ? 'bottom' : x <= 160 ? 'left' : x >= 1184 ? 'right' : null;
    return {
        x, y, side, nectar, water: patch.kind === 'pool',
        position() {
            const p = stalk ? rotate(point, stalk) : point;
            if (!group.rotation) return { x: group.x + p.x, y: group.y + p.y };
            return rotate({ x: group.x + p.x, y: group.y + p.y }, group);
        }
    };
}

// Leave a wingspan radius under the controls, over the logs and inside the frame.
export function withinBorder(side, x, y) {
    x = clamp(x, side === 'right' ? 1242 : 44, side === 'left' ? 102 : 1300);
    const ceiling = clamp(102 + (x - 992) * 0.5, 44, 102);
    y = clamp(y, side === 'bottom' ? 626 : ceiling, side === 'top' ? 174 : 724);
    return { x, y };
}

// The point of every bill is at (37, -4) in the drawing. Rotate about it as
// the bird takes nectar, then pull back and hover before the next sip.
export function hover(flower, facing, pitch, sip, time, scale) {
    const away = 1 - sip;
    const angle = pitch * sip + away * (0.06 + 0.1 * Math.sin(time * 3));
    const s = Math.sin(angle), c = Math.cos(angle);
    return {
        x: flower.x - facing * ((37 * c + 4 * s) * scale + away * (12 + 3 * Math.sin(time * 3))),
        y: flower.y - (37 * s - 4 * c) * scale - away * (9 + 3 * Math.cos(time * 5)),
        angle: angle * facing
    };
}

function targets(spot, bird) {
    const { x, y, side } = spot;
    if (!bird) return [{ ...withinBorder(side, x, y), spot }];
    if (!spot.nectar) return [];
    // Tip the bill upwards under the canopy and beside the logs.
    let pitch = 0.47;
    if (side === 'top') pitch = -0.31;
    if (side === 'bottom') pitch = clamp((y - 629) / 32, -0.56, 0.47);
    const choices = [];
    for (const facing of [-1, 1]) {
        const p = hover(spot, facing, pitch, 1, 0, 1);
        // Reject flowers we can't actually reach, e.g. under the slider.
        if (distance(p, withinBorder(side, p.x, p.y)) > 5) continue;
        choices.push({ x: p.x, y: p.y, facing, pitch, spot });
    }
    return choices;
}

function flutter(v, time, arc) {
    const { group, left, right, hind, bird, fly } = v;
    if (bird) {
        const beat = 49 * time;
        left.rotation = 0.49 + 0.48 * Math.sin(beat - 0.34);
        right.rotation = -0.31 + 0.62 * Math.sin(beat);
    } else if (fly) {
        // Hindwings lag a quarter beat. Fold all four back when resting.
        const sweep = 0.94 * (1 - arc) + 0.05 * Math.sin(time * 2);
        left.rotation = -(right.rotation = sweep + 0.24 * arc * Math.sin(31 * time));
        hind[0].rotation = -(hind[1].rotation = sweep + 0.39 + 0.24 * arc * Math.cos(31 * time));
        group.rotation = 0.12 * Math.sin(time) + v.heading * arc;
    } else {
        const spread = 0.81 + 0.17 * Math.sin(2 * time);
        left.scaleX = right.scaleX = mix(spread, 0.62 + 0.37 * Math.sin(16 * time), arc);
        group.rotation = 0.23 * Math.sin(2 * time) + v.heading * arc * 0.62;
    }
}

function assemble(scene, v) {
    const image = () => scene.add.image(0, 0, ATLAS);
    const left = image().setFlipX(!v.bird), right = image(), body = image();
    const hind = v.fly ? [image().setFlipX(true), image()] : [];
    if (v.bird) {
        left.setPosition(-4, -6);
        right.setPosition(-4, -4);
    }
    const pieces = v.bird ? [left, body, right] : [...hind, left, right, body];
    const group = scene.add.container(0, 0, pieces).setDepth(-2.9);
    Object.assign(v, { group, body, left, right, hind });
}

// Pause at the centre for a third of a second. Finish the last sip before
// take-off, even if another visitor is in flight and the bird has to wait.
function sipAt(rest, stay) {
    const cycle = rest % 2.2;
    if (rest - cycle + 1.7 > stay) return 0;
    const reach = clamp(Math.min(cycle - 0.3, 1.7 - cycle) / 0.54);
    return Math.sin(Math.PI * reach / 2) ** 2;
}

function draw(v, offsetX) {
    const { age, to, from, group, bird, flight, scale } = v;
    const time = v.phase + age;
    const progress = flight ? clamp(age / flight) : 1;
    const blend = (1 - Math.cos(Math.PI * progress)) / 2;
    // Arrive from the greenery, then recede behind it on departure.
    const visible = v.departing ? 1 - blend : from ? 1 : blend;
    const arc = from ? Math.sin(progress * Math.PI) : 1 - visible;
    const point = to.spot.position();
    if (from && progress < 1) {
        const start = from.spot.position();
        point.x = mix(start.x, point.x, blend);
        point.y = mix(start.y, point.y, blend);
    }
    point.x += arc * 6 * Math.sin(4 * time);
    point.y -= arc * (22 + 4 * Math.cos(5 * time));
    if (bird) {
        const sip = flight ? sipAt(Math.max(0, age - flight), v.wait - flight) : 1;
        const pose = hover(point, to.facing, to.pitch, sip, time, scale);
        point.x = pose.x;
        point.y = pose.y;
        group.rotation = pose.angle + to.facing * 0.18 * arc;
    }
    const { x, y } = withinBorder(to.spot.side, point.x - offsetX, point.y);
    const size = scale * (0.72 + 0.28 * visible) / 2;
    group.setPosition(offsetX + x, y).setAlpha(visible).setScale(size * (to.facing ?? 1), size);
    flutter(v, time, arc);
}

export function createPollinators(scene, offsetX, random, reducedMotion, clearings) {
    const pick = values => values[Math.floor(random() * values.length)];
    const visitors = [
        { next: visits(hummingbirds, random), bird: true, after: 1 },
        { next: visits(butterflies, random), after: 3 },
        { next: visits(damselflies, random), fly: true, after: 6 }
    ].map(v => ({ ...v, targets: [], age: 0, wait: 0 }));
    let count = 0, quiet = 0, painted = false;

    function visit(patch, group, habitat, layers) {
        const spot = landing(patch, group, habitat, layers);
        if (!spot.side) return;
        count++;
        for (const v of visitors) {
            for (const t of targets(spot, v.bird)) {
                if (clearings.every(p => distance(t, p) > (v.bird ? 108 : 98))) v.targets.push(t);
            }
            if (reducedMotion && !v.to && count >= v.after && begin(v)) draw(v, offsetX);
        }
    }

    function available(v, t) {
        return visitors.every(other => other === v || !other.to ||
            (distance(other.to, t) > 105 && other.to.spot !== t.spot));
    }

    function begin(v) {
        const choices = v.targets.filter(t => available(v, t));
        if (!choices.length) return false;
        const favoured = choices.filter(t => t.spot !== v.last && (v.fly ? t.spot.water : t.spot.nectar));
        v.to = pick(favoured.length ? favoured : choices);
        if (!painted) {
            paintAtlas(scene.textures);
            painted = true;
        }
        if (!v.group) assemble(scene, v);
        const name = v.next();
        v.body.setFrame(v.bird || v.fly ? name : 'butterfly');
        for (const wing of [v.left, v.right, ...v.hind]) {
            wing.setFrame(v.bird || v.fly ? name + 'Wing' : name);
        }
        v.scale = v.bird ? (name === 'coquette' ? 0.86 : 1) : 0.7 + random() * 0.12;
        v.age = v.heading = 0;
        v.phase = random() * Math.PI * 2;
        v.flight = reducedMotion ? 0 : 1.38;
        v.wait = v.flight + 4 + random() * 3;
        v.stops = 1 + Math.floor(random() * 2);
        return true;
    }

    function flyOn(v) {
        const from = v.to;
        const options = v.stops-- <= 0 ? [] : v.targets.filter(t => {
            if (t.spot.side !== from.spot.side || t.facing !== from.facing || !available(v, t)) return false;
            const d = distance(t, from);
            if (d < 92 || d > 440) return false;
            // Don't cross a resident or another pollinator on the way there.
            for (let i = 1; i < 10; i++) {
                const x = mix(from.x, t.x, i / 10);
                const y = mix(from.y, t.y, i / 10) - 24 * Math.sin(Math.PI * i / 10);
                const p = withinBorder(t.spot.side, x, y);
                if (clearings.some(c => distance(c, p) < 106) || !available(v, p)) return false;
            }
            return true;
        });
        if (options.length) {
            v.from = from;
            v.to = pick(options);
            v.heading = Math.atan2(v.to.x - from.x, from.y - v.to.y);
            v.flight = 0.28 + distance(from, v.to) * (v.bird ? 0.005 : v.fly ? 0.007 : 0.012);
            v.wait = v.flight + 3 + random() * 4;
        } else {
            v.from = null;
            v.last = from.spot;
            v.departing = true;
            v.flight = v.wait = 1.18;
        }
        v.phase += v.age;
        v.age = 0;
    }

    // Just one flight at a time. Give the river a quiet interval between
    // visitors, even if several flowers open on the same frame.
    function update(delta) {
        if (reducedMotion) return;
        const dt = Math.min(80, delta) / 1000;
        quiet -= dt;
        for (const v of visitors) {
            if (count < v.after) continue;
            v.age += dt;
            if (v.age >= v.wait) {
                if (v.departing) {
                    v.group.setAlpha(0);
                    v.departing = false;
                    v.to = null;
                    v.wait = 2.4 + random() * 4;
                    v.age = 0;
                } else if (quiet <= 0) {
                    if (v.to) flyOn(v);
                    else if (!begin(v)) {
                        v.wait = v.age + 0.5;
                        continue;
                    }
                    quiet = v.flight + 1.1 + random();
                }
            }
            if (v.to) draw(v, offsetX);
        }
    }

    function destroy() {
        for (const v of visitors) v.group?.destroy();
        if (painted) scene.textures.remove(ATLAS);
    }

    return { visit, update, destroy };
}
