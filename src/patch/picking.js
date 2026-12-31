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

// The magnifier can take a child to the next ripe fruit, including
// the last one hiding behind a stem. Use its position in the breeze.
export function harvestFocus(plants) {
    let nearest, distance = Infinity;
    for (const plant of plants) {
        for (const { item } of plant.points) {
            if (plant.picked?.has(item)) continue;
            const fruit = liftPoint(plant, item);
            const d = Math.hypot(fruit.x - 672, fruit.y - 408);
            if (d < distance) {
                distance = d;
                nearest = fruit;
            }
        }
    }
    return nearest ?? { x: 672, y: 408 };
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
        // On a phone most of a vegetable's patch of soil is tappable,
        // even when the root itself is only a few pixels wide.
        const reach = Math.max(38, plot.row ? plot.row.pitch * 0.48 : plot.width * 0.43);
        for (const { item, width } of points) {
            if (!review && picked?.has(item)) continue;
            const dx = u - item.x, dy = v - item.y;
            const a = Math.cos(item.angle), b = Math.sin(item.angle);
            const hit = Math.hypot((dx * a + dy * b) / (width / 2 + 7),
                (dy * a - dx * b) / (item.height / 2 + 7));
            const distance = Math.hypot(dx, dy);
            if (hit > 1 && Math.min(stem, distance) > reach) continue;
            const score = hit <= 1 ? hit : 2 + Math.min(distance, stem + distance * 0.18);
            if (score < best) {
                best = score;
                target = { plant, fruit: item };
            }
        }
    }
    return target;
}

// Test the entire finger path, not just the few points the touchscreen
// delivers. Transform a segment into the ellipse of each tilted fruit,
// then find the closest point to its centre in that space.
export function sweptFruit(plant, from, to, radius) {
    const hits = [];
    for (const { item, width } of plant.points) {
        if (plant.picked?.has(item)) continue;
        const { angle, x, y } = liftPoint(plant, item);
        const a = Math.cos(angle), b = Math.sin(angle);
        const w = width / 2 + radius, h = item.height / 2 + radius;
        const u = ((from.x - x) * a + (from.y - y) * b) / w;
        const v = ((from.y - y) * a - (from.x - x) * b) / h;
        const dx = ((to.x - from.x) * a + (to.y - from.y) * b) / w;
        const dy = ((to.y - from.y) * a - (to.x - from.x) * b) / h;
        const length2 = dx * dx + dy * dy;
        const t = length2 ? Math.min(1, Math.max(0, -(u * dx + v * dy) / length2)) : 0;
        if ((u + t * dx) ** 2 + (v + t * dy) ** 2 <= 1) hits.push(item);
    }
    return hits;
}
