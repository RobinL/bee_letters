// Cache the footprint of every ripe fruit. The artist's anchor is in
// plant space, so undo the breeze and then the tilt of the individual
// fruit for a tap, and apply those same transforms for its flight.
export function pickingPoints(crop, art) {
    if (!crop.harvest) return [];
    const fruit = crop.picks ?? [crop.harvest];
    return fruit.map(item => {
        const { width, height } = art(item.key);
        return { item, width: item.height * width / height };
    });
}

export function liftPoint({ plot, image }, fruit) {
    const { x, y, angle, key, height, leaf, flipX } = fruit;
    const c = Math.cos(image.rotation), s = Math.sin(image.rotation);
    return { key, height, leaf, flipX, angle: angle + image.rotation,
        x: plot.x + x * c - y * s, y: plot.y + x * s + y * c };
}

export function pickingTarget(plants, x, y, review = false) {
    let target, best = Infinity;
    for (const plant of plants) {
        const { plot, image, points, picked } = plant;
        if (!points.length || (!review && picked?.size === points.length)) continue;
        const c = Math.cos(image.rotation), s = Math.sin(image.rotation);
        const u = (x - plot.x) * c + (y - plot.y) * s;
        const v = (y - plot.y) * c - (x - plot.x) * s;
        // Accept leaves above a root, and a tap on the rest of the stem
        // when a small hand misses. A hit on a fruit always takes priority.
        const stem = Math.hypot(u, Math.max(0, v, -plot.height - v));
        for (const { item, width } of points) {
            if (!review && picked?.has(item)) continue;
            const dx = u - item.x, dy = v - item.y;
            const a = Math.cos(item.angle), b = Math.sin(item.angle);
            const hit = Math.hypot((dx * a + dy * b) / (width / 2 + 7),
                (dy * a - dx * b) / (item.height / 2 + 7));
            const distance = Math.hypot(dx, dy);
            if (hit > 1 && Math.min(stem, distance) > Math.max(38, plot.width * 0.43)) continue;
            const score = hit <= 1 ? hit : 2 + Math.min(distance, stem + distance * 0.18);
            if (score < best) {
                best = score;
                target = { plant, fruit: item };
            }
        }
    }
    return target;
}
