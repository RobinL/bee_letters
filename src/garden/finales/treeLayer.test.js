import assert from 'node:assert/strict';
import test from 'node:test';
import { treeLayer } from './treeLayer.js';

test('a tree crop shares the phone pixel grid and is discarded on replay or completion', t => {
    const previous = globalThis.document;
    t.after(() => {
        if (previous) globalThis.document = previous;
        else delete globalThis.document;
    });
    let allocations = 0;
    globalThis.document = {
        createElement() {
            allocations++;
            return {
                getContext() {
                    return { canvas: this, setTransform(...args) { this.transform = args; } };
                }
            };
        }
    };
    const transform = { a: 0.75, b: 0, c: 0, d: 0.75, e: 152.5, f: 234.25 };
    const ctx = { getTransform: () => transform };
    const crop = treeLayer(-20, -40, 80, 80);

    assert.equal(crop(ctx, 1), null);
    assert.equal(allocations, 0, 'a thumbnail needs no intermediate layer');
    const first = crop(ctx, 0.4);
    const image = first.surface.canvas;
    assert.ok(image.width >= 60 && image.width < 80);
    assert.deepEqual(first.surface.transform, [0.75, 0, 0, 0.75, 15.5, 30.25]);
    let position;
    const target = { save() {}, resetTransform() {}, restore() {}, drawImage(...args) { position = args; } };
    first.draw(target);
    assert.deepEqual(position, [image, 137, 204]);

    first.count = 13;
    assert.equal(crop(ctx, 0.7), first);
    const restart = crop(ctx, 0.5);
    assert.equal(restart.count, 0);
    assert.equal(image.width, 1);
    transform.a = transform.d = 1;
    const resized = crop(ctx, 0.6);
    assert.notEqual(resized, restart);
    assert.equal(crop(ctx, 1), resized);
    resized.draw(target);
    assert.equal(resized.surface.canvas.height, 1);
    assert.equal(crop(ctx, 1), null);
    assert.equal(allocations, 3);
});
