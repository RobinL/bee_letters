import { ATLAS, paintAtlas } from '../garden/insectArt.js';
import { releasePainting } from '../garden/painting.js';
import { GARDEN_HEIGHT, GARDEN_WIDTH } from '../garden/planting.js';

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Move along a bed, leaving the middle free for the picture game.
function sameBed(a, b) {
    return (a.y < 280 && b.y < 280) || (a.y > 535 && b.y > 535)
        || (a.x < 190 && b.x < 190) || (a.x > GARDEN_WIDTH - 190 && b.x > GARDEN_WIDTH - 190);
}

export function createVisitors(scene, offsetX, random) {
    paintAtlas(scene.textures, ['cabbageWhite']);
    const image = key => scene.add.image(0, 0, ATLAS, key);
    const choose = list => list[Math.floor(random() * list.length)];
    const visitors = ['ladybird', 'bee', 'butterfly'].map((kind, i) => {
        const group = scene.add.container(0, 0, [image(kind)]).setDepth(-2).setVisible(false);
        const v = { kind, group, time: -i * 2, phase: 6.28 * random(), lift: 0 };
        if (kind !== 'ladybird') {
            const wing = kind === 'bee' ? 'bee-wing' : 'white-wing';
            v.far = image(wing);
            v.near = image(wing);
            group.addAt(v.far, 0);
            if (kind === 'bee') {
                v.near.setPosition(-2, -2);
                v.far.setPosition(-2, -3);
                group.add(v.near);
            } else {
                v.far.setFlipX(true);
                group.addAt(v.near, 1);
            }
        }
        return v;
    });

    function start(v, targets) {
        const flying = v.kind !== 'ladybird';
        const options = targets.filter(p => p.x > 38 && p.x < GARDEN_WIDTH - 38
            && p.y > 55 && p.y < GARDEN_HEIGHT - 22
            && (p.x < GARDEN_WIDTH - 365 || p.y > 100)
            && visitors.every(other => !other.to || distance(p, other.to) > 85)
            && (!v.to || (sameBed(p, v.to) && distance(p, v.to) < 340)));
        if (!options.length) return false;
        // Give the short flowering window of the crops a chance even
        // when the surrounding chives are carrying hundreds of florets.
        const crop = v.kind === 'bee' ? options.filter(p => p.edible) : [];
        const to = choose(crop.length && random() < 0.8 ? crop : options);
        const side = Math.sign(to.x - GARDEN_WIDTH / 2) || 1;
        // First approach from just above the crop. Later flights
        // follow the live endpoints so the insect rides the leaf in a breeze.
        v.from = v.to ?? { x: to.x - side * 84, y: to.y - 24 };
        v.to = to;
        v.time = 0;
        v.direction = Math.sign(to.x - v.from.x) || 1;
        v.flight = flying ? 0.55 + distance(v.from, to) * (v.kind === 'bee' ? 0.009 : 0.012) : 0;
        v.stay = flying ? 3 + 4 * random() : 11 + 6 * random();
        v.group.setVisible(true);
        return true;
    }

    function fly(v, dt, t, pointer) {
        const bee = v.kind === 'bee';
        const f = Math.min(1, v.time / v.flight);
        const blend = 0.5 - 0.5 * Math.cos(f * Math.PI);
        const arc = Math.sin(f * Math.PI);
        const x = v.from.x + (v.to.x - v.from.x) * blend;
        const y = v.from.y + (v.to.y - v.from.y) * blend;
        // A nearby touch lifts the insect briefly without intercepting the drag.
        const reach = pointer ? Math.max(0, 1 - Math.hypot(
            x + offsetX - (pointer.worldX ?? pointer.x), y - (pointer.worldY ?? pointer.y)) / 90) : 0;
        v.lift += (reach - v.lift) * (1 - Math.exp(-dt * (reach > v.lift ? 8 : 3)));
        const lift = v.lift + (v.leaving ? 1 - v.opacity : 0);
        const active = Math.min(1, arc * 2.5 + lift);
        const rise = arc * (v.to.y > 535 ? 19 : 37) + 29 * lift;
        const dip = bee ? 2.7 * Math.max(0, Math.sin(t * 4)) ** 4 : 0;
        const px = x + offsetX + Math.sin(t * 3) * (1 + 5 * active);
        const py = y - 10 - rise + dip + (1 + active * (bee ? 4 : 9)) * Math.cos(t * 5);
        const size = (bee ? 0.39 : 0.43) * (0.85 + 0.21 * y / GARDEN_HEIGHT);
        const ceiling = Math.max(31, Math.min(86, 86 + (x - GARDEN_WIDTH + 360) * 0.6));
        v.group.setScale(bee ? size * v.direction : size, size)
            .setPosition(px, Math.max(ceiling, py));
        if (bee) {
            v.group.rotation = v.direction * (0.11 + 0.12 * dip - active * 0.26);
            const flap = (0.32 + 0.68 * active) * Math.sin(43 * t);
            v.near.rotation = -0.28 + 0.52 * flap;
            v.far.rotation = 0.44 + 0.35 * flap;
        } else {
            v.group.rotation = v.direction * (0.14 + 0.72 * arc) + 0.13 * Math.sin(t * 2);
            const open = 0.76 + 0.2 * Math.cos(t * 2.4);
            v.near.scaleX = v.far.scaleX = open + active * (0.57 + 0.36 * Math.sin(t * 19) - open);
        }
    }

    function update(delta, flowers, foliage) {
        const dt = Math.min(delta, 80) / 1000;
        const pointer = scene.input.activePointer;
        const over = pointer.wasTouch ? pointer.isDown : scene.input.isOver;
        for (const v of visitors) {
            v.time += dt;
            if (v.time < 0) continue;
            const walking = v.kind === 'ladybird';
            const targets = walking ? foliage : flowers;
            if (!v.to) {
                if (!targets.length || !start(v, targets)) {
                    v.time = -0.35;
                    continue;
                }
                v.opacity = 0;
                v.leaving = false;
                v.lift = 0;
                v.hops = v.kind === 'bee' ? 3 : 1;
            }
            const landed = v.time >= v.flight;
            if (!v.leaving && landed && (!targets.includes(v.to) || v.time > v.flight + v.stay)) {
                // Follow fresh blossoms as old ones set fruit. After a short
                // run of visits, leave a quiet gap before returning.
                if (!walking && v.hops && start(v, targets)) v.hops--;
                else v.leaving = true;
            }
            v.opacity = v.leaving ? v.opacity - dt : Math.min(1, v.opacity + dt * 1.4);
            if (v.opacity <= 0 && v.leaving) {
                v.group.setVisible(false);
                v.to = v.from = null;
                v.time = -(v.kind === 'butterfly' ? 9 : 3) - 5 * random();
                continue;
            }
            v.group.setAlpha(v.opacity);
            v.phase += dt;
            const t = v.phase;
            if (walking) {
                const step = Math.tanh(3 * Math.sin(t * 0.64));
                v.group.setPosition(offsetX + v.to.x + 4 * step, v.to.y - 4 * step).setScale(0.34);
                v.group.rotation = 0.75 + 1.51 * (1 - Math.tanh(6 * Math.cos(t * 0.64)))
                    + (1 - step * step) * 0.18 * Math.sin(17 * t);
            } else {
                fly(v, dt, t, over ? pointer : null);
            }
        }
    }

    function destroy() {
        for (const { group } of visitors) group.destroy();
        releasePainting(scene.textures, ATLAS);
    }
    return { update, destroy };
}
