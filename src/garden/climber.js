// The same branching rules can follow a fence or form a canopy that reaches
// into the scene. Blossom clusters hang vertically, regardless of branch angle.
function raceme(brush, origin, length, type) {
    const { shoot, stamp, head, range } = brush;
    const dx = range(-9, 9);
    const line = shoot(origin, { x: origin.x + dx, y: origin.y + length * 0.54 },
        { x: origin.x + dx * 0.56, y: origin.y + length }, 1.5, 0.24);
    const count = Math.ceil(length / 4.4);
    for (let i = 0; i < count; i++) {
        const t = (i + 1) / count;
        const p = line(t);
        const sign = i % 2 === 0 ? -1 : 1;
        const size = range(11, 16) * (1.1 - t * 0.64);
        if (type === 'wisteria') {
            stamp('head-bluebell', p, size, { flip: sign < 0, anchorX: 0.1, anchorY: 0.1,
                angle: sign * (t - 0.6), duration: 0.14 });
        } else {
            head('daisy', { ...p, x: p.x + sign * size * 0.33 }, size * 0.84);
        }
    }
}

function dress(brush, branch, count, type, hanging) {
    const { leaf, head, range } = brush;
    const step = hanging ? 3 : 2;
    const first = Math.floor(range(1, step + 1));
    for (let i = 0; i < count; i++) {
        const t = (i + 0.7) / count;
        const p = branch(t);
        const size = range(19, 34) * (1 - 0.43 * t);
        const angle = hanging ? Math.PI / 2 : 0;
        for (const sign of [-1, 1]) {
            leaf(type === 'rose' ? 'rose' : 'sprig', p, size, angle + sign * range(0.62, 1.28));
        }
        if ((i - first) % step !== 0) continue;
        if (type === 'rose') {
            head('rose', { ...p, at: p.at + 0.13 }, range(19, 34), range(-0.5, 0.5));
        } else if (type === 'honey' && !hanging) {
            head('echo', { ...p, at: p.at + 0.12 }, range(18, 27));
        } else if (hanging || p.y < -82) {
            raceme(brush, p, range(39, hanging ? 94 : 61), type);
        }
    }
}

export function growClimber(brush, { width, height, species }) {
    const { shoot, range } = brush;
    for (const side of [-1, 0, 1]) {
        const reach = height * (side ? range(0.69, 0.9) : 1);
        const x = side * width * 0.43;
        const base = { x: range(-12, 12), y: 0, at: Math.abs(side) * 0.08 };
        const lower = shoot(base, { x: x * 0.67 + range(-24, 24), y: -reach * 0.33 },
            { x: x * 0.84, y: -reach * 0.64 }, 3.4, 0.29, true);
        const upper = shoot(lower(1), { x: x + range(-27, 27), y: -reach * 0.81 },
            { x: x + range(-14, 14), y: -reach }, 2.1, 0.26);
        dress(brush, lower, 5, species, false);
        dress(brush, upper, 4, species, false);
    }
}

export function growBough(brush, { width, species }) {
    const { shoot, range } = brush;
    const limb = shoot({ x: -8, y: range(20, 69) }, { x: width * 0.48, y: -22 },
        { x: width * 0.72, y: range(15, 52) }, 8, 0.35, true);
    for (let i = 0; i < 4; i++) {
        const root = limb(0.05 + i * 0.306);
        const length = range(61, 96);
        const branch = shoot(root, { x: root.x + length * 0.55, y: root.y + range(-20, 20) },
            { x: root.x + length, y: root.y + range(6, 53) }, 3.7, 0.24, true);
        dress(brush, branch, 7, species, true);
    }
    dress(brush, limb, 13, species, true);
}
