import { gardenRandom } from '../garden/planting.js';

// Below the surface, shoots are pale and fleshy. Each thread can be
// branched at the moment its growing tip reaches a particular node.
export function thread(lines, from, bend, end, width, until) {
    function point(p) {
        const u = 1 - p;
        return {
            x: u * u * from.x + 2 * u * p * bend.x + p * p * end.x,
            y: u * u * from.y + 2 * u * p * bend.y + p * p * end.y,
            at: u * from.at + p * until
        };
    }
    lines.push((ctx, t) => {
        if (t <= from.at) return;
        const p = Math.min(1, (t - from.at) / (until - from.at));
        const { x, y } = point(p);
        ctx.beginPath();
        ctx.moveTo(from.x, from.y);
        ctx.quadraticCurveTo(from.x + p * (bend.x - from.x), from.y + p * (bend.y - from.y), x, y);
        if (width > 1.5) {
            ctx.lineWidth = width + 1.2;
            ctx.strokeStyle = '#5c381eb9';
            ctx.stroke();
        }
        ctx.lineWidth = width;
        ctx.strokeStyle = width > 1.5 ? '#cca475' : width > 0.8 ? '#ffe0a595' : '#ffe9b575';
        ctx.stroke();
        if (width > 1.5) {
            ctx.lineWidth = width * 0.47;
            ctx.strokeStyle = '#ffe5aa';
            ctx.stroke();
        }
    });
    return point;
}

// Keep the radicle, lateral roots and fine feeders attached as they
// advance. The leaf crop stays rooted when the edible part is cut.
// A storage root swells around its first root and comes up as a unit.
export function rootSystem({ species, seed, width }, length, lean = 0) {
    const random = gardenRandom(seed ^ 0x177ac35d);
    const range = (a, b) => a + (b - a) * random();
    const shallow = species === 'lettuce', chard = species === 'chard';
    const depth = length ?? (shallow ? range(32, 41) : chard ? range(52, 61) : range(43, 56));
    const room = width * (length ? 0.46 : 0.4);
    const lines = [];
    const spine = thread(lines, { x: 0, y: 0, at: 0.022 }, { x: range(-4, 4), y: depth * 0.42 },
        { x: length ? 0 : range(-8, 8), y: depth }, shallow ? 1.18 : 1.52, length ? 0.37 : 0.54);
    const count = Math.floor(range(8, 13));
    for (let i = 0; i < count; i++) {
        const rank = (i + range(0.04, 0.71)) / count;
        const point = spine(0.09 + rank * 0.74);
        const sign = i % 2 ? 1 : -1;
        const reach = sign * room * (1 - rank * 0.47) * range(0.66, 1);
        const end = { x: reach, y: point.y + (depth - point.y) * range(0.32, 0.89) };
        const at = point.at + range(0.025, 0.16);
        const branch = thread(lines, { ...point, at }, { x: reach * range(0.55, 1.15), y: point.y + 1 },
            end, range(0.78, 1.18), at + 0.25);
        for (const u of [0.36, 0.66]) {
            const offshoot = branch(u + range(-0.11, 0.11));
            const dx = sign * (u < 0.5 ? -1 : 1) * range(2, 6);
            const x = Math.min(room, Math.max(-room, offshoot.x + dx));
            const y = Math.min(depth + 1, offshoot.y + range(5, 12));
            thread(lines, offshoot, { x, y: offshoot.y + 2 }, { x, y }, 0.69, offshoot.at + 0.136);
        }
    }
    return (ctx, t) => {
        ctx.save();
        ctx.rotate(lean);
        ctx.lineCap = 'round';
        for (const line of lines) line(ctx, t);
        ctx.restore();
    };
}
