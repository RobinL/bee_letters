// An answer sends a seed into the bed. Once everything is planted the
// watering can visits the crops instead. Neither animation holds up play.
export function sow(scene, flower, x, y, species) {
    const seed = scene.add.graphics().setDepth(3);
    const trail = scene.add.graphics().setDepth(2);
    const bean = species === 'bean';
    const pea = species === 'pea';
    const rx = pea ? 8 : 12;
    seed.fillStyle(0x71512e).fillEllipse(0, 0, rx * 2 + 2, 17);
    seed.fillStyle(pea ? 0x9eb248 : bean ? 0xb06076 : 0xf5d78b).fillEllipse(0, 0, rx * 2, 15);
    seed.fillStyle(0xfff9c6).fillEllipse(-3, -3, 7, 3);
    seed.fillStyle(0x996432, 0.7).fillEllipse(4, 3, 6, 2);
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
            seed.setPosition(atX(u), atY(u)).setRotation(9 * u)
                .setScale(Math.sin(Math.PI * t) ** 0.44);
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
                if (p < 0 || p > 1) continue;
                const xx = x + 30 * Math.sin(i * 4) * p;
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
