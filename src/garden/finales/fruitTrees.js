import { variantFor } from '../variations.js';

// The three positions describe how a tree is pruned. Different cultivars
// can be grown in the same form, and keep that form through the harvest.
const varieties = {
    orchard: { apple: 'apple', pear: 'pear', plum: 'plum' },
    cider: { apple: 'pippin', pear: 'redPear', plum: 'mirabelle' },
    grove: { apple: 'orange', pear: 'lemon', plum: 'peach' },
    stone: { apple: 'peach', pear: 'pear', plum: 'cherries' }
};

const crops = {
    day: ['orchard', 'cider', 'stone'],
    dusk: ['stone', 'orchard', 'cider'],
    shade: ['cider', 'orchard'],
    sea: ['grove', 'orchard', 'stone'],
    mist: ['stone', 'cider', 'orchard'],
    gold: ['grove', 'stone', 'grove', 'orchard']
};

export function cropFor(random, light, variant) {
    const kind = variantFor('orchard', random, variant, crops[light] ?? ['orchard']);
    return { kind, fruit: varieties[kind] };
}

// Three tiers tied to horizontal wires. Each pair of arms leaves the leader
// at a real node. Little short vertical fruiting spurs break up the outline.
export function espalier(arm, cluster, range) {
    const trunk = arm({ x: 0, y: 0, at: 0 }, 0, 0.87, 0.032, range(-0.016, 0.016));
    const leader = arm(trunk[10], 0.02, 0.94, 0.011, 0.007);
    cluster(leader[10], 0.41, true);
    for (const node of [3, 6, 9]) {
        for (const side of [-1, 1]) {
            const height = node * 0.087;
            const end = side * range(0.378, 0.422);
            const lateral = arm(trunk[node], end, height + 0.018, 0.016, side * 0.012);
            for (const index of [3, 7, 10]) {
                const shoot = arm(
                    lateral[index],
                    index * end * 0.1 + side * 0.018,
                    height + range(0.082, 0.141),
                    0.007,
                    side * 0.012
                );
                cluster(shoot[10], range(0.32, 0.56), index !== 7);
            }
        }
    }
}

export function trainingFrame(tree) {
    const width = tree.width * 0.94;
    const height = tree.height * 0.88;
    const frame = document.createElement('canvas');
    frame.width = Math.ceil(width + 16);
    frame.height = Math.ceil(height + 25);
    const ctx = frame.getContext('2d');
    const left = frame.width / 2;
    const floor = frame.height - 8;
    ctx.translate(left, floor);
    ctx.lineCap = 'round';
    function line(x0, y0, x1, y1, width, colour) {
        ctx.beginPath();
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
        ctx.lineWidth = width;
        ctx.strokeStyle = colour;
        ctx.stroke();
    }
    for (const side of [-1, 1]) {
        const x = (side * width) / 2;
        ctx.fillStyle = '#624239';
        ctx.fill(new Path2D('M' + (x - 5) + ' ' + -height + 'l5 -10 5 10Z'));
        line(x, 0, x, -height, 10, '#5e4732');
        line(x, 0, x, -height, 7, '#af7950');
        line(x - 2, 1, x - 2, -height, 1.9, '#ecc786');
        for (let i = 0; i < 11; i++) {
            const y = (-height * (i + 0.5)) / 11;
            line(x + 2 * Math.sin(i), y, x + 1, y + 8, 0.85, '#6b422daf');
        }
    }
    for (const node of [3, 6, 9]) {
        const y = -tree.height * (node * 0.087 + 0.018);
        line(-width / 2, y, width / 2, y, 2.4, '#75503b');
        line(-width / 2, y - 1, width / 2, y - 1, 1.1, '#c0a571');
        for (const side of [-1, 1]) {
            const x = (side * width) / 2;
            for (let dy = -2; dy <= 2; dy += 2) line(x - 5, y + dy, x + 5, y + dy - 1, 1.6, '#5f5941');
        }
    }
    return (surface, t) => {
        const open = Math.min(1, t / 0.31);
        const h = frame.height * open;
        if (h) surface.drawImage(frame, 0, frame.height - h, frame.width, h, -left, 8 - h, frame.width, h);
    };
}
