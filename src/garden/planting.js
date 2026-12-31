// Positions on the painted 1344 × 768 garden, relative to the left edge of the fence.
export const GARDEN_WIDTH = 1344;
export const GARDEN_HEIGHT = 768;

export function gardenRandom(seed) {
    let state = seed;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

function shuffle(values, random) {
    for (let i = values.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}

// Reserve the centre for pictures. The back bed follows the curve of the fence,
// with a double-width opening for a gate, greenhouse or potting shed.
export function planGarden(total, random) {
    if (!total) return [];
    const pick = list => list[Math.floor(random() * list.length)];
    const jitter = radius => (random() * 2 - 1) * radius;
    const back = [];
    const sides = [];
    const front = [];
    const opening = pick([3, 4, 5, 6, 7]);
    const trees = [pick([0, 1, 2]), pick([9, 10, 11])];
    const border = shuffle(['drift', 'drift', 'drift', 'spire', 'spire', 'spire',
        'flowers', 'flowers', 'flowers', 'flowers', 'flowers', 'flowers'], random);
    if (random() < 0.65) trees.push(opening < 5 ? 7 : 3);
    const gaps = shuffle(Array.from({ length: 12 }, (_, i) => i)
        .filter(i => i !== opening && i !== opening + 1 && !trees.includes(i)), random);

    for (let i = 0; i < 12; i++) {
        const x = 56 + i * 112 + jitter(12);
        front.push({ bed: 'front', x, y: 774 + jitter(14), kind: border[i] });
        if (i === opening || i === opening + 1) continue;
        const y = 222 + 34 * ((x - 672) / 672) ** 4 + jitter(6);
        let kind = 'flowers';
        if (trees.includes(i)) kind = 'tree';
        else if (i === gaps[0]) kind = 'birdhouse';
        else if (gaps.slice(1, 4).includes(i)) kind = 'climber';
        back.push({ bed: 'back', x, y, kind });
    }

    for (const side of [-1, 1]) {
        const spire = pick([1, 2, 3, 4]);
        for (let i = 0; i < 6; i++) {
            const x = 672 + side * (627 - 32 * ((i - 2.5) / 2.5) ** 2) + jitter(13);
            const kind = i === spire ? 'spire' : pick(['flowers', 'drift']);
            sides.push({ bed: 'side', x, y: 312 + 76 * i + jitter(14), kind });
        }
    }
    const specials = shuffle(['hive', 'toadstool'], random);
    for (const offset of [0, 6]) {
        const patch = pick(sides.slice(offset + 1, offset + 5));
        patch.kind = specials.pop();
        patch.x += offset === 0 ? 36 : -36;
    }

    // Alternate borders so that the very first match grows a big foreground
    // flower and no area has to wait until the end of the round to get started.
    const patches = [];
    const foreground = shuffle(front, random);
    const first = foreground.findIndex(patch => patch.kind === 'flowers' && patch.x > 150 && patch.x < 1194);
    patches.push(foreground.splice(first, 1)[0]);
    shuffle(back, random);
    shuffle(sides, random);
    while (back.length || sides.length || foreground.length) {
        if (back.length) patches.push(back.pop());
        if (sides.length) patches.push(sides.pop());
        if (foreground.length) patches.push(foreground.pop());
    }

    patches.splice(Math.floor(patches.length * 0.62), 0, {
        bed: 'back', kind: pick(['shed', 'gate', 'greenhouse']), x: 112 * (opening + 1), y: 222
    });
    // If more pictures are added to the game, fill in the inner edge of the beds.
    while (patches.length < total) {
        patches.push({ bed: 'front', kind: 'drift', x: 672 + jitter(580), y: 722 + jitter(10) });
    }
    const rounds = Array.from({ length: total }, () => []);
    patches.forEach((patch, i) => {
        rounds[Math.floor(i * total / patches.length)].push(patch);
    });
    return rounds;
}
