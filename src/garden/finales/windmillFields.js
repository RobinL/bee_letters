import { ink, dark, gold, mark, wash, oval, line, rail, tile, shadow, glow, lantern } from './windmillBrush.js';

// A narrow strip of water running between the bulb fields. Follow the
// bend with patches of reflected sky, reed shadows and little wavelets.
export function channel(ctx, random, art, warmth) {
    const curve = Math.round(24 * random() - 12);
    const banks = `M-345 -7Q-257 ${20 + curve} -152 29C39 56 171 ${6 - curve} 271 -2L353 2Q298 63 172 74C11 106 -184 93 -238 64Q-304 41 -345 -7Z`;
    mark(ctx, banks, null, '#786e41', 8);
    mark(ctx, banks, null, '#d1c58a', 5);
    const water = wash(ctx, -10, 18, 0, 96, '#588479', '#8cbeb0', '#b9e0dd', '#669e91');
    const path = mark(ctx, banks, water, '#42695a', 1.4);
    ctx.save();
    ctx.clip(path);
    mark(ctx, 'M-326 8C-73 77 148 30 334 -2', null, '#30695442', 17);
    for (let i = 0; i < 240; i++) {
        const x = random() * 640 - 324, y = random() * 90;
        const w = random() ** 2 * 39;
        line(ctx, x, y, x + w, y + random() * 2 - 1, i % 3 ? '#ffffd3c0' : '#48745764', 0.8 + random() * 1.6);
    }
    for (const side of [-1, 1]) {
        for (let i = 0; i < 11; i++) {
            const x = side * (123 + random() * 94), y = 30 + random() * 21;
            line(ctx, x, y, x + 8, y + 1, i % 2 ? '#ed7a5480' : '#ffe7a077', 3);
        }
    }
    oval(ctx, 47, 59, 97, 25, '#385a4952', null, 0.43);
    if (warmth) {
        // Reflected lanterns break into glints on the moving surface.
        for (const x of [-43, 8, 130]) {
            glow(ctx, x, 56, 33, 37, warmth * 0.83);
            for (let i = 0; i < 16; i++) {
                const left = x - 8 + 7 * Math.sin(x * i);
                const y = 36 + i * 3;
                line(ctx, left, y, left + 13 + 7 * Math.cos(i), y, '#ffffcbc0', 2);
            }
        }
    }
    ctx.restore();

    for (const [x, y] of [[-289, 45], [-170, 82], [-47, 94], [148, 83], [266, 55], [307, 35]]) {
        for (let i = 0; i < 9; i++) {
            const dx = x + 46 * random() - 19, dy = y + random() * 9 - 5;
            oval(ctx, dx, dy, 4 + random() * 8, 2 + random() * 4, i % 2 ? '#d4b88a' : '#bca17b', '#8c7d55');
            line(ctx, dx - 2, dy - 1, dx + 2, dy - 2, '#ffefbe', 1.7);
        }
        ctx.drawImage(art('grass'), x - 15, y - 21, 42, 27);
    }
    // Two little paper boats float in the quietest bend.
    for (const [x, y, s] of [[-160, 55, 1], [-126, 68, 0.77]]) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(s, s);
        oval(ctx, 1, 3, 19, 2, '#45766683');
        mark(ctx, 'M-14 -6L0 -19L11 -6Z', '#ffedb1', '#986c36');
        mark(ctx, 'M-17 -8L11 -2L8 1H-10Z', '#fffbe1', ink);
        mark(ctx, 'M-12 1L17 -9L10 2Z', '#df7450', ink);
        line(ctx, -24, 1, -13, 1.4, '#fffadd', 1.8);
        ctx.restore();
    }
}

export function bridge(ctx, random, art, { warmth }) {
    const bend = 15 + 15 * random();
    const edge = (f, side) => [
        (side ? 20 : -31) + f * (side ? 106 : 60) - Math.sin(Math.PI * f) * bend * 0.34,
        17 + 82 * f - Math.sin(Math.PI * f) * 12
    ];
    // The approach widens to a landing on the near bank.
    shadow(ctx, 74, 100, 78, 15);
    for (let i = 0; i < 14; i++) {
        const x = 24 + 98 * random(), y = 92 + 17 * random();
        oval(ctx, x, y, 8 + random() * 9, 4, '#ccb68e', '#927451');
        line(ctx, x - 5, y - 2, x + 4, y - 2, '#f3e2b0', 1.6);
    }
    for (let i = 0; i < 12; i++) {
        const [x, y] = edge(i / 12, false);
        const [x1, y1] = edge(i / 12, true);
        const [x2, y2] = edge((i + 1) / 12, true);
        const [x3, y3] = edge((i + 1) / 12, false);
        const plank = `M${x} ${y}L${x1} ${y1}L${x2} ${y2}L${x3} ${y3}Z`;
        mark(ctx, plank, i % 2 ? '#c48853' : '#e4ac71', '#825331', 1.7);
        line(ctx, x + 2, y + 1, x1, y + 1, gold, 1.4);
        line(ctx, x3 + 6, y3 - 1, x2 - 9, y3 - 1, '#7142277d');
        for (const end of [x, x1 - 2]) oval(ctx, end + 3, (y + y3) / 2, 1.1, 0.9, dark);
    }
    rail(ctx, ...edge(1, false), ...edge(1, true), 5);
    for (const side of [true, false]) {
        for (let i = 0; i < 4; i++) {
            const [x, y] = edge(i / 3, side);
            const h = 16 + 3 * i;
            rail(ctx, x, y + 2, x, y - h, 5 + i);
            oval(ctx, x, y - h, 3.3 + i / 2, 1.9 + i / 5, gold, ink);
            if (i === 3) {
                lantern(ctx, x, y - h - 9, warmth);
                continue;
            }
            const [x1, y1] = edge((i + 1) / 3, side);
            rail(ctx, x, y - h + 4, x1, y1 - h + 1, 3.1);
        }
    }
    ctx.drawImage(art('grass'), -6, 75, 44, 37);
    ctx.drawImage(art('buttercup'), 105, 76, 42, 37);
}

export function tulips(random, paper) {
    const shades = [
        ['#a02939', '#fb6354', '#ffbab0'], ['#bd642f', '#ffbd35', '#fff18c'],
        ['#ae4560', '#ed8fa1', '#ffddd8']
    ];
    if (random() < 0.5) shades[1] = ['#ba8952', '#fff2b1', '#fffbe1'];
    if (random() < 0.5) shades.reverse();
    return Array.from({ length: 6 }, (_, band) => tile(88, 120, ctx => {
        const [shade, petal, light] = shades[Math.floor(band / 2)];
        for (let i = -1; i <= 1; i++) {
            const x = 44 + i * (10 + random() * 3);
            const top = 20 + Math.abs(i) * 13 + 20 * random();
            const head = x + i * (8 + random() * 4);
            line(ctx, x, 117, head, top, '#466736', 3);
            for (const side of [-1, 1]) {
                ctx.save();
                ctx.translate(x, 117);
                ctx.scale(side, 0.7 + random() * 0.53);
                mark(ctx, 'M0 0Q5 -43 25 -58Q15 -49 13 -23Q11 -10 0 0Z',
                    side > 0 ? '#78a153' : '#98ae55', '#496032', 1.3);
                mark(ctx, 'M2 -5Q10 -41 19 -48', null, '#e3e7a3', 1.3);
                ctx.restore();
            }
            ctx.save();
            ctx.translate(head, top);
            ctx.rotate(i * 0.23 + random() * 0.36 - 0.18);
            const bulb = wash(ctx, -12, -8, 11, 5, shade, petal, light, petal, shade);
            mark(ctx, 'M-12 -11Q-6 -11 -4 -7Q-1 -17 5 -7L12 -10Q16 11 0 13Q-16 11 -12 -11Z',
                bulb, shade, 1.6);
            mark(ctx, 'M-11 -10Q-1 -6 1 11Q3 -6 12 -11', null, shade, 1.4);
            mark(ctx, 'M-7 -7Q-1 -4 -2 6', null, light, 1.8);
            ctx.restore();
        }
    }, paper));
}

export function cypress(random, paper) {
    return tile(78, 180, ctx => {
        ctx.translate(3, 0);
        rail(ctx, 35, 170, 36, 38, 5);
        const crown = new Path2D();
        crown.moveTo(36, 4);
        for (const side of [-1, 1]) {
            for (let i = 1; i <= 38; i++) {
                const f = side < 0 ? i / 38 : 1 - i / 38;
                const spread = 26 * Math.sin(Math.PI * f ** 1.37) ** 0.58;
                const x = 36 + 2 * Math.sin(f * 13) + side * (spread + random() * 6);
                crown.quadraticCurveTo(x + 3 * side, 160 * f + 9, x, 160 * f + 6);
            }
        }
        crown.closePath();
        const path = mark(ctx, crown, wash(ctx, 9, 88, 65, 93, '#8e9e41', '#65804c', '#2d5143'), '#526035', 1.6);
        ctx.clip(path);
        for (let i = 0; i < 300; i++) {
            const x = random() * 72, y = random() * 167;
            oval(ctx, x, y, 2 + random() * 5, 5 + random() * 8,
                i % 2 ? '#183f3840' : '#d8da7830', null, (x - 36) / 59);
            line(ctx, x, y, x + (x - 36) / 8, y - 11 * random(), '#e2e1954f');
        }
    }, paper);
}

// Dry-stone walls follow two short terraces. Each course has separate,
// uneven stones with a warm top edge and moss in the deeper joints.
export function terrace(ctx, random, art) {
    for (const [x, y, length, side] of [[-90, 62, 246, -1], [160, 63, 185, 1]]) {
        const level = d => y - 0.00072 * d * d + 4 * Math.sin(d / 46);
        for (let x1 = 18; x1 < length; x1 += 35) shadow(ctx, x + x1 * side, level(x1), 42, 10);
        for (let row = 0; row < 4; row++) {
            let d = 1 + random() * 9;
            while (d < length - 9) {
                const w = Math.min(length - d, 16 + random() * 21);
                const h = 9 + random() * 4;
                const top = level(d) - row * 10;
                const end = level(d + w) - row * 10;
                const left = x + d * side, right = left + w * side;
                const p = new Path2D();
                p.moveTo(left + side, top - 1);
                p.lineTo(left + 2 * side, top - h);
                p.lineTo(right - 2 * side, end - h - 1);
                p.lineTo(right, end);
                p.closePath();
                mark(ctx, p, random() < 0.5 ? '#b09f88' : '#d0b898', '#776149', 1.2);
                line(ctx, left + side * 3, top - h + 1, right - side * 3, end - h, '#fff4d3', 2.2);
                if (random() < 0.2) oval(ctx, left, top - 2, 7, 3.2, '#7c8f45aa');
                d += w;
            }
        }
        for (let i = 0; i < 8; i++) {
            const d = (i + random()) * length / 8;
            ctx.drawImage(art(i % 3 ? 'grass' : 'sage'), x + d * side - 26, level(d) - 17, 52, 29);
        }
    }
}

// Tied shocks are painted once in front of the standing grain.
export function shocks(ctx, random, art) {
    for (const side of [-1, 1]) {
        const centre = 210 + random() * 49;
        const n = 2 + Math.floor(2 * random());
        for (let i = 0; i < n; i++) {
            const x = side * (centre + (i - 0.5) * 45);
            const y = -109 + random() * 38;
            const r = 22 + random() * 9;
            line(ctx, x, y, x + 8, 16, '#5b7035', 4);
            ctx.drawImage(art('leaf-heart'), x - 25, y + 30, 33, 38);
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(-0.47 + random() * 0.94);
            ctx.drawImage(art('head-sunflower'), -r, -r, r * 2, r * 2);
            ctx.restore();
        }
    }
    for (const [x, y] of [[-292, 26], [-151, 56], [252, 56]]) {
        const h = 82 + 25 * random();
        shadow(ctx, x, y, 51, 11);
        for (let i = 0; i < 60; i++) {
            const dx = random() * 72 - 36;
            const tip = y - h + 31 * random() + 0.5 * Math.abs(dx);
            const colour = ['#af6529', '#d99d48', '#ffda69', '#feea9b'][i % 4];
            const stalk = new Path2D();
            stalk.moveTo(x + dx, y - random() * 6);
            stalk.quadraticCurveTo(x - dx * 0.28, y - 51, x + dx, tip);
            mark(ctx, stalk, null, colour, 2.7);
            oval(ctx, x + dx, tip, 2.7, 8, colour, '#8e611ea1', dx / 56);
            line(ctx, x + dx, tip, x + dx * 1.23, tip - 13, '#b88738');
        }
        for (const d of [-43, -39]) rail(ctx, x - 15, y + d, x + 16, y + d - 2, 3);
        mark(ctx, `M${x} ${y - 40}q-5 10 -9 20m9 -20l9 15`, null, '#805837', 2);
        ctx.drawImage(art('grass'), x - 35, y - 18, 67, 30);
        ctx.drawImage(art('primrose'), x - 50, y - 18, 50, 28);
    }
}
