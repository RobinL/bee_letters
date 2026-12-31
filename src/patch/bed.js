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

export function finishBeds(ctx, plots, art, seed) {
    const random = gardenRandom(seed ^ 0x391cb46);
    function place(key, x, y, w, tilt = 0) {
        const image = art(key);
        const h = image.height * w / image.width;
        ctx.save();
        ctx.translate(x, y);
        shade(ctx, w * 1.18);
        ctx.rotate(tilt);
        ctx.drawImage(image, -w / 2, -h, w, h);
        ctx.restore();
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
}
