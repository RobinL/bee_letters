import { gardenRandom } from '../garden/planting.js';
import { nestKey, paintNest, tanagers } from './nestArt.js';

const clamp = t => Math.max(0, Math.min(1, t));
const mix = (a, b, t) => a + t * (b - a);
function ease(t) {
    const p = clamp(t);
    return p * p * (3 - 2 * p);
}
function pulse(t, at, length) {
    return Math.sin(Math.PI * clamp((t - at) / length)) ** 2;
}

// The lower perch sets the height of the fork. Leave headroom for a
// monkey jumping on that branch and keep the ant trail on the other tree.
export function planNest(seed, { opening, answers }) {
    const random = gardenRandom(seed ^ 0x6a3ca21c);
    const limbs = [...opening, ...answers.flat()].filter(p => p.kind === 'branch');
    const top = limbs.find(p => p.bed === 'back' && !p.ants) ?? limbs[0];
    const { side } = top;
    const low = limbs.find(p => p.side === side && p.bed === 'side');
    const gap = ['capuchin', 'monkey'].includes(low?.guest) ? 171 : 162;
    const y = Math.min(215 + random() * 9, (low?.y ?? Infinity) - gap);
    // The upper visitor can hop 32px towards the trunk. Leave room for
    // half its silhouette (65px) and the twig tip (40px) even then.
    const reach = Math.min(96 + random() * 6, top.width * 0.68 - 137);
    const x = top.x + side * reach;
    const species = tanagers[Math.floor(random() * tanagers.length)];
    return { x, y, side, species };
}

// End every stage on a legible pose. Fast matches move the target ahead
// without skipping the two hatches, even on a one-picture round.
const wovenCup = 1.55;
const firstHatch = 4.34;
const secondHatch = 6.04;
const complete = 8.5;

export function nestStage(answered, total) {
    if (!total || answered <= 0) return 0;
    const progress = answered / total;
    if (progress < 0.09) return 0;
    if (progress < 0.2) return wovenCup;
    if (progress < 0.35) return 2.61;
    if (progress < 0.46) return 3.19;
    if (progress < 0.56) return firstHatch;
    if (progress < 0.66) return 4.88;
    if (progress < 0.79) return secondHatch;
    if (progress < 1) return 7.36;
    return complete;
}

const arrival = 1.18;
const takeoff = 4.78;
const duration = takeoff + 1.06;
const cracking = [2.74, 4.43];
const fledged = (life, n) => ease((life - cracking[n] - 1.5) / (6.65 - cracking[n]));

// A call can bring the next visit forward, but never interrupt one in
// progress. At night the family waits for a tap instead of a timer.
export function nestVisits(random) {
    let next = 0.85, called = false;
    return {
        age: -1, chosen: 0, rest: 0,
        call() {
            called = true;
            next = this.age < 0 ? 0 : 0.9;
        },
        update(dt, life, dusk) {
            if (life < firstHatch) return;
            const night = dusk > 0.42;
            if (this.age >= 0) {
                this.age += dt;
                if (this.age >= duration) {
                    this.age = -1;
                    this.chosen = life >= secondHatch ? 1 - this.chosen : 0;
                }
            } else if (called || !night) {
                next -= dt;
                if (next <= 0) {
                    this.age = 0;
                    called = false;
                    next = 14 + 8 * random();
                }
            }
            const bedtime = night && this.age < 0 && !called && life >= secondHatch;
            this.rest = clamp(this.rest + dt * (bedtime ? 0.47 : -1.66));
        }
    };
}

// Travel in the local coordinates of the nest, mirrored with the whole
// branch for a right-hand trunk. The feet have two fixed landing places.
export function parentPose(age, chick, size) {
    const approach = clamp(1 - age / arrival);
    const depart = clamp((age - takeoff) / (duration - takeoff));
    const run = approach + depart;
    const bank = Math.sin(Math.PI * run);
    const dip = ease((age - 1.99) / 0.61) - ease((age - 3.07) / 0.49);
    const turn = ease((age - 4.19) / 0.43);
    const hop = Math.sin(Math.PI * turn);
    const yaw = Math.cos(Math.PI * turn);
    const x = mix(chick ? -29 : -52, -162, run * (0.32 + 0.68 * run));
    // Crouch and tilt further over the cup for a newly hatched chick.
    const crouch = dip * (1 - 0.62 * size);
    const y = mix(chick ? -28 : -23, -45, run) - 21 * bank * bank - hop * 6 + 2.8 * crouch
        + pulse(age, arrival, 0.29) * 1.7 + pulse(age, 4.58, 0.21) * 2;
    const look = -0.13 * pulse(age, 1.51, 0.38) - 0.18 * pulse(age, 3.58, 0.51);
    const angle = mix(-0.12, 0.11, dip) + 0.21 * approach - 0.16 * depart + 0.08 * crouch;
    const head = 0.26 + look - run * 0.21 + 0.2 * crouch;
    const flying = ease(run / 0.27);
    return { x, y, angle, head, yaw, flying, hop };
}

// Point on the tip of the berry, in the pose where the bill meets the gape.
export function feedingPoint(chick, size) {
    const p = parentPose(2.8, chick, size);
    const a = p.angle, b = p.angle + p.head;
    return {
        x: p.x + 11 * Math.cos(a) + 10 * Math.sin(a) + 22 * Math.cos(b) - Math.sin(b),
        y: p.y + 11 * Math.sin(a) - 10 * Math.cos(a) + 22 * Math.sin(b) + Math.cos(b)
    };
}

function makeParent(scene, root, image) {
    const tail = image('tail', -12, 4);
    const feet = image('feet', 0, 9);
    const wing = rear => {
        const tips = image('primaries', -11, 0);
        const joint = scene.add.container(0, 0, [tips, image('coverts')]);
        if (rear) joint.setAlpha(0.84);
        function flap(t, flying, turn) {
            const beat = Math.sin(t);
            const spread = flying * (0.76 + 0.24 * Math.cos(t));
            // Fold the wings either side of the breast on the turning hop.
            const stroke = mix(-0.34, 0.19 + 1.22 * beat, flying);
            joint.rotation = mix(stroke, rear ? 1.2 : -1.2, turn);
            joint.setPosition(mix(-2, rear ? 10 : -10, turn), mix(rear ? -6 : -3, -1, turn));
            joint.setVisible(!rear || flying > 0);
            joint.setScale(mix(0.73 + 0.29 * spread, rear ? -0.48 : 0.48, turn),
                mix(0.87 + 0.42 * spread, 0.65, turn));
            // The feathers at the wrist fan out on the downstroke and
            // trail the shoulder as the bird folds them on the upstroke.
            tips.rotation = flying * Math.cos(t) * -0.59;
            tips.setScale(0.34 + 0.15 * spread, 0.32 + 0.29 * spread);
        }
        return { joint, flap };
    };
    const front = wing(false), back = wing(true);
    const berry = image('berry', 22, 1);
    const face = image('head');
    const neck = scene.add.container(11, -10, [face, berry]);
    const body = image('body');
    const bird = scene.add.container(0, 0, [
        tail, feet, back.joint, body, neck, front.joint
    ]);
    root.add(bird);
    bird.setVisible(false);

    return (age, chick, life) => {
        if (age < 0 || age >= duration) {
            bird.setVisible(false);
            return;
        }
        const { x, y, yaw, angle, head, flying, hop } = parentPose(age, chick, fledged(life, chick));
        const side = Math.sign(yaw) || 1;
        const profile = Math.abs(yaw);
        const turn = 1 - ease(profile);
        bird.setVisible(true).setPosition(x, y).setScale(side, 1).setRotation(yaw * angle);
        body.scaleX = 0.5 - turn * 0.15;
        neck.setPosition(11 * profile, -10).setRotation(head * profile);
        const frame = profile < 0.63 ? 'front' : 'head';
        if (face.frame.name !== frame) face.setFrame(frame);
        const swallow = ease((age - 2.71) / 0.31);
        berry.setScale(0.5 * (1 - swallow)).setX(22 + swallow * 3);
        const beat = age * 30;
        const spread = flying + hop * 0.22;
        back.flap(beat - 0.5, spread, turn);
        front.flap(beat, spread, turn);
        tail.setScale(0.5 * profile, 0.5).setRotation(-0.21 + 0.16 * flying * Math.cos(beat)
            - 0.29 * pulse(age, 1.53, 0.37) + 0.18 * pulse(age, 3.6, 0.46));
        const pivot = chick ? -8 : -4;
        const h = Math.min(9, pivot - y - 11);
        feet.setPosition(h * Math.sin(angle), h * Math.cos(angle)).setRotation(-angle);
        feet.setVisible(flying < 1).setScale(0.5, 0.5 * (1 - flying));
    };
}

function makeChick(scene, root, image, n, random) {
    const start = cracking[n];
    const sign = n ? 1 : -1;
    const chest = image('bib');
    const beak = image('mouth', -6.4, 0).setRotation(0.46);
    const eye = image('eye', -2.4, -2);
    const head = scene.add.container(0, 0, [image('chick'), beak, eye]);
    const egg = image('egg' + n);
    const cap = image('cap' + n);
    root.add([chest, head, egg, cap]);
    const phase = random() * 4;
    const pause = 5.7 + random() * 3.1;
    const leaning = sign * (0.16 + 0.18 * random());

    return (life, time, visit, chosen, still, rest) => {
        const laid = ease((life - 1.59 - n * 0.42) / 0.52);
        const crack = ease((life - start) / 0.4);
        const split = ease((life - start - 0.52) / 0.69);
        const hatch = ease((life - start - 0.67) / 0.86);
        egg.setVisible(laid > 0 && hatch < 1);
        cap.setVisible(laid > 0 && split < 1);
        if (egg.visible) {
            const x = sign * 11;
            const y = 12 - 17 * laid;
            // One little knock before the crack, another as the cap comes
            // loose. The shell stays still while waiting for a match.
            const stir = pulse(life, start - 0.08, 0.53) + 0.6 * pulse(life, start + 0.52, 0.68);
            const tilt = leaning + 0.21 * stir * Math.sin(14 * life + phase);
            egg.setPosition(x, y + 17 * hatch).setRotation(tilt).setAlpha(laid * (1 - hatch));
            // The cracked cap rocks outwards, clears the chick, then
            // settles out of sight behind the near wall of the cup.
            cap.setPosition(x + sign * 12 * split, y - crack * 2.2 + 26 * split * split - 10 * Math.sin(Math.PI * split));
            cap.setRotation(tilt + sign * (0.11 * crack + 1.35 * split)).setAlpha(laid * (1 - split ** 3));
        }
        chest.setVisible(hatch > 0);
        head.setVisible(hatch > 0);
        if (!hatch) return;
        const growth = fledged(life, n);
        const size = (0.71 + 0.29 * growth) * (0.77 + 0.23 * hatch);
        const sleep = ease((rest - 0.16 * n) / 0.84);
        const song = still ? 0 : pulse((time + phase) % pause, 1, 0.87);
        const ready = pulse(visit, 0.76 + n * 0.23, 1.4);
        const stretch = ease((visit - 1.7) / 0.82) - ease((visit - 3.13) / 0.57);
        const feed = chosen === n ? stretch : 0;
        const duck = chosen !== n ? stretch : 0;
        const open = chosen === n ? ease((visit - 1.59) / 0.49) - ease((visit - 2.84) / 0.27) : 0;
        const peep = Math.max(song, ready) * (1 - sleep);
        const breath = still ? 0 : 0.8 * Math.sin(time * 2.1 + phase);
        let x = sign * (11.5 + 1.5 * duck - 2.5 * sleep);
        let y = mix(7 - hatch * (12 + 8 * growth + 4 * peep) + duck * 3, n ? -9 : -6, sleep) + breath;
        if (feed) {
            const contact = feedingPoint(n, growth);
            x = mix(x, contact.x + 10 * size, feed);
            y = mix(y, contact.y + 1.8 * size, feed);
        }
        const tilt = mix(-0.11 * sign * (1 - feed), n ? -0.81 : -0.4, sleep);
        head.setPosition(x, y).setScale(size).setRotation(tilt);
        chest.setPosition(x, y + 1).setScale(0.5 * (size + 0.13 * sleep), (12 - y) / 56);
        beak.scaleY = 0.14 + 0.36 * Math.max(open, peep);
        const blink = still ? 0 : pulse((time + phase) % 4.1, 0, 0.23);
        eye.scaleY = 0.5 * (0.16 + 0.84 * hatch) * (1 - 0.92 * blink) * (1 - sleep);
    };
}

export function createNest(scene, offsetX, seed, plan, reducedMotion) {
    const { x, y, side, species } = planNest(seed, plan);
    const random = gardenRandom(seed ^ 0x9ba8c34f);
    const total = plan.answers.length;
    paintNest(scene.textures, seed, species);
    const image = (key, x = 0, y = 0) => scene.add.image(x, y, nestKey, key).setScale(0.5);
    const fork = image('fork').setOrigin(0.7, 0.5);
    const lining = image('lining');
    const root = scene.add.container(offsetX + x, y, [fork, lining]).setDepth(-3.04).setScale(side, 1);
    const parent = makeParent(scene, root, image);
    const chicks = [1, 0].map(n => makeChick(scene, root, image, n, random));
    const basket = image('basket');
    root.add(basket);
    root.setVisible(false);
    let time = 0, life = 0, goal = 0;
    const visits = nestVisits(random);
    const clearing = { x, y };

    function build() {
        const tip = ease(life / 0.84);
        fork.setCrop(0, 0, Math.ceil(320 * tip), 160);
        const woven = ease((life - 0.65) / 0.9);
        const crop = Math.floor(140 * (1 - woven));
        basket.setVisible(woven > 0).setCrop(0, crop, 160, 160 - crop);
        lining.setAlpha(woven).setPosition(0, 15 * (1 - woven)).setScale(0.5, woven * 0.5);
    }

    function draw() {
        const { age, chosen, rest } = visits;
        parent(age, chosen, life);
        for (const chick of chicks) chick(life, time, age, chosen, reducedMotion, rest);
    }

    function grow(answered, instant) {
        const stage = nestStage(answered, total);
        if (stage <= goal) return;
        goal = stage;
        if (reducedMotion || instant) {
            root.setVisible(true);
            life = goal;
            visits.age = life >= firstHatch ? 2.65 : -1;
            build();
            draw();
        }
    }

    function update(deltaMS, dusk = 0) {
        if (reducedMotion || (life === goal && life < firstHatch)) return;
        const dt = Math.min(0.08, deltaMS / 1000);
        root.setVisible(true);
        time += dt;
        if (life < goal) {
            const weaving = life < wovenCup;
            life = Math.min(goal, life + dt);
            if (weaving) build();
        }
        visits.update(dt, life, dusk);
        draw();
    }

    function touch(px, py) {
        if (goal < complete || Math.abs(px - x) > 53 || Math.abs(py - y) > 42) return false;
        if (!reducedMotion) visits.call();
        return true;
    }

    function destroy() {
        root.destroy();
        scene.textures.remove(nestKey);
    }

    return { clearing, grow, update, touch, destroy };
}
