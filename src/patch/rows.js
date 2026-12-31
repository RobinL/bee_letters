import { GARDEN_WIDTH } from '../garden/planting.js';

export const roots = ['carrot', 'parsnip', 'radish', 'beet', 'turnip'];
export const greens = ['lettuce', 'cabbage', 'purple', 'broccoli', 'cauliflower', 'chard'];

// Minimum centre spacing and maximum painted width, in garden units.
// Leave room for an onion's leaves and for a whole family of potatoes.
const spacing = {
    carrot: [54, 56], parsnip: [58, 61], radish: [58, 62], beet: [62, 67], turnip: [64, 68],
    leek: [66, 56], garlic: [62, 62], onion: [64, 66], potato: [102, 104]
};
const leafy = [88, 98];
const bedStart = 240; // Keep the end plants clear of the trailing squash.
const bedWidth = GARDEN_WIDTH - 2 * bedStart;
const groupGap = 10;
const minPlants = 7, maxPlants = 12;

// Measure the fitted landscape in CSS pixels, independent of pixel density.
// Keep the same planting through a rotation, a reload and the next sowing.
export function frontTarget(displayWidth, saved) {
    if (Number.isInteger(saved) && saved >= minPlants && saved <= maxPlants) return saved;
    // Start with seven on a 360px phone, then add a plant per 120px.
    const extra = Math.round((displayWidth - 360) / 120);
    return Math.max(minPlants, Math.min(maxPlants, minPlants + extra));
}

export function rowsFor({ choose, shuffle }, palette, target = maxPlants) {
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
        const [minPitch, maxWidth] = spacing[species] ?? leafy;
        const cultivar = species === 'carrot' ? choose(palette.carrots)
            : species === 'beet' ? choose(['beet', 'beet', 'gold-beet'])
            : species === 'cauliflower' ? choose(['cauliflower', 'cauliflower', 'romanesco'])
            : species === 'potato' ? choose(['potato', 'red-potato'])
            : species === 'onion' ? choose(['red-onion', 'onion']) : species;
        return { species, cultivar, minPitch, maxWidth, count: 1 };
    });

    // Keep every variety. The first root is picked automatically at the
    // start of harvest, so always leave a second example for the child.
    const firstRoot = beds.find(row => roots.includes(row.species));
    firstRoot.count++;
    let plants = beds.length + 1;
    let spare = bedWidth - groupGap * (beds.length - 1)
        - beds.reduce((sum, row) => sum + row.minPitch * row.count, 0);
    while (plants < target) {
        const candidates = beds.filter(row => row.minPitch <= spare);
        if (!candidates.length) break;
        const shortest = Math.min(...candidates.map(row => row.minPitch * row.count));
        const next = choose(candidates.filter(row => row.minPitch * row.count <= shortest + 24));
        next.count++;
        spare -= next.minPitch;
        plants++;
    }
    // Distribute spare soil evenly. Wider spaces must not stretch the
    // vegetables, their roots or the shadows back into their neighbours.
    let left = bedStart;
    return beds.map(({ species, cultivar, minPitch, maxWidth, count }) => {
        const pitch = minPitch + spare / plants;
        const width = Math.min(maxWidth, pitch - 14);
        const x = left + pitch * count / 2;
        left += pitch * count + groupGap;
        return { species, cultivar, x, pitch, width, count };
    });
}

export function plantRow(row, add, { choose, range }) {
    const { species, cultivar, width, pitch, count } = row;
    const leaf = greens.includes(species);
    const long = species === 'carrot' || species === 'parsnip';
    const [low, high] = species === 'potato' ? [101, 123] : long ? [102, 131] : leaf ? [80, 102]
        : species === 'leek' ? [94, 119] : [78, 105];
    const slope = choose([-1, 1]);
    for (let i = 0; i < count; i++) {
        const x = row.x + (i - (count - 1) / 2) * pitch;
        const y = leaf ? range(676, 686) + (i % 2 ? slope : -slope) * 6 : range(671, species === 'potato' ? 675 : 677);
        add(species, x + range(-1.5, 1.5), y, width, range(low, high), { cultivar, row });
    }
}
