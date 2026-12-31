import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrond } from './current.js';

function colony(species, webgl = true, scale = 1) {
    const vertices = [];
    const mesh = {
        setDepth() { return this; }, setScale() { return this; }, setOrtho() {}, addFace() {},
        addVertex(x, y, z, u, v) {
            const point = { x, y, u, v };
            vertices.push(point);
            return point;
        }
    };
    const scene = { sys: { game: { renderer: { gl: webgl } } }, add: { mesh: () => mesh } };
    const image = {
        width: 124 * scale, height: 144 * scale, destroy() {},
        texture: { key: 'patch', getSourceImage() { return this; } }
    };
    const move = createFrond(scene, image, { species, x: 320, y: 670, seed: 73 }, scale);
    return { vertices, move, image };
}

test('compact paintings keep their root and cropped edges in the same world coordinates', () => {
    const full = colony('fan');
    const phone = colony('fan', true, 0.75);
    full.move(1, 33, 0.4);
    phone.move(1, 33, 0.4);
    phone.vertices.forEach(({ x, y, u, v }, i) => {
        const expected = full.vertices[i];
        assert.ok(Math.abs(x / 0.75 - expected.x) < 1e-6);
        assert.ok(Math.abs(y / 0.75 - expected.y) < 1e-6);
        assert.equal(u, expected.u);
        assert.equal(v, expected.v);
    });
});

test('roots stay fixed and each strand keeps its painted length under a wake', () => {
    for (const kind of ['fan', 'anemone', 'kelp', 'ribbons']) {
        const { vertices, move } = colony(kind);
        const rest = structuredClone(vertices);
        const length = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        for (let i = 1; i <= 180; i++) {
            move(i / 30, 1000 / 30, i < 90 ? -1 : 1);
            vertices.forEach((p, j) => {
                if (p.y <= 10 || (kind === 'fan' || kind === 'anemone') && p.y <= 60) {
                    assert.deepEqual(p, rest[j]);
                }
                assert.ok(Math.abs(p.x - rest[j].x) < 18);
                if (j && p.u === vertices[j - 1].u) {
                    assert.ok(Math.abs(length(p, vertices[j - 1]) - length(rest[j], rest[j - 1])) < 1e-6);
                }
            });
        }
    }
});

test('tips flex independently and the wake decays consistently at different frame rates', () => {
    function tips(rate, push, seconds) {
        const { vertices, move } = colony('ribbons');
        for (let i = 1; i <= rate * seconds; i++) move(i / rate, 1000 / rate, i <= rate ? push : 0);
        return vertices.filter(v => !v.v).map(v => v.x - (v.u - 0.5) * 124);
    }
    const still = tips(30, 0, 1);
    const wake = tips(30, 1, 1);
    assert.ok(Math.max(...still) - Math.min(...still) > 0.5);
    assert.ok(wake.every((x, i) => x > still[i] && x - still[i] < 6));
    assert.deepEqual(wake, tips(60, 1, 1));
    assert.deepEqual(tips(30, 0, 5), tips(30, 1, 5));
});

test('hard corals stay untouched and Canvas uses the original growing texture', () => {
    assert.equal(colony('brain').move, null);
    const { move, image } = colony('kelp', false);
    const bands = [];
    const ctx = {
        save() {}, restore() {}, translate() {}, scale() {}, transform() {},
        drawImage(source, x, y, w, h) { assert.equal(source, image.texture); bands.push([y, h]); }
    };
    move(1, 16, 0.5);
    image.renderCanvas({ currentContext: ctx }, image, { addToRenderList() {}, matrix: { setToContext() {} } });
    let edge = image.height;
    for (const [y, h] of bands) {
        assert.equal(y + h, edge);
        edge = y;
    }
    assert.equal(edge, 0);
});
