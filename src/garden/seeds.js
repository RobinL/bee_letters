const kinds = ['dandelion', 'thistle', 'sycamore'];
export const seedFrames = kinds.length;

// Draw into the same atlas as the insects. Each seed hangs below its pivot.
export function paintSeeds(frame, pen, spot) {
    frame('dandelion');
    pen('M0 0L0 10', null, '#886641');
    pen('M0 9Q3 11 0 16Q-3 12 0 9', '#b87939', '#81552d');
    for (let j = -6; j <= 6; j++) {
        const x = Math.sin(j * 0.235) * 12, y = -Math.cos(j * 0.19) * 9;
        pen(`M0 0L${x} ${y}`, null, '#fffdf0');
        spot(x, y, 1.2, '#fffdf0');
    }

    frame('thistle');
    pen('M0 3Q4 5 -1 12Q-4 8 0 3', '#a57750', '#765639');
    for (let j = -9; j <= 9; j++) {
        const x = j * 1.7, y = -13 + j * j * 0.14 + 2 * Math.cos(j * 5);
        pen(`M0 5Q${x * 0.4} ${y + 2} ${x} ${y}`, null, j % 2 ? '#fff9ec' : '#f7e9d9', 1.4);
    }

    frame('sycamore');
    pen('M0 9C-1 -6 -12 -16 -3 -18C9 -20 13 -1 1 10Z', '#e9b468cb', '#9c6139');
    pen('M0 9Q4 -5 -4 -17M1 7Q9 -5 1 -15M1 5Q10 -3 6 -11', null, '#ad7640', 0.85);
    pen('M0 6C7 8 4 16 -1 13S-4 7 0 6', '#956135', '#825631');
    pen('M-2 10L0 8M-4 -15L-2 -11', null, '#ffebb3', 1.4);
}

// A single seed at a time, with a quiet interval between gusts. Use a
// shuffled bag so even a short round can see all three different flights.
export function seedDrift(sprite, offsetX, breeze, random) {
    const bag = [];
    let next = 0;
    let kind, start, duration, x, y, span, phase, size;
    return () => {
        if (breeze.time >= next) {
            if (!bag.length) bag.push(...kinds);
            const choices = bag.filter(name => name !== kind);
            kind = choices[Math.floor(random() * choices.length)];
            bag.splice(bag.indexOf(kind), 1);
            start = breeze.time;
            duration = (kind === 'sycamore' ? 6 : 10) + 3 * random();
            next = start + duration + 2 + 4 * random();
            phase = random() * Math.PI * 2;
            size = 0.39 + 0.12 * random();
            span = duration * (32 + 12 * random());
            x = 36 + (650 - span) * random();
            y = (kind === 'sycamore' ? 25 : 72) + 28 * random();
            sprite.setFrame(kind).setVisible(true);
        }
        const age = breeze.time - start;
        const f = age / duration;
        if (f >= 1) {
            sprite.setVisible(false);
            return;
        }
        const winged = kind === 'sycamore';
        const gust = breeze.wind(x + span * f, y);
        const turn = phase + age * (winged ? 4.8 : 1.3);
        const rise = kind === 'thistle' ? -38 * Math.sin(Math.PI * f) : 0;
        const px = x + span * f + gust * 12 + (winged ? 4 * Math.cos(turn) : 0);
        const py = y + f * (winged ? 136 : 48) + rise + 17 * Math.sin(0.74 * age + phase);
        sprite.setPosition(offsetX + px - 1.5 * breeze.lookX, py)
            .setScale(winged ? size * Math.cos(turn) : size, size)
            .setRotation(0.32 + 0.32 * gust + (winged ? 0.68 : 0.25) * Math.sin(turn))
            .setAlpha(0.82 * Math.min(1, age / 1.8, (duration - age) / 2.4));
    };
}
