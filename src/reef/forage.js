// A few fish break away to intercept plankton. Prefer a nearby school of
// plankton feeders, but let other small fish take an easy meal. Two loose
// queues form on opposite sides so they have room to turn and peel away.
const plankton = new Set(['anthias', 'chromis', 'fusilier', 'cardinal', 'bannerfish']);

export function feed(fish, cloud, still, guest) {
    for (const f of fish) {
        if (f.food?.home) Object.assign(f, f.food.home);
        f.food = null;
    }
    if (!cloud) return;
    const candidates = fish.filter(f => f.arrival > 0).map(f => ({
        f, score: Math.hypot(cloud.x - f.x, cloud.y - f.y)
            + (plankton.has(f.species) ? 0 : 185) + 236 * f.alarm
    }));
    candidates.sort((a, b) => a.score - b.score);
    const left = candidates[0]?.f.x < cloud.x;
    // Offset the second pair away from the nearest edge of the channel.
    const row = cloud.y < 310 ? 1 : -1;
    for (const [i, { f }] of candidates.slice(0, 4).entries()) {
        const face = (i % 2 === 0) === left ? 1 : -1;
        const lane = i < 2 ? -row * 0.38 : row;
        f.food = { cloud, face, lane, age: -i * 0.16, cooldown: 0 };
        if (still) {
            // Leave a still fish at home if the guest or another animal
            // already occupies its new place. A new tap restores the group.
            const x = cloud.x - face * (f.width * 0.45 + 16);
            const y = cloud.y + lane * 33;
            const occupied = fish.some(p => p !== f && Math.hypot(x - p.x, 1.6 * (y - p.y)) < (p.width + f.width) / 2);
            const blocked = guest && Math.hypot((x - guest.x) / (guest.width / 2 + 17),
                (y - guest.y) / (guest.height / 2 + 17)) < 1;
            if (occupied || blocked) continue;
            f.food.home = { x: f.x, y: f.y, turn: f.turn, pitch: f.pitch };
            Object.assign(f, { x, y, turn: face, pitch: -face * 0.26 * lane });
        }
    }
}

// Each visitor has its own feeding beat. A bite only counts when the
// mouth reaches food, even if the guest makes the fish take a detour.
export function forage(f, dt) {
    const food = f.food;
    const { face, lane, cloud } = food;
    const strength = Math.min(1, cloud.life * 4);
    if (strength <= 0) {
        f.food = null;
        return;
    }
    food.age += dt;
    food.cooldown -= dt;
    food.weight = Math.min(1, Math.max(0, food.age * 3)) * strength * (1 - f.alarm);
    const pulse = Math.max(0, Math.cos(food.age * 4.1)) ** 2;
    const dx = cloud.x - f.x - face * (f.width * 0.43 + 21 - 18 * pulse);
    const dy = cloud.y - f.y + lane * (33 - 13 * pulse);
    const distance = Math.hypot(dx, dy);
    const speed = Math.min(3.6, 201 / (distance || 1));
    food.ax = (dx * speed - f.vx) * 6;
    food.ay = (dy * speed - f.vy) * 6;
    food.turn = distance < 48 ? face : 0;
    if (food.cooldown > 0 || food.weight < 0.6 || f.turn * face < 0.7) return;
    const nose = f.width * 0.45 * f.turn;
    const x = f.x + Math.cos(f.pitch) * nose;
    const y = f.y + Math.sin(f.pitch) * nose;
    if (Math.hypot(x - cloud.x, y - cloud.y) < 27) {
        cloud.bite?.(x, y);
        food.cooldown = 1.26;
    }
}
