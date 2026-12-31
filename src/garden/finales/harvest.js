// A ripe pear travels farther than the apple over the basket. Accelerate
// downwards, bounce once against the lining and disappear below the rim.
export function basketPath(site, basket, age) {
    const dx = basket.x - site.x;
    const duration = 0.66 + Math.abs(dx) / 1500;
    const u = Math.min(1, age / duration);
    const bounce = Math.min(1, Math.max(0, (age - duration) / 0.3));
    const lift = Math.min(155, 44 + Math.abs(dx) * 0.26);
    return {
        x: site.x + dx * u + Math.sin(bounce * Math.PI * 0.5) * (dx > 0 ? 9 : -9),
        y: site.y + (basket.y - site.y) * u - 4 * u * (1 - u) * lift - 64 * bounce * (1 - bounce),
        angle: site.turn + Math.sign(dx) * (u * 2.4 + bounce * 0.31),
        alpha: 1 - Math.max(0, Math.min(1, (age - duration - 0.24) / 0.2))
    };
}

export function orchardPicking(garden, group, harvest) {
    const { scene } = garden;
    const store = (name, image) => {
        const key = 'garden-pick-' + name;
        garden.textures.push(key);
        scene.textures.addImage(key, image);
    };
    for (const [name, [, ripe]] of Object.entries(harvest.fruit)) store(name, ripe);
    store('rim', harvest.rim);

    // Only the positions, three tiny painted fruit and one rim live on
    // after growth. The large procedural drawings can be collected.
    const { x, y, sites } = harvest;
    const basket = { x, y };
    const falling = [];
    let ripe = false;
    function hang(f) {
        f.image.setPosition(f.x, f.y).setRotation(f.turn).setAlpha(1).setScale(f.size * 0.5);
    }
    function update(delta, progress) {
        if (progress < 1) return;
        if (!ripe) {
            ripe = true;
            for (const site of sites) {
                site.image = scene.add.image(site.x, site.y, 'garden-pick-' + site.kind)
                    .setOrigin(0.5, 19 / 44).setFlipX(site.flip < 0);
                group.add(site.image);
                hang(site);
            }
            // Let the fruit pass behind the front weave of the basket.
            group.add(scene.add.image(x, y + 41, 'garden-pick-rim').setOrigin(0.5, 83 / 94).setScale(0.5));
        }
        for (let i = falling.length - 1; i >= 0; i--) {
            const f = falling[i];
            f.age += Math.min(delta, 100) / 1000;
            if (f.age < 1.6) {
                const p = basketPath(f, basket, f.age);
                f.image.setPosition(p.x, p.y).setRotation(p.angle).setAlpha(p.alpha);
            } else if (f.age < 3.8) {
                const t = (f.age - 1.6) / 2.2;
                const swell = t * t * (3 - 2 * t);
                hang(f);
                f.image.setScale(swell * f.size * 0.5).setAlpha(Math.min(1, t * 5));
            } else {
                hang(f);
                f.age = undefined;
                falling.splice(i, 1);
            }
        }
    }
    function tap(px, py) {
        if (!ripe || falling.length >= 6) return false;
        let chosen, distance = 94;
        for (const f of sites) {
            if (f.age !== undefined) continue;
            const d = Math.hypot(px - group.x - f.x, py - group.y - f.y);
            if (d < distance) {
                chosen = f;
                distance = d;
            }
        }
        if (!chosen) return false;
        chosen.age = 0;
        falling.push(chosen);
        return true;
    }
    return { update, tap };
}
