import { randomStream } from './random.js';

export const WIDTH = 1344;
export const HEIGHT = 768;

// Keep a spot for each picture, including while a child is moving it.
// The five centres can vary vertically across the whole clear channel.
// Horizontal jitter is bounded so even the widest pulses cannot touch.
export const BUBBLE_RADIUS = 76;

export function bubblePosition({ minX, maxX, minY, maxY }, items, random = Math.random, radius = BUBBLE_RADIUS) {
    const step = (maxX - minX) / 4;
    const jitter = (step - 2 * radius * 1.05) / 2;
    const free = [0, 1, 2, 3, 4].filter(index =>
        items.every(item => Math.round((item.originalX - minX) / step) !== index));
    const slot = free[Math.floor(random() * free.length)];
    const left = Math.max(minX, minX + step * slot - jitter);
    const right = Math.min(maxX, minX + step * slot + jitter);
    return { x: left + random() * (right - left), y: minY + random() * (maxY - minY) };
}

// Reserve the same five positions through resizes and saved rounds. Allow
// room for the largest landscape pictures (146 rather than 130 pixels).
export function bubbleSlots(seed) {
    const random = randomStream(seed ^ 0x8723bc51);
    const radius = BUBBLE_RADIUS * 146 / 130;
    const bounds = { minX: 256, maxX: WIDTH - 256, minY: 322, maxY: 470 };
    const items = [];
    return Array.from({ length: 5 }, () => {
        const { x, y } = bubblePosition(bounds, items, random, radius);
        items.push({ originalX: x });
        return { x, y, radius };
    });
}

// The drifting pearl picks up an accent from this reef's palette.
const paints = {
    salmon: 0xf1a083, honey: 0xeac16c, rose: 0xde8d93, plum: 0xb78db2,
    lilac: 0xa8a5cd, opal: 0x73bdb8, lime: 0xb0c773, peach: 0xf0c09a,
    pink: 0xe4a9b6, sky: 0x8fc2ce
};

// Large framework corals, their smaller neighbours and the associated colours.
const habitats = [
    ['antler fan table', 'anemone brain sponge', 'salmon honey plum opal peach'],
    ['harp sponge staghorn', 'finger anemone plate', 'plum rose peach honey sky'],
    ['candelabra table staghorn', 'brain plate sponge', 'honey salmon lilac lime opal'],
    ['carnation fan table', 'sponge anemone brain', 'rose peach sky salmon opal'],
    ['antler sponge fan', 'anemone finger brain', 'peach plum opal honey pink'],
    ['carnation finger fan', 'plate brain anemone', 'lilac pink lime peach salmon'],
    ['candelabra staghorn plate', 'sponge brain table', 'salmon opal honey rose lilac'],
    ['harp fan sponge', 'anemone finger plate', 'honey rose lilac opal peach']
];
const squat = new Set(['brain', 'anemone', 'table', 'plate']);
const animals = ['clam', 'star', 'urchin', 'crab'];

export function planReef(total, seed) {
    const random = randomStream(seed);
    const pick = list => list[Math.floor(random() * list.length)];
    const range = (a, b) => a + (b - a) * random();
    const [crowns, low, palette] = pick(habitats).map(group => group.split(' '));
    const shelves = [];
    const opening = [];
    const rewards = [];
    const fringe = [];
    const finale = [];
    const rocks = [];
    const seeds = new Set();

    // Prefer a different silhouette and colour where two neighbours touch.
    function place(list, species, x, y, width, height) {
        const neighbours = [...rewards, ...opening, ...finale].filter(p => Math.hypot(x - p.x, y - p.y) < (width + p.width) * 0.68);
        const different = (choices, key) => choices.filter(value => neighbours.every(p => p[key] !== value));
        const type = Array.isArray(species) ? pick(different(species, 'species')) ?? pick(species) : species;
        const choices = [...palette.slice(0, 2), ...palette];
        const shade = pick(different(choices, 'shade')) ?? pick(palette);
        const patch = {
            x, y, width, height: squat.has(type) ? Math.min(height, width * range(0.57, 0.83)) : height,
            species: type, shade, colour: paints[shade], seed: Math.floor(random() * 4294967296)
        };
        // Some animal textures use the host seed as part of their key.
        while (seeds.has(patch.seed)) patch.seed = (patch.seed + 1) >>> 0;
        seeds.add(patch.seed);
        list.push(patch);
        return patch;
    }

    // Each side is a different stack of ledges. A tall wall on one side
    // looks out across the channel to a lower, more widely stepped reef.
    const high = pick([0, 1]);
    for (const side of [0, 1]) {
        const at = d => side ? WIDTH - d : d;
        const start = (high === side ? 224 : 304) + range(-22, 36);
        const count = high === side ? 5 : 4;
        for (let i = 0; i < count; i++) {
            const y = start + (638 - start) * i / (count - 1) + range(-13, 13);
            const reach = range(73, 111) + (i % 2 ? 29 : 0);
            const width = Math.min(range(115, 170), 2 * reach);
            const x = at(reach - width * 0.43);
            shelves.push({ x: at(10), y, width: reach * 2, height: range(124, 175) });
            const height = i ? range(94, 138) : Math.min(y - 80, range(149, 207));
            place(rewards, i % 2 ? low : crowns, x, y, width, height);
            place(i % 2 ? opening : fringe, pick(['ribbons', 'kelp']), at(reach - 24), y + 12, 58, range(63, 97));
        }
    }

    // The foreground ridge falls away around the channel. Vary its profile
    // and divide the available space before choosing the mature silhouettes.
    const channel = range(425, 920);
    const spread = range(200, 345);
    const rim = x => 681 + 59 * Math.exp(-(((x - channel) / spread) ** 2)) + 9 * Math.sin(x / 53);
    const bays = pick([8, 9, 10]);
    let edge = 0;
    for (let i = 0; i < bays; i++) {
        const end = (i + 1) * WIDTH / bays + (i === bays - 1 ? 0 : range(-23, 23));
        const x = (edge + end) / 2;
        const width = (end - edge) * range(1.02, 1.18);
        const y = rim(x);
        const bank = Math.min(x, WIDTH - x) + width / 2 < 156;
        const height = bank ? range(146, 210) : Math.min(y - 570, range(118, 178));
        place(rewards, i === 2 || i === bays - 2 ? crowns[0] : crowns, x, y, width, height);
        shelves.push({ x, y, width: width * 1.22, height: 130 });
        // Lower corals and fronds root between the big colonies.
        if (i) {
            const base = Math.min(749, rim(edge) + 46);
            place(rewards, low, edge, base, range(91, 131), range(79, 110));
            place(i % 3 ? fringe : opening, pick(['kelp', 'ribbons']), edge - 44, base - 4, 76, range(72, 104));
        }
        edge = end;
    }

    // Stagger one of each small animal between the nearest coral heads.
    const stride = WIDTH / 12;
    const offset = Math.floor(random() * 3);
    // Save room among the smaller colonies for two encrusting mounds
    // hosting tube worms. Neither host hides one of the four animals.
    const hosts = [1, 7].map(start => pick([start, start + 1, start + 2].filter(i => i % 3 !== offset)));
    const worm = Math.floor(random() * 4);
    for (let i = 0; i < 12; i++) {
        const x = (i + range(0.34, 0.66)) * stride;
        if (i % 3 === offset) {
            const species = animals[(Math.floor(i / 3) + offset) % animals.length];
            const wide = species === 'clam' || species === 'crab';
            place(rewards, species, x, 755, wide ? 114 : 77, wide ? 75 : 69);
        } else if (hosts.includes(i)) {
            const mound = place(rewards, 'porites', x, 762, range(100, 119), range(66, 74));
            mound.worm = (worm + hosts.indexOf(i)) % 4;
        } else {
            place(i % 2 ? fringe : opening, i % 2 ? low : ['finger', 'plate', 'anemone'],
                x, 778, range(98, 143), range(68, 90));
        }
    }
    // Move a few mature colonies into the opening view, including one
    // on either side, so it's recognisably a reef even before the first drag.
    for (const x of [0, WIDTH, channel]) {
        const index = rewards.findIndex(p => Math.abs(p.x - x) < 125 && p.y > 335 && p.y < 750);
        if (index >= 0) opening.push(...rewards.splice(index, 1));
    }

    // When the last picture leaves, grow out into the open channel. A
    // single pinnacle, double bommies, an arch or a broad crescent frames the guest.
    const design = pick(['pinnacle', 'twins', 'crescent', 'arch']);
    function placeArch() {
        const x = pick([range(411, 510), range(834, 933)]);
        const width = range(482, 587);
        const y = range(383, 424);
        rocks.push({ arch: true, x, y, width, height: 735 - y, seed });
        for (let i = -3; i <= 3; i++) {
            const foot = x + i * width * 0.138;
            const base = y + i * i * 13;
            place(finale, i % 2 ? crowns : low, foot, base, range(112, 147), range(83, 161));
            if (Math.abs(i) === 3) place(finale, low, foot, base + 95, 150, 118);
        }
    }
    if (design === 'arch') placeArch();
    const centres = design === 'arch' ? [] : design === 'twins' ? [range(268, 359), range(956, 1080)]
        : [design === 'crescent' ? channel : pick([range(325, 484), range(860, 1006)])];
    for (const x of centres) {
        const wide = design === 'crescent';
        const n = wide ? 5 : 3;
        for (let i = 0; i < n; i++) {
            const d = i - (n - 1) / 2;
            const foot = x + d * (wide ? 130 : 90);
            const y = wide ? 616 - d * d * 12 : 536 + Math.abs(d) * 51;
            const main = place(finale, d ? [...low, ...crowns] : [crowns[0], 'fan', 'staghorn'], foot, y,
                d || wide ? 161 : 216, wide ? range(98, 141) : d ? 145 : range(182, 235));
            rocks.push({ x: foot, y, seed: main.seed, width: main.width * 1.24, height: 213 });
            place(finale, i % 2 ? 'kelp' : low, foot + 42, y + 58, 121, 96);
        }
    }

    // Choose an obvious first reward, then move around the scene. Keep
    // small discoveries with nearby colonies, even on short rounds.
    const available = rewards.slice(), order = [];
    const count = rewards.length;
    let last;
    while (available.length) {
        const scores = available.map(p => last
            ? Math.min(610, Math.hypot(last.x - p.x, last.y - p.y)) + range(0, 494)
            : p.width * p.height * range(0.63, 1));
        const [patch] = available.splice(scores.indexOf(Math.max(...scores)), 1);
        order.push(patch);
        last = patch;
    }
    // Keep the old routes intact when a cuttlefish does not visit.
    const visitor = pick(['turtle', 'manta', 'whaleShark', 'octopus']);
    const guest = seed % 5 === 1 ? 'cuttlefish' : visitor;
    const jellies = random() < 0.53 ? {
        x: high ? 191 : WIDTH - 187,
        arrival: Math.ceil(total * range(0.29, 0.64))
    } : null;
    // Long rounds get extra small corals in the widest remaining gaps.
    // Score their visible tips, accounting for taller neighbours in front.
    // Choose these after the finale and guest, so the same seed still
    // gives the same garden of corals for a short or a long round.
    const extras = total - count;
    for (let i = 0; i < extras; i++) {
        const gaps = Array.from({ length: 24 }, () => {
            const x = range(35, WIDTH - 35);
            const y = range(Math.max(650, rim(x) - 18), 757);
            const space = Math.min(...[...rewards, ...opening, ...fringe].map(p => {
                const dx = Math.abs(x - p.x) - p.width * 0.28;
                const dy = Math.abs(y - p.y);
                return p.y >= y && p.y - p.height < y - 34 ? dx : Math.hypot(dx, dy);
            }));
            return { x, y, space };
        });
        const { x, y } = gaps.sort((a, b) => b.space - a.space)[0];
        const patch = place(rewards, ['sponge', 'finger', 'kelp', 'ribbons'], x, y, 71, 74);
        const at = 1 + i + Math.floor((i + 0.5) * (count - 1) / extras);
        order.splice(at, 0, patch);
    }

    const answers = Array.from({ length: total }, () => []);
    if (total) order.forEach((p, i) => answers[Math.floor(i * total / order.length)].push(p));
    for (const patch of fringe) {
        if (!total) break;
        const cost = answers.map(group => Math.min(...group.map(p => Math.hypot(p.x - patch.x, p.y - patch.y)))
            + group.length * 68);
        answers[cost.indexOf(Math.min(...cost))].push(patch);
    }
    // Leave the entire scalloped shell in reach, including when the
    // clam is right on the left bank. Give an adjacent worm mound room
    // before reserving the cleaner's route on its opposite side.
    const clam = rewards.find(p => p.species === 'clam');
    if (clam) {
        clam.x = Math.max(clam.x, 64);
        clam.height = 81;
        for (const p of [...rewards, ...opening, ...fringe]) {
            if (p === clam) continue;
            const dx = p.x - clam.x;
            const separation = (clam.width + p.width) / 2 + 2;
            if (Math.abs(dx) >= separation) continue;
            if (p.worm != null) p.x = clam.x + Math.sign(dx) * separation;
            else if (p.y > 729) {
                p.y = 710 + 26 * Math.abs(dx) / separation;
                p.height = Math.min(p.height, 140);
            }
        }
    }
    // Keep a sandy clearing beside one of the mounds. The four animals
    // keep their spots. The shrimp walks towards the other neighbour,
    // backed by shorter corals with their feet set further up the beach.
    const hostsInOrder = rewards.filter(p => p.worm != null);
    if (hostsInOrder.length) {
        const direction = x => (Math.floor(x / stride) + 1) % 3 === offset ? -1 : 1;
        const chosen = hostsInOrder[seed & 1];
        const host = chosen.x < 192 && direction(chosen.x) < 0 ? hostsInOrder[1] : chosen;
        host.cleaner = direction(host.x);
        const run = host.x + host.cleaner * 94;
        for (const p of [...shelves, ...opening, ...rewards, ...fringe]) {
            if (Math.abs(p.x - run) > 74 || p.y < 718) continue;
            p.y = 711;
            p.height = Math.min(p.height, 140);
        }
    }
    return { seed, channel, shelves, opening, answers, finale, design, rocks, guest, jellies };
}
