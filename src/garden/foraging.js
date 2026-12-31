// Contacts are measured on the painted flower, in local patch coordinates.
// Rotate first around this stem's own hinge, then around the clump's root.
export function contact({ x, y, stalk, group }) {
    if (stalk?.rotation) {
        const c = Math.cos(stalk.rotation), s = Math.sin(stalk.rotation);
        const dx = x - stalk.x, dy = y - stalk.y;
        x = stalk.x + dx * c - dy * s;
        y = stalk.y + dy * c + dx * s;
    }
    const c = Math.cos(group.rotation), s = Math.sin(group.rotation);
    return { x: group.x + x * c - y * s, y: group.y + y * c + x * s };
}

// Keep the playable lawn clear. Flights stay in the same strip as both
// endpoints, and there is no need to clamp a landing away from its flower.
export function border(x, y, width, height, bed) {
    if (x < 36 || x > width - 36 || y < 57 || y > height - 32) return;
    if (x > width - 355 && y < 109) return;
    if (bed === 'bank') return 'bank';
    if (bed === 'finale') return 'finale';
    if (y < 218) return 'top';
    if (y > height - 216) return 'bottom';
    if (x < 116) return 'left';
    if (x > width - 116) return 'right';
}

export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

// Hit-test the actual moving heads and accept a finger a little outside
// a petal. Leave the pond and the other large paintings to their own taps.
export function flowerAt(sites, x, y, radius) {
    let best;
    for (const site of sites) {
        if (site.side === 'bank' || site.side === 'finale' || !site.anchor.group.visible) continue;
        const p = contact(site.anchor);
        const d = Math.hypot(p.x - x, p.y - y);
        if (d < radius) {
            radius = d;
            best = site;
        }
    }
    return best;
}

export function chooseFlower(sites, visitors, random, from = null, pond = false) {
    let best, high = -Infinity;
    for (const p of sites) {
        if ((p.side === 'bank') !== pond) continue;
        const gap = from ? distance(p, from) : 0;
        if (from && (from.side !== p.side || gap < 28 || gap > 395)) continue;
        if (visitors.some(v => v.to !== from && distance(v.to, p) < 83)) continue;
        // Work outwards through a clump before crossing to another one.
        // A new flush of flowers is especially attractive for its first visit.
        const score = random() * 2 - gap / 210 + (p.fresh ? 1.6 : 0) - Math.min(3, p.visits);
        if (score > high) {
            best = p;
            high = score;
        }
    }
    return best;
}

const day = ['bumblebee', 'hoverfly', 'hawkmoth', 'peacock', 'bee', 'butterfly'];
const night = ['gardenTiger', 'silverY', 'elephantMoth', 'hawkmoth'];

export function pollinators(light) {
    if (light === 'dusk') return night;
    if (light === 'gold') return [...day, 'elephantMoth', 'swallowtail'];
    if (light === 'day' || light === 'sea') return [...day, 'swallowtail'];
    if (light === 'mist' || light === 'shade') return [...day, 'marbledWhite'];
    return day;
}

export const pairedWings = kind =>
    ['butterfly', 'peacock', 'marbledWhite', 'swallowtail', 'gardenTiger', 'silverY'].includes(kind);

export function pollinatorDeck(random, species = day) {
    let remaining = [], last;
    return active => {
        const available = kind => !active.some(v => v.kind === kind);
        if (!remaining.some(available)) remaining = [...species];
        const options = remaining.filter(available);
        const choices = options.length > 1 ? options.filter(k => k !== last) : options;
        last = choices[Math.floor(random() * choices.length)];
        remaining.splice(remaining.indexOf(last), 1);
        return last;
    };
}

export const smooth = t => t * t * (3 - 2 * t);

// Ease off the first flower, bank into the flight, then brake above the
// destination before coming down to feed. A hoverfly stops mid-dart.
export function flight(kind, start, end, t, phase, side) {
    const flutter = pairedWings(kind);
    const dart = kind === 'hoverfly' || kind === 'dragonfly';
    const u = dart ? (t < 0.48 ? 0.6 * smooth(t / 0.48) : 0.6 + 0.4 * smooth(Math.max(0, (t - 0.61) / 0.39)))
        : smooth(Math.min(1, Math.max(0, (t - 0.05) / 0.87)));
    const air = smooth(Math.min(1, t * 5, (1 - t) * 4));
    const arc = Math.sin(Math.PI * t);
    const lift = side === 'bottom' ? 15 : flutter ? 47 : dart ? 23 : 32;
    const sway = Math.sin(phase + t * 8);
    const wave = flutter ? 9 * Math.sin(phase + t * 21) : 4 * sway;
    return {
        x: start.x + (end.x - start.x) * u + air * sway * (flutter ? 13 : 6),
        y: start.y + (end.y - start.y) * u - air * (lift * (0.56 + 0.44 * arc) + wave),
        air
    };
}
