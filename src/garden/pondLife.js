// Leave a little room for reeds. Try progressively smaller rings until
// even the widest part clears the bends of both banks.
export function rippleWidth(x, y, { bank, radius }) {
    for (const width of [125, 100, 79, 58, 39]) {
        if (Math.abs(x) + width / 2 > radius - 7) continue;
        const margin = width * 0.11 + 3;
        let clear = true;
        for (let i = -2; i <= 2; i++) {
            const px = x + i * width / 4;
            if (y < bank(px, false) + margin || y > bank(px, true) - margin) {
                clear = false;
                break;
            }
        }
        if (clear) return width;
    }
    return 0;
}

const clamp = (a, x, b) => Math.max(a, Math.min(x, b));

// Let the fish come from the deep centre and glide back under the reeds.
// Near a bank stop short, leaving room for the tail to beat freely.
export function swim(x, y, t, out) {
    const side = x < 0 ? -1 : 1;
    const arc = Math.sin(Math.PI * t);
    out.x = clamp(-170, x, 170) + side * (144 * t - 93);
    out.y = clamp(1, y, 54) + (1 - arc) * 13 + Math.sin(12 * t) * 1.6;
    out.angle = side * (0.15 * Math.sin(12 * t) - 0.28 * Math.cos(Math.PI * t));
    out.size = 0.68 + 0.42 * arc;
    out.alpha = 0.93 * arc;
    return out;
}

// Sometimes two smaller fry trail the first fish. Keep their paths in the
// same deep oval, slightly apart where they rise to investigate the splash.
export function pondFish(scene, garden, image, shoal) {
    const duration = 1.76;
    const swimmers = (shoal ? [1, 0.69, 0.56] : [1]).map((size, i) => {
        const tail = image('tail').setPosition(-13, 1);
        const fish = scene.add.container(0, 0, [tail, image('fish')]).setVisible(false);
        garden.add(fish);
        return { fish, tail, size, delay: i * 0.21, offset: [0, -16, 15][i] };
    });
    const lastDive = duration + swimmers.at(-1).delay;
    const point = {};
    let start = -Infinity, x, y;
    return {
        visit(time, px, py) {
            if (time - start < lastDive) return;
            start = time;
            x = px;
            y = py;
        },
        update(time) {
            if (start === -Infinity) return;
            const elapsed = time - start;
            for (const { fish, tail, size, delay, offset } of swimmers) {
                if (elapsed < delay || elapsed >= duration + delay) {
                    fish.setVisible(false);
                    continue;
                }
                const t = (elapsed - delay) / duration;
                swim(x, y + offset, t, point);
                const scale = point.size * size;
                fish.setVisible(true).setPosition(point.x, point.y)
                    .setScale(x < 0 ? -scale : scale, scale)
                    .setAlpha(point.alpha).setRotation(point.angle);
                tail.rotation = 0.55 * Math.sin(t * 36);
            }
            if (elapsed >= lastDive) start = -Infinity;
        }
    };
}

// Use two reusable splash positions, one for a child's touch and one
// for the frog. The drops travel in a short arc above the spreading ring.
export function ripples(garden, image) {
    const ring = image('ring').setVisible(false);
    const drops = image('splash').setVisible(false);
    garden.add([ring, drops]);
    let start, x, y, width;
    return {
        begin(time, px, py, size) {
            x = px;
            y = py;
            start = time;
            width = size;
            ring.setPosition(x, y).setVisible(true).setAlpha(0);
            drops.setVisible(true).setAlpha(0);
        },
        update(time) {
            if (!ring.visible) return;
            const age = time - start;
            if (age >= 1) {
                ring.setVisible(false);
            } else {
                const radius = 0.2 + 0.8 * Math.sqrt(age);
                ring.setScale(width * radius / 192).setAlpha(1 - age * age);
            }
            if (!drops.visible) return;
            if (age >= 0.45) {
                drops.setVisible(false);
            } else {
                const t = age / 0.45;
                drops.setPosition(x, y - 4 - 41 * t * (1 - t))
                    .setScale(0.21 + t * 0.55, 0.58 - t * 0.33)
                    .setAlpha(1 - t * t);
            }
        }
    };
}

export function pondFrog(scene, garden, image, { side, rock, pad }, reducedMotion) {
    const splash = reducedMotion ? null : ripples(garden, image);
    const frog = scene.add.image(rock.x, rock.y, 'garden-frog').setOrigin(0.5, 1).setDisplaySize(45, 39);
    frog.setFlipX(side > 0);
    garden.add(frog);
    if (reducedMotion) return;

    let atRock = true, jumpAt = 5.85, leaping = false;
    return {
        tap(time, x, y) {
            const near = p => (x - p.x) ** 2 + (y - p.y + 17) ** 2 <= 48 ** 2;
            // An automatic hop can begin between touch down and release.
            // Keep the takeoff spot active until landing, without a second hop.
            if (leaping) return near(frog) || near(atRock ? rock : pad);
            if (!near(frog)) return false;
            jumpAt = time;
            return true;
        },
        update(time) {
            if (time >= jumpAt) {
                const from = atRock ? rock : pad;
                const to = atRock ? pad : rock;
                const direction = Math.sign(to.x - from.x);
                if (!leaping) {
                    frog.setFlipX(direction < 0);
                    leaping = true;
                    if (!atRock) splash.begin(time, pad.x, pad.y, 83);
                }
                const t = Math.min(1, (time - jumpAt) / 0.66);
                frog.x = from.x + (to.x - from.x) * t;
                frog.y = from.y + (to.y - from.y) * t - 240 * t * (1 - t);
                frog.rotation = direction * Math.sin(t * 2 * Math.PI) * -0.34;
                if (t === 1) {
                    frog.rotation = 0;
                    leaping = false;
                    atRock = !atRock;
                    if (!atRock) splash.begin(time, pad.x, pad.y, 90);
                    jumpAt = time + (atRock ? 6.6 : 5.1);
                }
            }
            splash.update(time);
        }
    };
}
