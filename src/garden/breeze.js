import { GARDEN_HEIGHT, GARDEN_WIDTH } from './planting.js';

const clamp = n => Math.max(-1, Math.min(1, n));

// How far the camera appears to travel across each plane, in game pixels.
// Pots and distant foliage have exact attachment points in the background.
const travel = { distance: 0, fence: 0, back: 0.6, bank: 1.25, front: 2.4, near: 3.2 };

function parallax({ kind, bed, y }) {
    if (kind === 'pots') return 0;
    if (kind === 'bough') return 2;
    if (bed === 'side') return travel.back + (travel.front - travel.back) * (y / GARDEN_HEIGHT) ** 2;
    return travel[bed];
}

// A long cane lags behind the gust. A short flower springs back sooner.
// Pendants turn in the opposite direction around their upper attachment.
function flex(patch, length) {
    if (length < 0) return patch.species === 'grape' ? -0.032 : -0.065;
    if (patch.kind === 'tree') return patch.species === 'willow' ? 0.016 : 0.01;
    if (patch.kind === 'bough') return 0.006;
    if (patch.kind === 'climber') return 0.009;
    if (patch.kind === 'understory' && patch.detail) return patch.detail === 'fern' ? 0.012 : 0.017;
    if (patch.kind === 'meadow' || patch.kind === 'drift') return 0.017;
    if (patch.kind !== 'flowers') return 0;
    const stiff = ['sunflower', 'rose', 'dahlia'].includes(patch.species);
    // Cap travel at the tip. A tall flower right in front of the player
    // should never sweep across its neighbours during a drag.
    const limit = patch.bed === 'front' ? 4.5 : 6.5;
    return Math.min(stiff ? 0.024 : 0.038, limit / length) * Math.min(1, length / 110);
}

export class Breeze {
    constructor(offsetX, seed) {
        this.offsetX = offsetX;
        this.phase = seed / 4294967296 * Math.PI * 2;
        this.time = 0;
        this.lookX = 0;
        this.lookY = 0;
        this.push = 0;
        this.cursorX = null;
        this.planes = [];
        this.stems = [];
    }

    // The three waves travel across the whole garden. Nearby stalks catch
    // the same gust, with smaller ripples passing through between gusts.
    wind(x, y) {
        const t = this.time * 0.69;
        const phase = this.phase;
        const swell = 0.57 + 0.29 * Math.sin(0.57 * t - 0.002 * x + phase)
            + 0.14 * Math.sin(0.91 * t - 0.003 * x);
        return swell * (0.68 * Math.sin(1.32 * t - 0.0058 * x + 0.0027 * y + phase)
            + 0.32 * Math.sin(2.13 * t - 0.009 * x - 0.004 * y)
            + 0.14 * Math.sin(3.76 * t - 0.022 * x + 0.011 * y + phase));
    }

    plane(object, patch) {
        const plane = { object, x: object.x, y: object.y, distance: parallax(patch), dx: 0, dy: 0 };
        if (plane.distance) this.planes.push(plane);
        return plane;
    }

    hinge(object, patch, { x = 0, y = 0, length = patch.height } = {}) {
        const bend = flex(patch, length);
        if (!bend) return;
        const phase = this.phase + patch.seed * 0.000000011 + x * 0.11 + length * 0.073;
        const speed = 8.5 - Math.min(4, Math.abs(length) * 0.017) + Math.sin(phase);
        const delicate = length < 0 || patch.kind === 'flowers' || patch.kind === 'understory';
        this.stems.push({
            object, bend, speed, phase, delicate, velocity: 0,
            x: patch.x + x, y: patch.y + y - length * 0.82
        });
    }

    follow(parent, branch) {
        const stem = this.stems.find(stem => stem.object === parent);
        if (stem) (stem.branches ??= []).push(branch);
    }

    prune() {
        this.planes = this.planes.filter(plane => plane.object.scene);
        this.stems = this.stems.filter(stem => stem.object.scene);
    }

    update(delta, input) {
        const dt = Math.min(delta, 50) / 1000;
        if (dt <= 0) return;
        this.time += dt;
        const pointer = input.activePointer;
        const active = pointer.wasTouch ? pointer.isDown : input.isOver;
        const x = (pointer.worldX ?? pointer.x) - this.offsetX;
        const y = pointer.worldY ?? pointer.y;
        const aimX = active ? clamp(x * 2 / GARDEN_WIDTH - 1) : 0;
        const aimY = active ? clamp(y * 2 / GARDEN_HEIGHT - 1) : 0;
        const ease = 1 - Math.exp(-2.7 * dt);
        this.lookX += (aimX - this.lookX) * ease;
        this.lookY += (aimY - this.lookY) * ease;
        for (const plane of this.planes) {
            plane.dx = -plane.distance * this.lookX;
            plane.dy = -plane.distance * this.lookY * 0.28;
            plane.object.setPosition(plane.x + plane.dx, plane.y + plane.dy);
        }

        // A finger brushing the border leaves a short, local disturbance.
        // It never captures input or moves the draggable pictures.
        const dx = active && this.cursorX !== null ? x - this.cursorX : 0;
        this.push = active ? clamp(this.push * Math.exp(-6 * dt) + dx / 110) : 0;
        this.cursorX = active ? x : null;
        for (const stem of this.stems) {
            const reach = active ? Math.max(0, 1 - ((x - stem.x) ** 2 + (y - stem.y) ** 2) / 150 ** 2) : 0;
            const wind = this.wind(stem.x, stem.y);
            let flutter = 0.065 * Math.sin(this.time * 2.1 + stem.phase);
            if (stem.delicate) {
                // A passing gust catches the tips at slightly different times.
                // Leave the large silhouettes, drag response and travel caps alone.
                const ripple = Math.sin(this.time * stem.speed * 0.45 - stem.x * 0.031 + stem.phase);
                flutter += wind * (0.12 + 0.28 * ripple);
            }
            const force = wind + flutter + 0.53 * this.push * reach;
            const target = stem.bend * clamp(force);
            const spring = stem.speed * (target - stem.object.rotation);
            stem.velocity += dt * stem.speed * (spring - 1.4 * stem.velocity);
            stem.object.rotation += stem.velocity * dt;
            if (stem.branches) {
                for (const branch of stem.branches) branch.rotation = stem.object.rotation;
            }
        }
    }
}
