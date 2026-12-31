import { gardenRandom, GARDEN_WIDTH as WIDTH } from '../garden/planting.js';

// A dominant flower, its companion and the leafy plants that recur between them.
// The river, overhanging fruit and the inhabitants vary independently.
const drifts = [
    ['heliconia', 'bromeliad', 'broadleaf'],
    ['orchids', 'passionflower', 'fern'],
    ['bromeliad', 'orchids', 'broadleaf'],
    ['passionflower', 'heliconia', 'fern'],
    ['orchids', 'heliconia', 'broadleaf'],
    ['heliconia', 'orchids', 'fern']
];

const birds = ['toucan', 'macaw', 'parrot', 'blue-macaw'];
const climbers = ['capuchin', 'monkey', 'sloth'];
const frogs = ['blue-frog', 'tree-frog', 'red-frog'];
const mammals = ['capybara', 'tapir', 'armadillo', 'coati', 'anteater', 'jaguar', 'otter', 'fawn'];

// The shore slopes away towards both buttress roots. Follow the arc of the
// painted waterline, leaving some dry sand between the pads and the plants.
function waterline(x) {
    return 735 - 136 * ((x - WIDTH / 2) / (WIDTH / 2)) ** 2;
}

export function planJungle(total, seed) {
    const random = gardenRandom(seed);
    const range = (a, b) => a + (b - a) * random();
    const pick = list => list[Math.floor(random() * list.length)];
    const shuffle = list => {
        const copy = [...list];
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [copy[i], copy[j]] = [copy[j], copy[i]];
        }
        return copy;
    };
    const opening = [];
    const arrivals = [];
    const greenery = [];
    const [flower, companion, foliage] = pick(drifts);
    const flowerMix = [flower, flower, companion, foliage, 'broadleaf', 'fern'];
    const overhang = shuffle(['lobster', 'cacao', 'orchid', 'spray']);
    const [first, second, third] = shuffle(birds);
    const [monkey, friend] = shuffle(climbers);
    const [small, bright, tiny] = shuffle(frogs);
    const leadingSide = pick([1, -1]);
    const swingSide = pick([-1, 0, 1]);
    const riverBend = pick([-1, 0, 1, 'both']);
    const make = (kind, bed, x, y, width, height, details) => ({
        kind, bed, x, y, width, height, seed: Math.floor(random() * 4294967296), ...details
    });

    // The upper branches stay on either side of the falls. Lower ones stay
    // close to the trunk, outside the entire envelope of a rotated picture.
    for (const side of [leadingSide, -leadingSide]) {
        const fromEdge = dx => side === 1 ? dx : WIDTH - dx;
        const lead = side === leadingSide;
        const wide = range(310, 468);
        const high = make('branch', 'back', fromEdge(0), side === 1 ? range(130, 175) : range(178, 199),
            wide, 105, { side, swing: swingSide === side, guest: lead ? first : pick([second, friend]), fruit: overhang.pop() });
        (lead ? opening : arrivals).push(high);
        arrivals.push(make('branch', 'side', fromEdge(0), range(364, 393), range(125, 145), 105,
            { side, guest: lead ? monkey : third, fruit: overhang.pop() }));

        if (riverBend === side || riverBend === 'both') {
            const riverbank = make('sandbar', 'distance', fromEdge(range(428, 506)),
                range(190, 209), range(174, 243), range(68, 122));
            greenery.push(riverbank);
        }

        // The canopy edge draws its own scalloped silhouette on each side.
        let x = -15;
        const reach = range(345, 564);
        while (x < reach) {
            const width = range(135, 215);
            const height = x < 125 ? range(103, 164) : range(48, 98);
            const vine = make('vine', 'front', fromEdge(x + width / 2), 0, width, height,
                { fruit: pick(['lobster', 'cacao', 'spray', 'orchid', null]) });
            (x < 0 ? opening : greenery).push(vine);
            x += width * 0.88;
        }
        // Epiphytes take root in pockets on the two trunks.
        greenery.push(make(pick([companion, 'bromeliad']), 'side', fromEdge(28), range(269, 298), 146, range(89, 126)));
        greenery.push(make(lead ? 'palm' : 'fanPalm', 'side', fromEdge(37), range(575, 625), 194, range(156, 211)));
        opening.push(make('broadleaf', 'near', fromEdge(43), 764, 226, range(134, 206)));
        greenery.push(make(pick([flower, 'heliconia']), 'front', fromEdge(54), 720, 178, range(141, 196)));
        const pool = make('pool', 'bank', fromEdge(range(105, 113)), range(471, 487), range(96, 117), 55,
            { guest: lead ? bright : small, side });
        (lead ? arrivals : opening).push(pool);
    }

    // Reserve clearings for families first. A larger gap between them can
    // support an extra stand of palms or a cluster of smaller plants.
    const residents = shuffle(mammals);
    const sites = random() < 0.52
        ? [range(253, 367), range(951, 1090)]
        : [range(258, 325), range(577, 765), range(1023, 1086)];
    const nursery = pick(sites);
    for (const x of sites) {
        const family = x === nursery;
        const width = family ? 197 : range(126, 152);
        const y = Math.min(752, waterline(x) + 34);
        const side = x < WIDTH / 2 ? 1 : -1;
        arrivals.push(make('clearing', 'front', x, y, width, range(106, 131),
            { side, guest: residents.pop(), family }));
    }
    const shoreSide = pick([-1, 1]);
    arrivals.push(make('wader', 'bank', shoreSide === 1 ? 111 : WIDTH - 111, 625,
        108, 105, { side: shoreSide, guest: pick(['egret', 'spoonbill']) }));
    arrivals.push(make('clearing', 'front', shoreSide === 1 ? WIDTH - 104 : 104, 651,
        118, 79, { side: -shoreSide, guest: 'iguana' }));

    const gaps = [142, ...sites, WIDTH - 142];
    for (let i = 1; i < gaps.length; i++) {
        const start = gaps[i - 1];
        const span = gaps[i] - start;
        const count = Math.max(1, Math.round(span / range(109, 141)));
        const crest = Math.floor(random() * count);
        for (let n = 0; n < count; n++) {
            const x = start + span * (n + range(0.4, 0.6)) / count;
            const y = Math.min(766, waterline(x) + range(23, 53));
            const tall = crest === n && span > 245;
            const kind = tall ? pick([flower, 'palm', 'fanPalm']) : pick(flowerMix);
            const width = Math.max(115, Math.min(224, span / count * range(1.32, 1.72)));
            const height = Math.min(y - 587, tall ? range(147, 184) : range(87, 132));
            greenery.push(make(kind, 'front', x, y, width, height));
        }
    }

    // Cover the foreground seam with low leaves in varied drifts, allowing
    // feet to nestle into the foliage without hiding a face.
    for (let x = range(103, 160); x < WIDTH - 89; x += range(91, 129)) {
        const nearGuest = sites.some(g => Math.abs(x - g) < 73);
        greenery.push(make(nearGuest ? foliage : pick(flowerMix), 'near', x, 782,
            range(120, 180), nearGuest ? range(42, 53) : range(65, 98)));
    }

    // Use separate stretches of open water. Give the frog the clearest
    // sight line over the bank, away from families and tall flower spikes.
    const echo = make('passionflower', 'front', pick([463, 878]), 755, 187, 156);
    const avoid = [...sites, echo.x, ...greenery.filter(p => p.height > 128 && p.y > 600).map(p => p.x)];
    const clearance = x => Math.min(...avoid.map(other => Math.abs(other - x)));
    const pads = shuffle([285, 540, 794, 1048]).slice(0, pick([2, 3, 4])).map(center => {
        const candidates = Array.from({ length: 9 }, () => center + range(-34, 34));
        return candidates.reduce((a, b) => clearance(a) > clearance(b) ? a : b);
    });
    pads.sort((a, b) => clearance(b) - clearance(a));
    for (const [i, x] of pads.entries()) {
        const y = i === 0 ? range(624, 635) : range(602, 626);
        const width = i === 0 ? range(113, 140) : range(95, 140);
        const pool = make('pool', 'bank', x, y, width, 47, { guest: i === 0 ? tiny : null, side: x < 672 ? 1 : -1 });
        (i === 0 ? arrivals : greenery).push(pool);
    }

    const answers = Array.from({ length: total }, () => []);
    if (!total) return { opening, answers };
    answers[0].push(echo);
    // Distribute wildlife evenly, interleaving another part of the riverbank
    // every time. One seed per patch keeps later rewards independent of timing.
    shuffle(arrivals).forEach((patch, i) => {
        const slot = Math.floor((i + 1) / (arrivals.length + 1) * total);
        answers[slot].push(patch);
    });
    const queue = shuffle(greenery);
    const slots = [...answers.filter(a => !a.length), ...answers.filter(a => a.length)];
    for (const [i, patch] of queue.entries()) slots[i % total].push(patch);
    return { opening, answers };
}
