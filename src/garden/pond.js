import Phaser from 'phaser';
import { GARDEN_HEIGHT } from './planting.js';
import { paintPond } from './pondArt.js';
import { pondFish, pondFrog, ripples, rippleWidth } from './pondLife.js';

// Little reed beds run along the banks. Keep one sunny rock free for a frog.
function plantBanks(scene, garden, random, accent, frogSide) {
    const reeds = [];
    for (const side of [-1, 1]) {
        const count = 6 + Math.floor(random() * 6);
        const sweep = random() * 0.6;
        for (let i = 0; i < count; i++) {
            const angle = -1.15 + sweep + (i + random()) / count * 1.5;
            const x = side * (316 + random() * 30) * Math.cos(angle);
            const y = 34 + Math.sin(angle) * 93 + random() * 11;
            if (side === frogSide && Math.abs(y + 14) < 37) continue;
            const plant = ['fern', 'grass', 'iris', accent, accent][Math.floor(random() * 5)];
            const image = scene.add.image(x, y, 'garden-' + plant).setOrigin(0.5, 1);
            const size = (29 + 60 * random()) * (angle > 0.2 ? 0.66 : 1);
            const scale = size / image.height;
            image.setFlipX(random() < 0.5).setScale(scale);
            if (angle < 0.2) garden.addAt(image, 0);
            else garden.add(image);
            reeds.push({ image, scale, at: 1.35 + i * 0.135 });
        }
    }
    return reeds;
}

function shimmer(garden, image, pool, breeze) {
    const sites = [[-135, 9], [-83, 59], [-19, -19], [36, 78], [79, 24], [137, -3]];
    const lights = sites.map(([x, y], i) => {
        const light = image('glint');
        garden.add(light);
        return { light, x, y, phase: i * 2.4, speed: 0.93 + i * 0.086 };
    });
    return time => {
        const wind = breeze.wind(pool.x, pool.y);
        for (const { light, x, y, phase, speed } of lights) {
            const angle = time * speed + phase;
            const glint = Math.max(0, Math.sin(angle)) ** 2;
            light.setAlpha(glint * (0.42 + 0.34 * Math.abs(wind)));
            if (glint) {
                light.setPosition(x + wind * 7, y - Math.cos(angle) * 1.9)
                    .setScale(0.21 + glint * 0.29, 0.5);
            }
        }
    };
}

function ducks(scene, flock, route, image) {
    // A shared path measured by distance keeps the ducklings in line through turns.
    const point = new Phaser.Math.Vector2();
    const family = [[0, 82], [74, 39], [122, 42], [170, 36]].map(([gap, width], i) => {
        const duck = scene.add.image(0, 0, i ? 'garden-duckling' : 'garden-duck').setOrigin(0.5, 0.92);
        duck.setScale(width / duck.width);
        const wake = image('wake');
        const group = scene.add.container(0, 0, [wake, duck]);
        flock.add(group);
        return { group, duck, wake, width, lag: gap / route.getLength(), bobAt: -Infinity };
    });
    return {
        tap(time, x, y) {
            let closest = -1, distance = 1;
            for (let i = 0; i < family.length; i++) {
                const { group, width } = family[i];
                const d = ((x - group.x) / (width * 0.5 + 8)) ** 2 + ((y - group.y + width * 0.26) / (width * 0.3 + 10)) ** 2;
                if (d < distance) {
                    closest = i;
                    distance = d;
                }
            }
            if (closest === -1) return;
            // A bob travels down the line. Give the birds time to settle
            // even when several fingers are pattering on the pond.
            for (let i = 0; i < family.length; i++) {
                if (time - family[i].bobAt > 0.76) family[i].bobAt = time + Math.abs(closest - i) * 0.17;
            }
            return family[closest].group;
        },
        paddle(time) {
            const lap = time / 19.5;
            for (let i = 0; i < family.length; i++) {
                const { group, duck, wake, width, lag, bobAt } = family[i];
                const position = (1.43 + lap - lag) % 1;
                const { x, y } = route.getPointAt(position, point);
                const wave = Math.sin((lap * 13 + i * 0.35) * 2 * Math.PI);
                const u = (time - bobAt) / 0.76;
                const bob = u > 0 && u < 1 ? Math.sin(u * 2 * Math.PI) * Math.sin(u * Math.PI) : 0;
                group.setPosition(x, y).setScale(0.94 + y * 0.001);
                duck.setFlipX(position < 0.5);
                duck.y = 1.5 * wave + 6 * bob;
                duck.rotation = bob * (duck.flipX ? -0.27 : 0.27);
                wake.setFlipX(duck.flipX).setScale((1.24 + 0.08 * wave + 0.16 * Math.abs(bob)) * width / 192)
                    .setAlpha(0.79 - wave * 0.13);
            }
            // Change the draw order only as two swimmers pass one another.
            for (let i = 1; i < flock.length; i++) {
                if (flock.list[i].y < flock.list[i - 1].y) {
                    flock.sort('y');
                    break;
                }
            }
        }
    };
}

const rise = t => 0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, t)));

export function revealPond(scene, offsetX, reducedMotion, random, accent, pool, breeze) {
    const { x, y, size: scale } = pool;
    const side = -pool.side;
    const pond = scene.add.image(0, 0, 'garden-pond').setDisplaySize(644, 270).setFlipX(side > 0);
    const flock = scene.add.container();
    const group = scene.add.container(offsetX + x, y, [pond])
        .setDepth(-5 + y / GARDEN_HEIGHT).setScale(scale);
    const route = new Phaser.Curves.Ellipse(2, 21, 95 + random() * 24, 30 + random() * 8);
    const reeds = plantBanks(scene, group, random, accent, side);
    group.add(flock);
    const { image, lilies } = paintPond(scene, group, flock, random, reducedMotion);
    const birds = ducks(scene, flock, route, image);
    const frog = pondFrog(scene, group, image, side, reducedMotion);
    if (reducedMotion) {
        birds.paddle(0);
        return { group, update() {}, tap: () => false };
    }

    // Between the pond and the birds, even when another bank grows in front.
    const water = scene.add.container();
    group.addAt(water, group.getIndex(pond) + 1);
    const fish = pondFish(scene, water, image);
    const light = breeze && shimmer(water, image, pool, breeze);
    const splash = ripples(water, image);
    let time = 0;
    let growing = true;
    function update(delta) {
        time += Math.min(100, delta) / 1000;
        if (growing) {
            const fade = rise((time - 0.52) / 2.55);
            group.setAlpha(fade).setScale((0.82 + 0.18 * fade) * scale);
            if (!fade) return;
            for (const reed of reeds) reed.image.setScale(reed.scale * rise((time - reed.at) / 1.61));
            if (time >= 4.32) growing = false;
        }
        lilies(time);
        light?.(time);
        birds.paddle(time);
        frog.update(time);
        fish.update(time);
        splash.update(time);
    }

    // No input listeners or timers outlive the pond. Use the rendered
    // transform so taps follow the parallax and the scale of each bank.
    function tap(worldX, worldY) {
        if (group.alpha < 0.65) return false;
        const px = (worldX - group.x) / group.scaleX;
        const py = (worldY - group.y) / group.scaleY;
        if (frog.tap(time, px, py)) return true;
        const bird = birds.tap(time, px, py);
        if (bird) {
            splash.begin(time, bird.x, bird.y, 96);
        } else {
            const width = rippleWidth(px, py);
            if (!width) return false;
            splash.begin(time, px, py, width);
            fish.visit(time, px, py);
        }
        return true;
    }

    update(0);
    return { group, update, tap };
}
