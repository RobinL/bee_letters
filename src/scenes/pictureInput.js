import { dropTarget, beeGuide } from '../matching.js';
import { DROP_DISTANCE } from '../config.js';

// Pick the closest centre when two generous touch targets meet. Transparent
// pixels in a tall, thin picture should be just as easy to grab as its ink.
function nearest(items, x, y, reach) {
    let choice;
    for (const item of items) {
        const d = Math.hypot(item.x - x, item.y - y);
        if (d <= reach) {
            reach = d;
            choice = item;
        }
    }
    return choice;
}

export function attachPictureInput(scene) {
    const input = scene.input;
    const guide = beeGuide(scene);
    let held;
    const world = pointer => scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const points = cssPixels => cssPixels / scene.layout.fit;
    const target = (pointer, sprite = pointer) => dropTarget(scene.flowers,
        Math.max(DROP_DISTANCE, scene.layout.diameter * 0.61, points(28)), sprite, pointer);

    function select(item) {
        guide.clear();
        if (scene.selected) scene.selected.ring.setVisible(false);
        scene.selected = item;
        item?.ring.setVisible(true);
        scene.showHint();
    }

    function clear() {
        if (held) scene.placeItem(held.item);
        held = null;
        select(null);
        scene.halo.setVisible(false);
    }

    function match(item, flower) {
        held = null;
        select(null);
        scene.halo.setVisible(false);
        if (item.targets.includes(flower.letter)) scene.onCorrectMatch(item.sprite, flower, item);
        else {
            scene.onWrongMatch(item.sprite, flower, item);
            guide.missed(item);
        }
    }

    input.on('pointerdown', pointer => {
        if (held || scene.leaving || scene.gameComplete) return;
        const p = world(pointer);
        const flower = target(p);
        if (flower) {
            if (scene.selected) match(scene.selected, flower);
            else {
                scene.voice.speak(flower.letter);
                scene.playLetterPulse(flower.letterText);
            }
            return;
        }

        const reach = Math.max(points(23), scene.layout.itemSize * 0.58);
        const hit = nearest(scene.items.map(it => it.sprite), p.x, p.y, reach);
        const item = hit ? scene.items.find(it => it.sprite === hit) : scene.garden.itemAt?.(p.x, p.y);
        if (!item) {
            select(null);
            scene.garden.touchGround?.(pointer);
            return;
        }
        scene.tweens.killTweensOf(item.sprite);
        scene.placeItem(item);
        held = { item, pointer, start: p, dragging: false };
        select(item);
        scene.playItemVoice(item);
    });

    input.on('pointermove', pointer => {
        if (!held || pointer !== held.pointer) return;
        const p = world(pointer);
        const { item, start } = held;
        if (!held.dragging && Math.hypot(start.x - p.x, start.y - p.y) < points(6)) return;
        if (!held.dragging) scene.garden.liftItem?.(item);
        held.dragging = true;
        // Raise the picture above the child's finger. Aim with the finger
        // itself, independent of where the sprite was first touched.
        const lift = pointer.wasTouch ? Math.min(points(24), scene.layout.itemSize * 0.48) : 0;
        item.sprite.setDepth(300).setPosition(p.x, p.y - lift);
        item.ring.setVisible(false);
        item.glow.setPosition(p.x, p.y - lift);
        const flower = target(p, item.sprite);
        scene.halo.setVisible(!!flower);
        if (flower) scene.halo.setPosition(flower.x, flower.y);
    });

    input.on('pointerup', pointer => {
        if (!held || pointer !== held.pointer) return;
        const { item, dragging } = held;
        if (pointer.event?.type === 'touchcancel') return clear();
        held = null;
        const flower = target(world(pointer), dragging ? item.sprite : undefined);
        if (flower) match(item, flower);
        else {
            scene.placeItem(item);
            if (dragging) select(null);
            scene.halo.setVisible(false);
        }
    });
    input.on('pointerupoutside', clear);
    window.addEventListener('blur', clear);
    scene.events.once('shutdown', () => window.removeEventListener('blur', clear));
    return clear;
}
