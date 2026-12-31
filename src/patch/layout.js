import { gardenRandom } from '../garden/planting.js';

export const roots = ['carrot', 'radish', 'beet'];
export const greens = ['lettuce', 'cabbage', 'purple'];

function shuffle(values, random) {
    const result = [...values];
    for (let i = result.length - 1; i; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// A short round still includes several separate answers between germination
// and picking. Fast crops can finish while the later ones are still flowering.
function schedule(plots, total, random) {
    const answers = Array.from({ length: total }, () => []);
    const order = shuffle(plots.filter(p => !p.companion), random);
    const first = order.findIndex(p => roots.includes(p.species) || p.species === 'pumpkin');
    [order[0], order[first]] = [order[first], order[0]];
    const lastSow = Math.min(total - 1, Math.floor(total * 0.53), order.length - 1);
    order.forEach((plot, i) => {
        plot.start = Math.floor(i * (lastSow + 1) / order.length);
    });
    // Sort by likely harvest date, then spread maturity over the second
    // half of the round. Every match sows or finishes at least one crop.
    const harvest = order.map(plot => {
        const fast = ['radish', 'lettuce'].includes(plot.species);
        return { plot, date: plot.start + total * ((fast ? 0.3 : 0.55) + random() * 0.18) };
    }).sort((a, b) => a.date - b.date);
    const days = total - lastSow - 1;
    harvest.forEach(({ plot }, i) => {
        plot.end = lastSow + Math.ceil((i + 1) * days / harvest.length);
    });
    for (const plot of [...order, ...plots.filter(p => p.companion)]) {
        if (plot.companion) {
            plot.start = Math.floor(random() * (lastSow + 1));
            plot.end = Math.min(total - 1, plot.start + Math.ceil(total * (0.36 + random() * 0.35)));
        }
        const span = plot.end - plot.start;
        const stages = [0.17, 0.32, 0.48, 0.61, 0.71, 0.81, 0.92, 1];
        stages.forEach((t, j) => {
            const at = plot.start + Math.ceil(span * j / (stages.length - 1));
            const last = answers[at].at(-1);
            if (last?.plot === plot) last.t = t;
            else answers[at].push({ plot, t, sow: !j });
        });
    }
    // Always lead with a sowing if there is one. Otherwise water a growing crop.
    for (const steps of answers) steps.sort((a, b) =>
        Number(a.plot.companion) - Number(b.plot.companion) || Number(b.sow) - Number(a.sow));
    return answers;
}

// Positions in the 1344 × 768 greenhouse painting. Tall plants stand behind
// their neighbours, with the door, sky above the controls and lawn kept clear.
export function planPatch(total, seed) {
    const random = gardenRandom(seed);
    const range = (lo, hi) => lo + (hi - lo) * random();
    const choose = list => list[Math.floor(random() * list.length)];
    const plots = [];
    function add(species, x, y, width, height, options = {}) {
        plots.push({ species, x, y, width, height, seed: Math.floor(random() * 2 ** 32), ...options });
    }
    const vines = shuffle(['pea', 'bean'], random);
    const pots = shuffle(['tomato', 'pepper', 'aubergine'], random);
    const flower = () => choose(['marigold', 'borage', 'daisy']);
    for (const right of [false, true]) {
        const x = a => right ? 1344 - a : a;
        const bushes = shuffle(['tomato', 'pepper', 'aubergine'], random);
        const trellis = choose(right ? [0, 2] : [0, 1, 2]);
        const row = right ? [128, 260, 417] : [128, 300, 475];
        row.forEach((cx, i) => {
            const y = (i ? 219 : 236) + range(-3, 3);
            const headroom = right && i !== 2 ? y - 87 : y - 25;
            const climb = i === trellis;
            const height = Math.min(headroom, climb ? range(185, 222) : range(139, 184));
            add(climb ? vines.pop() : bushes.pop(), x(cx + range(-8, 8)), y,
                climb ? 216 : height, height);
        });
        add(bushes.pop(), x(81), 291, 148, range(118, 152));
        // Low companions fill the spaces between plants, including along the boards.
        for (const a of [28, 135, 211, 356, right ? 444 : 527]) {
            add(flower(), x(a + range(-12, 12)), a < 50 ? 343 : a < 160 ? 245 : 228,
                87, range(35, 76), { companion: true });
        }
        add(pots.pop(), x(96), range(435, 458), 176,
            range(133, 175), { pot: true });
        add('sunflower', x(range(68, 91)), 654, 142, range(151, 223), { companion: true });
        add(flower(), x(184), 651, 114, range(95, 149), { companion: true });
        add('pumpkin', x(range(126, 142)), range(689, 711), 282, range(122, 154));
    }

    // Each row is a single variety, with its own spacing, height & leaf angles.
    const rows = shuffle([...roots, ...greens], random);
    const gaps = [0, ...rows.slice(1).map(() => range(-14, 14)), 0];
    rows.forEach((species, i) => {
        const left = 221 + i * 150 + gaps[i];
        const span = 150 + gaps[i + 1] - gaps[i];
        const root = roots.includes(species);
        const count = root ? (species === 'carrot' ? 4 : 3) : 2;
        for (let j = 0; j < count; j++) {
            const x = left + span * ((j + 0.5) / count) + range(-4, 4);
            const y = root ? range(669, 677) : range(673, 695) + 25 * j;
            const height = species === 'carrot' ? range(104, 137) : root ? range(72, 105) : range(75, 93);
            add(species, x, y, span / count, height);
        }
        add(flower(), left + range(0, 28), 646, 83, range(68, 125), { companion: true });
    });
    const drift = (x, y, w, h, species) => add(species, x, y, w, h, { companion: true, border: true });
    const herbs = ['chives', 'nasturtium', 'chamomile'];
    for (const right of [false, true]) {
        const x = a => right ? 1344 - a : a;
        for (const centre of [73, 206, 345, right ? 435 : 488]) {
            drift(x(centre), centre < 90 ? 256 : 229, range(118, 157), range(26, 43), choose(herbs));
        }
        drift(x(42), 353, 119, 54, choose(herbs));
        drift(x(151), 552, 92, 35, choose(herbs));
        drift(x(44), 568, 124, 52, 'nasturtium');
        drift(x(84), 660, 144, 45, choose(herbs));
    }
    for (let x = 232; x < 1140; x += range(110, 174)) {
        drift(x, 656, range(113, 186), range(36, 61), choose(herbs));
    }
    const slots = shuffle(Array.from({ length: 5 }, (_, i) => ({
        x: 256 + 208 * i + range(-17, 17),
        y: (i % 2 ? 444 : 350) + range(-28, 26)
    })), random);
    return { plots, answers: schedule(plots, total, random), slots };
}
