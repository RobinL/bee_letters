import { dropTarget, beeGuide } from '../matching.js';
import { DROP_DISTANCE } from '../config.js';

// Pick the closest centre when two generous touch targets meet. Transparent
// pixels in a tall, thin picture should be just as easy to grab as its ink.
function nearest(items, { x, y }, reach) {
    let choice;
    for (const item of items) {
        const d = Math.hypot(item.sprite.x - x, item.sprite.y - y);
        if (d <= reach) {
            reach = d;
            choice = item;
        }
    }
    return choice;
}

function step(list, current, forward) {
    const i = list.indexOf(current);
    if (i < 0) return forward ? list[0] : list.at(-1);
    return list[(i + (forward ? 1 : -1) + list.length) % list.length];
}

export function attachPictureInput(scene, host = window) {
    const input = scene.input;
    const guide = beeGuide(scene);
    const canvas = scene.game.canvas;
    let held, sound;
    const active = () => !scene.leaving && !scene.gameComplete && !scene.explorer?.zoomed;
    const world = pointer => scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
    const points = cssPixels => cssPixels / scene.layout.fit;
    const target = (pointer, sprite = pointer) => dropTarget(scene.flowers,
        Math.max(DROP_DISTANCE, scene.layout.diameter * 0.61, points(28)), sprite, pointer);
    const picture = p => nearest(scene.items, p, Math.max(points(23), scene.layout.itemSize * 0.61))
        ?? scene.garden.itemAt?.(p.x, p.y);

    function cursor(style) {
        if (canvas.style.cursor !== style) canvas.style.cursor = style;
    }

    function highlight(flower) {
        scene.halo.setVisible(!!flower);
        if (flower) scene.halo.setPosition(flower.x, flower.y);
    }

    function select(item) {
        guide.clear();
        if (scene.selected) scene.selected.ring.setVisible(false);
        scene.selected = item;
        if (item) {
            scene.tweens.killTweensOf(item.sprite);
            scene.placeItem(item);
            item.ring.setVisible(true);
            scene.playItemVoice(item);
        }
        sound = null;
        highlight(null);
        scene.showHint();
    }

    function clear() {
        if (held?.dragging) scene.placeItem(held.item);
        held = null;
        scene.keyboardPlaying = false;
        if (!scene.explorer?.zoomed) cursor('');
        select(null);
    }

    function answer(flower) {
        const item = scene.selected;
        if (!item) {
            if (scene.keyboardPlaying) {
                sound = flower;
                highlight(sound);
            }
            scene.voice.speak(flower.letter);
            scene.playLetterPulse(flower.letterText);
            return;
        }
        select(null);
        if (item.targets.includes(flower.letter)) {
            scene.onCorrectMatch(item.sprite, flower, item);
            if (scene.gameComplete) cursor('');
        } else {
            scene.onWrongMatch(item.sprite, flower, item);
            guide.missed(item);
        }
    }

    input.on('pointerdown', pointer => {
        if (!active() || held || pointer.event?.targetTouches?.length > 1 ||
            (!pointer.wasTouch && pointer.button !== 0)) return;
        // Phaser prevents the native mouse-down focus change. A tap back
        // on the board should release the volume slider's arrow keys.
        canvas.parentElement?.focus({ preventScroll: true });
        const p = world(pointer);
        const flower = target(p);
        scene.keyboardPlaying = false;
        sound = null;
        if (flower) {
            // Commit on release so a pinch that starts on a letter, or
            // a cancelled touch, cannot accidentally finish a match.
            held = { flower, pointer };
            highlight(flower);
            scene.showHint();
            return;
        }

        const item = picture(p);
        select(item ?? null);
        if (item) held = { item, pointer, start: p, dragging: false };
        else scene.garden.touchGround?.(pointer);
    });

    function drag(p) {
        const { item, start, pointer } = held;
        if (!held.dragging) {
            if (Math.hypot(start.x - p.x, start.y - p.y) < points(pointer.wasTouch ? 10 : 5)) return;
            scene.garden.liftItem?.(item);
            held.dragging = true;
            item.sprite.setDepth(300);
            item.ring.setVisible(false);
            if (!pointer.wasTouch) cursor('grabbing');
        }
        // Raise the picture above the child's finger. Aim with the finger
        // itself, independent of where the sprite was first touched.
        const lift = pointer.wasTouch ? Math.min(points(24), scene.layout.itemSize * 0.48) : 0;
        item.sprite.setPosition(p.x, p.y - lift);
        item.glow.setPosition(p.x, p.y - lift);
        return target(p, item.sprite);
    }

    input.on('pointermove', pointer => {
        if (!active()) return;
        if (!held) {
            if (!pointer.wasTouch) {
                const p = world(pointer);
                cursor(target(p) ? 'pointer' : picture(p) ? 'grab' : '');
            }
            return;
        }
        if (pointer !== held.pointer) return;
        const p = world(pointer);
        if (held.flower) highlight(target(p) === held.flower ? held.flower : null);
        else highlight(drag(p));
    });

    input.on('pointerup', pointer => {
        if (pointer !== held?.pointer) return;
        if (!pointer.wasTouch && pointer.button !== 0) return;
        if (!active() || pointer.wasCanceled || pointer.event?.type === 'touchcancel') return clear();
        const p = world(pointer);
        const { item, flower } = held;
        // A quick flick can end a frame beyond the last pointermove, or
        // have no move event at all. Recompute the lifted pose at release.
        const choice = flower ? target(p) === flower && flower : drag(p);
        const { dragging } = held;
        held = null;
        highlight(null);
        if (!pointer.wasTouch) cursor(choice ? 'pointer' : item && !dragging ? 'grab' : '');
        if (choice) answer(choice);
        else if (dragging) {
            // A drop on empty ground leaves the ring and the option of
            // tapping a letter. A separate tap on empty ground cancels it.
            scene.placeItem(item);
            item.ring.setVisible(true);
        }
    });
    input.on('pointerupoutside', pointer => {
        if (pointer === held?.pointer) clear();
    });

    function keydown(event) {
        const { key } = event;
        if (!active() || (held && key !== 'Escape') || event.defaultPrevented || event.ctrlKey || event.metaKey ||
            event.altKey || event.isComposing ||
            event.target.closest?.('button, input, select, textarea, a, dialog, [contenteditable]')) return;
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' ', 'Escape', '1', '2', '3'].includes(key)) return;
        event.preventDefault();
        if (event.repeat) return;
        scene.keyboardPlaying = true;
        if (key === 'Escape') return clear();
        if (key === 'ArrowLeft' || key === 'ArrowRight') {
            // Slots read left to right across each row in the portrait tray.
            // In landscape, use resting positions, even during a return arc.
            const pictures = scene.items.slice().sort((a, b) => scene.layout.portrait
                ? a.slot - b.slot : a.originalX - b.originalX);
            return select(step(pictures, scene.selected, key === 'ArrowRight'));
        }
        scene.showHint();
        if (key === 'ArrowUp' || key === 'ArrowDown') {
            sound = step(scene.flowers, sound, key === 'ArrowDown');
            highlight(sound);
            scene.voice.speak(sound.letter);
        } else if (key === 'Enter' || key === ' ') {
            if (sound) answer(sound);
            else if (scene.selected) scene.playItemVoice(scene.selected);
        } else answer(scene.flowers[Number(key) - 1]);
    }

    host.addEventListener('keydown', keydown);
    host.addEventListener('blur', clear);
    scene.events.once('shutdown', () => {
        host.removeEventListener('keydown', keydown);
        host.removeEventListener('blur', clear);
    });
    return clear;
}
