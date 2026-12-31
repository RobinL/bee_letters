// Draw the sky and the little watercolour marks once per jungle. Rain,
// spray and the reflected light all share this texture on both renderers.
export const SHOWER = 'jungle-sunshower';

function wash(ctx, x, y, rx, ry, colour) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(rx, ry);
    const paint = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    paint.addColorStop(0, colour);
    paint.addColorStop(1, colour.slice(0, 7) + '00');
    ctx.fillStyle = paint;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
}

// A small opening in the canopy has a garland across it. Lower the crown
// of the bow to show the colours in the gap just above the waterfall.
function rainbow(ctx, skylight, random) {
    const radius = skylight.width < 202 ? 108 : 124 + skylight.width * 0.08;
    const cy = skylight.width < 202 ? 181 : 201;
    const band = ctx.createRadialGradient(0, cy, radius - 27, 0, cy, radius + 27);
    for (const [stop, colour] of [
        [0, '#fffce800'], [0.19, '#fffcf261'], [0.28, '#b78affb6'],
        [0.35, '#7b86ffb0'], [0.43, '#61cdf5bb'], [0.5, '#7ee2b5bf'],
        [0.57, '#fff773e2'], [0.65, '#ffb654d7'], [0.72, '#ff7473c6'],
        [0.8, '#ffbf8c4c'], [1, '#fffad400']
    ]) band.addColorStop(stop, colour);
    ctx.translate(198, 0);
    ctx.fillStyle = band;
    ctx.fillRect(-198, 0, 396, 155);
    // Broken threads of light along the arc preserve the paper texture.
    for (let i = 0; i < 560; i++) {
        const theta = random() * 2.6 - 1.3;
        const r = radius + (random() - 0.5) * 30;
        ctx.beginPath();
        ctx.ellipse(r * Math.sin(theta), cy - r * Math.cos(theta),
            0.4 + random() * 6, 0.25 + random() * 0.65, theta, 0, Math.PI * 2);
        ctx.fillStyle = i % 4 ? '#fffde621' : '#52298713';
        ctx.fill();
    }
    // Lose the ends in the spray, then compress the same arc into a few
    // broken horizontal streaks of colour just below the waterline.
    const fade = ctx.createLinearGradient(0, 96, 0, 155);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(1, '#ffffff00');
    ctx.globalCompositeOperation = 'destination-in';
    ctx.fillStyle = fade;
    ctx.fillRect(-198, 0, 396, 184);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 0.23;
    ctx.translate(0, 180);
    ctx.scale(1, -1);
    for (let i = 0; i < 7; i++) {
        ctx.drawImage(ctx.canvas, 0, i * 21, 396, 20, -199 + random() * 5, i * 3.6, 396, 2.2);
    }
}

// After a canopy shower, the low sun catches the rain between the crowns.
// Paint the shafts once, including the fine suspended droplets in each.
function sunbreak(ctx, random) {
    wash(ctx, 242, 45, 130, 85, '#fff597e6');
    const light = ctx.createLinearGradient(0, 0, 0, 175);
    light.addColorStop(0, '#fff8cc00');
    light.addColorStop(0.32, '#fffde6b3');
    light.addColorStop(1, '#ffe77900');
    for (let i = 0; i < 28; i++) {
        const x = random() * 149 + 175;
        const w = 4 + random() ** 2 * 23;
        const reach = 126 + (240 - x) * 0.57;
        ctx.fillStyle = light;
        ctx.globalAlpha = 0.12 + random() * 0.37;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + w, 0);
        ctx.lineTo(x - reach + w * 1.74, 175);
        ctx.lineTo(x - reach, 175);
        ctx.fill();
        ctx.fillStyle = '#fffdea';
        for (let j = 0; j < 10; j++) {
            const y = 42 + random() * 112;
            ctx.beginPath();
            ctx.arc(x + random() * w - reach * y / 175, y, 0.4 + random(), 0, 2 * Math.PI);
            ctx.fill();
        }
    }
}

export function paintShower(textures, skylight, random, forest) {
    const atlas = textures.createCanvas(SHOWER, 512, 400);
    const ctx = atlas.context;
    function frame(name, x, y, width, height, paint) {
        atlas.add(name, 0, x, y, width, height);
        ctx.save();
        ctx.translate(x, y);
        ctx.beginPath();
        ctx.rect(0, 0, width, height);
        ctx.clip();
        paint();
        ctx.restore();
    }

    frame('bow', 0, 0, 396, 184, () => forest ? sunbreak(ctx, random) : rainbow(ctx, skylight, random));
    frame('cloud', 0, 190, 336, 192, () => {
        const shade = ctx.createLinearGradient(0, 0, 0, 192);
        shade.addColorStop(0, '#193d6660');
        shade.addColorStop(0.46, '#1954762a');
        shade.addColorStop(1, '#0c365434');
        ctx.fillStyle = shade;
        ctx.fillRect(0, 0, 336, 192);
        wash(ctx, skylight.x / 4, 27, 190, 55, '#ccdfee41');
    });
    frame('mist', 342, 196, 164, 76, () => {
        wash(ctx, 82, 42, 82, 34, '#e4f8faad');
        for (let i = 0; i < 45; i++) {
            const x = random() * 96 - 48;
            const r = (1 - Math.abs(x) / 84) * (9 + random() * 21);
            wash(ctx, x + 82, 44 - 18 * random(), r, r * 0.78, i % 2 ? '#ffffed47' : '#cdefff3b');
        }
        for (let i = 0; i < 78; i++) {
            const x = random() * 136 - 68;
            const y = 42 - random() * 38 + x * x * 0.003;
            ctx.fillStyle = i % 3 ? '#fafff788' : '#adf7fa7b';
            ctx.beginPath();
            ctx.arc(x + 82, y, 0.4 + random() * 1.24, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    // Give the tapered trails a cool edge so they still read against the
    // pale sky. Smaller drops in the distance travel together in sheets.
    function streak() {
        const rain = ctx.createLinearGradient(0, 0, 0, 36);
        rain.addColorStop(0, '#99ddf700');
        rain.addColorStop(0.54, '#e4ffffe9');
        rain.addColorStop(1, '#ffffea');
        ctx.beginPath();
        ctx.moveTo(4, 0);
        ctx.quadraticCurveTo(-1, 36, 4, 35);
        ctx.quadraticCurveTo(9, 36, 4, 0);
        ctx.strokeStyle = '#34769c74';
        ctx.lineWidth = 1.6;
        ctx.stroke();
        ctx.fillStyle = rain;
        ctx.fill();
    }
    function sheet(width, count) {
        for (let i = 0; i < count; i++) {
            ctx.save();
            ctx.translate(1 + random() * (width - 10), 1 + random() * 50);
            ctx.scale(0.37 + random() * 0.41, 0.4 + random() * 0.52);
            ctx.rotate((random() - 0.5) * 0.074);
            streak();
            ctx.restore();
        }
    }
    frame('sheet', 342, 281, 164, 86, () => sheet(164, 23));
    frame('fine', 400, 86, 108, 86, () => sheet(108, 18));
    frame('streak', 400, 0, 8, 36, streak);
    frame('ring', 416, 0, 64, 20, () => {
        for (const [start, end, colour, y] of [
            [0, 2 * Math.PI, '#196c7660', 11],
            [-0.4, 2.8, '#fffeed', 10],
            [3.2, 5.4, '#e4fafaab', 10]
        ]) {
            ctx.beginPath();
            ctx.ellipse(32, y, 29, 6, 0, start, end);
            ctx.lineWidth = 2.2;
            ctx.strokeStyle = colour;
            ctx.stroke();
        }
    });
    frame('bead', 416, 24, 20, 20, () => {
        const water = ctx.createLinearGradient(7, 1, 12, 19);
        water.addColorStop(0, '#caefff');
        water.addColorStop(0.5, '#36677792');
        water.addColorStop(1, '#fcffe6');
        ctx.beginPath();
        ctx.arc(10, 10, 8, 0, Math.PI * 2);
        ctx.fillStyle = water;
        ctx.fill();
        ctx.strokeStyle = '#dfffffcf';
        ctx.lineWidth = 1.4;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(7, 6, 2.8, 0, Math.PI * 2);
        ctx.fillStyle = '#fffff4';
        ctx.fill();
    });
    frame('glint', 444, 28, 40, 40, () => {
        wash(ctx, 20, 20, 19, 19, '#fff5a9eb');
        wash(ctx, 20, 20, 3, 20, '#fffef4');
        wash(ctx, 20, 20, 16, 3, '#fffef4');
    });
    atlas.refresh();
}
