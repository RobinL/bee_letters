import { WIDTH } from './layout.js';

// A predator's silhouette matters most directly in front of its mouth.
// Senses extend farther into its path than back along its tail. A small
// spotted leopard shark cruises the bottom and is less threatening than
// an approaching reef shark. Rays merely displace the surrounding water.
export function dangerAt(x, y, v) {
    const hunter = v.species === 'reefShark' || v.species === 'dolphin';
    const nose = v.turn * v.width * 0.4;
    const dx = x - v.x - nose;
    const dy = y - v.y - nose * (v.pitch || 0);
    const length = dx * v.turn > 0 && hunter ? 252 : v.width * 0.51;
    const height = v.height * 0.43 + (hunter ? 72 : 27);
    const intensity = 1 - (dx / length) ** 2 - (dy / height) ** 2;
    const alarm = hunter ? 1 : v.species === 'leopardShark' ? 0.48 : 0.18;
    return Math.max(0, intensity) * alarm * Math.min(1, 3 * v.alpha);
}

// Commit to one side of the snout for the first few strokes. Changing
// course every frame when squeezed between neighbours makes fish jitter.
// Quick open-water fish race ahead. Smaller fish slip past the gills
// towards branching shelter if a colony lies along a safe escape route.
export function escape(f, school, visitor, surface, floor, shelters) {
    const sign = Math.sign(visitor.turn || 1);
    const side = f.y - visitor.y - visitor.width * visitor.turn * 0.4 * (visitor.pitch || 0);
    let way = Math.sign(side + f.lag * 12) || f.flank;
    if (visitor.y - surface < 39) way = 1;
    if (floor - visitor.y < 39) way = -1;
    let forward = f.x * sign > visitor.x * sign + visitor.width * 0.28;
    if (sign > 0 ? f.x > WIDTH - 104 : f.x < 104) forward = false;
    f.flightX = (forward ? sign : -sign) * (school.runner ? 0.96 : 0.57);
    f.flightY = way * (school.runner ? 0.72 : 1);
    if (!school.runner) {
        let nearest = 223 ** 2;
        for (const p of shelters) {
            if (p.y > floor + 50) continue;
            const dx = p.x - f.x, dy = p.y - f.y;
            const d2 = dx * dx + dy * dy;
            if (d2 < 36 ** 2 || d2 >= nearest || dy * way < 0 || dx * f.flightX < -30) continue;
            nearest = d2;
            const length = Math.sqrt(d2);
            f.flightX = dx / length;
            f.flightY = dy / length;
        }
    }
    f.flight = 1;
    f.rally = 0;
}
