// All the small details are painted once at twice their display resolution.
// Give each wash a little tooth to match the grain in the garden cutouts.
function tile(w, h, draw) {
    const canvas = document.createElement('canvas');
    canvas.width = w * 2;
    canvas.height = h * 2;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.save();
    draw(ctx);
    ctx.restore();
    return canvas;
}

function grainTiles(images, random) {
    const flecks = tile(33, 37, ctx => {
        for (let i = 0; i < 570; i++) {
            ctx.fillStyle = i % 3 === 0 ? '#57332134' : '#fffbd734';
            ctx.fillRect(random() * 33, random() * 37, 1, 0.8);
        }
    });
    for (const image of images) {
        const ctx = image.getContext('2d');
        ctx.resetTransform();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = ctx.createPattern(flecks, 'repeat');
        ctx.fillRect(0, 0, image.width, image.height);
    }
}

function shape(ctx, path, fill, edge, width = 1) {
    const p = new Path2D(path);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(p);
    }
    if (edge) {
        ctx.strokeStyle = edge;
        ctx.lineWidth = width;
        ctx.stroke(p);
    }
}

const paints = {
    green: ['#eeef72', '#93ae36', '#557128'],
    apple: ['#ffad5a', '#ed482c', '#a0272a'],
    pear: ['#fff48d', '#ffd242', '#bd7430'],
    plum: ['#bca1c9', '#82529f', '#3f2c60'],
    pippin: ['#ffffc5', '#f7df52', '#e5852a'],
    redPear: ['#ffdb94', '#ee7048', '#9a2933'],
    mirabelle: ['#ffef9c', '#fbb730', '#c47721'],
    orange: ['#ffd95a', '#ff9025', '#bf4815'],
    lemon: ['#ffffbf', '#ffe130', '#c69c18'],
    peach: ['#ffdea2', '#ffa66d', '#d2413c'],
    cherries: ['#ff9e8b', '#df2e37', '#841c37']
};

// The origin is the top of the stem. Leave it attached while the fruit swells.
function fruit(kind, ripe) {
    return tile(36, 44, ctx => {
        ctx.translate(18, 19);
        const pear = kind === 'pear' || kind === 'redPear', plum = kind === 'plum' || kind === 'mirabelle';
        const tone = paints[ripe ? kind : 'green'];
        const wash = ctx.createRadialGradient(-4, -3, 0, 0.5, -1, 11);
        wash.addColorStop(0, tone[0]);
        wash.addColorStop(0.5, tone[1]);
        wash.addColorStop(1, tone[2]);
        if (kind === 'cherries') {
            for (const side of [-1, 1]) {
                shape(ctx, 'M0 -16Q'+side*10+' -6 '+side*7+' '+(side>0?6:1), null, '#557031', 1.7);
                ctx.save();
                ctx.translate(side*7,side>0?8:2);
                const skin = ctx.createRadialGradient(-2,-3,0,0,-1,8);
                tone.forEach((colour,i) => skin.addColorStop(i/2,colour));
                shape(ctx, 'M0 -5C-12 -10 -8 9 0 8Q8 8 7 -2Q6 -7 0 -5Z',skin,'#6c2c30');
                shape(ctx,'M-4 -1L-3 -3',null,'#ffffffbd',1.8);
                ctx.restore();
            }
            shape(ctx, 'M-1 -14Q-8 -19 -15 -12Q-9 -7 -1 -14Z', '#799d3a', '#3f6529');
            return;
        }
        const body = kind === 'orange' ? 'M0 -10C-15 -11 -15 12 0 12C15 12 15 -11 0 -10Z'
            : kind === 'lemon' ? 'M-1 -13L3 -10Q11 -5 7 5L2 10L0 14L-4 10Q-13 -1 -4 -10Z'
            : kind === 'peach' ? 'M0 -9C-14 -12 -15 5 0 12C13 7 15 -12 0 -9Z'
            : pear ? 'M0 -12C-4 -12 -3 -7 -7 0C-15 15 15 15 7 0C4 -6 5 -12 0 -12Z'
            : plum ? 'M0 -9C-11 -11 -10 10 -1 10C9 10 12 -10 0 -9Z'
            : 'M0 -8C-15 -13 -12 4 -6 9Q-4 11 0 9Q6 12 9 4C14 -6 10 -12 0 -8Z';
        shape(ctx, body, wash, plum ? '#412d48' : '#883f28', 1.1);
        if (plum || kind === 'peach') shape(ctx, 'M0 -8Q6 -3 1 8', null,
            kind === 'plum' ? '#382b588e' : '#9b473990', 0.9);
        shape(ctx, pear ? 'M-5 2L-4 0' : 'M-6 -3Q-6 -5 -4 -5', null, '#fff7d7d1', 2.2);
        shape(ctx, 'M0 -18Q-3 -14 0 -8', null, '#513919', 1.55);
        shape(ctx, 'M-1 -13Q4 -20 13 -15Q8 -8 -1 -13Z', '#7f9d36', '#415622', 0.9);
        shape(ctx, 'M0 -13L8 -15', null, '#def081', 0.75);
        for (let i = 0; i < 9; i++) {
            ctx.fillStyle = '#ffeba588';
            ctx.fillRect(4 + i * 5.7 % 3, i * 3.6 % 8 - 4, 0.7, 0.8);
        }
    });
}

function blossom() {
    return tile(24, 24, ctx => {
        ctx.translate(12, 12);
        for (let i = 0; i < 5; i++) {
            ctx.rotate(Math.PI * 0.4);
            shape(ctx, 'M0 0C-7 -3 -4 -12 0 -9C5 -12 6 -2 0 0', i % 2 ? '#ffdfd9' : '#fff8ea', '#bd6a63', 0.8);
            shape(ctx, 'M0 -2L-1 -6', null, '#ed9d95');
        }
        for (let i = 0; i < 8; i++) {
            ctx.rotate(2.4);
            ctx.fillStyle = i % 2 ? '#ffcf1c' : '#d47312';
            ctx.fillRect(-1.4, Math.sqrt(i) - 2.3, 2.7, 2.8);
        }
    });
}

function barkGrain() {
    return tile(39, 47, ctx => {
        ctx.fillStyle = '#986645';
        ctx.fillRect(0, 0, 39, 47);
        for (let i = 0; i < 95; i++) {
            const x = i * 13.31 % 39, y = i * 29.73 % 47;
            shape(ctx, `M${x} ${y}l${Math.cos(i * 13)} ${1 + i % 7}`, null,
                i % 2 ? '#64341d69' : '#ffc78856', 0.7);
        }
    });
}

// Sun coming through the gaps in the boughs. Cast the shade in a single
// soft-edged wash, then lift out little windows of light.
function dapple(random) {
    return tile(200, 57, ctx => {
        ctx.translate(100, 28);
        ctx.scale(1, 0.26);
        const shade = ctx.createRadialGradient(0, 0, 0, 0, 0, 100);
        shade.addColorStop(0, '#424c34aa');
        shade.addColorStop(0.65, '#52672e60');
        shade.addColorStop(1, '#74853100');
        ctx.fillStyle = shade;
        ctx.fillRect(-100, -100, 200, 200);
        ctx.globalCompositeOperation = 'source-atop';
        for (let i = 0; i < 230; i++) {
            const a = 2.4 * i, r = 95 * Math.sqrt(random());
            ctx.beginPath();
            ctx.ellipse(Math.cos(a) * r, Math.sin(a) * r, 1 + random() * 7, 2 + random() * 9, a, 0, 2 * Math.PI);
            ctx.fillStyle = i % 3 ? '#eeef9685' : '#31513373';
            ctx.fill();
        }
    });
}

function ladder() {
    return tile(114, 178, ctx => {
        ctx.translate(34, 174);
        // A narrow top rests in a fork. The lower rungs are slightly wider.
        function timber(path, width) {
            shape(ctx, path, null, '#543821', width + 2.3);
            shape(ctx, path, null, '#c28a49', width);
            ctx.save();
            ctx.translate(-1.2, -1.4);
            shape(ctx, path, null, '#f9d990', width * 0.35);
            ctx.restore();
        }
        for (let i = 0; i < 7; i++) {
            const x = 5 + i * 7.6, y = -17 - i * 22;
            timber(`M${x - 25 + i} ${y}l${50 - i * 2} -1`, 5.8);
        }
        timber('M-25 0L40 -166', 7);
        timber('M26 0L74 -168', 7);
        for (let i = 0; i < 7; i++) {
            const x = 5 + i * 7.6, y = -17 - i * 22;
            for (const s of [-1, 1]) {
                ctx.beginPath();
                ctx.arc(x + s * (25 - i), y, 1.6, 0, 2 * Math.PI);
                ctx.fillStyle = '#5a382a';
                ctx.fill();
            }
        }
        shape(ctx, 'M-10 -34L1 -63M24 -122L36 -151M41 -57L52 -96', null, '#754531c7', 0.85);
    });
}

// Draw the handle and the far lip first, so the fruit can land behind the weave.
function basket(front) {
    return tile(124, 94, ctx => {
        ctx.translate(62, 83);
        const ink = '#744625';
        function cane(path, width) {
            shape(ctx, path, null, ink, width + 2.6);
            shape(ctx, path, null, '#dda450', width);
            shape(ctx, path, null, '#ffde86', width * 0.36);
        }
        if (!front) {
            shape(ctx, 'M-53 -37C-50 -54 50 -54 53 -37Q48 -12 0 -10Q-48 -12 -53 -37Z',
                '#78472c', ink, 1.5);
            cane('M-51 -36C-49 -53 50 -53 51 -36', 5.5);
            cane('M-47 -34C-43 -95 41 -103 45 -32', 5);
            return;
        }
        const colour = ctx.createLinearGradient(-49, 0, 49, 0);
        colour.addColorStop(0, '#b2723a');
        colour.addColorStop(0.36, '#eabe73');
        colour.addColorStop(1, '#aa6531');
        const body = 'M-52 -36C-53 -24 54 -23 52 -36L43 -7C32 4 -31 4 -43 -7Z';
        shape(ctx, body, colour, ink, 1.4);
        ctx.save();
        ctx.clip(new Path2D(body));
        for (let i = -6; i <= 6; i++) {
            shape(ctx, `M${i * 8} -34L${i * 6.3} 0`, null, '#7d4526c9', 3);
        }
        for (let j = 0; j < 5; j++) {
            for (let i = -7; i < 7; i++) {
                const n = i + (j % 2) * 0.5;
                const x = n * (8 - j * 0.36);
                const y = -24 + j * 5 - n * n * 0.18;
                shape(ctx, `M${x - 4} ${y}q4 1 8 ${-0.35 * n}`, null, '#935731', 5.3);
                shape(ctx, `M${x - 3} ${y}q3 1 6 ${-0.35 * n}`, null, i % 2 ? '#d99b53' : '#f3c776', 3.4);
            }
        }
        ctx.restore();
        cane('M-52 -37C-50 -24 50 -24 52 -37', 5.5);
        cane('M-41 -7C-28 1 27 1 41 -7', 3.5);
        // A corner of the checked picking cloth hangs over the rim.
        const cloth = 'M16 -39Q31 -43 44 -38L36 -11L31 -14L25 -12L18 -14Z';
        shape(ctx, cloth, '#fff6de', '#704337', 1.1);
        ctx.clip(new Path2D(cloth));
        for (let i = 0; i < 4; i++) {
            shape(ctx, `M${17 + i * 8} -41l${2 - i * 3} 30`, null, '#ba38249e', 3.8);
            shape(ctx, `M15 ${-36 + i * 6}q12 -1 30 -2`, null, '#ba38249e', 3);
        }
    });
}

export function orchardArt(random, crop) {
    const fruitTiles = {};
    for (const [tree, kind] of Object.entries(crop)) {
        fruitTiles[tree] = [fruit(kind, false), fruit(kind, true)];
    }
    const tiles = { flower: blossom(), ladder: ladder(), rim: basket(true), handle: basket(false),
        grain: barkGrain(), shade: dapple(random) };
    grainTiles([...Object.values(tiles), ...Object.values(fruitTiles).flat()], random);
    return { fruit: fruitTiles, ...tiles };
}
