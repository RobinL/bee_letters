import { gardenRandom } from '../garden/planting.js';
import { orchardKinds } from './orchard.js';
import { schedule } from './calendar.js';
import { plantRow, rowsFor } from './rows.js';

export { roots, greens } from './rows.js';

// Vary the skyline, harvest colours, companions and crop mix together.
// Each planting has a trained tree and a climbing crop. Corn and extra
// poles or a second tree compete for the remaining full-height places.
const plantings = [
    {
        name: 'orchard', trees: 2, vines: ['pea', 'bean'], corn: false,
        favourites: ['raspberry', 'blueberry'], trailers: ['pumpkin', 'courgette'],
        carrots: ['carrot', 'purple-carrot'], herbs: ['chives', 'chamomile'], flower: 'daisy'
    },
    {
        name: 'salad', trees: 1, vines: ['cucumber', 'pea'], corn: false,
        favourites: ['tomato', 'pepper'], trailers: ['courgette', 'watermelon'],
        carrots: ['carrot'], herbs: ['chives', 'nasturtium'], flower: 'marigold'
    },
    {
        name: 'summer', trees: 1, vines: ['bean', 'cucumber', 'grape'], corn: true,
        favourites: ['aubergine', 'tomato'], trailers: ['pumpkin', 'watermelon'],
        carrots: ['carrot', 'purple-carrot'], herbs: ['nasturtium', 'chamomile'], flower: 'borage'
    },
    {
        name: 'allotment', trees: 1, vines: ['pea', 'bean', 'cucumber', 'grape'], corn: true,
        favourites: ['pepper', 'raspberry'], trailers: ['courgette', 'pumpkin', 'watermelon'],
        carrots: ['purple-carrot'], herbs: ['chamomile', 'chives'], flower: 'marigold'
    }
];

// Separate streams keep the picture positions, calendar, architecture and
// individual plant seeds stable when detail in another layer changes.
function choices(seed) {
    const mixed = Math.imul(seed ^ seed >>> 16, 0x7feb352d);
    const random = gardenRandom(Math.imul(mixed ^ mixed >>> 15, 0x846ca68b));
    const range = (lo, hi) => lo + (hi - lo) * random();
    const choose = list => list[Math.floor(random() * list.length)];
    function shuffle(values) {
        const result = [...values];
        for (let i = result.length - 1; i > 0; i--) {
            const j = Math.floor(random() * (i + 1));
            [result[i], result[j]] = [result[j], result[i]];
        }
        return result;
    }
    return { range, choose, shuffle };
}

function backBeds(add, palette, { choose, shuffle, range }) {
    const trees = shuffle(orchardKinds).slice(0, palette.trees);
    if (trees.length === 2) trees[1] = choose([trees[1], 'grape']);
    const vines = shuffle(palette.vines).slice(0, palette.name === 'orchard' ? 1 : 2);
    // The greenhouse is off centre. The narrower bed on its right
    // takes two frames with room between them for a compact bush.
    const left = shuffle([0, 1, 2]);
    const right = shuffle([3, 5]);
    const places = Array(6);
    const first = choose([left, right]);
    const other = first === left ? right : left;
    places[first.pop()] = trees[0];
    places[other.pop()] = trees[1] ?? vines.pop();
    if (palette.corn) places[left.pop()] = 'sweetcorn';
    places[choose([left, right]).pop()] = vines.pop();
    const extras = shuffle(['tomato', 'aubergine', 'pepper', 'raspberry', 'blueberry', 'redcurrant']
        .filter(key => !palette.favourites.includes(key)));
    const berries = choose(['strawberry', 'strawberry', 'blueberry']);
    const pots = shuffle([berries, choose(['tomato', 'pepper', 'aubergine'])]);
    const shrubs = [...palette.favourites, ...extras.filter(key => !pots.includes(key)),
        ...extras.filter(key => pots.includes(key))];
    const bushes = shuffle(shrubs.slice(0, 8 - places.filter(Boolean).length));
    const tomatoes = shuffle(['tomato', 'gold-tomato', 'roma-tomato']);
    const peppers = shuffle(['pepper', 'gold-pepper', 'orange-pepper']);
    function variety(key) {
        if (key === 'tomato') return tomatoes.pop();
        if (key === 'aubergine') return choose(['aubergine', 'aubergine', 'striped-aubergine']);
        if (key === 'pepper') return peppers.pop();
        if (key === 'grape') return choose(['grape', 'green-grape']);
        return key;
    }
    for (const side of [0, 1]) {
        const x = a => side ? 1344 - a : a;
        // The outside frames can overhang the fence returns. Leave extra
        // shoulder room for fruiting bushes between the two tall frames.
        const row = side ? [97, 258, 419] : [118, 299, 474];
        row.forEach((centre, i) => {
            const kind = places[side * 3 + i];
            const species = kind ?? bushes.pop();
            const y = (i ? 219 : 228) + range(-3, 3);
            const woody = orchardKinds.includes(species) || species === 'grape';
            const support = !!kind && species !== 'sweetcorn';
            const frameWidth = side && species !== 'cucumber' ? 176 : 207;
            const w = woody ? range(175, side ? 182 : 211) : support ? frameWidth
                : species === 'sweetcorn' ? 165 : range(149, 175);
            const height = Math.min(y - 25, kind ? range(180, 204) : range(140, 173));
            add(species, x(centre + range(-6, 6)), y, w, height,
                { woody, support, pickSide: i === 0 ? (side ? -1 : 1) : 0, cultivar: variety(species) });
        });
        const short = bushes.pop();
        add(short, x(82), 314, 148, range(103, 112), { cultivar: variety(short) });
        const pot = pots.pop();
        add(pot, x(96), range(447, 458), 176, range(132, 147), { pot: true, cultivar: variety(pot) });
    }
}

const companions = {
    allotment: { spires: ['sunflower', 'sunflower', 'coneflower'], flowers: ['poppy', 'daisy', 'marigold'] },
    'potting-shed': { spires: ['hollyhock', 'dahlia', 'sunflower'], flowers: ['cosmos', 'dahlia', 'poppy'] },
    boathouse: { spires: ['cosmos', 'hollyhock', 'coneflower'], flowers: ['cornflower', 'daisy', 'borage'] }
};

function borders(add, palette, rows, { choose, range }, setting) {
    const { spires, flowers } = companions[setting];
    const tall = choose(spires);
    const short = choose(flowers);
    const accents = () => choose([short, short, palette.flower, ...flowers]);
    const flower = () => choose(['marigold', 'borage', 'daisy', palette.flower, palette.flower]);
    function drift(x, y, w, h, species) {
        const low = species === 'chives' && y <= 353;
        add(species, x, y, w, low ? Math.min(21, h) : h, { companion: true, border: true });
    }
    for (const right of [false, true]) {
        const x = a => right ? 1344 - a : a;
        for (const a of [28, 135, 211, 356, right ? 444 : 527]) {
            add(flower(), x(a + range(-12, 12)), a < 50 ? 343 : a < 160 ? 245 : 228,
                87, range(27, 42), { companion: true });
        }
        add(right ? choose(spires) : tall, x(range(68, 91)), 654, 142, range(151, 193), { companion: true });
        add(accents(), x(184), 651, 114, range(95, 137), { companion: true });
        for (const centre of [73, 206, 345, right ? 435 : 488]) {
            drift(x(centre), centre < 90 ? 256 : 229, range(118, 157), range(23, 33), choose(palette.herbs));
        }
        // Keep the return border below the last tomato on each truss.
        drift(x(42), 353, 119, 38, choose(palette.herbs));
        drift(x(151), 552, 92, 35, choose(palette.herbs));
        drift(x(44), 568, 124, 52, 'nasturtium');
        drift(x(84), 660, 144, 45, choose(palette.herbs));
    }
    const dill = choose(rows.filter(row => ['broccoli', 'cauliflower', 'cabbage', 'purple', 'lettuce', 'chard'].includes(row.species)));
    const basil = choose(rows.filter(row => row !== dill));
    for (const row of rows) {
        // Frame the vegetables with low, broken clumps. Tall herbs grow
        // only between groups, leaving the outline of each crown visible.
        const span = row.pitch * row.count;
        const edge = row.x - span / 2;
        if (row === dill || row === basil) {
            add(row === dill ? 'dill' : 'basil', edge, 626, 62, range(70, 90), { companion: true });
        } else {
            drift(edge, 638, range(58, 85), range(22, 35), choose(palette.herbs));
        }
    }
}

function beds(seed, target) {
    const plots = [];
    const plantSeed = gardenRandom(seed ^ 0x517cc1b7);
    function add(species, x, y, width, height, options = {}) {
        plots.push({ species, x, y, width, height, seed: Math.floor(plantSeed() * 2 ** 32), ...options });
    }
    const { choose, shuffle, range } = choices(seed);
    const palette = plantings[seed % plantings.length];
    backBeds(add, palette, choices(seed ^ 0x72964abe));
    const runners = shuffle(palette.trailers);
    for (const x of [range(128, 139), range(1205, 1216)]) {
        const species = runners.pop();
        const cultivar = species === 'pumpkin' ? choose(['pumpkin', 'pumpkin', 'butternut'])
            : species === 'courgette' ? choose(['green-courgette', 'courgette', 'pattypan']) : species;
        add(species, x, range(690, 704), 282, range(122, 154), { cultivar, depthY: 662 });
    }
    const front = choices(seed ^ 0x782df24a);
    const rows = rowsFor(front, palette, target);
    for (const row of rows) plantRow(row, add, front);
    return { plots, rows, palette, add };
}

// Deal each garden once per cycle. For replays, compare a handful of
// possible plantings before growing any stems or loading art. Favour
// less recent crops and named varieties still missing from this cycle.
// Only the chosen seed is needed to reproduce this round after a reload.
const settings = ['allotment', 'potting-shed', 'boathouse'];
const settingFor = seed => settings[Math.floor(seed / plantings.length) % settings.length];

export function patchDeck(random, savedSeed) {
    const recent = [];
    // A shuffled four-plan sequence walks through all three views before
    // the same pairing can repeat. Shuffle again after all twelve gardens.
    const order = [];
    const seen = new Set();
    const cycle = plantings.length * settings.length;
    let round = 0;
    function remember(seed, garden) {
        const { plots, palette } = garden;
        if (order.length < plantings.length) order.push(palette);
        for (const p of plots) seen.add(p.cultivar);
        round++;
        recent.unshift({ palette, setting: settingFor(seed), species: new Set(plots.map(p => p.species)),
            varieties: new Set(plots.map(p => p.cultivar)) });
        if (recent.length > 3) recent.pop();
        return seed;
    }
    if (savedSeed != null) remember(savedSeed, beds(savedSeed));
    return () => {
        if (round === cycle) {
            order.length = 0;
            round = 0;
            seen.clear();
        }
        let palette = order[round % plantings.length];
        if (!palette) {
            const options = plantings.filter(p => !order.includes(p) && p !== recent[0]?.palette);
            palette = options[Math.floor(random() * options.length)];
        }
        const index = plantings.indexOf(palette);
        // Reserve the next view before comparing crops. Four planting
        // plans and three locations allow twelve different combinations.
        const views = settings.filter(key => !recent.slice(0, 2).some(r => r.setting === key));
        const view = settings.indexOf(views[Math.floor(random() * views.length)]);
        let best;
        const trials = recent.length ? 20 : 1;
        for (let i = 0; i < trials; i++) {
            const seed = Math.floor(random() * Math.floor(2 ** 32 / cycle)) * cycle + view * plantings.length + index;
            const garden = beds(seed);
            let score = 0;
            for (const key of new Set(garden.plots.map(p => p.species))) {
                if (!recent.some(p => p.species.has(key))) score += 8;
                if (!recent[0]?.species.has(key)) score += 2;
            }
            for (const key of new Set(garden.plots.map(p => p.cultivar))) {
                if (!recent.some(p => p.varieties.has(key))) score++;
                if (!seen.has(key)) score += 9;
            }
            if (!best || score > best.score) best = { score, seed, garden };
        }
        return remember(best.seed, best.garden);
    };
}

// Reserve a clear circle for every picture, even the larger toys used on
// small screens. Staggered neighbours can sit closer across the lawn.
// Distribute the remaining space without moving a toy into either pot.
function pictures({ choose, shuffle, range }) {
    const path = choose([
        [-1, 1, -1, 1, -1], [-0.8, 0.4, 1, 0.25, -0.9],
        [-0.2, 1, -1, -0.6, 0.9], [-0.9, 0.9, 0, -1, 0.8]
    ]);
    const lift = choose([-1, 1]) * range(42, 55);
    const y = path.map(v => 392 + v * lift + range(-9, 9));
    const gaps = y.slice(1).map((value, i) => Math.sqrt(185 ** 2 - (value - y[i]) ** 2));
    const weights = gaps.map(() => range(0.54, 1.46));
    const sum = list => list.reduce((a, b) => a + b, 0);
    let x = range(263, 284);
    const spare = (1344 - x - range(263, 284) - sum(gaps)) / sum(weights);
    return shuffle(y.map((height, i) => {
        if (i) x += gaps[i - 1] + weights[i - 1] * spare;
        return { x, y: height };
    }));
}

export function planPatch(total, seed, target) {
    const { plots, rows, palette, add } = beds(seed, target);
    borders(add, palette, rows, choices(seed ^ 0xc340b238), settingFor(seed));
    const slots = pictures(choices(seed ^ 0x39636deb));
    const answers = schedule(plots, total, choices(seed ^ 0xb018b42c));
    return { plots, rows, planting: palette.name, setting: settingFor(seed), answers, slots };
}
