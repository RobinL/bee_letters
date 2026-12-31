// The visible sky is only a hundred pixels high. Group small houses round
// a taller landmark, and keep their roofs clear of the nearer fence posts.
export function village(b, x, y, south = false) {
    const { range, pick, box, trace, line, oval } = b;
    const ink = south ? '#936451' : '#757479';
    const roof = south ? '#ad5a48' : '#957269';
    const wall = south ? '#f4cf92' : '#f2e1c9';
    const dark = south ? '#c68f6c' : '#b9ab98';
    function house(cx, base, w, h, tower = false) {
        const left = cx - w * 0.5,
            top = base - h;
        const ridge = top - (tower ? h * (south ? 0.23 : 0.6) : w * 0.27);
        box(left, top, w, h, wall);
        box(left, top, w * 0.32, h, dark);
        if (tower) {
            trace([left - 1, top, cx, ridge, left + w + 1, top], roof, ink);
            line([cx, ridge, cx, ridge - 5], ink, 1);
            if (!south) line([cx - 2, ridge - 3, cx + 2, ridge - 3], ink, 0.85);
            box(left, top + 9, w, 1, dark);
            for (const side of [-1, 1]) oval(cx + side * 2.4, top + 5, 1.1, 2.9, ink);
        } else {
            box(cx + w * 0.26, ridge - 2, 2.4, 6, dark);
            trace(
                [left - 1, top, left + w * 0.22, ridge, left + w * 0.84, ridge, left + w + 1, top],
                pick([roof, roof, ink]),
                ink,
                0.65
            );
        }
        for (let i = 0; i < w / 6; i++) box(left + 2.5 + i * 5.3, base - 6, 1.65, 3, ink);
    }
    const count = south ? 14 : 8;
    const houses = Array.from({ length: count }, () => {
        const dx = range(-70, 74);
        return { dx, up: range(0, 12) - Math.abs(dx) * 0.17 };
    }).sort((a, c) => c.up - a.up);
    house(x + 8, y - 6, 11, range(23, 28), true);
    house(x - 8, y - 4, 25, 13);
    for (const { dx, up } of houses) {
        if (Math.abs(dx) < 15 && up > 4) continue;
        house(x + dx, y + 4 - up, range(11, 20), range(7, 13));
    }
}

// A ridge drawn as a sum of hills, followed by broken spots of scrub.
// Following the same height function keeps every tree attached to the land.
function ridge(b, shape, fill, line, scrub) {
    const { trace, range, oval, pick } = b;
    const points = [];
    for (let x = -5; x < 1356; x += 5) {
        const y = shape(x) + range(-1.1, 1.1);
        points.push(x, y);
        if (scrub && range(0, 1) < 0.63) {
            const r = range(2.5, 7.5);
            oval(x, y, r, r * range(0.7, 1.15), pick(scrub));
        }
    }
    trace([...points, 1354, 110, -5, 110], fill);
    b.line(points, line, 1.05);
}

function downs(b, place, focus) {
    const { range, pick, wash, line, oval } = b;
    const south = place.id === 'valley';
    const far = south ? ['#e9ad79', '#ae8894'] : ['#b5cacf', '#9bb9b5'];
    const middle = south ? ['#b39c70', '#bf856b'] : ['#a4b889', '#8daa76'];
    const near = south ? ['#98984e', '#676f54'] : ['#849653', '#617f4c'];
    const phase = range(-5, 5);
    const hill = (x, level) => level + 11 * Math.sin(x * 0.017 + phase) + 8 * Math.cos(x * 0.007 + phase);
    ridge(b, x => hill(x, 53), wash(30, 89, ...far), far[1]);
    const slope = x => 59 + 18 * (1 - Math.cos((x - focus) * 0.012)) * 0.62 + Math.sin(x * 0.029 + phase) * 4;
    ridge(b, slope, wash(53, 89, ...middle), middle[1]);
    for (let i = 0; i < 90; i++) {
        const x = range(0, 1344);
        const y = slope(x) + range(3, 18);
        line(
            [x, y, x + 19, y - 2, x + range(32, 62), y + range(-7, 4)],
            pick(['#ffed9a44', '#5441562b']),
            range(1, 3)
        );
    }
    village(b, focus, 75, south);
    const trees = x => 86 + 7 * Math.sin((x - focus) * 0.019) + 5 * Math.sin((x - focus) * 0.04);
    for (let i = 0; i < 56; i++) {
        const x = range(0, 1344);
        if (Math.abs(x - focus) < 48) continue;
        const y = trees(x);
        const h = range(10, 30);
        if (south) {
            line([x, y, x, y - h * 0.58], near[1], 1.5);
            oval(x, y - h * 0.57, range(1.8, 3.5), h * 0.52, pick(near), range(-0.1, 0.1));
        } else {
            for (let j = 0; j < 5; j++)
                oval(x + range(-9, 9), y + range(-10, 2), range(4, 10), range(5, 11), pick(near));
        }
    }
    ridge(b, trees, wash(72, 103, ...near), near[1], near);
}

function bay(b, x) {
    const { range, pick, trace, line, oval, box, wash, halo } = b;
    box(0, 53, 1344, 52, wash(53, 102, '#6c9fad', '#86c8c1', '#8abfc5'));
    for (let i = 0; i < 360; i++) {
        oval(
            range(0, 1344),
            range(53, 102),
            range(2, 18),
            range(0.25, 0.86),
            pick(['#fff8dcaa', '#36899355', '#afd9bc77'])
        );
    }
    // A chalk headland. Erosion leaves isolated stacks to seaward.
    for (const cx of [x - 42, x - 10, x + 8, x + 36, x + 67, x + 101, x + 117, x - 113]) {
        const y = 65 + range(-4, 5);
        const h = Math.max(8, 19 - Math.abs(cx - x) * 0.11);
        const w = range(15, 29);
        oval(cx, y + 2, w * 1.12, 3, '#fffcee99');
        trace(
            [cx - w, y + 1, cx - w * 0.8, y - h, cx + w * 0.7, y - h + 1, cx + w, y + 2],
            wash(y - h, y, '#efe1c4', '#cbbea4'),
            '#9c9785'
        );
        for (let i = 0; i < 12; i++) {
            const sx = cx + range(-w * 0.78, w * 0.78);
            line([sx, y - h * range(0.54, 0.94), sx - 3, y + 1], pick(['#ffeecd', '#91867c77']), range(0.7, 2));
        }
        oval(cx, y - h, w * 0.84, 3.7, '#93a065');
    }
    // A tapered lighthouse with a domed lantern and a gallery.
    const ink = '#605b56',
        white = '#fff2ce',
        red = '#b44638';
    box(x + 6, 39, 22, 10, white);
    trace([x + 3, 40, x + 11, 34, x + 23, 34, x + 31, 40], red, ink);
    box(x + 18, 43, 4, 5, ink);
    trace([x - 10, 49, x - 5, 16, x + 5, 16, x + 10, 49], white, ink);
    trace([x - 8, 38, x - 6, 27, x + 6, 27, x + 8, 38], red);
    trace([x + 1, 17, x + 5, 17, x + 10, 49, x + 5, 49], '#655b5a46');
    box(x - 1.5, 21, 3, 4, ink);
    box(x - 2, 40, 4, 8, ink);
    box(x - 7, 16, 14, 2.5, ink);
    box(x - 4, 9, 8, 7, ink);
    box(x - 2.8, 9, 5.6, 6.5, '#ffeba5');
    trace([x - 6, 9, x, 4, x + 6, 9], red, ink);
    halo(x, 12, 13, 13, '#fff8aaca');
    for (const side of [-1, 1]) {
        const sx = x + side * range(159, 228);
        const y = range(70, 79);
        trace([sx - 11, y, sx + 11, y, sx + 6, y + 4, sx - 7, y + 4], '#995c4c');
        line([sx, y, sx, y - 27], ink);
        trace([sx + 1, y - 25, sx + 10, y - 2, sx + 1, y - 2], white);
        trace([sx - 1, y - 22, sx - 10, y - 1, sx - 1, y - 3], side < 0 ? '#d67855' : '#f8f3dc');
        line([sx - 15, y + 4, sx + 13, y + 5], white);
    }
    ridge(
        b,
        u => 95 - 29 * Math.sin((u - x) * 0.0031) ** 4 + 4 * Math.sin(u * 0.029),
        wash(61, 102, '#9fb084', '#528374'),
        '#738466',
        ['#76a180', '#618a79']
    );
}

function wood(b, focus) {
    const { range, pick, line, oval, box, wash } = b;
    const bronze = pick([false, false, true]);
    const crowns = bronze
        ? ['#c27939', '#d89843', '#b64d29', '#dba64c']
        : ['#57834b', '#649449', '#93a340', '#b3b84e'];
    box(0, 0, 1344, 105, wash(0, 100, '#a5c5b62b', '#dfebb795', '#8ea96c'));
    for (let row = 0; row < 2; row++) {
        for (let x = range(-23, 35); x < 1380; x += range(25, 50)) {
            const dx = x - focus;
            const height = range(70, 133) - 48 * Math.exp((-dx * dx) / 17000);
            const y = 101 - height;
            const trunk = row ? '#655542a8' : '#71907590';
            const branch = range(-18, 18);
            line([x, 111, x - 2, y + height * 0.59, x + branch, y], trunk, row ? 5.5 : 3);
            for (let i = 0; i < 4; i++) {
                const cx = x + range(-37, 37) + branch * 0.54;
                const cy = y + range(-8, 42);
                line([x, y + height * 0.79, cx, cy], trunk, row ? 2.1 : 1.5);
                for (let j = 0; j < 10; j++) {
                    const by = range(-12, 10);
                    oval(
                        cx + range(-19, 19),
                        cy + by,
                        range(6, 18),
                        range(4, 12),
                        row ? pick(crowns) + '8a' : '#83ac8080'
                    );
                }
            }
        }
    }
    b.halo(focus, 25, 183, 92, '#fff7cbe6');
    ridge(b, x => 80 + 9 * Math.sin(x * 0.038), '#6c915d', '#638155', ['#80a752', '#63944e']);
}

export function horizon(brush, place, focus) {
    if (place.id === 'coast') bay(brush, focus);
    else if (place.id === 'woodland') wood(brush, focus);
    else downs(brush, place, focus);
}
