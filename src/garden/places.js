// A seed is also a portable address for a garden. Reserving the remainder
// lets the tour choose a landscape without putting a second choice in saves.
export const places = [
    {
        id: 'downs', name: 'Rolling hills', light: 'day', warmth: 0.14, peaks: [1, 2, 3],
        styles: ['meadow', 'cottage', 'spring'],
        flush: ['dogRose', 'cornflower', 'tigerLily'],
        ornaments: ['hive', 'barrow', 'birdbath', 'wateringCan']
    },
    {
        id: 'coast', name: 'Lighthouse bay', light: 'sea', warmth: -0.22, peaks: [1, 2],
        styles: ['spires', 'lace', 'prairie'],
        flush: ['passionflower', 'cornflower', 'dogRose'],
        ornaments: ['rockery', 'wateringCan', 'hive', 'barrow']
    },
    {
        id: 'woodland', name: 'Woodland glade', light: 'shade', warmth: -0.35, peaks: [1, 3],
        styles: ['blue', 'jewels', 'spring'],
        flush: ['tigerLily', 'dogRose', 'passionflower'],
        ornaments: ['toadstool', 'rockery', 'hive', 'birdbath']
    },
    {
        id: 'valley', name: 'Lavender valley', light: 'gold', warmth: 0.47, peaks: [2, 3],
        styles: ['prairie', 'meadow', 'jewels'],
        flush: ['passionflower', 'tigerLily', 'dogRose'],
        ornaments: ['barrow', 'hive', 'birdbath', 'wateringCan']
    }
];

// Keep the original six seed slots so links and saved rounds in surviving
// settings retain their planting. Old alpine and night slots now open at
// the coast and in the woodland respectively.
const slots = [0, 1, 1, 2, 3, 2];
export const placeFor = seed => places[slots[(seed >>> 0) % slots.length]];

export function seedIn(place, random = Math.random) {
    const count = Math.floor(2 ** 32 / slots.length);
    return Math.floor(random() * count) * slots.length + slots.indexOf(places.indexOf(place));
}

// The decks of landscapes and endings are independent. Starting over with
// the same sounds can grow a very different garden even after a few rounds.
export function gardenDeck(random, start) {
    let last = start == null ? null : placeFor(start);
    let left = places.filter(p => p !== last);
    return () => {
        if (!left.length) left = [...places];
        const options = left.filter(p => p !== last);
        last = options[Math.floor(random() * options.length)];
        left.splice(left.indexOf(last), 1);
        return seedIn(last, random);
    };
}
