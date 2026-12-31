import { GARDEN_HEIGHT, GARDEN_WIDTH } from './garden/planting.js';
import { SIDEBAR_RATIO } from './config.js';

// Choose a grid that fits all the sounds. The full cell is tappable,
// including the space between the round outlines.
export function gridSize(width, height, count) {
    let best = { cell: 0, columns: 0 };
    for (let columns = 1; columns <= count; columns++) {
        const rows = Math.ceil(count / columns);
        const cell = Math.floor(Math.min(width / columns, height / rows, 100));
        if (cell > best.cell) best = { cell, columns };
    }
    return best;
}

export const SIDEBAR = GARDEN_WIDTH * SIDEBAR_RATIO / (1 - SIDEBAR_RATIO);
const clamp = (low, value, high) => Math.max(low, Math.min(value, high));

// The garden always occupies the same world rectangle. In portrait the
// camera begins at the left edge of the picture and looks further down
// the page. The pictures and flower row can then move independently.
export function playLayout({ width, height }) {
    const portrait = height > width;
    const w = GARDEN_WIDTH;
    const h = portrait ? clamp(1552, Math.round(w * height / width), 2670) : GARDEN_HEIGHT;
    const space = h - GARDEN_HEIGHT;
    const diameter = portrait ? clamp(286, space * 0.34, 348) : SIDEBAR * 0.425;
    const flowerY = h - diameter * 0.64 - Math.max(0, space - 1220) * 0.18;
    const trayTop = GARDEN_HEIGHT + Math.min(175, 104 + space * 0.03);
    const garlandY = flowerY - diameter / 2 - 96;
    const trayHeight = garlandY - 56 - trayTop;
    const rows = trayHeight >= 468;
    const itemSize = portrait ? rows ? Math.min(284, trayHeight * 0.395) : Math.min(188, trayHeight * 0.83)
        : Math.min(width, height) < 540 ? 146 : 130;
    return {
        portrait, width: portrait ? w : SIDEBAR + w, height: h,
        left: portrait ? SIDEBAR : 0, diameter, itemSize, garlandY,
        flower(i) {
            return portrait ? { x: SIDEBAR + w * (i + 0.5) / 3, y: flowerY }
                : { x: SIDEBAR / 2, y: h * (0.19 + i * 0.31) };
        },
        picture(i) {
            const col = rows ? [1, 3, 5, 2, 4][i] / 6 : (i + 0.5) / 5;
            const row = rows ? (i < 3 ? 0.25 : 0.75) : 0.5;
            return { x: SIDEBAR + w * col, y: trayTop + row * trayHeight };
        }
    };
}

// Keep the five toys separated on the lawn, including when a returning
// picture is still in flight. A narrow phone gets a slightly bigger toy.
export function lawnPosition(previous, size, random = Math.random) {
    let best, gap = -1;
    function consider(x, y) {
        let closest = Infinity;
        for (const p of previous) closest = Math.min(closest, Math.hypot(x - p.x, y - p.y));
        if (closest > gap) {
            best = { x, y };
            gap = closest;
        }
    }
    for (let i = 0; i < 44; i++) {
        consider(SIDEBAR + GARDEN_WIDTH * (0.16 + random() * 0.68), 300 + random() * 192);
        if (gap >= size + 18) return best;
    }
    // Four scattered toys occasionally leave only narrow gaps along the
    // edges. Check those without advancing the saved round's random stream.
    if (gap < size) {
        for (const y of [300, 492]) {
            for (let i = 0; i <= 128; i++) consider(SIDEBAR + GARDEN_WIDTH * (0.16 + i / 128 * 0.68), y);
        }
    }
    return best;
}
