import test from 'node:test';
import assert from 'node:assert/strict';
import { gridSize, lawnPosition, playLayout, SIDEBAR } from './playLayout.js';
import { surface } from './display.js';
import { GARDEN_HEIGHT, GARDEN_WIDTH } from './garden/planting.js';
import { AVAILABLE_SOUNDS } from './config.js';

test('the sound picker fits the curriculum with finger-sized targets', () => {
    const n = AVAILABLE_SOUNDS.length;
    for (const [w, h] of [[302, 350], [368, 440], [456, 296], [586, 360], [954, 515]]) {
        const { columns, cell } = gridSize(w, h, n);
        assert.ok(cell >= 44);
        assert.ok(cell * columns <= w);
        assert.ok(cell * Math.ceil(n / columns) <= h);
    }
});

test('each portrait picture clears the garden, garland and other pictures', () => {
    for (let h = 391; h <= 1030; h += 3) {
        const layout = playLayout({ width: 390, height: h });
        assert.equal(layout.left, SIDEBAR);
        assert.equal(layout.width, GARDEN_WIDTH);
        const pictures = Array.from({ length: 5 }, (_, slot) => layout.picture(slot));
        for (const [i, p] of pictures.entries()) {
            const r = layout.itemSize / 2;
            assert.ok(p.x - r >= SIDEBAR && p.x + r <= SIDEBAR + GARDEN_WIDTH);
            assert.ok(p.y - r > GARDEN_HEIGHT + 85 && p.y + r <= layout.garlandY - 36);
            for (const q of pictures.slice(i + 1)) {
                assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > layout.itemSize);
            }
        }
        for (const i of [0, 1, 2]) {
            const { x, y } = layout.flower(i);
            const radius = layout.diameter / 2 + 46;
            assert.ok(x - radius >= SIDEBAR && x + radius <= SIDEBAR + GARDEN_WIDTH);
            assert.ok(y - radius > layout.garlandY && y + radius <= layout.height + 6);
        }
    }
});

test('a crowded lawn leaves room for a fifth toy without extra random draws', () => {
    const row = [1, 3, 5, 7].map(i => ({ x: SIDEBAR + GARDEN_WIDTH * (0.16 + 0.68 * i / 8), y: 396 }));
    let draws = 0;
    const { x, y } = lawnPosition(row, 146, () => { draws++; return 0.5; });
    assert.equal(draws, 88);
    for (const p of row) assert.ok(Math.hypot(p.x - x, p.y - y) >= 146);
});

test('rotating keeps garden coordinates fixed and caps phone drawing area', () => {
    for (const box of [{ width: 390, height: 780 }, { width: 844, height: 340 }, {width: 1024, height: 768}]) {
        const { width, height, portrait } = playLayout(box);
        const size = surface(width, height, box, 3);
        assert.ok(size.width * size.height < 1860000);
        assert.ok(size.width >= width * size.fit);
        if (box.width < 1024) assert.ok(size.width <= box.width * 2 + 1);
        if (!portrait) assert.deepEqual([width, height], [SIDEBAR + GARDEN_WIDTH, GARDEN_HEIGHT]);
    }
});
