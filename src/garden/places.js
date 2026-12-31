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
        id: 'alps', name: 'Alpine lake', light: 'mist', warmth: -0.1, peaks: [2, 3, 4],
        styles: ['spring', 'spires', 'blue'],
        flush: ['cornflower', 'dogRose', 'tigerLily'],
        ornaments: ['rockery', 'toadstool', 'wateringCan', 'birdbath']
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
    },
    {
        id: 'dusk', name: 'Firefly meadow', light: 'dusk', warmth: -0.52, peaks: [1, 2, 4],
        styles: ['lace', 'blue', 'cottage'],
        flush: ['passionflower', 'cornflower', 'tigerLily'],
        ornaments: ['lantern', 'toadstool', 'barrow', 'birdbath']
    }
];

export const placeFor = seed => places[(seed >>> 0) % places.length];

export function seedIn(place, random = Math.random) {
    const count = Math.floor(2 ** 32 / places.length);
    return Math.floor(random() * count) * places.length + places.indexOf(place);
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
