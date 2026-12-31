import { gardenRandom } from '../garden/planting.js';

// A round has one flowering season. It links the shape of the opening,
// climbing plants, the dominant colour of the bank and the light behind it.
// Companion plants, individual leaves and animal families keep their own seeds.
export const seasons = [
    {
        name: 'orchids', flower: ['orchids', 'passionflower', 'powderPuff'],
        opening: [152, 286], fruit: ['lobster', 'cacao'], climber: ['wreath', 'orchid'],
        shade: '#243e5c', light: '#ffedca', mist: '#ffe4ed', rain: 0.48
    },
    {
        name: 'fruit', flower: ['bromeliad', 'torchGinger', 'heliconia'],
        opening: [217, 344], fruit: ['acai', 'cacao'], climber: ['flame', 'orchid'],
        shade: '#304829', light: '#ffea9f', mist: '#fff8cc', rain: 0.55
    },
    {
        name: 'mist', flower: ['orchids', 'bromeliad', 'powderPuff'],
        opening: [74, 184], fruit: ['acai', 'lobster'], climber: ['orchid', 'wreath'],
        shade: '#093756', light: '#ecfbff', mist: '#c4edff', rain: 0.39
    },
    {
        name: 'sun', flower: ['passionflower', 'heliconia', 'torchGinger'],
        opening: [117, 334], fruit: ['cacao', 'lobster'], climber: ['flame', 'wreath'],
        shade: '#064241', light: '#fff6c9', mist: '#dcf6eb', rain: 0.45
    }
];

export function seasonFor(seed) {
    const random = gardenRandom(seed ^ 0xabcd35a1);
    return seasons[Math.floor(random() * seasons.length)];
}

// Again should give a new view even on the same three sounds. Keep only
// the previous seed per map in this game session, so no player data is saved.
export function freshSeed(seed, previous) {
    if (previous === undefined) return seed;
    const last = seasonFor(previous);
    const next = gardenRandom(seed);
    while (seasonFor(seed) === last) seed = Math.floor(next() * 2 ** 32);
    return seed;
}
