// Colour in a firefly letter. Young children can start anywhere, lift their
// finger between strokes, or tap individual lights. Never score handwriting.
export function createTrace(lights) {
    const lit = new Set();

    function near(x, y) {
        return lights.some(p => Math.hypot(x - p.x, y - p.y) <= 42);
    }

    function mark(x, y, from) {
        // Measure distance to the finger's path between samples. Never
        // bridge separate presses or a jump across the whole word.
        const dx = from ? from.x - x : 0;
        const dy = from ? from.y - y : 0;
        const d2 = dx * dx + dy * dy;
        for (const p of lights) {
            if (lit.has(p)) continue;
            const a = p.x - x, b = p.y - y;
            const t = d2 && d2 < 120 ** 2 ? Math.min(1, Math.max(0, (a * dx + b * dy) / d2)) : 0;
            if (Math.hypot(a - t * dx, b - t * dy) <= 29) lit.add(p);
        }
        // Let the last few lights join their neighbours on a wobbly line,
        // but keep distinct dots (e.g. the i in igh) as their own touch.
        if (lit.size >= lights.length * 0.88 && lights.every(p => !p.dot || lit.has(p))) {
            for (const p of lights) lit.add(p);
        }
    }

    return { near, mark, lit, get complete() { return lit.size === lights.length; } };
}
