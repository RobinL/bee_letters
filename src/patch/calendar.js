import { roots } from './rows.js';

// Neighbours in a row germinate together. In a long game there may be
// more planting days than groups, so split the longest runs in two.
function batches(plots, days) {
    const groups = new Map();
    for (const plot of plots) {
        if (plot.companion) continue;
        const bed = plot.row ?? plot;
        if (!groups.has(bed)) groups.set(bed, []);
        groups.get(bed).push(plot);
    }
    const result = [...groups.values()];
    while (result.length < days) {
        const longest = result.reduce((a, b) => a.length >= b.length ? a : b);
        if (longest.length < 2) break;
        result.push(longest.splice(Math.ceil(longest.length / 2)));
    }
    return result;
}

function duration(plot) {
    if (['radish', 'lettuce'].includes(plot.species)) return 0.27;
    if (plot.woody || ['sweetcorn', 'pumpkin', 'watermelon'].includes(plot.species)) return 0.62;
    return plot.row ? 0.41 : 0.51;
}

const stages = [0.17, 0.32, 0.48, 0.61, 0.71, 0.81, 0.92, 1];

// The same seed produces the same layout for short and full rounds.
// Only the calendar changes. Sow on each early answer, and bring at
// least one crop to maturity on every subsequent answer.
export function schedule(plots, total, { shuffle, range }) {
    const answers = Array.from({ length: total }, () => []);
    const plantingDays = Math.ceil(total / 2);
    const groups = shuffle(batches(plots, plantingDays));
    const groupCount = groups.length;
    const order = [];
    // Start with a cutaway, then alternate distant areas of the garden.
    // In particular bring the fruit trees out of dormancy early.
    let last = groups.findIndex(([p]) => roots.includes(p.species));
    while (groups.length) {
        const group = groups.splice(last, 1)[0];
        const [p] = group;
        const start = Math.floor(order.length * plantingDays / groupCount);
        for (const member of group) member.start = start;
        order.push(group);
        let best = -Infinity;
        groups.forEach(([next], i) => {
            const score = Math.hypot(p.x - next.x, p.y - next.y) + (next.woody ? 800 : 0) + range(0, 540);
            if (score > best) {
                best = score;
                last = i;
            }
        });
    }
    const crops = order.flat();
    const harvest = crops.map(plot => ({
        plot, date: plot.start + total * (duration(plot) + range(0, 0.13))
    })).sort((a, b) => a.date - b.date);
    harvest.forEach(({ plot }, i) => {
        const day = plantingDays - 1 + Math.ceil((i + 1) * (total - plantingDays) / harvest.length);
        plot.end = Math.max(plot.start + 2, day);
    });
    // Plant drifts with their nearest edible neighbour. The first buds
    // open promptly so insects have somewhere to land early in the game.
    const companions = plots.filter(p => p.companion);
    for (const plot of companions) {
        const distance = p => Math.hypot(plot.x - p.x, plot.y - p.y);
        const neighbour = crops.reduce((a, b) => distance(a) < distance(b) ? a : b);
        plot.start = Math.max(0, neighbour.start - Math.floor(range(0, 3)));
        plot.end = Math.min(total - 1, plot.start + Math.ceil(total * range(0.36, 0.67)));
    }
    for (const plot of [...crops, ...companions]) {
        const span = plot.end - plot.start;
        stages.forEach((t, j) => {
            const at = plot.start + Math.ceil(span * j / (stages.length - 1));
            const last = answers[at].at(-1);
            if (last?.plot === plot) last.t = t;
            else answers[at].push({ plot, t, sow: !j });
        });
    }
    // Aim the flying seed or watering can at the visible event.
    const priority = step => step.plot.companion ? 3 : step.sow ? 0 : step.t === 1 ? 1 : 2;
    for (const steps of answers) steps.sort((a, b) => priority(a) - priority(b));
    return answers;
}
