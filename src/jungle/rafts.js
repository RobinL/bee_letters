import { gardenRandom } from '../garden/planting.js';
import { FloatingPlatform, bobAt } from './logs.js';
import { Reflection } from './reflections.js';
import { blossomKey, openingFrames, makeBlossoms, grain, paintPad } from './raftsArt.js';

// Follow one of several bends in the creek. Keep enough open water
// between the platforms for a finger to land even at full drift.
const bends = [
    [415, 498, 359, 479, 392],
    [504, 411, 361, 440, 505],
    [365, 448, 506, 423, 369],
    [422, 359, 475, 392, 503],
    [488, 362, 445, 505, 364]
];

export function planRafts(seed, total) {
    const random = gardenRandom(seed ^ 0xa746bc5e);
    const range = (a, b) => a + random() * (b - a);
    const count = Math.min(5, total);
    const spacing = [0, 0, 364, 293, 238, 197][count];
    const current = random() * Math.PI * 2;
    const reverse = random() < 0.5;
    const first = Math.floor(random() * 5);
    const bend = bends[Math.floor(random() * bends.length)];
    return Array.from({ length: count }, (_, i) => {
        const slot = count === 1 ? 2 : Math.round(i * 4 / (count - 1));
        const y = bend[reverse ? 4 - slot : slot] + range(-4, 4);
        const near = (y - 350) / 160;
        const width = range(168, 176) + near * 10;
        const side = i === 0 ? 1 : i === count - 1 || random() < 0.5 ? -1 : 1;
        const colour = (first + i * 3) % 5;
        return {
            x: 672 + (i - (count - 1) / 2) * spacing + range(-4, 4),
            y, width, side, colour, current: current + 0.52 * i,
            phase: random() * Math.PI * 2, speed: range(0.4, 0.65),
            texture: 'creek-raft-' + i, seed: Math.floor(random() * 4294967296),
            roundness: range(0.269, 0.297) + 0.03 * near, rim: range(10.7, 14.2),
            palette: (first + i) % 3, bud: random() < 0.44,
            opening: [0.08, 0.82, 0.39, 0.67, 0.96][colour],
            beads: [
                { x: -side * width * 0.36, y: 3, r: range(3.4, 4.6) },
                { x: -side * width * 0.32, y: 8, r: range(1.7, 2.5) },
                { x: range(-26, 28), y: range(10, 14), r: range(2.4, 3.3) }
            ]
        };
    });
}

export function raftAt(plan, time) {
    // The stems hold each leaf in a small orbit. A travelling wave rolls
    // the whole stand a little, reaching the downstream leaves last.
    const tug = plan.phase + time * plan.speed;
    const wave = 1.67 * time - plan.x * 0.011;
    return {
        x: plan.x + 9 * Math.sin(0.27 * time + plan.current) + 3.5 * Math.sin(tug),
        y: plan.y + 2.8 * Math.cos(tug) + 2.1 * Math.sin(wave),
        angle: 0.017 * Math.cos(wave) + 0.007 * Math.cos(tug)
    };
}

function arc(ink, rx, ry, start, end, alpha, thickness) {
    ink.lineStyle(thickness, 0xfffeed, alpha);
    ink.beginPath();
    for (let i = 0; i <= 18; i++) {
        const a = start + (end - start) * i / 18;
        const x = rx * Math.cos(a), y = ry * Math.sin(a);
        if (i) ink.lineTo(x, y);
        else ink.moveTo(x, y);
    }
    ink.strokePath();
}

function eddies(ink, rx, ry, phase, splash, departure) {
    const pulse = Math.sin(phase * 1.83);
    const split = 1.38 + 0.53 * pulse;
    const light = 1 - departure * departure;
    ink.clear();
    ink.fillStyle(0x155d55, 0.18 * light).fillEllipse(2, 3, rx * 2.19, ry * 2.13, 40);
    ink.fillStyle(0x134e3e, 0.32 * light).fillEllipse(0, 2, rx * 2.04, ry * 2.08, 40);
    arc(ink, rx + 7, ry + 5, -0.76, split, 0.92 * light, 2.1);
    arc(ink, rx + 7, ry + 5, split + 0.22, 3.77, 0.9 * light, 1.96);
    arc(ink, rx + 13 - 3 * pulse, ry + 10, 0.04, 1.18, 0.55 - 0.28 * pulse, 1.55);
    arc(ink, rx + 14 + 3 * pulse, ry + 11, 2.03, 3.27, 0.52 + 0.23 * pulse, 1.55);
    if (splash >= 1) return;
    arc(ink, rx + 3 + 39 * splash, ry + 2 + 22 * splash, 0, Math.PI * 2, 0.84 * (1 - splash), 1.86);
    for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            const t = splash * (1.22 + 0.37 * i);
            if (t >= 1) continue;
            const x = side * (rx - 3 + (14 + i * 6) * t);
            const y = ry * (0.28 + i * 0.13) - (68 + 17 * i) * t * (1 - t);
            ink.fillStyle(0x7bcabc, 1 - t).fillEllipse(x, y, 5, 6, 8);
            ink.fillStyle(0xfefff5, 1 - t).fillEllipse(x - 0.7, y - 1.15, 3, 3.6, 8);
        }
    }
}

class LilyRaft extends FloatingPlatform {
    constructor(scene, offsetX, plan, reducedMotion, river, paper) {
        super(scene, offsetX, plan, reducedMotion, river);
        this.depth = plan.width * plan.roundness / 2;
        this.line = this.depth + 4;
        this.touchWidth = 160;
        this.touchBelow = this.line + 5;
        this.roll = this.spin = 0;
        this.open = this.goal = plan.opening;
        const scale = paintPad(scene.textures, plan, paper);
        this.leaf = scene.add.image(0, 0, plan.texture).setScale(scale);
        this.mirror = new Reflection(scene, this.group, plan.texture, 6);
        this.ink = scene.add.graphics().setY(5);

        const edge = plan.side * plan.width * 0.453;
        const flower = () => scene.add.image(0, 0, blossomKey, 0).setOrigin(0.5, 28 / 44);
        this.flower = flower().setPosition(edge, this.depth * 0.23).setScale(0.42);
        this.echo = flower().setScale(0.42, -0.17).setTint(0xb9e4cd).setAlpha(0.22);
        this.deck = scene.add.container(0, 0, [this.leaf, this.contact, this.flower]);
        if (plan.bud) {
            this.bud = flower().setPosition(edge * 1.12, -2).setScale(0.28);
            this.deck.addAt(this.bud, 2);
        }
        this.drops = plan.beads.map(({ r }) => scene.add.image(0, 0, blossomKey, 'bead').setScale(r / 11));
        this.glints = scene.add.graphics();
        this.deck.add([...this.drops, this.glints]);
        this.group.add([this.echo, this.ink, this.deck]);
    }

    lift() {
        super.lift();
        if (!this.reducedMotion) this.spin = -this.plan.side * 0.39;
    }

    release() {
        super.release();
        this.goal = Math.min(1, this.goal + 0.17);
        if (!this.reducedMotion) this.spin = this.plan.side * 0.54;
    }

    restore(rides) {
        this.open = this.goal = Math.min(1, this.plan.opening + rides * 0.17);
    }

    // A bud opens a little further with each new passenger. While the
    // picture is aloft the flower straightens and the bead of water rolls.
    details(dt, angle, phase) {
        const { plan, departure, impulse, flower, echo } = this;
        const target = Math.min(1, this.goal + (this.held ? 0.34 : 0)) * (1 - departure);
        this.open += (target - this.open) * (this.reducedMotion ? 1 : 1 - Math.exp(-3.5 * dt));
        const base = plan.palette * openingFrames;
        const frame = base + Math.round((openingFrames - 1) * this.open);
        if (flower.frame.name !== frame) {
            flower.setFrame(frame);
            echo.setFrame(frame);
        }
        const bend = Math.sin(phase * 1.78) * 0.06 - angle * 1.6;
        flower.rotation = bend + plan.side * (0.12 - this.open * 0.09);
        if (this.bud) {
            const budFrame = base + Math.round(this.open * 3);
            if (this.bud.frame.name !== budFrame) this.bud.setFrame(budFrame);
            this.bud.rotation = plan.side * 0.48 + bend * 1.3;
        }
        echo.setPosition(flower.x + Math.sin(phase * 3) * 2, this.depth * 0.66)
            .setRotation(-flower.rotation).setAlpha(0.22 * (1 - departure));

        this.glints.clear();
        for (const [i, bead] of this.drops.entries()) {
            const { x, y, r } = plan.beads[i];
            const bob = phase * 1.52 + 2.71 * i;
            const roll = 54 * angle + 2.6 * Math.sin(bob) * impulse;
            bead.setPosition(x + roll, y + 0.64 * Math.sin(bob));
            const glint = Math.max(0, Math.cos(bob)) ** 12;
            if (glint < 0.04) continue;
            const px = bead.x - 0.38 * r, py = bead.y - 0.42 * r;
            this.glints.fillStyle(0xffffee, glint);
            this.glints.fillEllipse(px, py, r * 2.5, 1.6, 8).fillEllipse(px, py, 1.5, r * 2, 8);
        }
    }

    update(dt) {
        if (!this.advance(dt, 1.2)) return;
        const { plan, time, group, departure, impulse, returning } = this;
        const pose = this.reducedMotion ? { ...plan, angle: 0 } : raftAt(plan, time);
        const phase = time + plan.phase;
        const tilt = bobAt(this.roll, this.spin, false, dt * 0.69);
        this.roll = tilt.height;
        this.spin = tilt.velocity;
        // As the last rider leaves, the far lip dips under the water.
        // The near rim stays in contact as the disc foreshortens.
        const dip = departure * departure;
        const angle = pose.angle + this.roll + plan.side * dip * 0.084;
        const dy = Math.max(350 - pose.y, this.draft * 0.89) + dip * this.line * 0.83;
        const flex = 1 + 0.017 * Math.sin(phase * 2) - 0.79 * dip;
        group.setPosition(this.offsetX + pose.x, pose.y).setAlpha(1 - dip);
        this.deck.setPosition(0, dy).setRotation(angle).setScale(1, flex);
        this.ink.setRotation(angle * 0.59);
        eddies(this.ink, plan.width / 2, this.depth, phase, this.splash, departure);
        this.mirror.draw({
            x: group.x, y: group.y + dy, line: group.y + this.line, width: this.leaf.displayWidth,
            angle, time, impulse, alpha: 0.18 * (1 - dip)
        });
        this.details(dt, angle, phase);
        this.carry(dt, angle, dy);
        if (returning && !this.returning) {
            this.spin = 0.92 * returning.travel * Math.sign(returning.x - group.x);
        }
    }
}

export function createRafts(scene, offsetX, seed, total, reducedMotion, river) {
    const plans = planRafts(seed, total);
    let remaining = plans.length;
    if (!remaining) return [];
    const paper = grain(seed);
    const textures = scene.textures;
    makeBlossoms(textures);
    return plans.map(plan => {
        const raft = new LilyRaft(scene, offsetX, plan, reducedMotion, river, paper);
        raft.group.once('destroy', () => {
            textures.remove(plan.texture);
            remaining--;
            if (!remaining) textures.remove(blossomKey);
        });
        return raft;
    });
}
