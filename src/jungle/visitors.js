import { gardenRandom } from '../garden/planting.js';
import { makeBrush } from '../garden/botany.js';

const clamp = x => Math.min(1, Math.max(0, x));

// Paint the animal's habitat first. Pad spacing also determines the two
// landing points of the frog so its jumps work on any size of lily.
function pads({ width, guest, side }, brush) {
    const { stamp, range, custom } = brush;
    const far = side * width * 0.49;
    const near = -side * width * 0.19;
    const size = width * 0.71;
    const rafts = [[far, -12, size * 0.71], [near, 0, size]];
    if (width > 119) rafts.unshift([-far, -16, size * 0.44]);
    for (const [x, y, w] of rafts) {
        const at = range(0, 0.19);
        custom((ctx, t) => {
            const s = clamp((t - at) * 3);
            if (!s) return;
            ctx.fillStyle = '#17777551';
            ctx.strokeStyle = '#f5fff0b0';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.ellipse(x, y + w * 0.12, w * 0.61 * s, w * 0.12 * s, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
        });
        stamp('pad', { x, y, at }, w * 0.37, { width: w, anchorY: 0.5 });
    }
    if (!guest) {
        stamp('lily', { x: near, y: 3, at: 0.39 }, size * 0.45, { anchorY: 0.87 });
        if (width > 135) stamp('lily', { x: far, y: -9, at: 0.58 }, size * 0.29);
    }
    return { paint: brush.paint, near, far };
}

export function makeHabitat(patch, art) {
    const brush = makeBrush(gardenRandom(patch.seed), art, 0);
    if (patch.kind === 'pool') return pads(patch, brush);
    const { stamp, range } = brush;
    const { width, kind, side } = patch;
    const rock = kind === 'wader' || patch.guest === 'iguana';
    if (rock) stamp('moss', { x: 0, y: 23 }, 44, { width, duration: 0.5 });
    for (let n = 0; n < 9; n++) {
        const dir = n % 2 ? -1 : 1;
        const x = dir * width * range(0.25, 0.41);
        const h = range(18, rock ? 44 : 67);
        stamp(n % 3 ? 'calathea' : 'heart', { x, y: rock ? 13 : 3, at: range(0, 0.34) },
            h, { angle: dir * range(0.1, 1.12), unfold: dir * 0.74 });
    }
    if (!rock) stamp('spray', { x: -side * width * 0.49, y: -10, at: 0.34 }, 35);
    return { paint: brush.paint, perch: 0 };
}

const feet = { macaw: 0.85, 'blue-macaw': 0.78, toucan: 0.94, parrot: 0.95, otter: 0.91, iguana: 0.87 };

// All visitors are children of their own perch, including the shadow and
// the little one in a family. They share its motion in the breeze.
export function addVisitors(scene, group, patch, habitat, reducedMotion) {
    const { guest, kind, side, bed, family, width, height } = patch;
    const random = gardenRandom(patch.seed ^ 0x38ab5e);
    const frog = kind === 'pool';
    const perched = kind === 'branch';
    const wading = kind === 'wader';
    const bird = !!feet[guest] && perched;
    const rock = wading || guest === 'iguana';
    const x = frog ? habitat.near : habitat.perch;
    const y = rock ? -9 : 0;
    const limit = frog ? width * 0.35 : perched ? (bed === 'back' ? 130 : 98)
        : family ? width * 0.68 : width;
    const rise = perched && bed === 'back' ? Math.min(height + 12, patch.y - (side === 1 ? 12 : 66)) : height;

    function inhabit(child) {
        const shadow = scene.add.ellipse(0, 0, 1, 1, 0x392e1c, 0.29);
        const sprite = scene.add.image(0, 0, 'jungle-' + guest).setOrigin(0.5, feet[guest] ?? 0.99);
        const size = Math.min(limit / sprite.width, rise / sprite.height) * (child ? 0.52 : 1);
        const dx = family ? width * side * (child ? 0.28 : -0.16) : 0;
        const dy = child ? 6 : 0;
        const phase = random() * 5.8;
        const cycle = 4.5 + random() * 4;
        const direction = child ? -side : side;
        const start = child ? 0.84 : 0.62;
        const footprint = size * sprite.width;
        group.add([shadow, sprite]);

        return (t, seconds) => {
            const arrived = clamp((t - start) / (1 - start));
            const time = reducedMotion ? 0 : seconds;
            const beat = time * (child ? 3.4 : 2.6) + phase;
            const breath = reducedMotion ? 0 : Math.sin(beat) * 0.014;
            const moment = reducedMotion ? 0 : (time + phase) % cycle;
            const look = Math.sin(Math.PI * clamp(moment / 1.4)) ** 2;
            const hop = bird || child ? Math.sin(Math.PI * clamp((moment - 1.5) / 0.43)) : 0;
            let lift = hop * (child ? 6 : 9);
            let turn = direction;
            let posX = x + dx;
            let posY = y + dy;
            if (frog && !reducedMotion) {
                const u = (time + phase) / cycle;
                const back = Math.floor(u) % 2 === 1;
                const jump = clamp(((u % 1) - 0.9) * 10);
                const blend = back ? 1 - jump : jump;
                posX += (habitat.far - x) * blend;
                posY -= 12 * blend;
                lift = 38 * Math.sin(Math.PI * jump);
                turn *= back ? -1 : 1;
            }
            const entry = 1 - arrived;
            if (perched || frog) lift += entry * entry * (perched ? 38 : 24);
            else posX -= entry ** 2 * direction * footprint * 0.42;
            const tilt = wading ? 0.32 : bird ? 0.12 : guest === 'sloth' ? 0.018 : 0.05;
            sprite.setFlipX(turn < 0).setScale(size, size * (1 + breath));
            sprite.setPosition(posX, posY - lift).setAlpha(arrived);
            sprite.rotation = turn * (tilt * look + breath - lift * 0.003);
            shadow.setPosition(posX, posY).setAlpha(arrived * (1 - lift / 50));
            shadow.setScale(footprint * (perched ? 0.54 : 0.84), footprint * 0.094);
        };
    }

    const adult = inhabit(false);
    const young = family ? inhabit(true) : null;
    return (t, time) => {
        adult(t, time);
        young?.(t, time);
    };
}
