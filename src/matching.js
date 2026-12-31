// The child's finger can be well below the picture when they picked up
// the log. Accept a drop on the flower with either the finger or picture.
// The answer is never used in deciding which flower they meant.
export function dropTarget(flowers, radius, sprite, pointer) {
    let closest, distance = radius;
    for (const flower of flowers) {
        const finger = Math.hypot(pointer.x - flower.x, pointer.y - flower.y);
        // The raised picture can be nearer the next shell up the column.
        // A finger actually inside a shell always wins over that overlap.
        if (finger < radius && finger <= flower.radius) return flower;
        const centre = Math.hypot(sprite.x - flower.x, sprite.y - flower.y);
        const d = Math.min(finger, centre);
        if (d < distance) {
            closest = flower;
            distance = d;
        }
    }
    return closest;
}

// After two misses the bee shows a route without completing the match.
export function beeGuide(scene) {
    const still = scene.garden.reducedMotion;
    const bee = scene.add.image(0, 0, 'bee_1').setDisplaySize(54, 54).setDepth(153).setVisible(false);
    const trail = scene.add.graphics().setDepth(149);
    let guide;
    let time = 0;

    function clear() {
        guide = null;
        bee.setVisible(false);
        trail.clear();
    }

    function missed(item) {
        item.misses = (item.misses ?? 0) + 1;
        if (item.misses < 2) return;
        const target = scene.flowers.find(f => item.targets.includes(f.letter));
        if (target) guide = { item, target, start: time + 0.4 };
    }

    function update(_, delta) {
        if (!guide) return;
        time += delta / 1000;
        const bob = still ? 0 : Math.sin(time * 5) * 3;
        const age = time - guide.start;
        if (age < 0) return;
        const { item, target } = guide;
        if (age > 2.3 || !scene.items.includes(item)) {
            return clear();
        }
        // After repeated misses show one quiet route. Leave the last step to
        // the player and stop at the edge of the petals, clear of the letter.
        const from = item.sprite;
        const t = still ? 1 : (1 - Math.cos(Math.PI * Math.min(1, age / 1.22))) / 2;
        const point = u => ({
            x: from.x - 55 + (target.x + (scene.layout.portrait ? 0 : 89) - from.x + 55) * u,
            y: from.y - 61 + (target.y + (scene.layout.portrait ? -target.radius : 23) - from.y + 61) * u - 66 * Math.sin(Math.PI * u)
        });
        trail.clear();
        for (let i = 0.06; i < t; i += 0.035) {
            const { x, y } = point(i);
            trail.fillStyle(0x935322, 0.75).fillCircle(x, y, 4.1);
            trail.fillStyle(0xffec99).fillCircle(x, y, 2.6);
        }
        const { x, y } = point(t);
        bee.setVisible(true).setPosition(x, y + bob);
    }

    scene.events.on('update', update);
    scene.events.once('shutdown', () => scene.events.off('update', update));
    return { clear, missed };
}
