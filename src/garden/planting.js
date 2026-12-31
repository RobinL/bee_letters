// The coordinates here follow the beds, shed and path painted in cottage.webp.
export const GARDEN_WIDTH = 1344;
export const GARDEN_HEIGHT = 768;

export function gardenRandom(seed) {
    let state = seed;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

// A few dominant species recur in drifts throughout one garden. Smaller plants
// pick up their colours, with a contrasting flower or two in the mix.
const gardens = [
    {
        flowers: ['sunflower', 'poppy', 'daisy', 'sunflower', 'allium', 'poppy'],
        ground: ['grass', 'primrose', 'lime'], accents: ['buttercup', 'daisy', 'poppy'],
        trees: ['apple', 'pear'], vine: 'honey', guests: ['rabbit', 'fox']
    },
    {
        flowers: ['bluebell', 'foxglove', 'iris', 'bluebell', 'daisy', 'foxglove'],
        ground: ['fern', 'sage', 'oak'], accents: ['bluebell', 'lavender', 'daisy'],
        trees: ['willow', 'cherry'], vine: 'wisteria', guests: ['hedgehog', 'badger']
    },
    {
        flowers: ['rose', 'foxglove', 'rose', 'tulip', 'allium', 'daisy'],
        ground: ['hawthorn', 'oak', 'sage'], accents: ['lavender', 'tulip', 'daisy'],
        trees: ['cherry', 'apple'], vine: 'rose', guests: ['squirrel', 'rabbit']
    },
    {
        flowers: ['iris', 'allium', 'tulip', 'poppy', 'iris', 'sunflower'],
        ground: ['iris', 'primrose', 'sage'], accents: ['bluebell', 'buttercup', 'tulip'],
        trees: ['pear', 'willow'], vine: 'wisteria', guests: ['fox', 'squirrel']
    },
    {
        flowers: ['tulip', 'bluebell', 'rose', 'tulip', 'daisy', 'allium'],
        ground: ['lime', 'fern', 'hawthorn'], accents: ['tulip', 'bluebell', 'buttercup'],
        trees: ['cherry', 'pear'], vine: 'rose', guests: ['badger', 'hedgehog']
    }
];

function shuffle(values, random) {
    for (let i = values.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [values[i], values[j]] = [values[j], values[i]];
    }
    return values;
}

export function planGarden(total, random) {
    if (!total) return [];
    const pick = list => list[Math.floor(random() * list.length)];
    const range = (lo, hi) => lo + random() * (hi - lo);
    const style = pick(gardens);
    const colour = range(-1, 1);
    const patches = [];
    function add(bed, kind, x, y, height, width, species, order = random()) {
        const patch = {
            bed, kind, x, y, height, width, species,
            ground: pick(style.ground), accent: pick(style.accents),
            tint: colour * 0.68 + range(-0.32, 0.32),
            seed: Math.floor(random() * 4294967296), order
        };
        patches.push(patch);
        return patch;
    }

    // Vary the number and spacing of clumps while filling the full length of
    // each curved section. Vary height more slowly to form peaks and valleys.
    function border(bed, start, end, count, groundY, minHeight, maxHeight) {
        const widths = Array.from({ length: count }, () => range(0.68, 1.36));
        const scale = (end - start) / widths.reduce((a, b) => a + b);
        const species = shuffle([...style.flowers], random);
        const phase = range(0, Math.PI * 2);
        let x = start;
        return widths.map((weight, i) => {
            const width = scale * weight;
            const centre = x + width / 2;
            x += width;
            const wave = Math.cos(phase + i * 1.58) * 0.37 + range(0.39, 0.61);
            const height = minHeight + (maxHeight - minHeight) * wave;
            const flower = i && random() < 0.19 ? species[(i - 1) % species.length] : species[i % species.length];
            return add(bed, 'flowers', centre, groundY(centre), height, width, flower);
        });
    }

    const treeSpecies = shuffle([...style.trees], random);
    const left = range(175, 350);
    const orchard = [left, range(1124, 1202)];
    if (random() < 0.64) orchard.push(range(Math.max(left + 210, 458), 635));
    orchard.forEach((x, i) => {
        const y = x > 1000 ? 225 : 203 + 50 * ((720 - x) / 720) ** 2;
        const h = x > 1000 ? range(150, 184) : range(0.81, 1.05) * y;
        add('back', 'tree', x, y, h, 196, treeSpecies[i % 2], range(0.10, 0.6));
    });

    const back = border('back', 0, 789, pick([7, 8, 9]),
        x => 216 + 77 * ((780 - x) / 780) ** 2.8 + range(-8, 8), 81, 147);
    const far = border('back', 1045, 1360, 4,
        x => 225 + (x - 1045) * 0.31 + range(-6, 6), 70, 137);
    // A climbing wall and shorter plants under the orchard leave room for the
    // birdhouse, window and door. The second bed runs above the diagonal path.
    const gaps = back.filter(p => orchard.every(x => Math.abs(x - p.x) > 83) && p.x < 695);
    for (const patch of [...back, ...far]) {
        if (orchard.some(x => Math.abs(x - patch.x) < 65) || patch.x > 713 && patch.x < 815) {
            patch.kind = 'understory';
            patch.height = range(54, 79);
        }
    }
    for (const p of shuffle(gaps, random).slice(0, 2)) {
        p.kind = 'climber';
        p.species = style.vine;
        p.height = range(158, 198);
    }
    add('back', 'pots', 945, 214, 110, 210, pick(style.flowers), range(0.27, 0.53));
    add('back', 'bough', 0, 0, 155, range(192, 322), style.vine, range(0.48, 0.85));

    const sides = [];
    const guestSide = pick([-1, 1]);
    for (const direction of [-1, 1]) {
        const ys = direction < 0 ? [347, 431, 521, 606, 688] : [500, 574, 642, 723];
        const special = direction === guestSide ? (direction < 0 ? 1 : 2) : Math.floor(range(1, ys.length - 1));
        ys.forEach((base, i) => {
            const y = base + range(-14, 14);
            const x = 672 + direction * (i === special ? range(557, 579) : range(593, 646));
            const kind = i === special ? (direction < 0 ? 'hive' : 'toadstool') : 'flowers';
            const height = direction > 0 && i === 0 ? 103 : range(118, 186);
            sides.push(add('side', kind, x, y, height, range(98, 154), pick(style.flowers)));
        });
    }

    const front = border('front', -12, 1356, pick([10, 11, 12]),
        x => 760 + 26 * Math.sin(x * 0.008) - 38 * Math.abs((x - 672) / 672) ** 3 + range(-6, 9),
        136, 220);
    const first = pick(front.filter(p => p.x > 235 && p.x < 1060));
    first.species = 'echo';
    first.height = 186;
    first.order = -1;
    for (const p of front) {
        if (p.x < 222 || p.x > 1150) p.height = range(185, 257);
    }
    // A foreground layer breaks up the bottom edge of the taller flowers.
    const near = border('near', -5, 1349, pick([7, 8, 9]), () => range(787, 817), 79, 123);
    for (const p of near) {
        p.kind = 'understory';
        p.order = range(0.35, 1);
    }
    near[0].web = random() < 0.68;
    add('side', 'visitor', guestSide < 0 ? 137 : 1207, guestSide < 0 ? 566 : 504, 75, 108,
        pick(style.guests), range(0.69, 0.94));
    for (const p of shuffle([...front, ...sides.filter(p => p.kind === 'flowers')], random).slice(0, 4)) {
        p.insect = pick(['snail', 'caterpillar']);
    }

    // Reserve one large plant for each reward before interleaving details.
    const answers = Array.from({ length: total }, () => []);
    const sorted = patches.sort((a, b) => a.order - b.order);
    const focal = sorted.filter(p => p.bed !== 'near' && p.kind !== 'understory');
    const extra = sorted.filter(p => !focal.includes(p));
    while (focal.length < total) {
        focal.push(add('front', 'flowers', range(175, 1170), 736, 138, 76, 'echo'));
    }
    focal.forEach((patch, i) => answers[Math.floor(i * total / focal.length)].push(patch));
    // Spread the lower layer evenly over the round, after the first shoots.
    extra.forEach((patch, i) => answers[Math.floor((i + 1) * total / (extra.length + 1))].push(patch));
    return answers;
}
