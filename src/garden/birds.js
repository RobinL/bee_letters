// The ridge of the little feeder is painted into cottage.webp. Keep the
// feet fixed here, even as the bird leans over to pick up a seed.
const RIDGE = { x: 788, y: 39 };
const ATLAS = 'garden-birds';
const INK = '#503d33';
const birds = {
    robin:     { back: '#996440', wing: '#986e49', breast: '#ed8637', belly: '#ffeacc', size: 1 },
    blueTit:   { back: '#9da256', wing: '#547ca0', breast: '#f4d953', belly: '#fff6ae', size: 0.91 },
    goldfinch: { back: '#c79363', wing: '#393b44', breast: '#dcb17e', belly: '#fff8df', size: 0.96 },
    blackbird: { back: '#333138', wing: '#48434a', breast: '#43434c', belly: '#67616a', size: 1.1 },
    sparrow:   { back: '#956048', wing: '#915636', breast: '#d6b898', belly: '#fff2d9', size: 0.94 }
};

// Draw the small articulated parts once. Each frame is centred on its
// joint so that a change of pose needs no canvas updates.
function paintBirds(textures) {
    const size = 96;
    const atlas = textures.createCanvas(ATLAS, size * 4, size * Object.keys(birds).length);
    const ctx = atlas.context;
    function shape(path, colour, stroke = INK, width = 0.8) {
        const outline = new Path2D(path);
        if (colour) {
            ctx.fillStyle = colour;
            ctx.fill(outline);
        }
        if (stroke) {
            ctx.lineWidth = width;
            ctx.strokeStyle = stroke;
            ctx.stroke(outline);
        }
    }
    function wash(top, bottom) {
        const gradient = ctx.createLinearGradient(0, -6, 0, 9);
        gradient.addColorStop(0, top);
        gradient.addColorStop(1, bottom);
        return gradient;
    }

    Object.entries(birds).forEach(([name, { back, wing, breast, belly }], row) => {
        function frame(part, column) {
            const x = column * size, y = row * size;
            atlas.add(name + part, 0, x, y, size, size);
            ctx.setTransform(2, 0, 0, 2, x + size / 2, y + size / 2);
            ctx.lineCap = ctx.lineJoin = 'round';
        }
        frame('Tail', 0);
        shape('M2 -3L-17 -2Q-20 0 -17 1L-18 3Q-17 5 1 3', wing);
        shape('M-2 0L-17 1M-5 1L-15 3', null, '#fffde046', 0.7);

        frame('Body', 1);
        shape('M-13 1Q-8 -9 5 -10C15 -10 16 4 8 8Q-3 14 -13 1Z', wash(back, belly));
        shape('M1 -9Q12 -13 13 -3Q13 5 6 8Q-1 8 1 -9Z', wash(breast, belly), null);
        shape('M5 4l-1 2M7 5L6 6M9 3L8 5', null, '#fff7d664');

        frame('Wing', 2);
        shape('M2 -4Q-5 -9 -11 -4L-19 1Q-21 3 -17 3Q-18 5 -13 5Q-6 8 1 4Q5 1 2 -4Z', wash(wing, back));
        shape('M-19 2L-6 0M-16 4L-5 2M-14 5L-4 4', null, '#32273e99', 1);
        shape('M-17 1L-8 -1M-15 3L-6 1M-13 4L-6 3M-5 -4L-3 -3M-3 -1L-1 0', null, '#ffedbb77');
        if (name === 'goldfinch') shape('M-15 -1L-6 -4L-3 -1L-14 2Z', '#f9d33e', null);
        if (name === 'sparrow' || name === 'blueTit') shape('M-7 -4L-4 3', null, '#f6efd7', 1.6);
        if (name === 'sparrow') shape('M-11 -2L-16 1M-6 -3L-9 -1M0 -2L-3 0', null, '#563228', 1.6);

        frame('Head', 3);
        const cap = name === 'blueTit' ? '#5281ac' : name === 'goldfinch' ? '#29272e' : back;
        shape('M-10 2C-8 -11 8 -12 9 -1Q10 6 4 9L-5 7Z', wash(cap, breast), null);
        shape('M-10 2C-8 -11 8 -12 9 -1Q10 4 7 6', null);
        if (name === 'robin') shape('M-3 2Q0 -7 7 -4Q12 3 4 10Q-4 9 -3 2', wash('#f6a045', breast), null);
        if (name === 'blueTit') {
            shape('M-8 -1Q0 -7 7 -4Q10 0 6 5Q0 10 -8 -1', '#fffae9', null);
            shape('M-8 -1Q4 1 8 -1M-7 2Q-1 9 6 6', null, '#24334a', 1.7);
        }
        if (name === 'goldfinch') {
            shape('M-5 -5L0 -6L3 6Q-2 9 -5 3Z', '#fff8dd', null);
            shape('M2 -6Q9 -5 8 2L6 6L1 4Z', '#de4428', null);
        }
        if (name === 'sparrow') {
            shape('M-7 0L6 -2L4 4L-3 6Z', '#f3e2c7', null);
            shape('M-6 -3L8 -2L7 0L1 1ZM4 5L8 3L5 10L2 6Z', '#403132', null);
            shape('M-5 -6Q1 -10 6 -5L0 -4Z', '#ac9e8f', null);
        }
        const beak = name === 'blackbird' ? '#ffba32' : name === 'goldfinch' ? '#edbb8a' : '#695344';
        shape('M8 -1L14 1L8 2Z', beak);
        shape('M1 3l-1 1M0 2l-1 1M-3 -5l-2 2', null, '#ffedbb88');
        ctx.beginPath();
        ctx.arc(3, -1.2, 1.95, 0, Math.PI * 2);
        ctx.fillStyle = '#241c1b';
        ctx.fill();
        ctx.strokeStyle = name === 'blackbird' ? beak : '#f9d6a0';
        ctx.lineWidth = 0.56;
        ctx.stroke();
        ctx.fillStyle = '#fffced';
        ctx.fillRect(3, -2.4, 1.1, 1.1);
    });
    // A little granulation breaks up the flat colour on the tiny feathers.
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 1; i < 9000; i++) {
        ctx.fillStyle = i % 2 ? '#fff2b824' : '#4c32151c';
        ctx.fillRect((i * 87.66) % atlas.width, (i * 33.71) % atlas.height, 2, 1.5);
    }
    atlas.refresh();
}

// Every species gets a turn before the deck is shuffled again.
export function birdVisits(random) {
    let remaining = [];
    let last;
    return () => {
        if (!remaining.length) remaining = Object.keys(birds);
        const choices = remaining.filter(name => name !== last);
        last = choices[Math.floor(random() * choices.length)];
        remaining.splice(remaining.indexOf(last), 1);
        return last;
    };
}

// -1 is above the fence, 0 is the perch, 1 is above the shed. The
// shorter arc over the shed keeps both wings clear of the volume slider.
export function flightPath(side) {
    const arc = Math.abs(side);
    const distance = side * (0.45 + 0.55 * arc);
    const x = RIDGE.x + distance * (side > 0 ? 191 : 367);
    const y = RIDGE.y + Math.sin(Math.PI * arc) ** 2 * (side > 0 ? 25 : 51)
        - 100 * arc ** 2 - 9 * Math.sin(3 * Math.PI * arc) * (1 - arc) ** 4;
    return { x, y };
}

export function createBirds(scene, offsetX, random, reducedMotion) {
    const next = birdVisits(random);
    paintBirds(scene.textures);
    const piece = (x, y) => scene.add.image(x, y, ATLAS).setScale(0.5);
    const tail = piece(-9, 1);
    const head = piece(7, -8);
    const wing = piece(0, -2);
    const farWing = piece(1, -3).setAlpha(0.86);
    const body = piece(0, 0);
    const torso = scene.add.container(0, -14, [farWing, tail, body, head, wing]);
    const legs = scene.add.graphics().lineStyle(1.1, 0x634735);
    for (const x of [-3, 2]) legs.lineBetween(x + 2, -6, x, 0).lineBetween(x - 1, 0, x + 3, 0);
    const tray = scene.add.graphics().setDepth(-1.6).setVisible(false).setPosition(offsetX + RIDGE.x, RIDGE.y);
    tray.fillStyle(0x9b6640).fillRect(-19, 0, 38, 4);
    tray.fillStyle(0xdca86c).fillRect(-19, 0, 38, 2);
    tray.lineStyle(0.85, 0x674329).strokeRect(-19, 0, 38, 4);
    for (const side of [-1, 1]) {
        for (const x of [10, 14, 16.5]) {
            tray.fillStyle(x === 14 ? 0x9a6638 : 0xe3a630).fillEllipse(x * side, -1, 3, 2.2);
        }
    }
    const bird = scene.add.container(0, 0, [legs, torso]).setDepth(-1.5).setVisible(false);
    let time = reducedMotion ? 0 : -2 - random() * 1.5;
    let stay, direction, scale, arrive, depart, pecks;

    function begin() {
        const name = next();
        body.setFrame(name + 'Body');
        tail.setFrame(name + 'Tail');
        head.setFrame(name + 'Head');
        wing.setFrame(name + 'Wing');
        farWing.setFrame(name + 'Wing');
        scale = birds[name].size;
        direction = random() < 0.5 ? 1 : -1;
        arrive = direction === 1 ? 1.72 : 1.22;
        depart = direction === 1 ? 1.04 : 1.54;
        stay = 8 + random() * 5;
        pecks = [1.2 + random(), 3.6 + random(), stay - 2];
        bird.setVisible(true);
    }

    function update(delta) {
        if (reducedMotion && bird.visible) return;
        tray.setVisible(true);
        time += Math.min(delta, 80) / 1000;
        if (time < 0) return;
        if (!bird.visible) begin();
        if (reducedMotion) time = arrive;
        const perched = time - arrive;
        if (perched >= stay + depart) {
            bird.setVisible(false);
            time = -5 - random() * 5;
            return;
        }
        // Brake and fold both wings just before landing. Smaller birds
        // have quicker wingbeats, with a brief glide on the approach.
        const flight = perched < 0 ? perched / arrive : Math.max(0, (perched - stay) / depart);
        const { x, y } = flightPath(direction * flight);
        const open = Math.min(1, 7 * Math.abs(flight));
        const size = scale * (1 - 0.28 * Math.abs(flight));
        const beat = time * 33 / scale;
        const stroke = 1 - 0.84 * Math.max(0, 1 - ((flight + 0.64) / 0.19) ** 2) ** 2;
        bird.setPosition(offsetX + x, y).setScale(size * direction, size);
        legs.setVisible(open < 0.6);
        farWing.setVisible(open > 0).setRotation(0.65 + 1.23 * stroke * Math.sin(beat - 0.15)).setScale(0.64 * open);
        wing.setRotation(-0.32 + open * (0.54 + 1.15 * stroke * Math.sin(beat))).setScale(0.5 + 0.2 * open);
        let dip = 0;
        for (const at of pecks) {
            const p = (perched - at) / 0.55;
            if (p > 0 && p < 1) dip = Math.sin(p * Math.PI) ** 2;
        }
        const look = Math.max(0, Math.sin(2.4 * perched)) ** 6;
        torso.y = -14 + 2 * dip;
        torso.rotation = 0.74 * dip + open * (0.4 - 0.52 * flight + 0.18 * Math.sin(2 * Math.PI * flight));
        head.rotation = 0.42 * dip - 0.18 * look + 0.16 * open;
        tail.rotation = -0.33 + 0.13 * look - 0.23 * dip;
    }

    function destroy() {
        tray.destroy();
        bird.destroy();
        scene.textures.remove(ATLAS);
    }
    return { update, destroy };
}
