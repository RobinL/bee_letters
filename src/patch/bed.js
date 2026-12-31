import { gardenRandom } from '../garden/planting.js';

// A slice through the front bed. The lip follows the root crowns so the
// lighter topsoil and the darker, pebbly layer below meet at each seed.
export function paintSoil(ctx, seed) {
    const random = gardenRandom(seed);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, 100);
    for (let x = 0; x <= 1344; x += 3) {
        ctx.lineTo(x, 10 + 3 * Math.sin(x * 0.083) + 3.3 * random());
    }
    ctx.lineTo(1344, 100);
    ctx.closePath();
    ctx.strokeStyle = '#683a236c';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.clip();
    const wash = ctx.createLinearGradient(0, 8, 0, 100);
    wash.addColorStop(0, '#42241f8c');
    wash.addColorStop(0.34, '#7041297d');
    wash.addColorStop(1, '#3a1d1cba');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, 1344, 100);
    // Successive thin layers of sand and loam follow gentle changes in
    // the ground. Break up each exposed edge with a few rounded stones.
    for (const [depth, colour] of [[35, '#f1ad5221'], [66, '#351e191b'], [82, '#d2905721']]) {
        const phase = random() * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(0, 100);
        for (let x = 0; x <= 1344; x += 6) {
            const y = depth + 6 * Math.sin(x / 97 + phase) + 2.4 * Math.sin(x / 24) + random() * 3;
            ctx.lineTo(x, y);
        }
        ctx.lineTo(1344, 100);
        ctx.fillStyle = colour;
        ctx.fill();
    }
    for (let i = 0; i < 57; i++) {
        const x = random() * 1344, y = 14 + random() * 81;
        const w = 2 + random() * 4.5;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(random() - 0.5);
        ctx.fillStyle = i % 3 ? '#5f3e3094' : '#ae7d57a0';
        ctx.strokeStyle = '#3b221b86';
        ctx.lineWidth = 0.88;
        ctx.beginPath();
        ctx.ellipse(0, 0, w, w * 0.52, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(-w * 0.22, -w * 0.24, w * 0.52, w * 0.11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#fff0aa6c';
        ctx.fill();
        ctx.restore();
    }
    for (let i = 0; i < 1150; i++) {
        const x = random() * 1344, y = random() * 100;
        const r = 0.6 + 4.2 * random() ** 5;
        ctx.fillStyle = i % 3 === 0 ? '#fac89359' : '#371e1c4d';
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.68, random() - 0.5, 0, Math.PI * 2);
        ctx.fill();
    }
    ctx.restore();
}

// Lifting a storage root disturbs a small pocket of earth. Keep the
// lip and the loose crumbs in the plant's own layer, even at rest.
export function dugHole(ctx, plot, point) {
    const random = gardenRandom(plot.seed ^ 0xf7f5de3);
    const { width, item } = point;
    const r = Math.min(plot.width * 0.38, width * 0.5);
    const depth = Math.max(8, item.height / 2 + item.y - 2);
    ctx.save();
    ctx.rotate(item.angle);
    ctx.lineWidth = 1.85;
    // Leave a long taper where a carrot came out, a straight socket
    // for the leek and a broad hollow under the shoulder of a bulb.
    const taper = plot.species === 'carrot' || plot.species === 'parsnip';
    const leek = plot.species === 'leek';
    const shade = ctx.createLinearGradient(-r, 0, r, depth * 0.6);
    shade.addColorStop(0, '#321a14d6');
    shade.addColorStop(0.46, '#50261487');
    shade.addColorStop(1, '#43201440');
    ctx.fillStyle = shade;
    ctx.strokeStyle = '#ebac685c';
    ctx.beginPath();
    for (const side of [-1, 1]) {
        for (let i = 0; i <= 16; i++) {
            const p = side < 0 ? i / 16 : 1 - i / 16;
            const reach = taper ? (1 - p) ** 0.63 : Math.sqrt(1 - p ** (leek ? 8 : 2));
            const x = side * (r + 2.6 * (random() - 0.5)) * reach;
            ctx.lineTo(x, 3 + p * (depth - 3));
        }
    }
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(0, 3, r, 4, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#43251cbd';
    ctx.fill();
    for (let i = 0; i < 11; i++) {
        const x = (i % 2 ? 1 : -1) * (r + random() * 9);
        const y = -2 + 12 * random();
        const radius = 1.1 + 2.4 * random();
        ctx.beginPath();
        ctx.ellipse(x, y, radius, radius * 0.75, random(), 0, Math.PI * 2);
        ctx.fillStyle = i % 3 ? '#65412e' : '#a66b43';
        ctx.fill();
    }
    ctx.restore();
}

export function shade(ctx, width, y = 0) {
    ctx.save();
    ctx.translate(0, y);
    ctx.scale(width / 2, width / 10);
    const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    shadow.addColorStop(0, '#39221281');
    shadow.addColorStop(1, '#39221200');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// Pictorial labels sit behind the crowns until there is enough growth
// to recognise the crop. Each has a separate small layer, so the picture
// can fade away with its row without repainting the soil or nearby rows.
export function rowMarker(ctx, row, art, seed) {
    const random = gardenRandom(seed);
    const peg = art('marker');
    const sample = art(row.cultivar);
    const width = 47 + 4 * random();
    const h = width * peg.height / peg.width;
    const scale = Math.min(width * 0.73 / sample.width, h * 0.337 / sample.height);
    const w = scale * sample.width, size = scale * sample.height;
    ctx.save();
    ctx.translate(46, 89 + random() * 4);
    shade(ctx, 48, -3);
    ctx.rotate((random() - 0.5) * 0.38);
    ctx.drawImage(peg, -width / 2, -h, width, h);
    ctx.translate(0, -h * 0.791);
    ctx.rotate((random() - 0.5) * 0.62);
    ctx.drawImage(sample, -w / 2, -size / 2, w, size);
    ctx.restore();
}

// Each end pot overlaps a tool. Bake them together in their original
// order, and keep the lavender and the hat or barrow on their own.
export function bedLayers(plots, art, seed) {
    const random = gardenRandom(seed ^ 0x391cb46);
    const groups = new Map();
    function place(key, x, y, w, tilt = 0) {
        const image = art(key);
        const h = image.height * w / image.width;
        const quarter = Math.floor(x / (1344 / 4));
        if (!groups.has(quarter)) groups.set(quarter, []);
        groups.get(quarter).push({ image, x, y, w, h, tilt, shadow: w * 1.18 });
    }
    const pots = ['clay', 'blue', 'bowl'];
    for (const { x, y, pot } of plots) {
        if (!pot) continue;
        const key = pots.splice(Math.floor(random() * pots.length), 1)[0];
        const width = key === 'bowl' ? 136 : 111;
        place(key, x, y + width * art(key).height / art(key).width * 0.83, width);
    }
    place('lavender', 865, 253, 46);
    if (random() < 0.5) place('barrow', 543, 257, 129);
    else place('hat', 555, 247, 74, -0.13);
    const side = random() < 0.5 ? 1 : -1;
    place('packet', 672 - side * 560, 576, 43, side * 0.17);
    place('trowel', 672 + side * 535, 580, 29, -side * 0.73);
    return Array.from(groups.values(), crop);
}

function crop(props) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const { x, y, w, h, tilt, shadow } of props) {
        // The tool rotates about its foot. Its shadow stays horizontal.
        const sin = Math.abs(Math.sin(tilt));
        const reach = Math.max(shadow / 2, w / 2 + h * sin);
        const foot = Math.max(shadow / 10, w / 2 * sin);
        left = Math.min(left, x - reach);
        right = Math.max(right, x + reach);
        top = Math.min(top, y - h - foot);
        bottom = Math.max(bottom, y + foot);
    }
    // Leave a filtering gutter. Multiples of four land on the same pixel
    // grid as the full bed at every quarter-step painting resolution.
    left = 4 * Math.floor(left / 4) - 4;
    top = 4 * Math.floor(top / 4) - 4;
    const width = 4 * Math.ceil(right / 4) + 4 - left;
    const height = 4 * Math.ceil(bottom / 4) + 4 - top;
    return {
        left, top, width, height,
        paint(ctx) {
            for (const { image, x, y, w, h, tilt, shadow } of props) {
                ctx.save();
                ctx.translate(x - left, y - top);
                shade(ctx, shadow);
                ctx.rotate(tilt);
                ctx.drawImage(image, -w / 2, -h, w, h);
                ctx.restore();
            }
        }
    };
}
