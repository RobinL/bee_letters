// Small seeds use exaggerated scale so a child can follow them in
// flight. Peas and beans retain the hilum, alliums trail a black seed
// coat, and sweetcorn starts with a single golden kernel.
function seedDrawing(scene, species) {
    const seed = scene.add.graphics();
    const small = ['radish', 'turnip', 'cabbage', 'purple', 'broccoli', 'cauliflower'].includes(species);
    const dark = species === 'leek' || species === 'onion' || species === 'watermelon';
    const long = ['pumpkin', 'courgette', 'cucumber', 'lettuce', 'watermelon', 'carrot'].includes(species);
    const pea = species === 'pea', bean = species === 'bean', corn = species === 'sweetcorn';
    const w = long ? 30 : bean ? 28 : small ? 15 : 20;
    const h = long ? 12 : small ? 14 : 18;
    const tint = dark ? 0x42312a : small ? 0xa56437 : pea ? 0x9eb248 : bean ? 0xb75973
        : corn ? 0xf0a62f : 0xf5d78b;
    seed.fillStyle(0x664427).fillEllipse(0, 0, w + 2, h + 2);
    seed.fillStyle(tint).fillEllipse(0, 0, w, h);
    seed.fillStyle(0xfff9c6, dark ? 0.35 : 0.8).fillEllipse(-0.12 * w, -3, w * 0.42, 3);
    if (bean || pea) {
        seed.fillStyle(0x864327).fillEllipse(1, 5, w * 0.55, 4);
        seed.fillStyle(0xfbe6b1).fillEllipse(1, 5, w * 0.48, 2);
    } else if (long) {
        seed.fillStyle(0x986b39, 0.65).fillEllipse(1, 3, w * 0.74, 1.6);
    } else if (corn) {
        seed.fillStyle(0xffdf94).fillTriangle(-5, 9, 0, 2, 5, 9);
    }
    return seed;
}

function plantingMaterial(scene, { species, cultivar }) {
    if (species === 'garlic') {
        const clove = scene.add.image(0, 0, 'patch-clove');
        return { sprite: clove, size: 35 / clove.height, turns: 3 };
    }
    if (species === 'potato') {
        const tuber = scene.add.image(0, 0, 'patch-' + cultivar);
        return { sprite: tuber, size: 40 / tuber.width, turns: 4 };
    }
    if (species === 'strawberry') {
        const plant = scene.add.image(0, 0, 'patch-plug');
        return { sprite: plant, size: 60 / plant.height, turns: 0 };
    }
    if (species === 'raspberry' || species === 'blueberry' || species === 'redcurrant') {
        const plug = scene.add.image(0, 0, 'patch-plug');
        plug.setCrop(0, plug.height * 0.57, plug.width, plug.height * 0.43);
        const plant = scene.add.container(0, 0, [plug]);
        for (const sign of [-1, 1]) {
            const leaf = scene.add.image(0, plug.height * 0.12, 'patch-' + species + '-leaf');
            leaf.setOrigin(0.5, 1).setScale(0.58).setRotation(sign * 0.63);
            plant.add(leaf);
        }
        return { sprite: plant, size: 60 / plug.height, turns: 0 };
    }
    return { sprite: seedDrawing(scene, species), size: 1, turns: 9 };
}

export function sow(scene, flower, x, y, plot) {
    const { sprite: seed, size, turns } = plantingMaterial(scene, plot);
    seed.setDepth(3).setScale(0);
    const trail = scene.add.graphics().setDepth(2);
    const portrait = scene.layout?.portrait;
    const sx = flower.x + (portrait ? 0 : flower.radius * 0.75);
    const sy = flower.y - (portrait ? flower.radius * 0.75 : 0);
    const atX = t => sx + (x - sx) * t;
    const atY = t => sy + (y - sy) * t - Math.sin(t * Math.PI) * Math.min(sy * 0.7, 195);
    scene.tweens.addCounter({
        from: 0, to: 1, duration: 1040,
        onUpdate(tween) {
            const t = tween.getValue();
            const u = Math.min(1, t * 1.16);
            seed.setPosition(atX(u), atY(u)).setRotation(turns ? turns * u : -0.44 * Math.sin(6 * u))
                .setScale(size * Math.sin(Math.PI * t) ** 0.44);
            trail.clear();
            for (let i = 1; i <= 12; i++) {
                const p = t * 1.16 - i * 0.012;
                if (p <= 0 || p >= 1) continue;
                const fade = 1 - i / 13;
                const py = atY(p) + 5 * Math.sin(39 * p);
                trail.fillStyle(0xfab138, fade).fillCircle(atX(p), py, 6 * fade);
                trail.fillStyle(0xfff4b9, fade).fillCircle(atX(p), py, 4 * fade);
            }
        },
        onComplete() {
            seed.destroy();
            trail.destroy();
        }
    });
}

export function water(scene, x, y, fromRight) {
    const can = scene.add.image(x, y, 'patch-can').setDepth(-1.2).setOrigin(0.1, 0.24);
    const rain = scene.add.graphics().setDepth(-1.3);
    const sign = fromRight ? 1 : -1;
    const height = Math.min(y - 106, 145);
    scene.tweens.addCounter({
        from: 0, to: 1, duration: 2020,
        onUpdate(tween) {
            const t = tween.getValue();
            const f = Math.min(1, t * 6, 5 * (1 - t));
            const tilt = Math.sin(Math.PI * t);
            const size = f * (height > 110 ? 104 : 86) / can.width;
            can.setScale(sign * size, size).setPosition(x, y - height - 19 + 18 * tilt)
                .setRotation(-sign * (0.35 + 0.7 * tilt));
            rain.clear();
            for (let i = 0; i < 26; i++) {
                const p = (t - 0.18 - 0.51 * i / 26) * 3.7;
                if (p < 0 || p > 1.15) continue;
                const xx = x + 30 * Math.sin(i * 4) * p;
                if (p > 1) {
                    const u = (p - 1) / 0.15;
                    const yy = y - 45 * u * (1 - u);
                    rain.fillStyle(0xd8f3f9, 1 - u).fillCircle(xx + (i % 2 ? 1 : -1) * 9 * u, yy, 2.2);
                    continue;
                }
                const yy = y - height + height * p * p;
                rain.fillStyle(0x478593, 0.86).fillEllipse(xx, yy, 4, 7);
                rain.fillStyle(0xbbeff1, 0.94).fillEllipse(xx - 0.5, yy - 1, 3, 5);
            }
        },
        onComplete() {
            can.destroy();
            rain.destroy();
        }
    });
}
