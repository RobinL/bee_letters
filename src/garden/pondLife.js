// The painted waterline is an ellipse. Leave a little room for reeds and
// cap the ripple's diameter by the space left to the bank in either axis.
export function rippleWidth(x, y) {
    const depth = 1 - (x / 282) ** 2 - ((y - 34) / 64) ** 2;
    return depth > 0.2 ? Math.min(125, 282 * depth) : 0;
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

// A single little swimmer investigates the splash. Both pieces stay
// submerged behind the birds and the lily pads.
export function pondFish(scene, garden, image) {
    const tail = image('tail').setPosition(-13, 1);
    const body = image('fish');
    const fish = scene.add.container(0, 0, [tail, body]).setVisible(false);
    garden.add(fish);
    const point = {};
    let start = -Infinity, x, y;
    return {
        visit(time, px, py) {
            if (time - start < 1.78) return;
            start = time;
            x = px;
            y = py;
            fish.setVisible(true).setAlpha(0);
        },
        update(time) {
            if (!fish.visible) return;
            const t = (time - start) / 1.76;
            if (t >= 1) {
                fish.setVisible(false);
                return;
            }
            swim(x, y, t, point);
            const side = x < 0 ? -1 : 1;
            fish.setPosition(point.x, point.y).setScale(side * point.size, point.size)
                .setAlpha(point.alpha).setRotation(point.angle);
            tail.rotation = 0.55 * Math.sin(t * 36);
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

export function pondFrog(scene, garden, image, side, reducedMotion) {
    const rock = { x: 256 * side, y: -23 };
    const pad = { x: 230 * side, y: 65 };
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
