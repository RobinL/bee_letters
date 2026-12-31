import Phaser from 'phaser';
import { GARDEN_HEIGHT } from './planting.js';
import { releasePainting } from './painting.js';
import { paintPond } from './pondArt.js';
import { pondHabitat } from './pondHabitat.js';
import { paintShore } from './pondShore.js';
import { pondFish, pondFrog, ripples, rippleWidth } from './pondLife.js';

function prepareShore(scene, group, pond, habitat) {
    const key = 'garden-pond-shore';
    const canvas = document.createElement('canvas');
    const scale = Math.max(1, scene.garden.paintScale);
    canvas.width = 736 * scale;
    canvas.height = 368 * scale;
    const ctx = canvas.getContext('2d');
    ctx.scale(scale, scale);
    ctx.translate(368, 212);
    const art = name => scene.textures.get('garden-' + name).getSourceImage();
    const layers = paintShore(ctx, habitat, art);
    let ready = false;
    group.once('destroy', () => {
        if (ready) releasePainting(scene.textures, key);
        else canvas.width = canvas.height = 1;
    });
    return finish => {
        while (!layers.next().done) {
            if (!finish) return false;
        }
        scene.textures.addImage(key, canvas);
        pond.setTexture(key).setOrigin(0.5, 212 / 368).setScale(1 / scale);
        scene.detail?.track(pond, pen => {
            pen.translate(368, 212);
            return paintShore(pen, habitat, art);
        })(true);
        ready = true;
        return true;
    };
}

// Little reed beds run along the banks. Keep one sunny rock free for a frog.
function plantBanks(scene, garden, random, accent, habitat) {
    const reeds = [];
    for (const side of [-1, 1]) {
        const count = 4 + Math.floor(random() * 4);
        for (let i = 0; i < count; i++) {
            const angle = -1 + (i + random()) / count * 1.87;
            const x = side * Math.cos(angle) * habitat.radius;
            const y = habitat.bank(x, angle > 0) + 18 * Math.sin(angle);
            if (Math.abs(x - habitat.rock.x) < 46 && y < 35) continue;
            if (Math.abs(x - habitat.pad.x) < 43 && y > 35) continue;
            if (habitat.visitor === 'terrapin' && side !== habitat.side && Math.abs(x) < 210 && y > 35) continue;
            const plant = ['fern', 'grass', 'iris', accent, accent][Math.floor(random() * 5)];
            const image = scene.add.image(x + side * 13, y, 'garden-' + plant).setOrigin(0.5, 1);
            const size = (29 + 60 * random()) * (angle > 0.2 ? 0.66 : 1);
            const scale = size / image.height;
            image.setFlipX(random() < 0.5).setScale(scale);
            if (angle < 0.2) garden.addAt(image, 0);
            else garden.add(image);
            reeds.push({ image, scale, at: 1.35 + i * 0.19 });
        }
    }
    return reeds;
}

function shimmer(garden, image, pool, breeze, { bank, reflection }) {
    const sites = [[-135, 9], [-83, 59], [-19, -19], [36, 78], [79, 24], [137, -3]];
    if (reflection) {
        const { x } = reflection;
        sites.push([x + 9, 2, true], [x - 16, 31, true], [x + 18, 53, true], [x - 9, 71, true]);
    }
    const lights = sites.map(([x, y, sparkle], i) => {
        const light = image(sparkle ? 'spark' : 'glint');
        garden.add(light);
        y = Math.max(bank(x, false) + 14, Math.min(y, bank(x, true) - 12));
        return { light, x, y, sparkle, phase: i * 2.4, speed: 0.93 + i * 0.086 };
    });
    return time => {
        const wind = breeze.wind(pool.x, pool.y);
        for (const { light, x, y, sparkle, phase, speed } of lights) {
            const angle = time * speed + phase;
            const glint = Math.max(0, Math.sin(angle)) ** 2;
            light.setAlpha(glint * (sparkle ? 0.97 : 0.42 + 0.34 * Math.abs(wind)));
            if (glint) {
                light.setPosition(x + wind * 7, y - Math.cos(angle) * 1.9)
                    .setScale(0.21 + glint * 0.29, sparkle ? 0.25 + glint * 0.41 : 0.5);
            }
        }
    };
}

function fallingWater(water, image, { anchor, side, bank }) {
    const y = bank(anchor, false);
    const strands = [-1, 0, 1].map(index => {
        const light = image('glint').setScale(0.21, 0.22).setRotation(1.52);
        water.add(light);
        return { index, light };
    });
    const foam = image('ring');
    water.add(foam);
    return time => {
        for (const { index, light } of strands) {
            const t = (time * 1.64 + 1 + index * 0.31) % 1;
            const x = index * 7 + Math.sin(7 * t + index) * 3;
            light.setPosition(anchor + side * x, y - 58 + 58 * t * t).setAlpha(0.85 * Math.sin(t * Math.PI));
        }
        const t = time % 1;
        foam.setPosition(anchor, y + 6 + t * 5).setScale(0.17 + t * 0.41, 0.18 + t * 0.21)
            .setAlpha(Math.sin(t * Math.PI) * 0.81);
    };
}

function ducks(scene, flock, route, image, habitat) {
    // A shared path measured by distance keeps the ducklings in line through turns.
    const point = new Phaser.Math.Vector2();
    const sizes = [[0, 82], [74, 39], [122, 42], [170, 36], [215, 33]];
    const family = sizes.slice(0, habitat.brood + 1).map(([gap, width], i) => {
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
            const lap = time / habitat.lap;
            for (let i = 0; i < family.length; i++) {
                const { group, duck, wake, width, lag, bobAt } = family[i];
                const position = (2 + habitat.start + lap - lag) % 1;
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

export function revealPond(scene, offsetX, reducedMotion, random, accent, pool, breeze, light, variant) {
    const { x, y, size: scale } = pool;
    const side = -pool.side;
    const habitat = pondHabitat(random, side, light, variant);
    const pond = scene.add.image(0, 0, 'garden-pond');
    const flock = scene.add.container();
    const group = scene.add.container(offsetX + x, y, [pond])
        .setDepth(-5 + y / GARDEN_HEIGHT).setScale(scale);
    let prepare = prepareShore(scene, group, pond, habitat);
    const route = new Phaser.Curves.Ellipse(2, 21, 95 + random() * 20, 27 + random() * 7);
    const reeds = plantBanks(scene, group, random, accent, habitat);
    group.add(flock);
    const { image, lilies } = paintPond(scene, group, flock, random, habitat, reducedMotion);
    const birds = ducks(scene, flock, route, image, habitat);
    const frog = pondFrog(scene, group, image, habitat, reducedMotion);
    if (reducedMotion) {
        prepare(true);
        birds.paddle(0);
        return { variant: habitat.kind, group, update() {}, tap: () => false };
    }

    // Between the pond and the birds, even when another bank grows in front.
    const water = scene.add.container();
    group.addAt(water, group.getIndex(pond) + 1);
    const fish = pondFish(scene, water, image, habitat.shoal);
    const glints = breeze && shimmer(water, image, pool, breeze, habitat);
    const spring = habitat.kind === 'spring' ? fallingWater(water, image, habitat) : null;
    const splash = ripples(water, image);
    let time = 0;
    let growing = true;
    function update(delta) {
        time += Math.min(100, delta) / 1000;
        if (growing) {
            if (prepare && prepare(time > 0.48)) prepare = null;
            const fade = rise((time - 0.52) / 2.55);
            group.setAlpha(fade).setScale((0.82 + 0.18 * fade) * scale);
            if (!fade) return;
            for (const reed of reeds) reed.image.setScale(reed.scale * rise((time - reed.at) / 1.61));
            if (time >= 4.32) growing = false;
        }
        lilies(time);
        glints?.(time);
        spring?.(time);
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
            const width = rippleWidth(px, py, habitat);
            if (!width) return false;
            splash.begin(time, px, py, width);
            fish.visit(time, px, py);
        }
        return true;
    }

    // Keep the last letter's own frame clear of bank painting. A normal
    // update will start the first layer while the pond is still hidden.
    group.setAlpha(0).setScale(scale * 0.82);
    return { variant: habitat.kind, group, update, tap };
}
