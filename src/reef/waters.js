import { planReef } from './layout.js';

export const waters = ['lagoon', 'mangroves', 'passage'];
export const waterFor = seed => waters[seed % waters.length];

// Deal three different waters, looking for a new reef profile and guest
// in each one. Keep all three choices in the seed for saved rounds.
export function reefDeck(random, saved) {
    const recent = [];
    function remember(seed, plan) {
        recent.unshift({ water: waterFor(seed), guest: plan.guest, design: plan.design });
        if (recent.length > 3) recent.pop();
        return seed;
    }
    if (saved != null) remember(saved, planReef(9, saved));
    return () => {
        const available = waters.filter(w => !recent.slice(0, 2).some(p => p.water === w));
        const water = waters.indexOf(available[Math.floor(random() * available.length)]);
        let best;
        for (let i = 0; i < 20; i++) {
            const seed = Math.floor(random() * Math.floor(2 ** 32 / 3)) * 3 + water;
            const plan = planReef(9, seed);
            const score = recent.reduce((cost, p, j) => cost + (p.design === plan.design ? 3 - j : 0)
                + (p.guest === plan.guest ? [12, 7, 3][j] : 0), 0);
            if (!best || score < best.score) best = { plan, seed, score };
            if (score === 0) break;
        }
        return remember(best.seed, best.plan);
    };
}
