import Phaser from 'phaser';
import { GARDEN_HEIGHT } from './planting.js';
import { floatLilies } from './waterLilies.js';

// Little reed beds run along the banks. Keep one sunny rock free for a frog.
function plantBanks(scene, garden, random, reducedMotion, accent, frogSide) {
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
            if (!reducedMotion) {
                image.setScale(0);
                scene.tweens.add({ targets: image, delay: 1350 + i * 135,
                    duration: 1610, scale, ease: 'Sine.easeInOut' });
            }
        }
    }
}

function addFrog(scene, garden, side, reducedMotion) {
    const rock = { x: 256 * side, y: -23 };
    const pad = { x: 230 * side, y: 65 };
    const frog = scene.add.image(rock.x, rock.y, 'garden-frog').setOrigin(0.5, 1).setDisplaySize(45, 39);
    frog.setFlipX(side > 0);
    garden.add(frog);
    if (reducedMotion) return;
    const ripple = scene.add.ellipse(pad.x, pad.y, 63, 16).setStrokeStyle(1.6, 0xfff9e0).setAlpha(0);
    garden.addAt(ripple, garden.length - 1);
    let atRock = true;
    function hop() {
        const from = atRock ? rock : pad;
        const to = atRock ? pad : rock;
        frog.setFlipX(to.x < from.x);
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 540,
            onUpdate(tween) {
                const t = tween.getValue();
                frog.x = from.x + (to.x - from.x) * t;
                frog.y = from.y + (to.y - from.y) * t - 160 * t * (1 - t);
                frog.rotation = (t - 0.5) * Math.sign(to.x - from.x) * 0.7;
            },
            onComplete() {
                frog.rotation = 0;
                atRock = !atRock;
                if (!atRock) {
                    ripple.setScale(0.5).setAlpha(1);
                    scene.tweens.add({ targets: ripple, scale: 1.65, alpha: 0, duration: 820 });
                }
                scene.time.delayedCall(atRock ? 6600 : 5100, hop);
            }
        });
    }
    scene.time.delayedCall(5900, hop);
}

// Pairs of short brush strokes on the open water, behind the ducks. Reuse
// the shapes as the breeze carries each faint reflection across the surface.
function sunlitRipples(scene, garden, flock, pool, breeze) {
    const sites = [[-135, 9], [-83, 59], [-19, -19], [36, 78], [79, 24], [137, -3]];
    const ripples = sites.map(([x, y], i) => {
        const light = scene.add.graphics();
        light.lineStyle(1.4, 0xfffbea, 0.88);
        light.beginPath().moveTo(-15, 0).lineTo(-6, 0.8).lineTo(6, -0.5).lineTo(13, 0).strokePath();
        light.lineStyle(1.1, 0xfffbea, 0.68);
        light.beginPath().moveTo(2, 4).lineTo(9, 4.5).lineTo(16, 4).strokePath();
        garden.addAt(light, garden.getIndex(flock));
        return { light, x, y, phase: i * 2.4, speed: 0.93 + i * 0.086 };
    });
    return () => {
        for (const { light, x, y, phase, speed } of ripples) {
            const wind = breeze.wind(pool.x + x * pool.size, pool.y + y * pool.size);
            const angle = breeze.time * speed + phase;
            const glint = Math.max(0, Math.sin(angle)) ** 2;
            light.setPosition(x + wind * 7, y - Math.cos(angle) * 1.9)
                .setScale(0.41 + glint * 0.59, 1)
                .setAlpha(glint * (0.42 + 0.34 * Math.abs(wind)));
        }
    };
}

export function revealPond(scene, offsetX, reducedMotion, random, accent, pool, breeze) {
    const { x, y, size: scale } = pool;
    const side = -pool.side;
    const pond = scene.add.image(0, 0, 'garden-pond').setDisplaySize(644, 270).setFlipX(side > 0);
    const flock = scene.add.container();
    // Between the fence and the front border, where tall stems can lean over the water.
    const garden = scene.add.container(offsetX + x, y, [pond, flock])
        .setDepth(-5 + y / GARDEN_HEIGHT).setScale(scale);
    const route = new Phaser.Curves.Ellipse(2, 21, 95 + random() * 24, 30 + random() * 8);
    const point = new Phaser.Math.Vector2();
    plantBanks(scene, garden, random, reducedMotion, accent, side);
    addFrog(scene, garden, side, reducedMotion);
    const shimmer = !reducedMotion && breeze ? sunlitRipples(scene, garden, flock, pool, breeze) : null;
    floatLilies(scene, garden, flock, random, reducedMotion);

    // A shared path measured by distance keeps the ducklings in line through turns.
    const family = [[0, 82], [74, 39], [122, 42], [170, 36]].map(([gap, width], i) => {
        const duck = scene.add.image(0, 0, i ? 'garden-duckling' : 'garden-duck').setOrigin(0.5, 0.92);
        duck.setScale(width / duck.width);
        const wake = scene.add.ellipse(0, 0, width, width * 0.18, 0x336b77, 0.22);
        const ripple = scene.add.ellipse(0, 0, width, width * 0.2).setStrokeStyle(1.5, 0xffffed);
        const group = scene.add.container(0, 0, [wake, ripple, duck]);
        flock.add(group);
        return { group, duck, ripple, lag: gap / route.getLength() };
    });

    function paddle(lap) {
        shimmer?.();
        family.forEach(({ group, duck, ripple, lag }, i) => {
            const position = (1.43 + lap - lag) % 1;
            const { x, y } = route.getPointAt(position, point);
            const wave = (lap * 13 + i * 0.35) % 1;
            group.setPosition(x, y).setScale(0.94 + y * 0.001);
            duck.setFlipX(position < 0.5);
            duck.y = Math.sin(wave * Math.PI * 2) * 1.5;
            ripple.setScale(0.92 + wave * 0.48).setAlpha(0.68 * (1 - wave));
        });
        flock.sort('y');
    }

    paddle(0);
    if (reducedMotion) return garden;
    garden.setAlpha(0).setScale(0.82 * scale);
    scene.tweens.add({ targets: garden, delay: 520, duration: 2550, alpha: 1, scale, ease: 'Sine.easeInOut' });
    scene.tweens.addCounter({ from: 0, to: 1, duration: 19500, repeat: -1, onUpdate: tween => paddle(tween.getValue()) });
    return garden;
}
