import { rootSystem } from './roots.js';

export const alliums = ['onion', 'leek', 'garlic'];
export const kitchenKinds = [...alliums, 'broccoli', 'cauliflower', 'chard'];

const stage = (t, from, to) => Math.max(0, Math.min(1, (t - from) / (to - from)));

function ink(ctx, width, colour) {
    ctx.lineWidth = width;
    ctx.strokeStyle = colour;
    ctx.stroke();
}

// An onion or leek first pushes a single loop above the soil. The tip
// straightens, often carrying the little black seed coat up with it.
function crook(ctx, t, lean) {
    if (t <= 0.04 || t >= 0.42) return;
    const rise = stage(t, 0.04, 0.18);
    const open = stage(t, 0.12, 0.31);
    const tip = -rise * (2 + 38 * open);
    ctx.save();
    ctx.rotate(lean);
    ctx.scale(rise, 1);
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.bezierCurveTo(-1, -33 * rise, 9, -rise * (33 + open * 5), 12, tip);
    const width = 2.9 * (1 - stage(t, 0.28, 0.42));
    ink(ctx, width, '#5a7737');
    ink(ctx, width * 0.52, '#bcd953');
    if (t < 0.24) {
        ctx.fillStyle = '#483322';
        ctx.beginPath();
        ctx.ellipse(12, tip, 2.3, 1.6, -0.9, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// Adventitious roots spring from a small basal plate. Each new thread
// starts at the moving base, never in the scales higher up the bulb.
function rootFan(range, width, depth) {
    const strands = Array.from({ length: 15 }, (_, i) => {
        const s = (i % 2 ? -1 : 1) * i / 14;
        return {
            at: i * 0.041, start: s, end: s * width * range(0.24, 0.54),
            length: depth * range(0.56, 1) * (1 - s * s * 0.41),
            kink: range(-6, 6), curl: range(-5, 5), pale: range(0.4, 0.82)
        };
    });
    return (ctx, t, y, w) => {
        for (const { at, start, end, length, kink, curl, pale } of strands) {
            if (t <= at) continue;
            const p = stage(t, at, at + 0.42);
            const x = start * w * 0.074;
            const dx = x + (end - x) * p;
            const dy = length * p;
            const joint = x + (dx - x) * 0.61 + kink * p;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x - curl * p, y + dy * 0.32, joint, y + dy * 0.52);
            ctx.bezierCurveTo(joint, y + dy * 0.71, dx + curl * p, y + dy * 0.89, dx, y + dy);
            ink(ctx, 1.36, '#70431e73');
            ink(ctx, 0.94, `rgba(255, 237, 195, ${pale})`);
        }
    };
}

// Sample a spine once, with the width measured perpendicular to it
// so that even a curled-over tip carries the folds around its bend.
function onionBlade({ at, x, h, w, bend, droop, colour, old }) {
    const spine = Array.from({ length: 13 }, (_, i) => {
        const s = i / 12;
        const dx = 2 * (x * s + bend * (1 - 2 * s));
        const dy = -h * (1.53 - 1.06 * s) + 3 * droop * s ** 2;
        const taper = (1 - 0.47 * s) * Math.min(1, (1 - s) * 3, 0.52 + 3 * s);
        const normal = w * taper / Math.max(1, Math.hypot(dx, dy));
        return {
            x: x * s * s + 2 * bend * s * (1 - s), y: -h * s * (1.53 - 0.53 * s) + droop * s ** 3,
            nx: -dy * normal, ny: dx * normal
        };
    });
    return (ctx, t, width, height) => {
        if (t <= at) return;
        const p = stage(t, at, at + 0.39);
        ctx.save();
        ctx.translate(0.03 * width, -0.31 * height);
        ctx.scale(p, Math.sin(p * Math.PI / 2));
        function wash(a, b, tint, edge) {
            ctx.beginPath();
            for (const v of spine) ctx.lineTo(v.x + a * v.nx, v.y + a * v.ny);
            for (let i = spine.length - 1; i >= 0; i--) {
                const v = spine[i];
                ctx.lineTo(v.x + b * v.nx, v.y + b * v.ny);
            }
            ctx.fillStyle = tint;
            ctx.fill();
            if (edge) ink(ctx, 0.73, '#314426bf');
        }
        // A narrow glint on the hollow tube. Old leaves turn to straw.
        wash(-0.5, 0.5, colour, true);
        wash(-0.48, -0.21, '#e0f4b35a');
        wash(0.26, 0.47, '#2548334e');
        wash(-0.11, -0.04, '#ebeeaa95');
        if (old && t > 0.73) wash(-0.5, 0.5, `rgba(207, 156, 43, ${stage(t, 0.73, 1) * 0.76})`);
        ctx.restore();
    };
}

function onionLeaves(width, height, { range, pick }, red) {
    const side = pick([-1, 1]);
    const count = Math.floor(range(6, 11));
    const posture = range(-0.12, 0.12);
    const colours = red ? ['#407762', '#719d6a', '#528761'] : ['#539557', '#83a947', '#599360'];
    return Array.from({ length: count }, (_, i) => {
        const rank = 1 - i / (count - 1);
        const dir = i % 2 ? side : -side;
        return onionBlade({
            at: 0.15 + i * 0.054,
            x: width * (dir * rank * range(0.46, 0.67) + posture * (1 - rank)),
            h: height * 0.95 * (1 - rank * range(0.17, 0.43)),
            w: width * range(0.089, 0.132),
            bend: range(-4, 6) * dir, droop: rank ** 2 * range(13, 41),
            colour: pick(colours),
            old: i < 2
        });
    });
}

function leekLeaves(width, height, size, { range }, image) {
    // The harvest painting is a trimmed leek. Continue its individual
    // blades from each cut edge, measured as fractions of the painting.
    const tips = [[0.12, 0.24], [0.89, 0.24], [0.8, 0.15], [0.29, 0.11], [0.66, 0.13], [0.44, 0.13]];
    return tips.map(([u, v], i) => {
        const rank = Math.abs(u - 0.5) * 2;
        const side = Math.sign(u - 0.5);
        const at = 0.15 + i * 0.055;
        const reach = height * (range(0.93, 1.04) - rank * range(0.28, 0.52)) - size * (0.62 - v);
        // Turn the arched blade outwards, allowing room for its hooked
        // tip. The narrow petiole is cropped off at the leek's sheath.
        const spread = reach * range(0.55, 0.71);
        const length = reach * 0.93;
        const off = width * range(0.14, 0.27);
        const angle = Math.atan2(off, reach) - Math.atan2(0.85 * spread, 0.91 * length);
        return (ctx, t, w, h) => {
            if (t <= at) return;
            const p = stage(t, at, at + 0.46);
            ctx.save();
            ctx.translate((u - 0.5) * w, (v - 0.5) * h);
            ctx.rotate(side * angle);
            ctx.scale(side * p, Math.sin(p * Math.PI / 2));
            ctx.drawImage(image, 0, 0, image.width, image.height * 0.68, -0.15 * spread, -length, spread, length);
            ctx.restore();
        };
    });
}

// A hardneck garlic clove sends up flat, alternating blades. A single
// scape coils above them before the new bulb swells at the base.
function garlic({ width, height }, { range, pick }, art) {
    const bulb = art('garlic'), clove = art('clove');
    const w = width * range(0.71, 0.81);
    const h = Math.min(51, w * bulb.height / bulb.width);
    const y = h * 0.37;
    const roots = rootFan(range, width, 82 - y - h / 2);
    const side = pick([-1, 1]);
    const blades = Array.from({ length: 8 }, (_, i) => ({
        at: 0.08 + i * 0.052, length: height * (0.46 + 0.036 * i) * range(0.9, 1.1),
        dx: side * (i % 2 ? -1 : 1) * width * (0.64 - 0.061 * i),
        droop: height * range(0.2, 0.42) * (1 - i / 8)
    }));
    const curl = range(0.15, 0.24) * width;
    return {
        harvest: { key: 'garlic', x: 0, y, height: h, angle: 0 },
        paint(ctx, t, picked) {
            if (picked || t <= 0) return;
            const grow = stage(t, 0.18, 0.87);
            const fill = stage(t, 0.43, 1);
            const breadth = w * (0.11 * grow + 0.89 * fill);
            const foot = 17 + (y + h / 2 - 17) * grow;
            roots(ctx, t, foot - 2, breadth);
            if (t < 0.5) {
                const size = 20 * (1 - stage(t, 0.23, 0.5));
                ctx.drawImage(clove, -size * 0.29, foot - size, size * 0.58, size);
            }
            const p = stage(t, 0.34, 0.81);
            ctx.beginPath();
            ctx.moveTo(0, foot - 3);
            ctx.lineTo(0, -height * 0.86 * p);
            const arc = stage(t, 0.64, 0.87) * Math.PI * 2.32;
            let x, tip;
            for (let i = 0; i <= 24; i++) {
                const a = arc * i / 24;
                x = side * curl * (1 - Math.cos(a));
                tip = -height * 0.86 * p - curl * Math.sin(a) - i * arc * 0.044;
                ctx.lineTo(x, tip);
            }
            ink(ctx, 3.9, '#527033');
            ink(ctx, 2.2, '#a6b854');
            if (arc) {
                ctx.beginPath();
                ctx.ellipse(x, tip, 3, 6, side * 0.9, 0, Math.PI * 2);
                ctx.fillStyle = '#c7c782';
                ctx.fill();
                ink(ctx, 0.9, '#657339');
            }
            blades.forEach(({ at, length, dx, droop }, i) => {
                if (t <= at) return;
                const f = stage(t, at, at + 0.34);
                ctx.save();
                ctx.scale(f, f);
                ctx.beginPath();
                ctx.moveTo(-3, 4);
                ctx.quadraticCurveTo(-4, -length - 17, dx, droop - length);
                ctx.quadraticCurveTo(1, -length + 16, 3, 4);
                ctx.fillStyle = i < 2 && t > 0.85 ? '#b2a656' : i % 2 ? '#71984f' : '#598454';
                ctx.fill();
                ink(ctx, 0.9, '#43683d');
                ctx.beginPath();
                ctx.moveTo(0, 1);
                ctx.quadraticCurveTo(-1, -length, dx, droop - length);
                ink(ctx, 1.2, '#dde99b9e');
                ctx.restore();
            });
            if (grow) ctx.drawImage(bulb, -breadth / 2, foot - h * grow, breadth, h * grow);
        }
    };
}


function allium({ species, cultivar, width, height }, brush, art) {
    const { range } = brush;
    const leek = species === 'leek';
    const key = cultivar === 'red-onion' ? cultivar : species;
    const image = art(key);
    const ratio = image.width / image.height;
    const size = leek ? width * range(0.99, 1.1) / ratio : Math.min(54, width * range(0.72, 0.84) / ratio);
    const angle = leek ? range(-0.061, 0.061) : range(-0.047, 0.047);
    const y = leek ? -size * 0.12 : size * 0.26;
    const roots = rootFan(range, width, 80 - y - size / 2);
    const lean = range(-0.35, 0.23);
    const leaves = leek ? leekLeaves(width, height, size, brush, art('leek-leaf'))
        : onionLeaves(width, height, brush, key === 'red-onion');
    return {
        harvest: { key, x: 0, y, height: size, angle },
        paint(ctx, t, picked) {
            if (picked || t <= 0) return;
            // The shank lengthens early. The onion stays pencil-thin
            // until its leaves have grown, then swells below the neck.
            const grow = stage(t, 0.18, leek ? 0.83 : 0.69);
            const swell = stage(t, leek ? 0.18 : 0.38, 1);
            const h = size * grow;
            const w = size * ratio * (0.13 * grow + 0.87 * swell);
            ctx.save();
            ctx.lineCap = ctx.lineJoin = 'round';
            ctx.translate(0, y * grow);
            ctx.rotate(angle);
            roots(ctx, t, h * 0.42, w);
            ctx.save();
            ctx.translate(0, -h * (leek ? 0.17 : 0.35));
            crook(ctx, t, lean);
            ctx.restore();
            for (const leaf of leaves) leaf(ctx, t, w, h);
            if (grow) ctx.drawImage(image, -w / 2, -h / 2, w, h);
            ctx.restore();
        }
    };
}

// Chard has two long narrow seed leaves. The cabbage family opens a
// broader pair before the first scalloped true leaf unrolls between them.
function seedling({ custom, range }, chard, art) {
    const pair = chard ? null : art('cotyledons');
    const lean = range(-0.22, 0.22);
    custom((ctx, t) => {
        if (t <= 0.04 || t >= 0.44) return;
        const p = Math.min(stage(t, 0.04, 0.16), 1 - stage(t, 0.28, 0.44));
        ctx.save();
        ctx.rotate(lean);
        ctx.scale(p, p);
        if (chard) {
            ctx.beginPath();
            ctx.moveTo(0, 1);
            ctx.lineTo(0, -14);
            ink(ctx, 2.6, '#c43955');
            for (let side = 0; side < 2; side++) {
                ctx.scale(-1, 1);
                ctx.beginPath();
                ctx.moveTo(0, -14);
                ctx.bezierCurveTo(3, -22, 15, -29, 20, -27);
                ctx.bezierCurveTo(19, -22, 8, -15, 0, -14);
                ctx.fillStyle = side ? '#bece48' : '#9fbf3b';
                ctx.fill();
                ink(ctx, 0.95, '#586e39');
            }
        } else {
            ctx.drawImage(pair, -18, -29, 36, 29);
        }
        ctx.restore();
    });
}

// The harvest sits between the back and front ranks of leaves. Keep
// the two ranks so a cut head reveals the stalk and its younger leaves.
function cutCrop(brush, species, base, length, angle, at, front) {
    brush.pivot(0, 0);
    brush.stamp(species, { ...base, at }, length, {
        angle, duration: 1 - at, folded: true, flip: false
    });
    brush.pivot(0, 0);
    front();
    const [back, head, frontLeaves] = brush.takeStems();
    return {
        harvest: {
            key: species, height: length, angle,
            x: base.x + Math.sin(angle) * length / 2,
            y: base.y - Math.cos(angle) * length / 2
        },
        paint(ctx, t, picked) {
            back.paint(ctx, t);
            if (!picked) head.paint(ctx, t);
            frontLeaves.paint(ctx, t);
        }
    };
}

function brassica({ species, cultivar = species, width, height }, brush, image) {
    const { range, shoot, stamp, pick, custom } = brush;
    const broccoli = species === 'broccoli';
    const side = pick([-1, 1]);
    const reach = height * (broccoli ? range(0.36, 0.43) : range(0.12, 0.19));
    const bend = { x: range(-5, 5), y: -reach * 0.56 };
    const tip = { x: range(-4, 4), y: -reach };
    const stem = shoot({ x: 0, y: 0, at: 0.12 }, bend, tip, 2.5, 0.39);
    const length = Math.min(height * (broccoli ? 0.6 : 0.65), width * 0.79 * image.height / image.width);
    // A stout fleshy stalk thickens beneath the developing flower head.
    // The cut end stays in the bed when the crown goes into the trug.
    const stock = broccoli ? length * image.width / image.height * 0.25 : 6;
    custom((ctx, t) => {
        if (t <= 0.25) return;
        const p = stage(t, 0.12, 0.51);
        const { x, y } = stem(p);
        const w = 2 + (stock - 2) * stage(t, 0.25, 0.94);
        ctx.save();
        ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(bend.x * p, bend.y * p, x, y);
        ink(ctx, w, '#547039');
        ink(ctx, w * 0.8, '#9eaf5c');
        ink(ctx, w * 0.43, '#becb79');
        ctx.beginPath();
        ctx.ellipse(x, y, w * 0.49, w * 0.12, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#e9dc96';
        ctx.fill();
        ctx.restore();
    });
    const pairs = pick([3, 4]);
    const leaf = species + '-leaf';
    for (let i = 0; i < pairs * 2; i++) {
        const rank = i / (pairs * 2 - 1);
        const dir = i % 2 ? side : -side;
        const from = stem(0.13 + rank * 0.62);
        const angle = dir * ((1 - rank) * (broccoli ? 1.01 : 0.82) + range(0.34, 0.51));
        const size = Math.min(height * (0.5 + rank * (broccoli ? 0.05 : 0.2)),
            width * (0.56 + rank * 0.23)) * range(0.9, 1.03);
        stamp(leaf, { ...from, at: from.at + rank * 0.12 }, size, {
            angle, width: size * range(0.52, 0.68), anchorX: broccoli ? 0.5 : 0.38,
            unfold: angle * 0.77, folded: true, duration: 0.33
        });
    }
    return cutCrop(brush, cultivar, stem(1), length, range(-0.12, 0.12), 0.52, () => {
        // Broccoli holds a head on a tall stalk. Cauliflower curds nestle
        // low behind a pair of upright wrapper leaves that close over them.
        for (const dir of [side, -side]) {
            const angle = dir * (broccoli ? range(0.88, 1.36) : range(1.0, 1.15));
            const h = width * (broccoli ? range(0.43, 0.57) : range(0.52, 0.61));
            stamp(leaf, { ...stem(broccoli ? 0.29 : 0.1), at: range(0.39, 0.52) }, h, {
                angle, width: h * 0.56, anchorX: broccoli ? 0.5 : 0.38, flip: dir > 0,
                unfold: angle * 0.76, duration: 0.39, folded: true
            });
        }
    });
}

function chard({ width, height }, brush, art) {
    const { range, pick, custom } = brush;
    const image = art('chard');
    const blade = art('chard-leaf');
    const side = pick([-1, 1]);
    const colours = [['#af2939', '#f95e4f'], ['#b84a31', '#ed9338'], ['#8e1d48', '#ef4677']];
    // Rainbow chard grows in clumps. Each fleshy petiole curves out of
    // the crown and carries a separately unfolding, crinkled leaf blade.
    function leaf(dir, rank, at, size = 1) {
        const dx = dir * width * (0.17 - rank * 0.12) * size;
        const dy = -height * range(0.15, 0.22) * size;
        const angle = dir * (1.04 - rank * 0.82 + range(-0.13, 0.13));
        const [edge, rib] = pick(colours);
        const h = Math.min(width * (0.45 + rank * 0.36), height * 0.76) * range(0.94, 1.05) * size;
        const w = h * range(0.47, 0.6);
        custom((ctx, t) => {
            if (t <= at) return;
            const p = stage(t, at, at + 0.39);
            const grow = Math.sin(p * Math.PI / 2);
            const x = dx * p;
            const y = dy * grow;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.quadraticCurveTo(x * 0.18, y * 0.66, x, y);
            ink(ctx, 4.5 * grow, edge);
            ink(ctx, 3.2 * grow, rib);
            ink(ctx, 0.83 * grow, '#ffeaa4b0');
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(angle * (0.24 + p * 0.76));
            ctx.scale(dir * grow * (0.33 + p * 0.67), grow);
            ctx.drawImage(blade, -w * 0.44, -h * 0.96, w, h);
            ctx.restore();
        });
    }
    const count = pick([5, 6, 7]);
    for (let i = 0; i < count; i++) {
        leaf(i % 2 ? side : -side, i / (count - 1), 0.13 + i * 0.056);
    }
    // The folded young heart remains after the largest stalks are cut.
    leaf(side, 1, 0.64, 0.38);
    const length = Math.min(height * 0.97, width * 0.92 * image.height / image.width);
    return cutCrop(brush, 'chard', { x: 0, y: 0 }, length, range(-0.2, 0.2), 0.38, () => {
        leaf(side, 0.04, 0.52);
        leaf(-side, 0.13, 0.56);
    });
}

export function kitchen(plot, brush, art) {
    const { species } = plot;
    if (species === 'garlic') return garlic(plot, brush, art);
    if (alliums.includes(species)) return allium(plot, brush, art);
    // First layer for cutCrop, behind the edible part.
    brush.pivot(0, 0);
    brush.custom(rootSystem(plot));
    seedling(brush, species === 'chard', art);
    return species === 'chard' ? chard(plot, brush, art) : brassica(plot, brush, art(plot.cultivar ?? species));
}
