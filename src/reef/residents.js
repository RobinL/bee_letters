import { WIDTH } from './layout.js';
import { randomStream } from './random.js';

const arrivals = [0.06, 0.22, 0.37, 0.52, 0.68, 0.8, 0.92];
const families = ['butterfly', 'tang', 'parrot', 'longnose'];
const unsuitable = new Set(['urchin', 'clam', 'crab', 'star']);

function territory(patch) {
    const side = patch.y < 599;
    const x = side ? (patch.x < WIDTH / 2 ? 78 : WIDTH - 78) : Math.max(117, Math.min(WIDTH - 117, patch.x));
    const y = side ? Math.max(192, patch.y - patch.height * 0.72)
        : Math.max(620, Math.min(635, patch.y - patch.height * 0.84));
    return { patch, x, y, side };
}

// Reserve homes in planting order, so a quick chain of matches or a
// resumed round results in the same neighbours. A resident needs a clear
// patrol near its shelter and a way back there when alarmed. Give priority
// to the newly grown patch and to appropriate host anemones.
export function planResidents(plan, seed) {
    const random = randomStream(seed ^ 0xeae3);
    const first = Math.floor(random() * families.length);
    const sites = plan.opening.filter(p => !unsuitable.has(p.species)).map(territory);
    const homes = new Map();
    let family = 0, horse = seed % 3 === 0, clown = true;
    const total = plan.answers.length;
    for (const [index, group] of plan.answers.entries()) {
        for (const p of group) if (!unsuitable.has(p.species)) sites.push(territory(p));
        if (homes.size === arrivals.length || (index + 1) / total < arrivals[homes.size]) continue;
        let best, score = -1;
        for (const site of sites) {
            let room = 510;
            for (const other of homes.values()) room = Math.min(room, Math.hypot(other.x - site.x, other.y - site.y));
            if (room < 170) continue;
            const host = clown && site.patch.species === 'anemone';
            const fresh = group.includes(site.patch);
            // Prefer a mix of low and high ledges over a line near the sand.
            const rank = room + (host ? 630 : 0) + (fresh ? 320 : 0) + (horse && site.side ? 90 : 0) + random() * 60;
            if (rank > score) {
                best = site;
                score = rank;
            }
        }
        if (!best) continue;
        let kind;
        if (best.patch.species === 'anemone' && clown) {
            kind = 'clown';
            clown = false;
        } else if (horse && best.side && homes.size) {
            kind = 'seahorse';
            horse = false;
        } else kind = families[(first + family++) % families.length];
        homes.set(group[0], { ...best, kind, phase: random() * 2 * Math.PI,
            pace: 0.37 + 0.28 * random(), size: 66 + 20 * random() });
    }
    return homes;
}
