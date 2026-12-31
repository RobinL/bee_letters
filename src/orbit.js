const turn = Math.PI * 2;

// The newest picture paints the flower. Earlier pictures share one slow
// orbit. Preserve their circular order and distribute the extra space
// between neighbours, even if several arrived at exactly the same angle.
export function spreadOrbit(ring, delta) {
    if (!ring.length) return;
    const gap = turn / ring.length;
    for (const p of ring) p.angle = ((p.angle % turn) + turn) % turn;
    ring.sort((a, b) => a.angle - b.angle);
    // Choose the rotation that minimises the sum of squared corrections.
    const start = ring.reduce((sum, p, i) => sum + p.angle - i * gap, 0) / ring.length;
    const ease = 1 - Math.exp(-delta / 240);
    for (const [i, p] of ring.entries()) {
        p.angle += (start + i * gap - p.angle) * ease + turn * delta / 22000;
        p.settled += (1 - p.settled) * ease;
    }
}
