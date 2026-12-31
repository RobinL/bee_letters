import { placeFor } from './places.js';

// Local coordinates in cottage.webp. These curves follow the visible soil,
// including the two edges of the winding path beside the shed.
export const GARDEN_WIDTH = 1344;
export const GARDEN_HEIGHT = 768;
export const ENDINGS = ['blossom', 'orchard', 'pond', 'windmill'];

// Deal each of the four once. Across the shuffle, keep the last scene
// from becoming the very next one the child grows.
export function endingDeck(random, resumedEnding) {
    let remaining = ENDINGS.filter(name => name !== resumedEnding), last = resumedEnding;
    return () => {
        if (!remaining.length) remaining = [...ENDINGS];
        const choices = remaining.filter(ending => ending !== last);
        last = choices[Math.floor(random() * choices.length)];
        remaining.splice(remaining.indexOf(last), 1);
        return last;
    };
}

export function gardenRandom(seed) {
    let state = seed;
    return () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return state / 4294967296;
    };
}

const fence = [[0, 310], [140, 266], [222, 246], [320, 231], [472, 217], [782, 203]];
const path = [[1040, 215], [1180, 249], [1344, 311]];
const rim = [[0, 642], [114, 717], [269, 756], [464, 750], [640, 768],
    [803, 753], [989, 721], [1051, 702], [1344, 753]];

function interpolate(points, x) {
    const index = points.findIndex(([end]) => x <= end);
    if (index < 0) return points.at(-1)[1];
    if (index === 0) return points[0][1];
    const [x0, y0] = points[index - 1];
    const [x1, y1] = points[index];
    return y0 + (y1 - y0) * (x - x0) / (x1 - x0);
}

// The first three species set the rhythm of the long drifts. Others appear
// in little pockets. A second, independent choice shapes the skyline.
const gardens = {
    meadow: {
        flowers: ['sunflower', 'poppy', 'queenAnne', 'daisy', 'coneflower', 'cosmos', 'columbine', 'hollyhock', 'daffodil'],
        creepers: ['nasturtium', 'jasmine'],
        ground: ['grass', 'primrose', 'lime'], accents: ['buttercup', 'daisy', 'poppy'],
        trees: ['apple', 'pear', 'rowan'], vines: ['honey', 'grape'], guests: ['rabbit', 'fox']
    },
    blue: {
        flowers: ['bluebell', 'delphinium', 'hydrangea', 'queenAnne', 'iris', 'foxglove', 'bleedingHeart', 'columbine', 'fritillary', 'pansy'],
        creepers: ['morningGlory', 'jasmine'],
        ground: ['fern', 'sage', 'oak'], accents: ['bluebell', 'lavender', 'daisy'],
        trees: ['willow', 'rowan', 'magnolia'], vines: ['wisteria', 'clematis'], guests: ['hedgehog', 'badger']
    },
    cottage: {
        flowers: ['rose', 'hollyhock', 'foxglove', 'cosmos', 'bleedingHeart', 'queenAnne', 'hydrangea', 'fuchsia', 'dahlia'],
        creepers: ['jasmine', 'morningGlory'],
        ground: ['hawthorn', 'oak', 'sage'], accents: ['lavender', 'tulip', 'daisy'],
        trees: ['cherry', 'apple', 'magnolia'], vines: ['rose', 'sweetPea'], guests: ['squirrel', 'rabbit']
    },
    spires: {
        flowers: ['iris', 'allium', 'lupin', 'redHotPoker', 'poppy', 'delphinium', 'sunflower', 'columbine'],
        creepers: ['morningGlory', 'nasturtium'],
        ground: ['iris', 'primrose', 'sage'], accents: ['bluebell', 'buttercup', 'tulip'],
        trees: ['pear', 'willow', 'cypress'], vines: ['wisteria', 'grape'], guests: ['fox', 'squirrel']
    },
    spring: {
        flowers: ['daffodil', 'tulip', 'fritillary', 'pansy', 'bluebell', 'daisy', 'allium', 'iris', 'columbine', 'bleedingHeart'],
        creepers: ['jasmine', 'morningGlory'],
        ground: ['lime', 'fern', 'hawthorn'], accents: ['tulip', 'bluebell', 'buttercup'],
        trees: ['cherry', 'pear', 'magnolia'], vines: ['sweetPea', 'rose'], guests: ['badger', 'hedgehog']
    },
    prairie: {
        flowers: ['coneflower', 'dahlia', 'redHotPoker', 'lupin', 'poppy', 'sunflower', 'allium', 'fuchsia'],
        creepers: ['nasturtium', 'morningGlory'],
        ground: ['grass', 'iris', 'oak'], accents: ['lavender', 'buttercup', 'poppy'],
        trees: ['cypress', 'rowan', 'apple'], vines: ['grape', 'honey'], guests: ['squirrel', 'fox']
    },
    lace: {
        flowers: ['cosmos', 'hydrangea', 'delphinium', 'queenAnne', 'daisy', 'bluebell', 'foxglove', 'columbine', 'fritillary', 'pansy'],
        creepers: ['morningGlory', 'jasmine'],
        ground: ['fern', 'grass', 'sage'], accents: ['lavender', 'daisy', 'bluebell'],
        trees: ['willow', 'magnolia', 'cypress'], vines: ['clematis', 'sweetPea'], guests: ['hedgehog', 'rabbit']
    },
    jewels: {
        flowers: ['lupin', 'dahlia', 'bleedingHeart', 'rose', 'tulip', 'coneflower', 'fuchsia', 'hollyhock', 'redHotPoker'],
        creepers: ['nasturtium', 'jasmine'],
        ground: ['hawthorn', 'primrose', 'fern'], accents: ['daisy', 'poppy', 'tulip'],
        trees: ['cherry', 'rowan', 'pear'], vines: ['rose', 'clematis'], guests: ['badger', 'fox']
    }
};

function shuffle(values, random) {
    const result = [...values];
    for (let i = result.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [result[i], result[j]] = [result[j], result[i]];
    }
    return result;
}

// Divide a run of free soil into clumps of unequal widths, without gaps.
function divide(start, end, count, range) {
    const widths = Array.from({ length: count }, () => range(0.74, 1.32));
    const scale = (end - start) / widths.reduce((a, b) => a + b);
    let x = start;
    return widths.map(weight => {
        const width = scale * weight;
        x += width;
        return { x: x - width / 2, width };
    });
}

// Look through the foreground towards the flower heads. Leave room for
// the lower buds too, and put finer silhouettes in the gaps between clumps.
function groundCover(patches) {
    const flowers = patches.filter(p => p.bed === 'front');
    const fringe = patches.filter(p => p.bed === 'near' && !p.web);
    for (const p of fringe) {
        for (const f of flowers) {
            if (Math.abs(f.x - p.x) < (p.width + f.width) * 0.46) {
                const clearance = p.y - f.y + f.height * 0.56;
                p.height = Math.min(p.height, Math.max(62, clearance / 1.3));
            }
        }
    }
    const planted = [];
    for (const detail of ['clock', 'fern', 'fern']) {
        let best = null;
        for (const p of fringe) {
            if (p.detail) continue;
            for (const dx of [-0.26, 0, 0.26]) {
                const x = p.x + p.width * dx;
                const gap = Math.min(...flowers.map(f => Math.abs(x - f.x) - f.width * 0.27));
                const spread = Math.min(x, GARDEN_WIDTH - x, ...planted.map(px => Math.abs(x - px) / 2));
                const score = gap + Math.min(125, spread) + 0.45 * p.height;
                if (!best || score > best.score) best = { p, x, score };
            }
        }
        best.p.detail = detail;
        best.p.shift = best.x - best.p.x;
        planted.push(best.x);
    }
}

// Post centres and the top edge of the planks in cottage.webp. Favour
// windows between mature crowns, with at least one runner on each side
// of the shed. The lateral shoots can meet but don't cover the feeder.
function trainFence(crowns, species, add, range) {
    function choose(posts, count, left, right, soil) {
        const chosen = [];
        while (chosen.length < count) {
            const candidates = posts.filter(p => !chosen.includes(p)).map(post => {
                const x = post[0];
                const light = Math.min(...crowns.map(p => Math.abs(p.x - x) - p.width / 2));
                const space = Math.min(280, ...chosen.map(([px]) => Math.abs(x - px)));
                return { post, score: Math.min(60, light) + space * 0.52 + range(0, 83) };
            });
            chosen.push(candidates.sort((a, b) => b.score - a.score)[0].post);
        }
        return chosen.map(([x, top], i) => {
            const y = interpolate(soil, x) - 14;
            const reach = side => Math.min(side < 0 ? x - left : right - x, range(86, 171),
                ...chosen.filter(([px]) => (px - x) * side > 0).map(([px]) => Math.abs(px - x) * 0.48));
            const west = reach(-1), east = reach(1);
            const patch = add('fence', 'creeper', x, y, y - top, west + east, species[i % 2]);
            patch.west = west;
            patch.east = east;
            return patch;
        });
    }
    const [first, ...others] = choose([[110, 80], [299, 91], [444, 97], [606, 100]],
        range(0, 1) < 0.4 ? 3 : 2, 32, 733, fence);
    const [right] = choose([[1137, 99], [1274, 97]], 1, 1065, 1320, path);
    right.species = species[1];
    return [first, right, ...others];
}

export function planGarden(total, seed, ending) {
    if (!total) return [];
    const habitat = placeFor(seed);
    const random = gardenRandom(seed);
    const pick = list => list[Math.floor(random() * list.length)];
    const range = (lo, hi) => lo + random() * (hi - lo);
    // Mix consecutive seeds before the first choice. Nearby addresses in
    // the same landscape should still deal a variety of palettes.
    const styles = habitat.styles;
    const style = gardens[styles[(Math.imul(seed, 0x9e3779b9) >>> 0) % styles.length]];
    const [lead, second, third] = shuffle(style.flowers.slice(0, 3), random);
    const [tree, companion, specimen] = shuffle(style.trees, random);
    const [vine, trailing] = shuffle(style.vines, random);
    const colour = habitat.warmth + range(-0.45, 0.45);
    const patches = [];
    function add(bed, kind, x, y, height, width, species) {
        // One arch of hearts or fan of bluebells reads well on its own.
        // Give distinctive silhouettes some space before repeating them.
        if (kind === 'flowers' && species !== 'echo') {
            const crowded = type => {
                const matching = patches.filter(p => p.kind === kind && type === p.species);
                if (type === 'bleedingHeart' && matching.length >= 3) return true;
                return matching.some(p => Math.hypot(x - p.x, y - p.y) < (type === 'bleedingHeart' ? 279 : 149));
            };
            if (crowded(species)) {
                species = shuffle(style.flowers, random).find(type => !crowded(type)) ?? species;
            }
        }
        const patch = {
            bed, kind, x, y, height, width, species,
            ground: pick(style.ground), accent: pick(style.accents),
            tint: colour * 0.72 + range(-0.28, 0.28),
            seed: Math.floor(random() * 4294967296)
        };
        patches.push(patch);
        return patch;
    }

    // Reserve a mature crown or a fan of climbing shoots before placing the
    // smaller plants. Tall neighbours cannot share the same stretch of fence.
    const skyline = pick([
        [vine, tree, companion], [tree, vine, trailing], [tree, companion, tree],
        [tree, vine], [vine, companion], [vine, trailing, vine]
    ]);
    const hanging = style.vines.includes(skyline[0]) ? random() < 0.76 : random() < 0.29;
    const bays = skyline.map(species => {
        const kind = style.trees.includes(species) ? 'tree' : 'climber';
        const width = kind === 'climber' ? range(127, 176)
            : species === 'cypress' ? 115 : species === 'pear' ? 162 : 215;
        return { species, kind, width };
    });
    // Frame the distant landmark between two mature plants. If three
    // broad trees would close the view, give that space to the other two.
    let free = 751 - bays.reduce((sum, bay) => sum + bay.width, 0);
    if (free < 147) free += bays.pop().width;
    const opening = Math.min(179, free - 39);
    const gaps = divide(0, free - opening, bays.length + 1, range);
    const frame = bays.length === 2 || random() < 0.42 ? 1 : 2;
    gaps[frame].width += opening;
    let lookout;
    let edge = 0;
    for (let i = 0; i < bays.length; i++) {
        const { species, kind, width } = bays[i];
        if (i === frame) lookout = edge + gaps[i].width / 2;
        edge += gaps[i].width;
        const x = edge + width / 2;
        const y = interpolate(fence, x) - 6;
        const height = kind === 'climber' ? Math.min(y - 26, range(153, 194))
            : Math.min(226, y - 5) * (i === 0 && hanging ? range(0.63, 0.72) : range(0.81, 1));
        const arch = kind === 'climber' && width > 149 && random() < 0.48;
        add('back', arch ? 'arch' : kind, x, y, height, width, species);
        edge += width;
    }
    if (hanging) {
        const reach = bays[0].kind === 'tree' ? range(170, 222) : range(235, 408);
        if (lookout > 229) add('back', 'bough', 0, 0, 155, Math.min(lookout - 68, reach), trailing);
    }
    if (random() < 0.74 || !bays.some(bay => bay.kind === 'tree')) {
        const x = range(1158, 1230);
        const y = interpolate(path, x) - 11;
        add('back', 'tree', x, y, Math.min(y - 64, range(137, 188)), 196, companion);
    }
    const shed = add('back', 'pots', 945, 214, 110, 210, pick(style.flowers));
    shed.lookout = lookout;
    shed.light = habitat.light;

    const crowns = patches.filter(p => ['tree', 'climber', 'arch'].includes(p.kind));
    const creepers = trainFence(crowns, shuffle(style.creepers, random), add, range);
    if (random() < 0.66) {
        // Glimpses of the next garden are most visible in a gap in the
        // skyline. Keep their edges clear of the roof and the birdhouse.
        const gaps = [[186, 358], [362, 540], [541, 654]].map(([a, b]) => range(a, b));
        const space = x => Math.min(Math.abs(x - lookout) - 108, ...crowns.map(p => Math.abs(p.x - x) - p.width * 0.5));
        const x = gaps.sort((a, b) => space(b) - space(a))[0];
        const width = Math.min(2 * (742 - x), 2 * (Math.abs(x - lookout) - 70), range(226, 354));
        if (width > 128) add('distance', 'grove', x, 101, range(48, 86), width, 'oak');
    }
    for (const [start, end, curve] of [[-4, 777, fence], [1063, 1350, path]]) {
        for (const { x, width } of divide(start, end, Math.round((end - start) / range(81, 105)), range)) {
            const y = interpolate(curve, x) + range(4, 15);
            const beneath = crowns.some(p => Math.abs(p.x - x) < p.width * 0.39);
            const trellis = creepers.some(p => Math.abs(p.x - x) < 64);
            const height = beneath ? range(51, 83) : trellis ? range(62, 87) : range(92, 151);
            const kind = beneath && random() < 0.62 ? 'understory' : 'flowers';
            const patch = add('back', kind, x, y, height, width,
                beneath ? pick(['fritillary', 'bluebell', 'columbine', 'daffodil', 'pansy']) : pick([second, third, pick(style.flowers)]));
            if (beneath) patch.ground = pick(['fern', 'sage', 'oak']);
            patch.skirt = x < 255 && kind === 'flowers';
        }
    }

    // A sweeping crest, paired mounds or a scalloped border. Each crest
    // has a dominant species, repeated in shorter sprays on its shoulders.
    const peaks = pick(habitat.peaks);
    const airy = habitat.id === 'coast' || habitat.id === 'alps';
    const shoulder = range(airy ? 77 : 96, airy ? 113 : 136);
    const mounds = divide(80, 1030, peaks, range).map(({ x, width }, i) => ({
        x: x + width * range(-0.31, 0.31),
        span: Math.min(248, width * range(0.18, airy ? 0.27 : 0.42)),
        top: range(174, 241),
        species: [lead, second, third][i % 3],
        ground: style.ground[i % 3]
    }));
    const front = divide(64, 1054, pick(airy ? [8, 10, 11] : [8, 9, 10]), range);
    const central = front.filter(({ x }) => x > 240 && x < 910);
    const gap = x => Math.min(...mounds.map(m => Math.abs(m.x - x)));
    const first = central.sort((a, b) => gap(b.x) - gap(a.x))[0];
    const drift = shuffle([second, third, ...style.flowers.slice(3)], random);
    let index = 0;
    for (const bed of front) {
        const { x, width } = bed;
        const y = interpolate(rim, x) + range(-5, 7);
        const mound = mounds.reduce((best, m) => Math.abs(m.x - x) < Math.abs(best.x - x) ? m : best);
        const peak = Math.exp(-0.5 * ((x - mound.x) / mound.span) ** 2);
        const height = Math.min(y - (x < 137 ? 462 : 542), shoulder + peak * (mound.top - shoulder) + range(-14, 14));
        const species = bed === first ? 'echo' : peak > 0.86 ? mound.species
            : height < 106 ? pick(['pansy', 'daffodil', 'tulip', 'bluebell']) : drift[index++ % drift.length];
        const group = add('front', 'flowers', x, y, bed === first ? 186 : height, width, species);
        if (peak > 0.3) group.ground = mound.ground;
        if (peak > 0.22 && peak < 0.87 && group.species !== mound.species && bed !== first) {
            group.spray = { species: mound.species, side: Math.sign(mound.x - x) };
        }
    }
    for (const { x, width } of divide(1047, 1349, pick([2, 3]), range)) {
        add('front', 'flowers', x, interpolate(rim, x) + 12, range(78, 128), width, pick([third, second]));
    }
    const near = divide(-8, 1360, pick([8, 9, 10]), range);
    for (const { x, width } of near) {
        const p = add('near', 'understory', x, range(780, 799), range(69, 110), width, pick(style.flowers));
        if (x === near[0].x) p.web = random() < 0.59;
    }
    groundCover(patches);

    // Two staggered runs of plants down the sides. Give the visiting animal
    // a clearing on the lawn-facing edge away from the hive and mushrooms.
    const guestLeft = random() < 0.5;
    const ornaments = shuffle(habitat.ornaments, random);
    if (habitat.id === 'dusk' && !ornaments.slice(0, 2).includes('lantern')) {
        ornaments[pick([0, 1])] = 'lantern';
    }
    for (const left of [true, false]) {
        const ys = left ? [352, 425, 501, 583, 667] : [497, 552, 599];
        const special = left === guestLeft ? (left ? 1 : 2) : Math.floor(range(1, ys.length - 1));
        for (const [i, base] of ys.entries()) {
            const feature = i === special;
            const x = feature ? range(81, 99) : range(26, 66);
            const height = left ? range(133, 211) : Math.min(range(106, 181), base - 391);
            const species = feature ? ornaments[left ? 0 : 1] : pick([lead, third, pick(style.flowers)]);
            add('side', feature ? 'ornament' : 'flowers', left ? x : GARDEN_WIDTH - x, base + range(-9, 9),
                height, range(83, 119), species);
        }
    }
    add('side', 'visitor', guestLeft ? 137 : 1209, guestLeft ? range(548, 594) : range(481, 498),
        74, 102, pick(style.guests));
    const stems = patches.filter(p => p.kind === 'flowers' && p.height > 110 && p.bed !== 'back');
    for (const p of shuffle(stems, random).slice(0, 4)) p.insect = pick(['snail', 'caterpillar']);

    // For long rounds fill the largest remaining spaces with low flowering
    // drifts. Look along the soil for gaps between existing stems.
    const detail = p => p.kind === 'understory' || p.kind === 'grove';
    const main = patches.filter(p => !detail(p) && p.kind !== 'creeper');
    const extra = patches.filter(detail);
    while (main.length < total) {
        const candidates = Array.from({ length: 18 }, () => {
            const [bed, curve, from, to] = pick([['front', rim, 52, 1322], ['back', fence, 39, 748],
                ['back', path, 1093, 1308]]);
            const x = range(from, to);
            const y = interpolate(curve, x) + (bed === 'front' ? 10 : 14);
            const clearance = Math.min(...main.map(p => Math.hypot(x - p.x, y - p.y)));
            return { x, y, bed, clearance };
        });
        const { x, y, bed } = candidates.sort((a, b) => b.clearance - a.clearance)[0];
        main.push(add(bed, 'drift', x, y, bed === 'front' ? 97 : 58, 67, pick(['echo', second, third])));
    }

    const answers = sequence(main, extra, total, random);
    // The first seed still lands on the echo flower. Unfurl one vine
    // alongside it, then work across the fence over the first fifth.
    creepers.forEach((patch, i) => {
        const index = Math.floor(total * 0.2 * i / (creepers.length - 1));
        answers[index].splice(index === 0 ? 1 : 0, 0, patch);
    });
    planRevisits(answers, gardenRandom(answers[0][0].seed ^ 0x9b56ace1), habitat.flush);
    // Decide after planting the borders so the tour can change just the
    // centre of the scene without re-rolling a single flower or animal.
    const last = answers.at(-1);
    last[0].ending = ending ?? pick(ENDINGS);
    if (last[0].ending === 'pond') {
        plantPool(last, add, pick, range, { lead, second, third, specimen, vine, companion, guestLeft });
    }
    return answers;
}

// Reserve the early, broadest clumps for plants that flower in several
// flushes. Store the exact answers on each plant so timing, motion settings
// and the arrival of a pollinator can't change what the child grows.
function planRevisits(answers, random, flush) {
    const beds = answers.flat().filter(p => p.bed === 'front' && p.x < 1054 && p.height >= 120 && p.species !== 'echo');
    const varieties = shuffle(flush, random);
    const first = beds[0];
    const second = first && (beds.find(p => Math.abs(p.x - first.x) > 175) ?? beds[1]);
    for (const [i, bed] of [first, second].entries()) {
        if (!bed) continue;
        bed.species = varieties[i];
        delete bed.spray;
    }

    const waiting = [];
    let next = Math.min(3, answers.length);
    for (const [i, patches] of answers.entries()) {
        const answer = i + 1;
        if (answer >= next && waiting.length) {
            const plant = waiting.shift();
            (plant.again ??= []).push(answer);
            if ((plant === first || plant === second) && plant.again.length === 1) waiting.push(plant);
            next = answer + (random() < 0.55 ? 2 : 3);
        }
        for (const p of patches) {
            // Leave the first return for the player's own flower.
            const tree = p.kind === 'tree' && ['apple', 'pear', 'magnolia', 'rowan', 'cherry'].includes(p.species);
            if (p === first || p === second || tree) {
                waiting.splice(waiting[0]?.species === 'echo' ? 1 : 0, 0, p);
            } else if (p.kind === 'creeper' || (p.kind === 'flowers' && p.height > 100 &&
                ['echo', 'rose', 'sunflower', 'daisy', 'poppy', 'cosmos', 'dahlia', 'coneflower'].includes(p.species))) {
                waiting.push(p);
            }
        }
    }
}

// The whole lawn becomes available once the last picture leaves. A tall tree
// makes a deep shady pool. A wide bank of flowers brings the water forward.
function plantPool(last, add, pick, range, { lead, second, third, specimen, vine, companion, guestLeft }) {
    const design = pick(['orchard', 'arbour', 'cove', 'meadow']);
    const central = design === 'meadow';
    // Only the broad meadow reaches the sides of the garden. Leave the
    // lawn in front of the animal open on that side.
    const side = central ? (guestLeft ? 1 : -1) : pick([-1, 1]);
    const x = 672 - side * (central ? range(-32, 32) : range(94, 183));
    const y = central ? range(435, 455) : design === 'cove' ? range(372, 423) : range(409, 437);
    const size = central ? range(1.02, 1.13) : range(0.76, 0.96);
    const bank = x + side * size * 329;
    function plant(kind, dx, dy, height, width, species) {
        last.push(add('bank', kind, bank + side * dx, y + dy, height, width, species));
    }
    if (central) {
        for (const [i, flower] of [lead, second, third, lead, second].entries()) {
            const dx = (i - 2) * 117;
            const foot = y - 47 + dx * dx * 0.00074;
            last.push(add('bank', 'flowers', x + dx, foot, range(90, 157), 132, flower));
        }
    } else if (design === 'orchard') {
        plant('tree', 0, 24, range(178, 206), 187, specimen);
        plant('tree', 156, 41, range(141, 169), 146, companion);
        plant('flowers', 186, 79, 77, 157, third);
        plant('meadow', 165, 96, 54, 145, second);
    } else if (design === 'arbour') {
        // Keep both uprights on dry land, including the water-facing one.
        plant('arch', 98, 20, range(168, 185), 223, vine);
        plant('flowers', 186, 57, 126, 115, lead);
        plant('meadow', 165, 78, 66, 157, second);
    } else {
        plant('flowers', 0, 24, range(129, 172), 158, lead);
    }
    plant('flowers', 61, 51, range(87, 132), 100, second);
    plant('flowers', -45, 75, range(56, 87), 107, third);
    plant('meadow', 17, 87, 68, 224, third);
    last[0].pool = { x, y, size, side, design };
}

// Start at the matched flower, then take turns across the whole scene.
// Give each answer a feature before attaching the lower layer to its closest
// neighbour, so that a stem and the ground around it grow together.
function sequence(main, extra, total, random) {
    const first = main.find(p => p.species === 'echo');
    const rest = shuffle(main.filter(p => p !== first), random);
    const ordered = [first];
    while (rest.length) {
        const last = ordered.at(-1);
        const before = ordered.at(-2);
        const score = p => {
            const distance = Math.hypot(p.x - last.x, p.y - last.y);
            const spread = before ? Math.hypot(p.x - before.x, p.y - before.y) : distance;
            const wait = p.kind === 'visitor' || p.kind === 'bough' ? 0.54
                : p.bed === 'back' && p.kind !== 'pots' ? 0.25 : 0;
            if (ordered.length < main.length * wait) return -1;
            return Math.min(570, distance, spread) + random() * 420;
        };
        const scores = rest.map(score);
        ordered.push(rest.splice(scores.indexOf(Math.max(...scores)), 1)[0]);
    }
    const answers = Array.from({ length: total }, () => []);
    ordered.forEach((patch, i) => answers[Math.floor(i * total / ordered.length)].push(patch));
    for (const patch of extra) {
        const cost = answers.map(group => Math.min(...group.map(p =>
            Math.hypot(patch.x - p.x, patch.y - p.y))) + 78 * group.length);
        answers[cost.indexOf(Math.min(...cost))].push(patch);
    }
    return answers;
}
