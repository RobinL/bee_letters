const habitats = ['spring', 'bridge', 'duckhouse', 'willow', 'marsh'];
const bump = n => Math.exp(-n * n);

// Coordinates are relative to the same point on the lawn as the original
// pond. Keep a deep oval free for swimmers. Beyond it the two banks follow
// independent curves, with inlets at the spring and beneath the bridge.
export function pondHabitat(random, side, light) {
    const seed = Math.floor(random() * 4294967296);
    const phase = random() * Math.PI * 2;
    const kind = habitats[Math.floor(random() * habitats.length)];
    const radius = (kind === 'bridge' ? 275 : 282) + 23 * random();
    const slope = 25 * random() - 12.5;
    const lobes = 5 + 5 * random();
    const anchor = kind === 'willow' ? side * (160 + 30 * random())
        : kind === 'duckhouse' ? side * (37 + 56 * random())
        : side * (90 * random() - 45);

    function bank(x, front) {
        const u = x / radius;
        const span = Math.sqrt(Math.max(0, 1 - u * u));
        const bend = slope * u + 5 * Math.sin(phase + u * 5);
        const edge = front ? 1 : -1;
        let breadth = 74 + edge * bend + 10 * Math.cos(lobes * u + phase * edge);
        if (kind === 'willow') breadth += 13 * Math.sin(u * side * 4) * edge;
        if (kind === 'marsh') breadth += 8 * Math.sin(u * 14 + phase * edge);
        if (!front && kind === 'bridge') breadth += 48 * bump((x - anchor) / 57);
        if (!front && kind === 'spring') breadth += 19 * bump((x - anchor) / 86);
        if (front && kind === 'duckhouse') breadth += 14 * Math.sin(6 * u * side);
        const height = span * Math.max(64, breadth);
        return 31 + edge * (front && height > 76 ? 76 + (height - 76) * 0.4 : height);
    }

    // A pad has a shallow elliptical footprint. Check the tips as well
    // as the middle so large leaves don't float over a bend in the bank.
    function shallows(x, width) {
        let y = bank(x, true) - width * 0.44;
        for (const side of [-1, 1]) {
            y = Math.min(y, bank(x + side * width, true),
                bank(x + side * width * 0.75, true) - width * 0.31);
        }
        return y - 5;
    }

    const rockX = side * (radius - 38 - 24 * random());
    const padX = side * (199 + 23 * random());
    const visitor = random();
    return {
        kind, seed, side, radius, anchor, bank, shallows,
        reflection: light === 'dusk' || light === 'gold' ? { light, x: -side * 76 } : null,
        rock: { x: rockX, y: bank(rockX, false) - 14 },
        pad: { x: padX, y: shallows(padX, 31) },
        visitor: visitor < 0.17 ? 'kingfisher' : visitor < 0.32 ? 'terrapin' : null,
        brood: random() < 0.25 ? 2 : random() < 0.28 ? 4 : 3,
        lap: 17 + 7 * random(),
        start: random(),
        coat: random() < 0.17 ? 'calico' : random() < 0.27 ? 'pearl' : 'copper',
        shoal: random() < 0.24
    };
}
