// The child's finger can be well below the picture when they picked up
// the log. Accept a drop on the flower with either the finger or picture.
// The answer is never used in deciding which flower they meant.
export function dropTarget(flowers, radius, sprite, pointer) {
    let closest, distance = radius;
    for (const flower of flowers) {
        const centre = Math.hypot(sprite.x - flower.x, sprite.y - flower.y);
        const finger = Math.hypot(pointer.x - flower.x, pointer.y - flower.y);
        const d = Math.min(finger, centre);
        if (d < distance) {
            closest = flower;
            distance = d;
        }
    }
    return closest;
}

export function createMatching(scene, radius) {
    const still = scene.landscape.reducedMotion;
    const bee = scene.add.image(0, 0, 'bee_1').setDisplaySize(54, 54).setDepth(153).setVisible(false);
    const trail = scene.add.graphics().setDepth(149);
    const ring = scene.add.graphics().setDepth(-0.04).setVisible(false);
    ring.fillStyle(0xffeb99, 0.42).fillCircle(0, 0, 78);
    ring.lineStyle(8, 0xfffdf2, 0.96).strokeCircle(0, 0, 79);
    ring.lineStyle(4.5, 0xd48120).strokeCircle(0, 0, 79);
    let picked, guide;
    let time = 0;

    function select(item) {
        picked = item;
        guide = null;
        bee.setVisible(false);
        ring.setVisible(!!picked);
        trail.clear();
    }

    function missed(item, flower) {
        scene.onWrongMatch(item.sprite, flower, item);
        item.misses = (item.misses ?? 0) + 1;
        if (item.misses >= 2) {
            const target = scene.flowers.find(f => item.targets.includes(f.letter));
            if (target) guide = { item, target, start: time + 0.4 };
        }
    }

    function moveHome(item) {
        const sprite = item.sprite;
        if (sprite.platform) {
            sprite.platform.land();
        } else {
            sprite.setPosition(item.originalX, item.originalY);
            sprite.glowEffect?.setPosition(sprite.x, sprite.y);
        }
    }

    // Phaser starts a drag on press, even for a tap. Keep the selection
    // only if the finger stayed close throughout that particular gesture.
    scene.input.on('dragstart', (pointer, sprite) => {
        sprite.wasPicked = picked?.sprite === sprite;
        sprite.moved = false;
        // Leave at least eight screen pixels of wiggle room for a fingertip.
        sprite.tapSlop = pointer.wasTouch ? Math.max(18, 8 * scene.scale.displayScale.x) : 18;
        select(null);
        scene.tweens.killTweensOf(sprite);
        sprite.platform?.lift();
        sprite.setDepth(90);
    });
    scene.input.on('drag', (pointer, sprite, x, y) => {
        if (pointer.getDistance() > sprite.tapSlop) sprite.moved = true;
        sprite.setPosition(x, y);
        sprite.glowEffect?.setPosition(x, y);
    });
    scene.input.on('dragend', (pointer, sprite) => {
        const item = scene.items.find(i => i.sprite === sprite);
        if (!item) return;
        sprite.setDepth(0);
        // Phaser also ends a drag when the OS cancels a touch. Don't turn
        // that interruption into a match or strand a picture off the board.
        if (pointer.wasCanceled) return moveHome(item);
        const flower = dropTarget(scene.flowers, radius, sprite, pointer);
        if (flower) {
            if (item.targets.includes(flower.letter)) scene.onCorrectMatch(sprite, flower, item);
            else missed(item, flower);
        } else {
            moveHome(item);
            if (!sprite.moved && pointer.getDistance() <= sprite.tapSlop) select(sprite.wasPicked ? null : item);
        }
    });

    function flowerTap(flower) {
        if (!picked) {
            scene.voice.speak(flower.letter);
            scene.playLetterPulse(flower.letterText);
            scene.landscape.listen?.(flower);
            return;
        }
        if (!picked.targets.includes(flower.letter)) {
            missed(picked, flower);
            return;
        }
        const item = picked;
        const { sprite } = item;
        select(null);
        sprite.disableInteractive();
        const finish = () => scene.onCorrectMatch(sprite, flower, item);
        if (still) return finish();
        sprite.platform?.lift();
        sprite.setDepth(90);
        scene.tweens.killTweensOf(sprite);
        const x = sprite.x, y = sprite.y;
        scene.tweens.addCounter({
            from: 0, to: 1, duration: 430, ease: 'Sine.easeInOut',
            onUpdate(tween) {
                const t = tween.getValue();
                sprite.setPosition(x + (flower.x + 40 - x) * t,
                    y + (flower.y - y) * t - 76 * Math.sin(t * Math.PI));
                sprite.glowEffect?.setPosition(sprite.x, sprite.y);
            },
            onComplete: finish
        });
    }

    for (const flower of scene.flowers) {
        const area = scene.add.zone(flower.x, flower.y, radius * 2, radius * 2)
            .setInteractive({ useHandCursor: true });
        // A phone generates over/out events around each tap. Don't let
        // those cancel the feedback from a match or a missed attempt.
        area.on('pointerover', p => {
            if (!p.wasTouch) scene.playLetterPulse(flower.letterText);
        });
        area.on('pointerout', p => {
            if (!p.wasTouch) scene.resetLetterScale(flower.letterText);
        });
        area.on('pointerdown', () => flowerTap(flower));
    }
    scene.input.on('pointerdown', (pointer, hits) => {
        if (!hits.length) select(null);
    });

    function update(delta) {
        time += delta / 1000;
        const bob = still ? 0 : Math.sin(time * 5) * 3;
        if (picked) {
            const { x, y } = picked.sprite;
            ring.setPosition(x, y);
            bee.setVisible(true).setPosition(x - 55, y - 61 + bob);
        }
        if (!guide) return;
        const age = time - guide.start;
        if (age < 0) return;
        const { item, target } = guide;
        if (age > 2.3 || !scene.items.includes(item)) {
            trail.clear();
            bee.setVisible(!!picked);
            guide = null;
            return;
        }
        // After repeated misses show one quiet route. Leave the last step to
        // the player and stop at the edge of the petals, clear of the letter.
        const from = item.sprite;
        const t = still ? 1 : (1 - Math.cos(Math.PI * Math.min(1, age / 1.22))) / 2;
        const point = u => ({
            x: from.x - 55 + (target.x + 89 - from.x + 55) * u,
            y: from.y - 61 + (target.y + 23 - from.y + 61) * u - 66 * Math.sin(Math.PI * u)
        });
        trail.clear();
        for (let i = 0.06; i < t; i += 0.035) {
            const { x, y } = point(i);
            trail.fillStyle(0x935322, 0.75).fillCircle(x, y, 4.1);
            trail.fillStyle(0xffec99).fillCircle(x, y, 2.6);
        }
        const { x, y } = point(t);
        bee.setVisible(true).setPosition(x, y + bob);
    }

    return { update };
}
