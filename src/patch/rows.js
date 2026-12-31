// In the cutaway the width of a crop is the spacing between adjacent
// crowns. A leek can stand closer to its neighbours than a cauliflower.
export const roots = ['carrot', 'parsnip', 'radish', 'beet', 'turnip'];
export const greens = ['lettuce', 'cabbage', 'purple', 'broccoli', 'cauliflower', 'chard'];
const spacing = {
    carrot: [34, 44], parsnip: [40, 53], radish: [42, 54], beet: [47, 60], turnip: [49, 61],
    leek: [44, 58], garlic: [46, 57], onion: [49, 61], potato: [88, 102]
};
const room = species => spacing[species] ?? [71, 88];
const bedWidth = 900;

// Fill the length of the bed, not a fixed number of slots. Begin with
// pairs, add neighbours where they fit, then distribute the spare soil
// between the plants in proportion to their tolerances.
export function rowsFor({ choose, range, shuffle }, palette) {
    const rows = shuffle([
        choose(['carrot', 'parsnip', 'carrot']), choose(['radish', 'beet', 'turnip']),
        choose(['broccoli', 'cauliflower', 'potato']), choose(['lettuce', 'chard']),
        choose(['leek', 'onion', 'garlic'])
    ]);
    const extras = shuffle([
        choose(['purple', 'cabbage']),
        rows.includes('onion') ? 'leek' : 'onion',
        choose(roots.filter(key => !rows.includes(key)))
    ]);
    const count = choose([5, 6, 6, 7]);
    rows.push(...extras.slice(0, count - 5));
    const beds = shuffle(rows).map(species => {
        const [min, max] = room(species);
        const cultivar = species === 'carrot' ? choose(palette.carrots)
            : species === 'beet' ? choose(['beet', 'beet', 'gold-beet'])
            : species === 'cauliflower' ? choose(['cauliflower', 'cauliflower', 'romanesco'])
            : species === 'potato' ? choose(['potato', 'red-potato'])
            : species === 'onion' ? choose(['red-onion', 'onion']) : species;
        return { species, cultivar, min, max, count: 2 };
    });
    const space = key => beds.reduce((sum, row) => sum + row[key] * row.count, 0);
    const target = range(0.31, 0.75);
    while (space('min') + target * (space('max') - space('min')) < bedWidth) {
        const spare = bedWidth - space('min');
        const candidates = beds.filter(row => row.min <= spare);
        if (!candidates.length) break;
        // Prefer short runs. This also keeps the leafy crops in pairs
        // or small staggered groups so that the front heads remain visible.
        const shortest = Math.min(...candidates.map(row => row.count * row.min));
        choose(candidates.filter(row => row.count * row.min <= shortest + 48)).count++;
    }
    const fill = (bedWidth - space('min')) / (space('max') - space('min'));
    let left = 222;
    return beds.map(({ species, cultivar, min, max, count }) => {
        const width = min + fill * (max - min);
        const x = left + width * count / 2;
        left += width * count;
        return { species, cultivar, x, width, count };
    });
}

export function plantRow(row, add, { choose, range }) {
    const { species, cultivar, width, count } = row;
    const leaf = greens.includes(species);
    const long = species === 'carrot' || species === 'parsnip';
    const [low, high] = species === 'potato' ? [101, 123] : long ? [102, 131] : leaf ? [80, 102]
        : species === 'leek' ? [94, 119] : [78, 105];
    const slope = choose([-1, 1]);
    for (let i = 0; i < count; i++) {
        const x = row.x + (i - (count - 1) / 2) * width;
        const y = leaf ? range(676, 686) + (i % 2 ? slope : -slope) * 6 : range(671, species === 'potato' ? 675 : 677);
        add(species, x + range(-2.5, 2.5), y, width, range(low, high), { cultivar, row });
    }
}
