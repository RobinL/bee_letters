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
    courgette: ['courgette', 'green-courgette', 'pattypan'],
    cauliflower: ['cauliflower', 'romanesco'],
    beet: ['beet', 'gold-beet'],
    aubergine: ['aubergine', 'striped-aubergine']
};

export function nextSowing(plot, season) {
    if (plot.woody || ['blueberry', 'redcurrant', 'raspberry', 'strawberry'].includes(plot.species)) return plot;
    const choices = rotation[plot.species];
    const cultivar = choices ? choices[(choices.indexOf(plot.cultivar) + season) % choices.length] : plot.cultivar;
    return { ...plot, cultivar, seed: (plot.seed + Math.imul(season, 0x9e3779b9)) >>> 0 };
}

// Walk clockwise or anticlockwise from the shed. Use the actual positions
// of the pots, trellises and row crowns for both the arc of water and the
// germination clock. The lawn and the basket are never watering targets.
function alongBed({ x, y }) {
    if (y >= 600) return 1200 + x;
    if (y < 260) return x < 672 ? 672 - x : 5000 - x;
    return x < 672 ? 672 + y : 3500 - y;
}

export function wateringRoute(plots, season) {
    const route = plots.filter(plot => !plot.companion).sort((a, b) => alongBed(a) - alongBed(b));
    if (season % 2 === 0) route.reverse();
    const times = new Map();
    let length = 0;
    const stops = route.map((plot, i) => {
        if (i) length += Math.hypot(plot.x - route[i - 1].x, plot.y - route[i - 1].y);
        const time = 480 + length * 1.41;
        const fast = ['radish', 'lettuce', 'turnip'].includes(plot.species);
        times.set(plot, { delay: time + 325, duration: fast ? 2330 : plot.row ? 3110 : 3800 });
        return { x: plot.x, y: plot.y, time };
    });
    const start = stops[0].time, end = stops.at(-1).time;
    function at(time) {
        if (time <= start) return stops[0];
        if (time >= end) return stops.at(-1);
        const i = stops.findIndex(s => s.time >= time);
        const a = stops[i - 1], b = stops[i];
        const t = (time - a.time) / (b.time - a.time);
        return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
    }
    return { start, end, at, times };
}

const clamp = n => Math.min(1, Math.max(0, n));
const smooth = n => n * n * (3 - 2 * n);

export function sprinkle(patch, route) {
    const { can, offsetX } = patch;
    const { start, end, at } = route;
    const spray = patch.scene.add.graphics().setDepth(-1.3);
    const home = { x: can.x, y: can.y };
    const size = can.scaleX;
    const height = y => Math.min(136, y - 114);
    can.setVisible(true).setOrigin(0.1, 0.24);
    let time = 0;
    return delta => {
        time += delta;
        if (time > end + 480) {
            spray.destroy();
            can.setVisible(false).setPosition(home.x, home.y).setScale(size).setOrigin(0.5).setRotation(0);
            return false;
        }
        const approach = smooth(clamp(time / start));
        const leave = smooth(clamp((time - end) / 480));
        const pouring = approach - leave;
        const { x, y } = at(time);
        const px = home.x - 47, py = home.y - 19;
        can.setPosition(px + (offsetX + x - px) * approach, py + (y - height(y) - py) * approach)
            .setRotation(-pouring * (0.89 + Math.sin(time / 117) * 0.07))
            .setScale(size * (1 - leave) * (1 - 0.19 * approach));
        spray.clear();
        // Sample the *earlier* position of the rose. Droplets already in
        // flight keep falling onto their bed as the can rounds a corner.
        for (let i = 0; i < 30; i++) {
            const emitted = Math.floor((time - i * 14) / 420) * 420 + i * 14;
            if (emitted < start - 44 || emitted > end + 44) continue;
            const source = at(emitted);
            const age = (time - emitted) / 325;
            const dx = Math.sin(emitted * 0.17);
            const u = Math.min(age, 1);
            const x = offsetX + source.x + dx * u * 22;
            if (age < 1) {
                const y = source.y - height(source.y) * (1 - u * u);
                spray.fillStyle(0x4a8ca0, 0.8).fillEllipse(x, y, 4.4, 7.5);
                spray.fillStyle(0xd5f4f8, 0.95).fillEllipse(x - 0.6, y - 1, 2.9, 5);
            } else {
                const bounce = (age - 1) * 325 / 95;
                spray.fillStyle(0xcaefff, 1 - bounce)
                    .fillCircle(x + dx * bounce * 11, source.y - 49 * bounce * (1 - bounce), 2.6);
            }
        }
        return true;
    };
}
