// A kingfisher poised on the rail, boulder or little roof.
export function kingfisher({ ctx, ink, oval, line }, x, y) {
    ctx.save();
    ctx.translate(x, y);
    for (const dx of [-5, 2]) {
        line(dx, -6, dx, 0, '#973b24', 1.6);
        line(dx - 2, -1, dx + 3, 0, '#df702d', 1.5);
    }
    ink('M-10 -14L-21 -4L-19 0L-8 -7Z', '#217895', '#20495a');
    ink('M-4 -31Q15 -26 8 -9Q2 -1 -8 -5Q-17 -11 -4 -31', '#f59439', '#88432a');
    ink('M-5 -11Q4 -7 6 -16L8 -22Q10 -12 3 -6Z', '#ffc152');
    ink('M-5 -29Q-14 -24 -16 -4Q-2 -4 0 -22L6 -27Z', '#197e96', '#1e5c71', 1.2);
    ink('M-4 -25Q-10 -21 -13 -9M-4 -15L-9 -8', null, '#66d6d5', 1.8);
    for (const dx of [-10, -7, -5]) oval(dx, -14 - dx % 3, 0.95, 1, '#b3e8d7');
    oval(3, -28, 10.7, 9.4, '#196882', '#1d455f');
    ink('M-8 -29L-12 -29Q0 -44 11 -32Q0 -34 -8 -29', '#229fae', '#15546a');
    line(-5, -32, 2, -35, '#8edcd3', 1.8);
    ink('M-5 -25L6 -28L3 -22Z', '#ef7d32');
    ink('M7 -25L12 -26L8 -18L2 -19Z', '#fffad8');
    ink('M10 -28L28 -24L10 -24Z', '#253e4a', '#233638');
    line(12, -24, 22, -24, '#e3802c', 0.9);
    oval(6.5, -28.5, 2.6, 2.8, '#24232b', '#fbdfa2');
    oval(7.2, -29.4, 0.91, 0.91, '#ffffff');
    ctx.restore();
}

// A terrapin basks on the near bank, its toes curled over a warm stone.
export function terrapin(b, { bank, side }) {
    const { ctx, stone, ink, wash, oval, line, stamp, range } = b;
    const x = -side * range(131, 158);
    ctx.save();
    ctx.translate(x, bank(x, true) + 7);
    ctx.scale(side, 1);
    stone(0, 13, 36, 17);
    stamp('iris', -27, 15, 26, 20, -0.33);
    const edge = '#465725';
    ink('M-12 -5L-24 -1L-9 -2Z', '#899639', edge);
    ink('M9 -10Q16 -7 18 -13Q25 -22 28 -12Q29 -9 22 -8Q19 -3 14 -2L5 -4Z', '#a1ad47', edge);
    line(18, -10, 20, -7, '#fbcc51', 2);
    oval(24, -13, 1.5, 1.6, '#261d1b', '#fcedb2');
    line(24, -10, 27, -11, edge);
    for (const dx of [-10, 10]) {
        oval(dx, -1, 4, 4.5, '#8f9e39', edge);
        for (let i = -1; i <= 1; i++) line(dx + 1.7 * i, 1, dx + i * 1.8, 3, edge);
    }
    ink('M-17 -4Q-15 -20 -2 -20Q10 -21 16 -5Q8 0 -17 -4', wash(-19, -3, '#9b9639', '#71632b', '#504526'), '#524622', 1.6);
    ink('M-16 -6L-9 -11L0 -8L8 -11L15 -7M-9 -11L-7 -17M8 -11L4 -17M0 -8L0 -3', null, '#caa952', 1.2);
    line(-7, -16, -2, -18, '#ffdb7a', 1.5);
    ink('M-17 -4Q-2 -2 15 -5', null, '#e1be68', 1.4);
    ctx.restore();
}
