// All attachments are in the original plate's coordinates. The open
// doorway, bird table and the three planting positions remain unchanged.
const wood = '#60432e',
    cream = '#ffe6bb';

function shutters(b, colour, trim, light) {
    const { box, line, trace } = b;
    for (const x of [834, 884]) {
        const y = x < 850 ? 97 : 98;
        box(x + 1, y + 2, 13, 39, '#46261a4e');
        box(x, y, 13, 39, wood);
        box(x + 1, y + 1, 11, 37, trim);
        for (let i = 0; i < 6; i++) {
            box(x + 2, y + 4 + i * 5, 9, 2, colour);
            box(x + 2, y + 4 + i * 5, 9, 0.65, '#fff9dbbc');
        }
        for (const dy of [8, 31]) line([x + 3, y + dy, x + 10, y + dy], wood, 1.53);
    }
    if (light === 'mist') {
        // Alpine fretwork and a heart cut out over the door.
        for (let i = 0; i < 9; i++) {
            const x = 826 + i * 7.4;
            b.oval(x, 91, 4.2, 3.3, cream);
            b.oval(x, 91, 1.25, 1.3, colour);
        }
        trace([952, 65, 955, 58, 963, 59, 965, 61, 971, 57, 978, 60, 980, 66, 965, 77], cream, wood);
        trace([955, 65, 958, 61, 963, 62, 965, 65, 971, 60, 976, 62, 977, 65, 965, 74], colour);
    }
}

function lifebelt({ ctx, oval, line, box }) {
    const x = 915,
        y = 111;
    line([x - 13, y - 14, x, y - 26, x + 13, y - 14], wood, 1.55);
    box(x - 1, y - 27, 3, 4, wood);
    ctx.beginPath();
    ctx.arc(x, y, 18.8, 0, Math.PI * 2);
    ctx.strokeStyle = '#fcd094';
    ctx.lineWidth = 1.7;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + 1.5, 14, 0, Math.PI * 2);
    ctx.strokeStyle = '#674333c2';
    ctx.lineWidth = 10;
    ctx.stroke();
    ctx.lineCap = 'butt';
    for (let i = 0; i < 8; i++) {
        ctx.beginPath();
        ctx.arc(x, y, 14, (i * Math.PI) / 4 - 0.3, ((i + 1) * Math.PI) / 4 - 0.3 + 0.05);
        ctx.lineWidth = 7.6;
        ctx.strokeStyle = i % 2 ? '#fff4dc' : '#d34e39';
        ctx.stroke();
    }
    ctx.lineCap = 'round';
    oval(x - 11, y - 10, 4, 1.1, '#fff8dfaa', -0.86);
    // Floats on two lengths of line on the other side of the door.
    for (const [px, py, colour] of [
        [1002, 106, '#e46348'],
        [1013, 119, '#5797ae']
    ]) {
        line([1007, 85, px, py], wood, 1.1);
        oval(px, py, 5.2, 12, wood);
        oval(px, py, 4.4, 11, colour);
        box(px - 4.4, py + 1, 8.8, 4, cream);
        line([px - 2, py - 6, px - 2, py - 2], '#ffffff99', 1.5);
    }
}

function lavender({ range, pick, oval, line }, x, y) {
    line([x, y, x - 3, y - 9], wood);
    for (let i = 0; i < 21; i++) {
        const dx = range(-12, 12),
            h = range(20, 41);
        line([x - dx * 0.34, y - 8, x + dx, y + h], pick(['#5a5e3e', '#818454', '#d2bc77']), 1.14);
        for (let n = 0; n < 5; n++) {
            oval(
                x + dx * (1 - n * 0.065),
                y + h - n * 2.5,
                1.5,
                2.35,
                pick(['#645489', '#a77ebd', '#8c68aa', '#d4b9ea']),
                0.5
            );
        }
    }
    line([x - 4, y, x + 4, y], wood, 4);
    line([x - 4, y - 1, x + 4, y - 1], cream, 1.7);
}

function wreath({ oval, pick, range, line }, x, y) {
    line([x - 6, y - 11, x, y - 24, x + 7, y - 10], wood, 1.7);
    const bronze = pick([false, true]);
    const leaves = bronze
        ? ['#ad572f', '#da8b33', '#835031', '#eab852']
        : ['#556737', '#889c3b', '#355138', '#a8b344'];
    for (let i = 0; i < 40; i++) {
        const a = (i / 40) * Math.PI * 2;
        const r = range(11, 17);
        const px = x + Math.cos(a) * r,
            py = y + Math.sin(a) * r;
        oval(px, py, 2.61, 5.4, pick(leaves), a + range(-0.4, 0.71));
        if (i % 4 === 0) {
            oval(px, py, 2.8, 2.6, '#ad3828');
            oval(px - 1, py - 1, 1, 1, '#ffbb8b');
        }
    }
}

function star({ oval, halo, line, trace }, x, y) {
    line([x, y - 22, x, y], wood, 1.7);
    const points = [];
    for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 7 : 15;
        const angle = i * 0.2 * Math.PI;
        points.push(x + r * Math.sin(angle), y - r * Math.cos(angle));
    }
    trace(points, '#ffbd58', wood, 2.1);
    halo(x, y, 35, 45, '#ffce59a8');
    halo(x, y, 17, 19, '#fff9afcd');
    oval(x, y, 4.8, 5, '#fffad5');
}

function pennants(b, start, y, end) {
    const { range, pick, line, trace } = b;
    const colours = pick([
        ['#d86046', '#ffcd52', '#80aba1'],
        ['#9f7fb1', '#da795a', '#fce991', '#749696']
    ]);
    const n = Math.round((end - start) / range(22, 27));
    const step = (end - start) / n;
    const drop = range(12, 29);
    const sag = i => y + drop * (i / n) * (1 - i / n) * 4;
    for (let i = 0; i < n; i++) {
        const x = start + i * step;
        line([x, sag(i), x + step, sag(i + 1)], '#735137', 1.3);
        const length = range(14, 21);
        trace(
            [x + 3, sag(i + 0.12), x + step - 3, sag(i + 0.88), x + step * 0.47, sag(i + 0.5) + length],
            colours[i % colours.length],
            wood,
            0.83
        );
        line([x + 4, sag(i + 0.12) + 1, x + step - 4, sag(i + 0.88) + 1], '#ffefc6be', 1);
    }
}

export function dressCottage(b, place, colour) {
    const { pick, box, oval, line, range } = b;
    const trim = place.id === 'alps' ? cream : pick([cream, '#f1c575', '#d6dfac']);
    if (place.id === 'alps' || b.random() < 0.5) shutters(b, colour, trim, place.light);
    if (place.id === 'coast') {
        lifebelt(b);
        if (b.random() < 0.6) pennants(b, 1024, 100, 1274);
    } else if (place.id === 'valley') {
        lavender(b, 915, 90);
        if (b.random() < 0.64) lavender(b, 1006, 93);
    } else if (place.id === 'dusk') {
        star(b, 915, 109);
        star(b, 1005, 114);
    } else if (place.id === 'woodland') {
        wreath(b, 914, 111);
        // Patches of moss on the exposed side of the roof.
        for (let i = 0; i < 120; i++) {
            const x = range(831, 890);
            const y = 87 - (i % 3) * 11 + range(-3, 1);
            if (x + (y - 87) * 1.3 < 831) continue;
            oval(x, y, range(1.1, 3.8), range(0.7, 2.5), pick(['#8b964cbe', '#cbbe61aa', '#53733dd9']));
        }
    } else if (place.id === 'downs') {
        pennants(b, 1024, 100, pick([1137, 1274]));
        if (b.random() < 0.5) pennants(b, 606, 100, 786);
    }
    // A small house martin box in the eaves, well away from the feeder.
    if (place.id === 'alps' || place.id === 'downs') {
        const x = pick([906, 999]);
        box(x + 1, 101, 20, 24, '#5942347e');
        box(x, 99, 19, 23, wood);
        box(x + 1, 99, 17, 22, trim);
        b.trace([x - 4, 101, x + 9, 90, x + 23, 101], '#b45037', wood, 1.2);
        oval(x + 9, 109, 4.2, 4.3, '#55352a');
        line([x + 5, 117, x + 13, 117], wood, 1.5);
    }
}
