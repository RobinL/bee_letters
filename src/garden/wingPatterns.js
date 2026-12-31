// The two halves are mounted separately on the thorax. The same pencil
// line can read as the edge of a folded wing or a vein in an open one.
const ink = '#3d3135';

function thorax({ frame, spot, pen }, name, down, moth = false) {
    frame(name);
    for (const side of [-1, 1]) {
        pen('M0 -6Q' + side * 2 + ' -15 ' + side * 8 + ' -21', null, ink, 1);
        if (!moth) spot(8 * side, -21, 1.45);
        else {
            for (let i = 0; i < 4; i++) {
                const x = side * (3 + i * 1.3);
                pen('M' + x + ' ' + (-12 - i * 2) + 'l' + side * 2.4 + ' -1', null, down, 1.6);
            }
        }
    }
    pen('M0 -8C-6 -6 -4 3 -2 12L0 16L2 12C4 3 6 -6 0 -8Z', down, ink, 1.3);
    pen('M-3 3H3M-2 7H2M-1 11H1', null, ink, 1.5);
    spot(-2, -6, 2.2);
    spot(2, -6, 2.2);
    pen('M-1 -4L-1 1', null, '#fff1bc', 1.4);
    frame(name + '-wing');
}

export function swallowtail(b) {
    thorax(b, 'swallowtail', '#ffd557');
    const { pen, spot, wash } = b;
    pen(
        'M1 1Q20 -2 23 8L22 13L25 16L20 17Q26 26 22 29Q20 26 15 21L11 23L6 19L3 18Z',
        wash(11, 6, 19, '#fff8ac', '#ffc246'),
        ink,
        1.9
    );
    pen('M5 16Q13 19 21 10L23 15L20 17L22 23L16 20Q9 24 5 16Z', ink);
    for (let i = 0; i < 4; i++) spot(9 + 3 * i, 18 - i * i * 0.48, 1.6, '#6db1dd');
    spot(6, 16, 3.7, ink);
    spot(6, 16, 2.65, '#dc4b24');
    pen(
        'M1 2Q3 -14 29 -24L27 -14L29 -9L23 -5L22 -1L14 0Q12 4 1 5Z',
        wash(12, -5, 18, '#fff49a', '#ecb841'),
        ink,
        1.8
    );
    pen('M4 -7Q10 -17 29 -24L26 -12L28 -9L22 -5L21 -1L15 0L20 -7L21 -15L14 -12L16 -9L12 -8L12 -4Z', ink);
    pen('M1 0L23 -10M2 2L23 -4M4 5L16 16M3 5L10 16', null, ink, 1.1);
    for (const [x, y] of [
        [25, -18],
        [24, -13],
        [24, -9],
        [20, -4]
    ])
        spot(x, y, 1.45, '#ffeb88');
}

export function marbledWhite(b) {
    thorax(b, 'marbledWhite', '#8b7863');
    const { pen, spot, wash } = b;
    const cream = '#fff7d6',
        coal = '#423638';
    pen('M1 1C15 -5 27 10 18 17Q12 25 5 19Q0 17 1 1Z', wash(8, 11, 17, cream, '#ccbf99'), coal, 1.8);
    pen('M4 5L12 8L11 12L5 11ZM7 17L13 12L17 14L19 9L22 12L19 17L15 16L12 21Z', coal);
    pen('M1 2C6 -15 25 -26 28 -16Q32 -4 16 2Q9 6 1 3Z', cream, coal, 1.7);
    pen('M14 -14C22 -23 28 -22 29 -13L26 -6L23 -8L18 -4L16 -8L12 -8Z', coal);
    pen('M2 1L8 -8L11 -5L16 -9L14 -3L18 0L12 3L9 -2Z', coal);
    pen('M1 1L25 -14M3 4L24 -4M3 4L15 15M8 12L8 18', null, coal, 0.9);
    for (const [x, y] of [
        [22, -16],
        [25, -12],
        [20, -9],
        [17, 15],
        [9, 18]
    ])
        spot(x, y, 1.6, cream);
}

export function gardenTiger(b) {
    thorax(b, 'gardenTiger', '#e2723a', true);
    const { pen, spot, wash } = b;
    pen('M0 0Q22 -3 25 11C27 24 7 26 3 17Z', wash(6, 12, 21, '#ffae48', '#da4226'), ink, 1.4);
    for (const [x, y, r] of [
        [12, 16, 3.4],
        [20, 12, 2.5],
        [9, 8, 4],
        [18, 20, 1.5]
    ]) {
        spot(x, y, r, '#2d2434');
        spot(x - 0.5, y - 0.5, 0.62 * r, '#524469');
    }
    pen('M0 2Q7 -17 28 -19Q32 -9 25 0L14 6L3 5Z', '#fff2c8', ink, 1.4);
    pen(
        'M4 -4Q8 -10 12 -9L8 -4L10 1L5 2ZM15 -12L22 -16L19 -10L23 -7L16 -4L13 -8ZM24 -15L28 -17L28 -11L26 -9Z',
        '#4d3130'
    );
    pen('M11 -3L15 -1L21 -3L23 0L15 4L12 2Z', '#5b3730');
}

export function silverY(b) {
    thorax(b, 'silverY', '#aa8158', true);
    const { pen, wash } = b;
    pen('M2 1Q14 -4 20 5Q24 16 12 19Q3 21 2 4Z', wash(12, 6, 16, '#ebd399', '#795040'), ink, 1.5);
    pen('M6 14Q14 17 20 8M4 8L13 7', null, '#886043', 1.8);
    pen('M1 2Q5 -10 26 -17L24 -9L27 -5L20 1L16 8L6 10Z', wash(11, -3, 15, '#daae79', '#664a49'), ink, 1.6);
    pen('M5 -2L11 -5L14 -1L23 -4L19 -9L25 -13M4 4Q10 1 16 6L18 1', null, '#4c3835', 2.4);
    pen('M9 -5Q9 0 14 -1L17 3M14 -1L15 -6', null, '#fff9d9', 2.4);
    pen('M22 -6L24 -5M8 6L13 7', null, '#e6ba81', 1.1);
}

// A long tongue remains on the flower while the body hovers above it.
export function elephantMoth({ frame, pen, spot, wash }) {
    frame('elephantMoth');
    pen('M-28 -3Q-27 -9 8 -8L11 6Q-13 8 -28 -3Z', wash(-8, -8, 19, '#cfca6a', '#73703d'));
    pen('M-26 -3L4 -4M-21 0L-5 4', null, '#d6477a', 3.2);
    pen('M-3 -5L0 -9Q8 -13 16 -5L16 3Q10 10 2 6L-3 2Z', '#c98965');
    pen('M0 -5Q6 -10 12 -3M2 4L8 6', null, '#f8759c', 2.7);
    pen('M5 4L1 9L-5 9M10 3L13 8L20 8M11 -2Q19 -10 22 -11', null, ink, 1.2);
    spot(16, 0, 5.5, '#d8c27b');
    spot(16, -1, 3.9, ink);
    spot(17, -2, 1.7, '#fffce7');
    frame('elephantMoth-wing');
    pen('M-1 0Q-14 7 -26 -2L-18 -14Z', wash(-9, 0, 16, '#532f44', '#ed6c99'));
    pen('M0 0Q-19 -8 -29 -26Q-8 -25 0 0Z', wash(-15, -13, 18, '#dfd57e', '#6a7542'));
    pen('M-27 -24L-5 -7M-23 -17L-13 -10', null, '#d74479', 3.4);
    pen('M-25 -22L-7 -9M-12 -17L-6 -13', null, '#ffb6bb', 1.3);
}
