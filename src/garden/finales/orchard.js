import { colourWash, makeBrush } from '../botany.js';
import { orchardArt } from './orchardArt.js';
import { cropFor, espalier, trainingFrame } from './fruitTrees.js';
import { treeLayer } from './treeLayer.js';

const phase = (t, start, duration) => Math.max(0, Math.min(1, (t - start) / duration));
const open = (t, start, duration) => Math.sin(phase(t, start, duration) * Math.PI / 2);
const barkTime = 0.09, leafTime = 0.24, tipTime = 0.19, grassTime = 0.33;

// Keep the taller trees left of the shed. Sometimes the pear stands at
// the back of the clearing and sometimes the old apple leans over it.
export function orchardLayout(random) {
    const range = (a, b) => a + random() * (b - a);
    const pearLeft = random() < 0.4;
    const apple = {
        species: 'apple', x: pearLeft ? range(543, 596) : range(410, 458),
        y: range(474, 495), width: range(353, 394), height: range(292, 335),
        basketSide: pearLeft ? -1 : 1
    };
    const pear = {
        species: 'pear', x: pearLeft ? range(310, 342) : range(665, 706),
        y: pearLeft ? range(392, 420) : range(353, 379),
        width: range(167, 195), height: range(202, 224)
    };
    const plum = {
        species: 'plum', x: range(893, 928), y: range(439, 473),
        width: range(239, 285), height: range(194, 220)
    };
    return [pear, plum, apple];
}

function sprite(ctx, image, x, y, angle, w, h, pivot = 0.5) {
    if (!w || !h) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.drawImage(image, -w / 2, -h * pivot, w, h);
    ctx.restore();
}

function shadow(ctx, x, y, width, depth, colour) {
    if (width <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width, depth);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, colour);
    wash.addColorStop(1, '#665d2100');
    ctx.fillStyle = wash;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// The pencil follows each branch's eleven samples at slightly different
// offsets. These bends stay the same as the wood thickens.
const ridges = [-0.72, -0.43, 0.19, 0.64, 0.83].map(offset => ({
    ink: offset < 0 ? '#ffcf867c' : '#50291e85',
    width: offset === -0.72 ? 2.5 : 0.8,
    line: Array.from({ length: 11 }, (_, i) => offset + 0.16 * Math.sin(i * 0.85 + offset * 7))
}));

function bark(ctx, branches, t, grain, from, to) {
    ctx.lineJoin = ctx.lineCap = 'round';
    for (let j = from; j < to; j++) {
        const points = branches[j];
        if (t <= points[0].at) continue;
        let n = 0;
        ctx.beginPath();
        for (let i = 0; i < points.length; i++) {
            const p = points[i], prev = points[i - 1] ?? p;
            const f = i ? phase(t, prev.at, p.at - prev.at) : 1;
            p.px = prev.x + f * (p.x - prev.x);
            p.py = prev.y + f * (p.y - prev.y);
            const thickness = open(t, p.at, barkTime);
            p.rx = p.dx * thickness;
            p.ry = p.dy * thickness;
            ctx.lineTo(p.px - p.rx, p.py - p.ry);
            n++;
            if (f < 1) break;
        }
        for (let i = n - 1; i >= 0; i--) {
            const p = points[i];
            ctx.lineTo(p.px + p.rx, p.py + p.ry);
        }
        ctx.fillStyle = grain;
        ctx.fill();
        ctx.strokeStyle = '#5d3b30';
        ctx.lineWidth = 1.25;
        ctx.stroke();
        for (const ridge of ridges) {
            ctx.beginPath();
            for (let i = 0; i < n; i++) {
                const p = points[i], a = ridge.line[i];
                ctx.lineTo(p.px + p.rx * a, p.py + p.ry * a);
            }
            ctx.strokeStyle = ridge.ink;
            ctx.lineWidth = ridge.width;
            ctx.stroke();
        }
    }
    if (to !== branches.length) return;
    const knot = branches[0][4];
    const size = knot.dx * open(t, knot.at + 0.05, 0.12) * 0.31;
    if (size > 0) {
        ctx.save();
        ctx.translate(knot.x, knot.y);
        ctx.rotate(-0.17);
        for (const [r, ink] of [[1.3, '#613419b0'], [1, '#deb571'], [0.71, '#603e23'], [0.33, '#996441']]) {
            ctx.fillStyle = ink;
            ctx.beginPath();
            ctx.ellipse(0, 0, size * r, size * r * 1.76, 0, 0, 2 * Math.PI);
            ctx.fill();
        }
        ctx.restore();
    }
}

function treePlan(tree, range, pick, foliage) {
    const { height: h, width: w, species } = tree;
    const pear = species === 'pear', apple = species === 'apple';
    const branches = [], behind = [], above = [], fruit = [], twigs = [];
    function arm(from, x, y, radius, bow) {
        const dx = x * w - from.x, dy = -y * h - from.y;
        const length = Math.hypot(dx, dy);
        const points = [];
        const twist = range(3, 7);
        for (let i = 0; i <= 10; i++) {
            const u = i / 10;
            const offset = Math.sin(u * Math.PI) * (w * bow + twist * Math.sin(u * 7));
            const r = h * radius * (1 - 0.57 * u + (from.at ? 0 : (1 - u) ** 8));
            points.push({
                x: from.x + dx * u - offset * dy / length, y: from.y + dy * u + offset * dx / length,
                dx: -dy * r / length, dy: from.at ? dx * r / length : 0,
                at: from.at + length / h * u * 0.36
            });
        }
        branches.push(points);
        return points;
    }
    function cluster(tip, weight, front) {
        const { x, y, at } = tip;
        const size = weight * (pear ? 0.39 : 0.31) * h;
        const layer = front ? above : behind;
        const width = Math.min(size * range(1.04, 1.44), w - 2 * Math.abs(x));
        const height = Math.min(size * range(0.8, 1.12), 2 * (h + y));
        layer.push({ x, y, at, width, height, image: foliage[front ? 1 : 0] });
        // A smaller, sun-struck tuft marks the upper edge of each spray.
        layer.push({ x: x - width * 0.12, y: y - height * 0.18, at: at + 0.04,
            width: width * range(0.55, 0.74), height: height * 0.66, image: foliage[front ? 2 : 1] });
        // Fine leafy spurs break up the outer silhouette of the crown.
        for (let i = 0; i < 4; i++) {
            const a = i * 1.57 + range(0, 1.45);
            twigs.push({
                x: x + width * 0.32 * Math.sin(a), y: y - height * 0.33 * Math.cos(a),
                at: at + 0.14, angle: a + range(-0.6, 0.6),
                length: Math.min(range(0.2, 0.32) * height, tree.y + y - height * 0.33 - 118),
                bright: Math.cos(a) > 0.1
            });
        }
        const count = tree.trained ? 1 : apple ? 4 : 3;
        for (let i = 0; i < count; i++) {
            const fx = x + range(-0.34, 0.34) * width, fy = y + range(-0.21, 0.39) * height;
            const size = (apple ? 1.14 : pear ? 0.83 : 0.93) * range(0.78, 1.13);
            if (fruit.some(f => Math.hypot(f.x - fx, f.y - fy) < (size + f.size) * 13)) continue;
            fruit.push({ x: fx, y: fy, size, turn: range(-0.57, 0.57), flip: pick([-1, 1]),
                at: 0.29 + at * 0.44 + range(0, 0.07) });
        }
    }

    if (tree.trained) {
        espalier(arm, cluster, range);
    } else {
        // A high leader on the pear, a broad goblet on the apple, and two
        // arching plum boughs with the outer tips bowed by their crop.
        const lean = range(-0.055, 0.055);
        const trunk = arm({ x: 0, y: 0, at: 0 }, lean, pear ? 0.38 : 0.31, 0.055, -lean * 0.85);
        const leader = arm(trunk[10], -lean, 0.63, 0.026, range(-0.05, 0.05));
        const top = arm(leader[10], lean, 0.86, 0.016, 0.04);
        cluster(top[10], pear ? 0.81 : 1.1, true);
        cluster(leader[9], 1.18, false);
        for (const side of [-1, 1]) {
            const armHeight = pear ? range(0.39, 0.46) : apple ? range(0.31, 0.4) : range(0.33, 0.43);
            const elbow = arm(trunk[pick([5, 7, 8])], side * 0.21, armHeight, 0.029, -side * 0.025);
            const reach = arm(elbow[10], side * range(0.33, 0.39), apple || pear ? range(0.46, 0.57) : range(0.4, 0.46),
                0.018, side * (apple || pear ? 0.034 : 0.079));
            const shoot = arm(reach[6], side * (pear ? 0.18 : 0.26), range(0.59, 0.67), 0.012, side * 0.04);
            const middle = arm(leader[3], side * 0.13, range(0.52, 0.61), 0.018, -side * 0.043);
            const high = arm(leader[8], side * (pear ? 0.11 : 0.23), range(0.71, 0.82), 0.016, -side * 0.03);
            cluster(shoot[10], 1.17, false);
            cluster(high[10], pear ? 0.85 : 1.07, true);
            cluster(reach[10], 0.91, true);
            cluster(middle[10], 0.83, true);
            if (!pear) {
                const twig = arm(elbow[6], side * range(0.12, 0.24), range(0.41, 0.49), 0.011, side * 0.033);
                cluster(twig[10], 0.61, true);
            }
        }
    }
    // A few of the lowest fruits let go near the end and bounce on the turf.
    for (const side of [-1, 1]) {
        const low = fruit.filter(f => f.x * side > w * 0.16).sort((a, b) => b.y - a.y)[0];
        if (!low) continue;
        low.drop = range(0.77, 0.84);
        low.land = low.x * range(0.64, 0.89);
        low.ground = range(22, 34);
        if (side === tree.basketSide) {
            low.land = side * 136;
            low.ground = 15;
            low.basket = true;
        } else if (apple) {
            // Roll out from behind the ladder and stop beside its inner foot.
            low.land = side * Math.min(Math.abs(low.land), 66);
        }
    }
    const grown = branches.map(points => points.at(-1).at + barkTime);
    const leafy = Math.max(...behind.map(p => p.at), ...above.map(p => p.at)) + leafTime;
    const settled = Math.max(...twigs.map(p => p.at)) + tipTime;
    const layer = treeLayer(-w / 2 - 24, -h - 24, w + 48, h + 48);
    return { branches, behind, above, fruit, twigs, grown, leafy, settled, layer };
}

// Time is relative to each tree's growth. Roll only on the grass.
// The second, smaller arc finishes at rest, with the fruit still visible.
export function windfall(f, t) {
    const fall = phase(t, f.drop, 0.15);
    const down = Math.min(1, fall / 0.61);
    const bounce = phase(fall, 0.61, 0.39);
    const roll = 1 - (1 - bounce) ** 2;
    const path = f.basket ? down : down * 0.38 + roll * 0.62;
    const start = f.y + 3 * f.size;
    const end = f.ground - 9.5 * f.size;
    return {
        x: f.x + (f.land - f.x) * path,
        y: start + (end - start) * down * down - 4 * bounce * (1 - bounce) * (f.basket ? 4 : 11),
        angle: f.turn + (f.basket ? 0.28 : (f.land - f.x) * 0.076) * (0.35 * fall + 0.65 * roll)
    };
}

function foliage(ctx, layer, t) {
    for (const p of layer) {
        const size = open(t, p.at, leafTime);
        if (size) ctx.drawImage(p.image, p.x - p.width * size / 2, p.y - p.height * size / 2,
            p.width * size, p.height * size);
    }
}

function leafTips(ctx, twigs, t, tiles) {
    for (const p of twigs) {
        const size = p.length * open(t, p.at, tipTime);
        sprite(ctx, p.bright ? tiles.sun : tiles.sprig, p.x, p.y, p.angle, size * 0.71, size, 1);
    }
}

// Preserve the painting order of crossing branches. Once the leading
// branches are full size, add them to the same layer as their predecessors.
// Later the leaf clusters can settle behind and in front of this wood.
function crown(ctx, t, plan, tiles, meadow) {
    const { branches, above, behind, twigs, grown } = plan;
    const layer = t >= grown[0] ? plan.layer(ctx, t) : null;
    const grain = tiles.pattern ??= ctx.createPattern(tiles.grain, 'repeat');
    if (layer) {
        const { surface, count } = layer;
        while (layer.count < branches.length && t >= grown[layer.count]) layer.count++;
        if (count < layer.count) bark(surface, branches, t, grain, count, layer.count);
        if (layer.count === branches.length && t >= plan.leafy && !layer.leafy) {
            surface.globalCompositeOperation = 'destination-over';
            foliage(surface, behind.slice().reverse(), t);
            surface.globalCompositeOperation = 'source-over';
            foliage(surface, above, t);
            layer.leafy = true;
        }
        if (layer.leafy && t >= plan.settled && !layer.settled) {
            leafTips(surface, twigs, t, tiles);
            layer.settled = true;
        }
        if (layer.settled && t >= meadow.green && !layer.grass) {
            meadow.grass(surface, t);
            layer.grass = true;
        }
    }
    if (!layer?.leafy) foliage(ctx, behind, t);
    layer?.draw(ctx);
    const count = layer?.count ?? 0;
    if (count < branches.length) bark(ctx, branches, t, grain, count, branches.length);
    if (!layer?.leafy) foliage(ctx, above, t);
    if (!layer?.settled) leafTips(ctx, twigs, t, tiles);
    if (!layer?.grass) meadow.grass(ctx, t);
}

function paintTree(ctx, t, plan, tree, tiles, meadow, picking) {
    plan.frame?.(ctx, t);
    crown(ctx, t, plan, tiles, meadow);
    meadow.paint(ctx, t);
    const { basketSide, species } = tree;
    const gather = open(t, 0.58, 0.15);
    if (basketSide && gather) {
        const x = basketSide * 136;
        shadow(ctx, x + 3, 41, 68 * gather, 11, '#493421ab');
        ctx.save();
        ctx.translate(x, 41);
        ctx.scale(gather, gather);
        ctx.drawImage(tiles.handle, -62, -83, 124, 94);
        ctx.restore();
    }

    const [unripe, ripe] = tiles.fruit[species];
    for (const f of plan.fruit) {
        // When the orchard is ripe, transfer hanging fruit to lightweight
        // movable sprites. Leave the windfalls and the basket painted in.
        if (picking && !f.drop) continue;
        const age = t - f.at;
        if (age <= 0) continue;
        const set = phase(age, 0.145, 0.082);
        const flower = (1 - set) * open(age, 0, 0.085) * f.size;
        if (flower) {
            sprite(ctx, tiles.flower, f.x, f.y, f.turn, 21 * flower, 21 * flower);
            sprite(ctx, tiles.flower, f.x + 11 * flower, f.y - 5 * flower, f.turn + 1, 14 * flower, 14 * flower);
        }
        if (!set) continue;
        const blush = phase(age, 0.19, 0.12);
        const size = f.size * (0.53 * set + 0.47 * blush);
        const { x, y, angle } = t > f.drop ? windfall(f, t) : { x: f.x, y: f.y + 3 * size, angle: f.turn };
        if (t > f.drop && !f.basket) {
            shadow(ctx, x + 2, f.ground, 20 * open(t, f.drop, 0.094), 5, '#432d22c6');
        }
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(angle);
        ctx.scale(f.flip * size, size);
        if (blush < 1) ctx.drawImage(unripe, -18, -19, 36, 44);
        if (blush) {
            ctx.globalAlpha *= blush;
            ctx.drawImage(ripe, -18, -19, 36, 44);
        }
        ctx.restore();
    }
    if (basketSide && gather) {
        sprite(ctx, tiles.rim, basketSide * 136, 41, 0, 124 * gather, 94 * gather, 83 / 94);
        ctx.save();
        ctx.translate(-basketSide * 114, 16);
        shadow(ctx, 0, 0, 51, 7, '#51381f9a');
        ctx.scale(basketSide * gather, gather);
        ctx.drawImage(tiles.ladder, -34, -174, 114, 178);
        ctx.restore();
    }
}

function roots(random, art, tree) {
    const turf = makeBrush(random, art, 0);
    const { stamp, range, pick } = turf;
    const w = tree.width;
    // Gather the flowers into little banks on either side of the roots.
    const large = tree.species === 'apple';
    const plants = large ? ['hawthorn', 'iris', 'daisy'] : ['fern', 'sage', 'buttercup'];
    const x0 = range(-0.055, 0.06);
    // The bank of grass finishes long before the last daisies. Keep
    // the two groups separate so only those stems need to keep moving.
    let green = 0;
    for (let i = -7; i <= 7; i++) {
        const x = (i + range(-0.4, 0.4)) * w * 0.052;
        const at = range(0.09, 0.37);
        const y = 14 - 0.00057 * x * x + range(-6, 6);
        if (large && x * tree.basketSide > 76) continue;
        const height = range(22, 54) * (large ? 1.15 : 1);
        const low = Math.abs(x) < 35;
        stamp(low ? 'grass' : pick(plants), { x, y, at }, low ? 24 : height, { duration: grassTime });
        green = Math.max(green, at + grassTime);
    }
    const brush = makeBrush(random, art, 0);
    const { shoot, head } = brush;
    const side = large ? -tree.basketSide : tree.species === 'plum' || tree.x > 500 ? 1 : -1;
    const banks = large ? [side * 0.415, tree.basketSide * 0.145] : [side * 0.31];
    for (const position of banks) {
        const dx = large ? 0 : x0;
        const x = w * (dx + position), y = range(4, 12);
        for (let j = -1; j < 3; j++) {
            const root = { x: x + j * 6, y, at: range(0.21, 0.41) };
            const tip = { x: root.x + (j - 0.5) * range(4, 11), y: y - range(31, 57) };
            const stem = shoot(root, { x: root.x, y: tip.y + 6 }, tip, 1.18, 0.18);
            brush.leaf('rose', stem(0.32), 15, j % 2 ? 1 : -1);
            head('daisy', stem(1), range(12, 16), j * 0.32);
        }
    }
    return { flowers: brush.flowers, paint: brush.paint, green, grass: turf.paint };
}

export function makeOrchard(random, art, light, variant) {
    const layout = orchardLayout(random);
    const { kind, fruit: crop } = cropFor(random, light, variant);
    const tiles = orchardArt(random, crop);
    if (crop.apple !== 'orange' && random() < 0.59) {
        layout[random() < 0.6 ? 1 : 0].trained = true;
    }
    tiles.sprig = art('leaf-sprig');
    tiles.sun = colourWash(tiles.sprig, '#a5b53b', 0.8, '#ffe97b3c', 42, 64);
    const range = (a, b) => a + (b - a) * random();
    const pick = items => items[Math.floor(random() * items.length)];
    const flowers = [];
    const trees = layout.map(tree => {
        const { x, y, species } = tree;
        const lime = art('lime'), oak = art('oak');
        const shades = ['orange', 'lemon'].includes(crop[species]) ? ['#154c3b','#347752','#90b04e']
            : crop[species] === 'peach' ? ['#475d3c','#759648','#d0bd63']
            : species === 'plum' ? ['#2b654f', '#307452', '#80aa61']
            : species === 'apple' ? ['#286042', '#6d9031', '#c4bf50'] : ['#43743b', '#61963a', '#a9cd5c'];
        const foliage = shades.map((colour, i) => colourWash(i === 2 ? lime : oak, colour, 0.89,
            ['#273f444d', null, '#ffe76729'][i], 150, 122));
        const plan = treePlan(tree, range, pick, foliage);
        if (tree.trained) plan.frame = trainingFrame(tree);
        const meadow = roots(random, art, tree);
        meadow.flowers.forEach((p, i) => {
            if (i % 4 === 1 || i % 4 === 2) flowers.push({ x: p.x + x, y: p.y + y });
        });
        return { tree, plan, meadow };
    });
    const apple = layout.find(tree => tree.basketSide);
    return {
        variant: kind,
        flowers,
        harvest: {
            x: apple.x + apple.basketSide * 136, y: apple.y,
            fruit: tiles.fruit, rim: tiles.rim, flower: tiles.flower,
            sites: trees.flatMap(({ tree, plan }) => plan.fruit.filter(f => !f.drop).map(f => ({
                x: tree.x + f.x, y: tree.y + f.y + 3 * f.size, kind: tree.species,
                size: f.size, flip: f.flip, turn: f.turn
            })))
        },
        paint(ctx, t, picking = false) {
            if (t <= 0) return;
            for (const [i, { tree, plan, meadow }] of trees.entries()) {
                const start = i * 0.053;
                const u = phase(t, start, 1 - start);
                if (!u) continue;
                ctx.save();
                ctx.translate(tree.x, tree.y);
                const shade = tree.width * open(u, 0, 0.46);
                sprite(ctx, tiles.shade, 10, 5, -0.03, shade * 1.06, shade * 0.31);
                shadow(ctx, 3, 2, 70 * open(u, 0, 0.19), 11, '#523b20b4');
                paintTree(ctx, u, plan, tree, tiles, meadow, picking);
                ctx.restore();
            }
        }
    };
}
