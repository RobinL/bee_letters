import test from 'node:test';
import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { detailCache, detailSize } from './detail.js';
import { closeSurface } from './display.js';

test('inspection keeps a single bounded framebuffer on phones and high-density displays', () => {
    for (const [w, h] of [[320, 523], [812, 335], [393, 793], [768, 976], [1920, 1080], [3840, 2160]]) {
        for (const density of [1, 2, 3]) {
            const result = closeSurface(w, h, density);
            assert.ok(Math.abs(result.width - result.height * w / h) < 4);
            assert.ok(result.width * result.height <= (Math.min(w, h) < 540 ? 1860000 : 3010000));
            assert.ok(result.width <= w * density + 1);
        }
    }
    assert.equal(detailSize(100, 110, 1.8).scale, 2);
    assert.equal(detailSize(100, 110, 8).scale, 3);
    assert.ok(detailSize(1008, 576, 4).pixels < 1754000);
});

test('detail follows visible plants, invalidates on picking and frees the extra canvases', t => {
    const previous = globalThis.document;
    t.after(() => {
        if (previous) globalThis.document = previous;
        else delete globalThis.document;
    });
    const canvases = new Map();
    globalThis.document = {
        createElement() {
            return { getContext() { return { canvas: this, scale() {}, setTransform() {} }; } };
        }
    };
    const scene = {
        events: new EventEmitter(), garden: { paintScale: 0.75 },
        textures: {
            addImage(key, c) { canvases.set(key, c); return { source: [{ update() {} }] }; },
            get(key) { return { getSourceImage: () => canvases.get(key) }; },
            remove(key) { canvases.delete(key); }
        }
    };
    const cache = detailCache(scene);
    let count = 0;
    function image(x, draw = () => { count++; }) {
        const target = Object.assign(new EventEmitter(), {
            visible: true, texture: { key: 'ordinary' }, width: 75, height: 60, scaleX: 4/3, scaleY: 4/3,
            willRender() { return this.visible; },
            getBounds() { return { x, y: 0, width: 100, height: 80 }; },
            setTexture(key) { this.texture = { key }; return this; },
            setOrigin() { return this; },
            setDisplaySize(w, h) { assert.equal(w, 100); assert.equal(h, 80); }
        });
        target.changed = cache.track(target, draw);
        target.changed(true);
        return target;
    }
    const a = image(20), b = image(400);
    const move = x => {
        cache.focus({ x, y: 70, density: 2, width: 200, height: 140 });
        scene.events.emit('postupdate');
    };
    const camera = { worldView: { x: 0, y: 0, right: 200, bottom: 140 } };
    assert.ok(b.willRender(camera));
    move(80);
    assert.ok(a.willRender(camera));
    assert.equal(b.willRender(camera), false);
    // A camera change between two plans must reveal a newly visible
    // plant immediately, even if its sharper version isn't ready yet.
    camera.worldView = { x: 390, y: 10, right: 420, bottom: 40 };
    assert.ok(b.willRender(camera));
    assert.equal(a.willRender(camera), false);
    assert.notEqual(a.texture.key, 'ordinary');
    assert.equal(b.texture.key, 'ordinary');
    assert.equal(cache.pixels, 32000);
    move(90);
    assert.equal(count, 1);
    for (const density of [2.1, 2.3, 2.9, 2.1, 2]) {
        cache.focus({ x: 90, y: 70, density, width: 200, height: 140 });
        scene.events.emit('postupdate');
        assert.equal(count, 1);
        assert.equal(cache.pixels, 32000);
    }
    move(90);
    move(90);
    a.changed(true);
    assert.equal(a.texture.key, 'ordinary');
    scene.events.emit('postupdate');
    assert.equal(count, 2);
    move(435);
    assert.equal(a.texture.key, 'ordinary');
    assert.equal(count, 3);
    b.emit('destroy');
    assert.equal(cache.pixels, 0);
    move(80);
    cache.focus(null);
    assert.equal(canvases.size, 0);
    // Never show an unfinished layer, even when the view changes
    // during generation. Stop painting immediately on exit.
    let steps = 0;
    const pond = image(710, function* () {
        steps++;
        yield;
        steps++;
        yield;
        steps++;
    });
    move(760);
    assert.equal(steps, 1);
    assert.equal(pond.texture.key, 'ordinary');
    move(780);
    assert.equal(steps, 2);
    move(780);
    assert.equal(steps, 3);
    assert.notEqual(pond.texture.key, 'ordinary');
    cache.focus(null);
    move(780);
    cache.focus(null);
    assert.equal(steps, 4);
    assert.equal(pond.texture.key, 'ordinary');
    assert.equal(canvases.size, 0);

    // A crowded row gets at least the first upgrade across its whole
    // width, and no partial frame exceeds the phone's total budget.
    const row = Array.from({ length: 180 }, (_, i) => image(1100 + 2 * i));
    for (const density of [3, 1.2, 2.5]) {
        cache.focus({ x: 1330, y: 60, width: 500, height: 130, density });
        for (let j = 0; j < row.length; j++) {
            scene.events.emit('postupdate');
            assert.ok(cache.pixels <= 4200000);
        }
        assert.ok(row.every(item => item.texture.key !== 'ordinary'));
        assert.equal(canvases.size, row.length);
    }
    const sharp = row.map(item => item.texture.key);
    const uploads = count;
    for (let i = 0; i < 12; i++) {
        const density = i % 2 ? 2.54 : 2.46;
        cache.focus({ x: 1330 + Math.sin(i) * 4, y: 60, width: 1250 / density, height: 325 / density, density });
        for (let j = 0; j < 10; j++) scene.events.emit('postupdate');
        assert.deepEqual(row.map(item => item.texture.key), sharp);
    }
    assert.equal(count, uploads);
    // Extra density is reserved for close inspection on Retina displays.
    // It still obeys the per-painting and aggregate pixel limits.
    cache.focus(null);
    scene.displayDensity = 1.75;
    scene.garden.paintScale = 1.75;
    cache.focus({ x: 80, y: 55, density: 7, width: 200, height: 140 });
    scene.events.emit('postupdate');
    assert.equal(cache.pixels, 100 * 80 * 25);
    // Continuous magnification should show a newly entered plant without
    // waiting for release if the desired detail level is already known.
    const bloom = image(200);
    for (let i = 0; i < 10; i++) {
        cache.focus({ x: 174 + i, y: 55, density: 7 + i / 10, width: 200 - i, height: 140 });
        scene.events.emit('postupdate');
    }
    assert.notEqual(bloom.texture.key, 'ordinary');
    bloom.emit('destroy');
    const fine = a.texture.key;
    for (const density of [5, 4.06, 3.98, 6]) {
        cache.focus({ x: 80, y: 55, density, width: 200, height: 140 });
        scene.events.emit('postupdate');
        assert.equal(a.texture.key, fine);
    }
    cache.focus({ x: 1330, y: 60, width: 500, height: 130, density: 8 });
    for (let i = 0; i < row.length; i++) {
        scene.events.emit('postupdate');
        assert.ok(cache.pixels <= 15500000);
    }
    assert.equal(canvases.size, row.length);
    scene.events.emit('shutdown');
    assert.equal(canvases.size, 0);
    assert.equal(scene.events.listenerCount('postupdate'), 0);
});
