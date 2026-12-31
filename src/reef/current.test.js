import test from 'node:test';
import assert from 'node:assert/strict';
import { createFrond } from './current.js';

function colony(species, webgl = true, scale = 1) {
    const scene = { sys: { game: { renderer: { gl: webgl } } }, cameras: { main: {} } };
    const image = {
        x: 320, y: 670, alpha: 1, rotation: 0, scaleX: 1, scaleY: 1, frame: {},
        width: 124 * scale, height: 144 * scale,
        texture: { key: 'patch', getSourceImage() { return this; } }
    };
    const sway = createFrond(scene, image, { species, x: 320, y: 670, seed: 73 }, scale);
    if (!sway || !webgl) return { image, move: sway };
    // Read back the actual UVs and vertices sent to the batcher. Express
    // them in colony coordinates with positive y pointing up the stem.
    const vertices = [], columns = [[], [], [], []];
    const record = (x, y, u, v) => {
        const i = Math.round(u * 3);
        const column = columns[i];
        const old = column.find(point => point.v === v);
        if (old) Object.assign(old, { x, y: -y });
        else column.push({ x, y: -y, u, v });
    };
    const pipeline = {
        setGameObject() {}, shouldFlush() { return false; },
        batchQuad(src, x, y, a, b, c, d, e, f, u, v, s, t) {
            record(x, y, u, v); record(a, b, u, t);
            record(c, d, s, t); record(e, f, s, v);
        }
    };
    const renderer = { pipelines: { set: () => pipeline, preBatch() {}, postBatch() {} } };
    const camera = { scrollX: 320, scrollY: 670, alpha: 1, addToRenderList() {},
        matrix: { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 } };
    function render() { image.renderWebGL(renderer, image, camera); }
    render();
    vertices.push(...columns.flatMap(c => c.sort((a, b) => b.v - a.v)));
    const move = (...args) => { sway(...args); render(); };
    return { vertices, move, image, scene };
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

test('a frond can skip off-screen waves and rejoin the current at the same phase', () => {
    const a = colony('fan'), b = colony('fan');
    const still = structuredClone(a.vertices);
    const camera = a.scene.cameras.main;
    camera.worldView = { x: 500, y: 100, right: 820, bottom: 280 };
    for (let t = 1; t <= 60; t++) {
        a.move(t / 30, 1000 / 30, 0.5);
        b.move(t / 30, 1000 / 30, 0.5);
    }
    assert.deepEqual(a.vertices, still);
    assert.notDeepEqual(a.vertices, b.vertices);
    camera.worldView = { x: 165, y: 450, right: 270, bottom: 750 };
    a.move(2.04, 40);
    b.move(2.04, 40);
    assert.deepEqual(a.vertices, b.vertices);
});
