// A ripe pear travels farther than the apple over the basket. Accelerate
// downwards, bounce once against the lining and disappear below the rim.
export function basketPath(site, basket, age) {
    const dx = basket.x - site.x;
    const duration = 0.66 + Math.abs(dx) / 1500;
    const u = Math.min(1, age / duration);
    const bounce = Math.min(1, Math.max(0, (age - duration) / 0.3));
    const lift = Math.min(155, 44 + Math.abs(dx) * 0.26);
    return {
        x: site.x + dx * u + Math.sin(bounce * Math.PI) * (dx > 0 ? 7 : -7),
        y: site.y + (basket.y - site.y) * u - 4 * u * (1 - u) * lift - 64 * bounce * (1 - bounce),
        angle: site.turn + Math.sign(dx) * (u * 2.4 + bounce * 0.31),
        alpha: 1 - Math.max(0, Math.min(1, (age - duration - 0.3) / 0.1))
    };
}

// One windfall is already nestled in the middle. Build a small pyramid
// around it. Reserve a separate landing for every fruit in flight, even
// when a child touches several trees in quick succession.
export function basketSlots(x, y) {
    const slots = [[-23, 2], [23, 1], [-12, -13], [11, -13], [-38, -7], [37, -8]]
        .map(([dx, dy]) => ({ x: x + dx, y: y + dy, turn: dx / 58, busy: false }));
    let next = 0;
    return () => {
        for (let i = 0; i < slots.length; i++) {
            const slot = slots[next];
            next = (next + 1) % slots.length;
            if (!slot.busy) {
                slot.busy = true;
                return slot;
            }
        }
    };
}

export function orchardPicking(garden, group, harvest) {
    const { scene } = garden;
    const store = (name, image) => {
        const key = 'garden-pick-' + name;
        garden.textures.push(key);
        scene.textures.addImage(key, image);
    };
    for (const [name, [green, ripe]] of Object.entries(harvest.fruit)) {
        store('unripe-' + name, green);
        store(name, ripe);
    }
    store('flower', harvest.flower);
    store('rim', harvest.rim);

    // Only the small movable parts live on after the last painting.
    const { x, y, sites } = harvest;
    const reserve = basketSlots(x, y);
    const pile = scene.add.container(0, 0);
    group.add(pile);
    const falling = [];
    let ripe = false;
    function hang(f) {
        f.image.setPosition(f.x, f.y).setRotation(f.turn).setAlpha(1).setScale(f.size * 0.5);
    }
    function settle(f) {
        const slot = f.slot;
        const key = 'garden-pick-' + f.kind;
        if (!slot.image) {
            slot.image = scene.add.image(slot.x, slot.y, key).setOrigin(0.5, 19 / 44);
            pile.add(slot.image);
        }
        slot.image.setTexture(key).setScale(0.51).setRotation(slot.turn).setFlipX(f.flip < 0);
        slot.busy = false;
        f.slot = null;
        // A fresh blossom takes the fruit's place on the same spur.
        f.image.setTexture('garden-pick-flower').setPosition(f.x, f.y).setScale(0);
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
            if (f.slot) {
                const p = basketPath(f, f.slot, f.age);
                const turn = Math.min(1, Math.max(0, (f.age - 0.46) / 0.52));
                f.image.setPosition(p.x, p.y).setRotation(p.angle + turn * (f.slot.turn - p.angle))
                    .setScale(0.5 * f.size * (1 - turn) + 0.51 * turn);
                if (p.alpha < 1) settle(f);
            } else if (f.age < 2.4) {
                const t = Math.max(0, (f.age - 1.58) / 0.82);
                f.image.setScale(Math.sin(t * Math.PI) * 0.47).setRotation(f.turn + 0.5 * t);
            } else if (f.age < 3.8) {
                const t = (f.age - 2.4) / 1.4;
                const key = 'garden-pick-' + (t < 0.7 ? 'unripe-' : '') + f.kind;
                if (f.image.texture.key !== key) f.image.setTexture(key);
                f.image.setScale(t * (2 - t) * f.size * 0.5).setRotation(f.turn);
            } else {
                f.image.setTexture('garden-pick-' + f.kind);
                hang(f);
                f.age = undefined;
                falling.splice(i, 1);
            }
        }
    }
    function tap(px, py) {
        if (!ripe) return false;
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
        chosen.slot = reserve();
        if (!chosen.slot) return false;
        chosen.age = 0;
        falling.push(chosen);
        return true;
    }
    return { update, tap };
}
