import Phaser from 'phaser';

export function revealPond(scene, offsetX, reducedMotion, random) {
    const pond = scene.add.image(0, 0, 'garden-pond').setDisplaySize(644, 270);
    const flock = scene.add.container();
    const garden = scene.add.container(offsetX + 672, 407, [pond, flock]).setDepth(-2);
    const route = new Phaser.Curves.Ellipse(2, 21, 108, 35);
    const point = new Phaser.Math.Vector2();

    // A few loose drifts of meadow flowers spill into the space the pictures
    // occupied. Stagger them outwards from the banks as the water appears.
    for (const side of [-1, 1]) {
        for (const row of [-1, 0, 1]) {
            const x = side * (row ? 265 + random() * 120 : 388 + random() * 50);
            const y = row * 96 + random() * 42;
            const tuft = scene.add.container(x, y);
            const colour = random() < 0.5 ? 'buttercup' : 'daisy';
            for (let i = 0; i < 4; i++) {
                const dx = (i - 1.5) * 24 + random() * 12;
                const size = 17 + random() * (i === 1 ? 36 : 18);
                const key = i === 2 ? 'grass' : colour;
                const plant = scene.add.image(dx, random() * 18, 'garden-' + key);
                tuft.add(plant.setOrigin(0.5, 1).setDisplaySize(size, size).setFlipX(i % 2 === 0));
            }
            garden.addAt(tuft, 0);
            if (!reducedMotion) {
                tuft.setScale(0);
                scene.tweens.add({ targets: tuft, delay: 860 + random() * 740,
                    duration: 810, scale: 1, ease: 'Sine.easeOut' });
            }
        }
    }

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
    if (reducedMotion) return;
    garden.setAlpha(0).setScale(0.82);
    scene.tweens.add({ targets: garden, delay: 350, duration: 1250, alpha: 1, scale: 1, ease: 'Sine.easeOut' });
    scene.tweens.addCounter({ from: 0, to: 1, duration: 19500, repeat: -1, onUpdate: tween => paddle(tween.getValue()) });
}
