import { gardenRandom, GARDEN_WIDTH as WIDTH } from '../garden/planting.js';
import { seasonFor } from './seasons.js';

// A dominant flower, its companion and the leafy plants that recur between them.
// The river, overhanging fruit and the inhabitants vary independently.
const drifts = [
    ['heliconia', 'bromeliad', 'broadleaf'],
    ['orchids', 'passionflower', 'fern'],
    ['bromeliad', 'orchids', 'broadleaf'],
    ['passionflower', 'heliconia', 'fern'],
    ['orchids', 'heliconia', 'broadleaf'],
    ['powderPuff', 'orchids', 'fern'],
    ['torchGinger', 'bromeliad', 'broadleaf'],
    ['heliconia', 'powderPuff', 'fern'],
    ['bromeliad', 'torchGinger', 'fern'],
    ['orchids', 'torchGinger', 'broadleaf']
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

// Keep the entire jump in open water between the adult silhouettes. On
// a family patch the parent stands on the outside, the young much lower.
// Reserve another 12 pixels either side of the first bloom for its tendrils.
function frogChannel(visitors, echo) {
    const adults = visitors.filter(p => p.kind === 'clearing' && p.guest !== 'iguana');
    const spans = adults.map(p => {
        const x = p.family ? p.x - p.width * p.side * 0.16 : p.x;
        const radius = p.width * (p.family ? 0.34 : 0.5);
        return { left: x - radius, right: x + radius };
    });
    const margin = echo.width / 2 + 12;
    spans.push({ left: echo.x - margin, right: echo.x + margin });
    spans.sort((a, b) => a.left - b.left);
    const channels = spans.slice(1).map((next, i) => {
        const start = spans[i].right;
        return { x: (start + next.left) / 2, width: next.left - start };
    });
    return channels.reduce((a, b) => a.width > b.width ? a : b);
}

export function planJungle(total, seed, background = 'river') {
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
    const season = seasonFor(seed);
    const [flower, companion, foliage] = pick(drifts.filter(([lead]) => season.flower.includes(lead)));
    const accents = ['powderPuff', 'torchGinger', 'orchids', 'heliconia', 'bromeliad'];
    const accent = pick(accents.filter(name => name !== flower && name !== companion));
    const flowerMix = [flower, flower, companion, accent, foliage, 'broadleaf', 'fern'];
    const overhang = shuffle(['lobster', 'cacao', 'orchid', 'spray']);
    const climber = pick(season.climber);
    const fruit = pick(season.fruit);
    const openingWidth = range(...season.opening);
    const openingCentre = WIDTH / 2 + range(-0.35, 0.35) * openingWidth;
    const skylight = { x: openingCentre, width: openingWidth };
    const [first, second, third] = shuffle(birds);
    const [monkey, friend] = shuffle(climbers);
    const [small, bright, tiny] = shuffle(frogs);
    const leadingSide = pick([1, -1]);
    const swingSide = pick([-1, 0, 1]);
    const antSide = -(swingSide || leadingSide);
    const riverBend = pick([-1, 0, 1, 'both']);
    const make = (kind, bed, x, y, width, height, details) => ({
        kind, bed, x, y, width, height, seed: Math.floor(random() * 4294967296), ...details
    });

    // The upper branches stay on either side of the falls. Lower ones stay
    // close to the trunk, outside the entire envelope of a rotated picture.
    for (const side of [leadingSide, -leadingSide]) {
        const fromEdge = dx => side === 1 ? dx : WIDTH - dx;
        const lead = side === leadingSide;
        const wide = range(331, 449);
        const high = make('branch', 'back', fromEdge(0), side === 1 ? range(145, 173) : range(171, 187),
            wide, 105, { side, swing: swingSide === side, ants: side === antSide,
                guest: lead ? first : pick([second, friend]), fruit: overhang.pop() });
        (lead ? opening : arrivals).push(high);
        arrivals.push(make('branch', 'side', fromEdge(0), range(364, 393), range(125, 145), 105,
            { side, guest: lead ? monkey : third, fruit: overhang.pop() }));

        if (riverBend === side || riverBend === 'both') {
            const riverbank = make('sandbar', 'distance', fromEdge(range(428, 506)),
                range(190, 209), range(174, 243), range(68, 122));
            greenery.push(riverbank);
        }

        // A dark crown grows in from each trunk. Above the perch keep the
        // festoon shallow. Let the last vine trail down beside the animal,
        // making a different skylight over the falls in every round.
        const reach = fromEdge(openingCentre) - openingWidth / 2;
        const shoulder = wide * 0.68;
        const crown = make('crown', 'back', fromEdge(0), 0,
            Math.min(reach - 72, range(326, 456)), range(94, 148), { side });
        (lead ? greenery : opening).push(crown);
        const edge = range(169, 205);
        const end = Math.min(shoulder + range(91, 148), reach - 96);
        function arch(start, stop, height, form, fruit) {
            const x = fromEdge((start + stop) / 2);
            return make('vine', 'front', x, 0, stop - start, height, { side, form, fruit });
        }
        opening.push(arch(-38, edge, range(141, 189), 'crown', lead ? fruit : climber));
        greenery.push(arch(edge - 62, end + 26, high.y - 104, 'bridge', null));
        const length = reach - end;
        const cascade = length > 188 && random() < 0.58;
        if (cascade) {
            const divide = end + length * range(0.43, 0.64);
            greenery.push(arch(end - 25, divide + 12, range(105, 157), 'loop', lead ? climber : fruit));
            greenery.push(arch(divide - 34, reach, range(57, 93), 'tips', climber));
        } else {
            greenery.push(arch(end - 32, reach, range(82, 123), 'loop', lead ? climber : fruit));
        }
        // Epiphytes take root in pockets on the two trunks.
        greenery.push(make(lead ? companion : 'bromeliad', 'side', fromEdge(28), range(269, 298), 146, range(89, 126)));
        greenery.push(make(lead ? 'palm' : 'fanPalm', 'side', fromEdge(37), range(575, 625), 194, range(156, 211)));
        opening.push(make('broadleaf', 'near', fromEdge(43), 764, 226, range(134, 206)));
        greenery.push(make(lead ? flower : accent, 'front', fromEdge(54), 720, 178, range(141, 196)));
        const pool = make('pool', 'bank', fromEdge(range(105, 113)), range(471, 487), range(96, 117), 55,
            { guest: lead ? bright : small, side });
        (lead ? arrivals : opening).push(pool);
    }

    // Some crowns meet above the waterfall. Hang a long, loose garland
    // across the gap while keeping the lowest tassel above the falls.
    if (openingWidth < 202) {
        greenery.push(make('vine', 'front', openingCentre, 0, openingWidth + range(170, 246),
            range(73, 99), { form: 'garland', fruit: climber, side: leadingSide }));
    }

    // Reserve clearings for families first. A larger gap between them can
    // support an extra stand of palms or a cluster of smaller plants.
    const residents = shuffle(background === 'canopy'
        ? mammals.filter(name => name !== 'otter' && name !== 'capybara') : mammals);
    if (background === 'creek') {
        // Leave an opening for one resident of the shallows in every marsh.
        const resident = pick(['capybara', 'otter', 'tapir']);
        residents.splice(residents.indexOf(resident), 1);
        residents.push(resident);
    }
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

    // Reserve a place for the very first match, too. Put its flower in
    // the widest clearing so it is still visible after the last answer.
    const gaps = [146, ...sites, WIDTH - 146];
    const spans = gaps.slice(1).map((end, i) => end - gaps[i]);
    const gap = spans.indexOf(Math.max(...spans));
    const echoX = gaps[gap] + spans[gap] * range(0.42, 0.58);
    const echo = make('passionflower', 'front', echoX, Math.min(waterline(echoX) + 35, 759), 184, 157);
    gaps.splice(gap + 1, 0, echoX);
    for (let i = 1; i < gaps.length; i++) {
        const start = gaps[i - 1];
        const span = gaps[i] - start;
        const count = Math.max(1, Math.round((span - 70) / range(93, 126)));
        const crest = Math.floor(random() * count);
        for (let n = 0; n < count; n++) {
            const x = start + 33 + (span - 66) * (n + range(0.42, 0.58)) / count;
            const y = Math.min(766, waterline(x) + range(23, 52));
            const room = Math.min(x - start, gaps[i] - x);
            const tall = crest === n && room > 110;
            const kind = tall ? pick([flower, companion, 'palm', 'fanPalm']) :
                room < 74 ? foliage : pick(flowerMix);
            const width = Math.max(86, Math.min(room * 1.55, 208, span / count * range(1.15, 1.6)));
            const height = Math.min(y - 587, room * 1.24, tall ? range(146, 178) : range(92, 131));
            greenery.push(make(kind, 'front', x, y, width, height));
        }
    }

    // Cover the foreground seam with low leaves in varied drifts, allowing
    // feet to nestle into the foliage without hiding a face.
    for (let x = range(103, 160); x < WIDTH - 89; x += range(91, 129)) {
        const nearGuest = sites.some(g => Math.abs(x - g) < (g === nursery ? 106 : 76));
        greenery.push(make(nearGuest ? foliage : pick(flowerMix), 'near', x, 782,
            range(120, 180), nearGuest ? range(42, 53) : range(65, 98)));
    }

    const visitors = arrivals.filter(p => p.kind === 'clearing' || p.kind === 'wader');
    const channel = frogChannel(visitors, echo);
    // Reserve the closest stretch for the frog. Pick the remaining rafts
    // in clear water and give each lily the less crowded end of its raft.
    const bank = greenery.filter(p => p.bed === 'front' && p.y > 600);
    const avoid = [...sites, echo.x, ...bank.filter(p => p.height > 128).map(p => p.x)];
    const clearance = x => Math.min(...avoid.map(other => Math.abs(other - x)));
    const centres = [285, 540, 794, 1048];
    const pads = centres.map(center => {
        const candidates = Array.from({ length: 9 }, () => center + range(-34, 34));
        return candidates.reduce((a, b) => clearance(a) > clearance(b) ? a : b);
    });
    const indices = centres.map((_, i) => i);
    const distance = i => Math.abs(channel.x - centres[i]);
    const slot = indices.reduce((a, b) => distance(a) < distance(b) ? a : b);
    const other = shuffle(indices.filter(i => i !== slot)).slice(0, pick([1, 2, 3]));

    // The pads sit at -0.19 and 0.49 of the raft width. Centre the jump,
    // with the frog looking towards the flower earned on the first match.
    const frogY = range(624, 635);
    const span = Math.min(range(113, 140), channel.width * 0.9);
    const facing = channel.x < echo.x ? 1 : -1;
    const frogX = channel.x - facing * span * 0.15;
    arrivals.push(make('pool', 'bank', frogX, frogY, span, 47, { guest: tiny, side: facing }));
    for (const plant of bank) {
        if (Math.abs(plant.x - channel.x) > span * 0.53 + plant.width / 2) continue;
        plant.height = Math.min(plant.height, plant.y - frogY - 18);
    }
    for (const i of other) {
        const edge = frogX + 182 * (i - slot);
        const x = i < slot ? Math.min(pads[i], edge) : Math.max(pads[i], edge);
        const y = range(602, 626);
        const width = range(95, 140);
        const side = clearance(x - width * 0.19) > clearance(x + width * 0.19) ? 1 : -1;
        greenery.push(make('pool', 'bank', x, y, width, 47, { guest: null, side }));
    }

    // Keep the dense hem of leaves, with a dip in front of each visitor.
    // The youngster stands on the inward side and has a much lower face.
    for (const plant of [...opening, ...greenery]) {
        if (plant.bed !== 'near') continue;
        for (const visitor of visitors) {
            const dx = plant.x - visitor.x;
            const gap = Math.abs(dx) - visitor.width / 2;
            if (gap > plant.width / 2) continue;
            const child = visitor.family && visitor.side * dx > 0;
            const cover = visitor.guest === 'iguana' || visitor.kind === 'wader' ? 32 : child ? 5 : 17;
            const rise = Math.max(0, gap - plant.width * 0.1) * 0.6;
            plant.height = Math.min(plant.height, plant.y - visitor.y + cover + rise);
        }
    }

    const answers = arrangeRewards(total, echo, arrivals, greenery, shuffle, pick);
    return { opening, answers, skylight };
}

function arrangeRewards(total, echo, arrivals, greenery, shuffle, pick) {
    const answers = Array.from({ length: total }, () => []);
    if (!total) return answers;
    answers[0].push(echo);
    // Distribute wildlife evenly, interleaving another part of the riverbank
    // every time. One seed per patch keeps later rewards independent of timing.
    shuffle(arrivals).forEach((patch, i) => {
        const slot = Math.floor((i + 1) / (arrivals.length + 1) * total);
        answers[slot].push(patch);
    });
    // Space canopy rewards out, preferring matches that have no animal yet.
    const vines = shuffle(greenery.filter(p => p.kind === 'vine'));
    for (let i = 0; i < vines.length; i++) {
        const target = (i + 0.5) * total / vines.length;
        const gap = answers.reduce((best, reward, n) => {
            if (reward.length) return best;
            return best == null || Math.abs(n - target) < Math.abs(best - target) ? n : best;
        }, null);
        answers[gap ?? Math.floor(target)].push(vines[i]);
    }
    // Finish each reward with neighbours of the main attraction. Choose
    // new ground for the next petal instead of staying in one corner.
    const queue = shuffle(greenery.filter(p => p.kind !== 'vine'));
    const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    let previous = echo;
    for (const reward of answers) {
        if (!reward.length) {
            const far = queue.filter(p => distance(p, previous) >= 376);
            const next = pick(far.length ? far : queue);
            reward.push(next);
            queue.splice(queue.indexOf(next), 1);
        }
        previous = reward[0];
    }
    for (const patch of queue) {
        const cost = reward => 1600 * reward.length + distance(reward[0], patch);
        const slot = answers.reduce((a, b) => cost(a) < cost(b) ? a : b);
        slot.push(patch);
    }
    return answers;
}
