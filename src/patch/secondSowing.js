// Reuse the bed spacing and supports. Move each annual on to its next
// variety as a whole row, keeping distinct tomatoes and peppers distinct.
// The permanent fruit trees, canes and grapevine keep their architecture.
const rotation = {
    carrot: ['carrot', 'purple-carrot'],
    onion: ['onion', 'red-onion'],
    potato: ['potato', 'red-potato'],
    tomato: ['tomato', 'gold-tomato', 'roma-tomato'],
    pepper: ['pepper', 'gold-pepper', 'orange-pepper'],
    pumpkin: ['pumpkin', 'butternut'],
    courgette: ['courgette', 'green-courgette']
};

export function nextSowing(plot, season) {
    if (plot.woody || ['blueberry', 'redcurrant', 'raspberry', 'strawberry'].includes(plot.species)) return plot;
    const choices = rotation[plot.species];
    const cultivar = choices ? choices[(choices.indexOf(plot.cultivar) + season) % choices.length] : plot.cultivar;
    return { ...plot, cultivar, seed: (plot.seed + Math.imul(season, 0x9e3779b9)) >>> 0 };
}

// The spray moves out from the greenhouse, down both sides to the roots.
// Slower crops can begin first and finish after the quick salad leaves.
export function wateringTime({ x, y, row, species }) {
    const fast = ['radish', 'lettuce', 'turnip'].includes(species);
    const delay = y < 330 ? Math.abs(x - 672) * 2 : row ? 1800 + Math.abs(x - 672) : 1280 + (y - 330);
    return { delay, duration: fast ? 2630 : row ? 3540 : 4550 };
}

