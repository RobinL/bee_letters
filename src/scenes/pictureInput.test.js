import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { playLayout } from '../playLayout.js';
import { attachPictureInput } from './pictureInput.js';

function image() {
    return {
        setVisible(value) { this.visible = value; return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setDepth() { return this; }, setDisplaySize() { return this; }, clear() {}
    };
}

// Use the actual layout but deliver the pointer events directly, including
// combinations hard to reproduce reliably on a browser's animation clock.
function board(portrait = false) {
    const layout = playLayout(portrait ? { width: 390, height: 800 } : { width: 670, height: 294 });
    layout.fit = (portrait ? 390 : 670) / layout.width;
    const host = new EventTarget();
    const played = [], attempts = [];
    const scene = {
        input: new EventEmitter(), events: new EventEmitter(), add: { image, graphics: image },
        cameras: { main: { getWorldPoint: (x, y) => ({ x, y }) } }, game: { canvas: { style: {} } },
        garden: { reducedMotion: true }, explorer: {}, tweens: { killTweensOf() {} },
        layout, halo: image(),
        flowers: ['s', 'a', 't'].map((letter, i) => ({ letter, ...layout.flower(i), radius: layout.diameter / 2 })),
        items: [1, 2, 0].map(slot => ({
            slot, targets: ['a'], sprite: image(), ring: image(), glow: image()
        })),
        showHint() {}, playLetterPulse() {}, voice: { speak: letter => played.push(letter) },
        playItemVoice(item) { played.push(item.slot); },
        onCorrectMatch(sprite, flower) { attempts.push('correct ' + flower.letter); },
        onWrongMatch(sprite, flower) { attempts.push('miss ' + flower.letter); },
        placeItem(item) {
            const { x, y } = portrait ? layout.picture(item.slot) : { x: 1180 - item.slot * 198, y: 310 };
            item.originalX = x;
            item.originalY = y;
            item.sprite.setPosition(x, y);
        }
    };
    for (const item of scene.items) scene.placeItem(item);
    const reset = attachPictureInput(scene, host);
    const finger = { wasTouch: true };
    const touch = (type, { x, y }, pointer = finger) => scene.input.emit('pointer' + type, Object.assign(pointer, { x, y }));
    const key = (key, options) => {
        const event = Object.assign(new Event('keydown', { cancelable: true }), { key, ...options });
        host.dispatchEvent(event);
        return event.defaultPrevented;
    };
    return { scene, host, touch, key, reset, played, attempts };
}

test('a flick uses the release point even when the last frame showed a different letter', () => {
    const { scene, touch, attempts } = board();
    const item = scene.items[0];
    touch('down', item.sprite);
    touch('move', scene.flowers[0]);
    assert.equal(scene.halo.y, scene.flowers[0].y);
    touch('up', scene.flowers[1]);
    assert.deepEqual(attempts, ['correct a']);
    assert.ok(!scene.halo.visible);
    touch('down', scene.items[1].sprite);
    touch('up', scene.flowers[1]);
    assert.deepEqual(attempts, ['correct a', 'correct a']);
});

test('a near miss returns home still selected, ready for a second tap', () => {
    const { scene, touch, attempts } = board(true);
    const item = scene.items[2];
    touch('down', item.sprite);
    touch('move', { x: item.sprite.x + 8 / scene.layout.fit, y: item.sprite.y });
    assert.equal(item.ring.visible, true, 'a shaky tap does not lift the picture');
    touch('move', scene.flowers[2]);
    touch('up', { x: 860, y: 840 });
    assert.deepEqual(attempts, []);
    assert.equal(item.ring.visible, true);
    assert.equal(item.sprite.x, item.originalX);
    touch('down', scene.flowers[1]);
    touch('up', scene.flowers[1]);
    assert.deepEqual(attempts, ['correct a']);
});

test('a pinch starting on a letter, a cancelled touch or a blur cannot score', () => {
    const { scene, touch, reset, host, attempts } = board();
    const item = scene.items[0], flower = scene.flowers[1];
    for (const interrupt of [reset, () => host.dispatchEvent(new Event('blur'))]) {
        touch('down', item.sprite);
        touch('up', item.sprite);
        touch('down', flower);
        interrupt();
        touch('up', flower);
        assert.ok(!item.ring.visible && !scene.halo.visible);
    }
    const finger = { wasTouch: true };
    touch('down', item.sprite, finger);
    touch('move', flower, finger);
    finger.wasCanceled = true;
    touch('up', flower, finger);
    assert.equal(item.sprite.y, item.originalY);
    scene.explorer.zoomed = true;
    touch('down', item.sprite);
    touch('up', flower);
    assert.deepEqual(attempts, []);
});

test('extra fingers cannot claim an active drag and Escape returns it to the tray', () => {
    const { scene, touch, key, attempts } = board();
    const item = scene.items[1], flower = scene.flowers[1];
    const other = { wasTouch: true, event: { targetTouches: [{}, {}] } };
    touch('down', item.sprite);
    touch('move', flower);
    touch('upoutside', flower, other);
    assert.equal(item.sprite.x, flower.x);
    key('Escape');
    touch('up', flower);
    assert.equal(item.sprite.x, item.originalX);
    touch('down', item.sprite, other);
    touch('up', flower, other);
    assert.deepEqual(attempts, []);
});

test('picture and sound keys follow display order and share the normal match handlers', () => {
    for (const portrait of [true, false]) {
        const { scene, key, played, attempts } = board(portrait);
        const first = portrait ? 0 : 2;
        key('ArrowRight');
        key(' ');
        assert.deepEqual(played, [first, first]);
        key('ArrowUp');
        assert.equal(scene.halo.y, scene.flowers[2].y);
        key('ArrowUp');
        key('Enter');
        assert.deepEqual(attempts, ['correct a']);
        key('ArrowLeft');
        key('1');
        assert.deepEqual(attempts, ['correct a', 'miss s']);
        key('ArrowRight');
        key('Escape');
        assert.ok(!scene.selected && !scene.halo.visible);
        key('2');
        assert.equal(played.at(-1), 'a');
    }
});

test('shortcuts yield to browser controls, held pointers, zoom and scene shutdown', () => {
    const { scene, touch, key, host, reset, attempts } = board();
    assert.ok(!key('ArrowLeft', { ctrlKey: true }));
    host.closest = () => true;
    assert.ok(!key(' '));
    delete host.closest;
    touch('down', scene.items[0].sprite);
    assert.ok(!key('2'));
    reset();
    scene.explorer.zoomed = true;
    assert.ok(!key('ArrowRight'));
    scene.explorer.zoomed = false;
    scene.events.emit('shutdown');
    assert.ok(!key('ArrowLeft'));
    assert.deepEqual(attempts, []);
});
