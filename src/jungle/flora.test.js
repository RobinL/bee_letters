import assert from 'node:assert/strict';
import test from 'node:test';
import { makePlant } from './flora.js';

const leaf = { width: 93, height: 108 };
const bloom = {
    disk: 0.35,
    centre: { width: 50, height: 50 },
    petals: Array.from({ length: 8 }, (_, i) => ({
        image: { width: 32, height: 64 }, angle: i * Math.PI / 4, ring: 0,
        root: 0.09, height: 0.45, width: 0.225
    }))
};

function passion(seed, moving, height = 156) {
    const patch = { kind: 'passionflower', bed: 'near', width: 180, height, seed };
    return makePlant(patch, () => leaf, bloom, moving);
}

test('the first jungle reward opens the painted petals of the matched letter, then its disc', () => {
    // copyBloom supplies individual petals. Passing the entire object to
    // drawImage would throw on the first match, before the reward appears.
    const { stems } = passion(42, true);
    const images = [];
    const ctx = {
        save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
        moveTo() {}, lineTo() {}, beginPath() {}, quadraticCurveTo() {},
        stroke() {}, fill() {}, arc() {}, ellipse() {},
        drawImage(image, ...coords) {
            assert.ok(coords.every(Number.isFinite));
            if (image !== leaf) images.push(image);
        }
    };
    const cane = stems.find(s => s.nectar);
    cane.paint(ctx, 0.4);
    assert.equal(images.length, 0);
    cane.paint(ctx, 1);
    assert.equal(images.length, bloom.petals.length + 1);
    assert.equal(images.at(-1), bloom.centre);
    for (const { image } of bloom.petals) assert.ok(images.includes(image));
});

test('nectar follows a single rooted cane and keeps its position in reduced motion', () => {
    for (let i = 0; i < 64; i++) {
        const seed = Math.round(i * 0xffffffff / 63);
        const { stems, nectar } = passion(seed, true);
        const still = passion(seed, false);
        assert.deepEqual(still.nectar, nectar);
        assert.equal(still.stems.length, 0);
        assert.equal(passion(seed, true, 60).stems.length, 0);
        assert.equal(stems.filter(s => s.nectar === nectar).length, 1);
        assert.ok(Math.abs(nectar.x) < 90 && nectar.y < 0 && nectar.y > -156);
        assert.ok(new Set(stems.map(s => s.x)).size >= 3);
        for (const stem of stems) {
            assert.equal(stem.y, 0);
            assert.ok(stem.bend * stem.length > 0 && stem.bend * stem.length <= 4);
        }
    }
});
