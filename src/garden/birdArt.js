import { painting } from './painting.js';

export const ATLAS = 'garden-birds';
const INK = '#503d33';
export const birds = {
    robin:     { back: '#996440', wing: '#986e49', breast: '#ed8637', belly: '#ffeacc', size: 1 },
    blueTit:   { back: '#9da256', wing: '#547ca0', breast: '#f4d953', belly: '#fff6ae', size: 0.91 },
    goldfinch: { back: '#c79363', wing: '#393b44', breast: '#dcb17e', belly: '#fff8df', size: 0.96 },
    blackbird: { back: '#333138', wing: '#48434a', breast: '#43434c', belly: '#67616a', size: 1.1 },
    houseSparrow: { back: '#956048', wing: '#915636', breast: '#d6b898', belly: '#fff2d9', size: 0.94 },
    greatTit:  { back: '#869348', wing: '#55677e', breast: '#efc832', belly: '#fff18e', size: 1.0 },
    coalTit:   { back: '#858080', wing: '#696b72', breast: '#e9c79a', belly: '#fff3d5', size: 0.84 },
    chaffinch: { back: '#a05f42', wing: '#343941', breast: '#d7775c', belly: '#f6c2a7', size: 1.01 },
    bullfinch: { back: '#8b929e', wing: '#322f39', breast: '#df4c50', belly: '#ff9892', size: 1.04 },
    greenfinch: { back: '#819048', wing: '#596050', breast: '#a7a744', belly: '#dfdc76', size: 1.02 },
    nuthatch:  { back: '#748aa2', wing: '#607993', breast: '#f2d1a1', belly: '#d9915a', size: 1.03, tail: 0.58 },
    longTailedTit: { back: '#a77571', wing: '#38343b', breast: '#fff7e9', belly: '#efc1b7', size: 0.83, tail: 1.68 },
    greatSpottedWoodpecker: {
        back: '#282634', wing: '#292936', breast: '#fff5dd', belly: '#efe1c8', size: 1.17, tail: 1.2
    }
};

// Draw the small articulated parts once. Each frame is centred on its
// joint so that a change of pose needs no canvas updates.
export function paintBirds(textures) {
    const size = 96;
    const atlas = painting(textures, ATLAS, size * 4, size * Object.keys(birds).length);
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

    const black = '#272735';
    const ivory = '#fffbee';
    Object.entries(birds).forEach(([name, { back, wing, breast, belly }], row) => {
        const woodpecker = name === 'greatSpottedWoodpecker';
        const longTailed = name === 'longTailedTit';
        const tit = name === 'greatTit' || name === 'coalTit';
        function frame(part, column) {
            const x = column * size, y = row * size;
            atlas.texture.add(name + part, 0, x, y, size, size);
            ctx.setTransform(2, 0, 0, 2, x + size / 2, y + size / 2);
            ctx.lineCap = ctx.lineJoin = 'round';
        }
        frame('Tail', 0);
        if (woodpecker || longTailed) {
            shape('M2 -3L-19 -1L-16 0L-18 2L2 3Z', black);
        } else {
            shape('M2 -3L-17 -2Q-20 0 -17 1L-18 3Q-17 5 1 3', wing);
        }
        if (longTailed || name === 'chaffinch') shape('M-17 1L-4 2', null, ivory, 1.2);
        if (name === 'greenfinch') shape('M-16 -1L-2 2L-10 3Z', '#ffe238', null);
        shape('M-2 0L-17 1M-5 1L-15 3', null, '#fffde046', 0.7);

        frame('Body', 1);
        shape('M-13 1Q-8 -9 5 -10C15 -10 16 4 8 8Q-3 14 -13 1Z', wash(back, belly));
        shape('M1 -9Q12 -13 13 -3Q13 5 6 8Q-1 8 1 -9Z', wash(breast, belly), null);
        if (woodpecker) shape('M-12 1Q-6 4 0 4L-2 9Q-9 7 -12 1', '#e2383a', null);
        if (name === 'greatTit') shape('M8 -5Q14 2 5 9L9 7Q15 2 12 -4Z', black, null);
        if (name === 'bullfinch') {
            shape('M-9 4Q-5 -3 3 -7L10 6Q2 13 -9 4', wash(breast, belly), null);
            shape('M-13 1L-10 -3L-9 3Z', ivory, null);
        }
        if (name === 'nuthatch') shape('M-11 1Q-5 3 3 4L-2 9Q-6 8 -11 1', '#b8643d', null);
        shape('M5 4l-1 2M7 5L6 6M9 3L8 5', null, '#fff7d664');

        frame('Wing', 2);
        shape('M2 -4Q-5 -9 -11 -4L-19 1Q-21 3 -17 3Q-18 5 -13 5Q-6 8 1 4Q5 1 2 -4Z', wash(wing, back));
        shape('M-19 2L-6 0M-16 4L-5 2M-14 5L-4 4', null, '#32273e99', 1);
        shape('M-17 1L-8 -1M-15 3L-6 1M-13 4L-6 3M-5 -4L-3 -3M-3 -1L-1 0', null, '#ffedbb77');
        if (name === 'goldfinch') shape('M-15 -1L-6 -4L-3 -1L-14 2Z', '#f9d33e', null);
        if (name === 'houseSparrow' || name === 'blueTit' || name === 'greatTit') {
            shape('M-7 -4L-4 3', null, ivory, 1.6);
        }
        if (name === 'houseSparrow') shape('M-11 -2L-16 1M-6 -3L-9 -1M0 -2L-3 0', null, '#563228', 1.6);
        if (name === 'greenfinch') shape('M-17 0L-7 -3L-4 -1L-14 2Z', '#ffe341', null);
        if (name === 'chaffinch' || name === 'bullfinch') {
            shape('M-10 -4L-4 -6L-3 -1L-6 4Z', name === 'chaffinch' ? ivory : '#c6c7cc', null);
            if (name === 'chaffinch') shape('M-12 -1L-9 4M-17 1L-14 2', null, ivory, 1.5);
        }
        if (name === 'coalTit') shape('M-7 -4L-5 2M-11 -2L-9 4', null, ivory, 1.25);
        if (longTailed) shape('M-2 -5Q-8 -5 -15 1M-4 3L-14 4', null, '#f3dbce', 1.4);
        if (woodpecker) {
            shape('M-8 -5Q-3 -8 1 -4Q3 0 -3 2L-7 1Z', ivory, null);
            shape('M-17 1l1 0M-14 -1l1 0M-11 -2l1 0M-14 2l1 0M-10 1l1 0M-7 4l1 0', null, ivory, 1.6);
        }

        frame('Head', 3);
        let cap = back;
        if (tit || woodpecker || name === 'goldfinch' || name === 'bullfinch') cap = black;
        if (name === 'blueTit') cap = '#5281ac';
        if (name === 'chaffinch') cap = '#7389a3';
        if (longTailed) cap = ivory;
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
        if (name === 'houseSparrow') {
            shape('M-7 0L6 -2L4 4L-3 6Z', '#f3e2c7', null);
            shape('M-6 -3L8 -2L7 0L1 1ZM4 5L8 3L5 10L2 6Z', '#403132', null);
            shape('M-5 -6Q1 -10 6 -5L0 -4Z', '#ac9e8f', null);
        }
        if (tit) {
            shape('M-10 2C-8 -11 8 -12 9 -1L5 8L-4 6Z', black, null);
            shape('M-6 -1Q-2 -4 3 1L7 2Q6 6 -1 5Q-5 4 -6 -1Z', ivory, null);
            if (name === 'coalTit') shape('M-9 2Q-9 -3 -6 -5L-6 2Z', ivory, null);
        }
        if (longTailed) {
            shape('M-9 1Q-7 -8 4 -6L7 -2Q3 -4 1 -1Q-4 -2 -9 1Z', black, null);
            shape('M-7 -4Q0 -11 6 -5Q4 -4 2 -5Q-3 -6 -7 -4Z', ivory, null);
        }
        if (woodpecker) {
            shape('M-9 2Q-7 -6 6 -4L8 1L3 7L-3 3Z', ivory, null);
            shape('M-9 1L-7 -4L-4 -3L-4 1Z', '#e43233', null);
            shape('M-5 -3L-3 2L1 6L7 2L9 1M1 6L1 9', null, black, 1.9);
        }
        if (name === 'nuthatch') {
            shape('M-8 3Q3 0 9 0L5 6L-2 4Z', ivory, null);
            shape('M-9 3Q-2 -4 9 -2L9 0Q2 -1 -9 3Z', black, null);
        }
        if (name === 'bullfinch') shape('M-9 -2Q-4 -12 6 -6L9 -1L6 4L0 -1Z', black, null);
        if (name === 'chaffinch') {
            shape('M-6 -2Q1 -5 8 -2L6 8L0 7Z', breast, null);
            shape('M5 -6Q9 -5 9 -2L5 -3Z', black, null);
        }
        const beak = name === 'blackbird' ? '#ffba32' : '#695344';
        if (name === 'bullfinch') shape('M7 -2Q13 -3 13 2L7 3Z', black);
        else if (name === 'greenfinch' || name === 'chaffinch' || name === 'goldfinch') {
            shape('M8 -2L15 1L8 3Z', name === 'chaffinch' ? '#9da3b3' : '#efbf97');
        } else if (name === 'nuthatch' || woodpecker) shape('M8 -1L19 0L8 2Z', '#4a4851');
        else if (longTailed) shape('M8 0L11 1L8 2Z', black);
        else shape('M8 -1L14 1L8 2Z', beak);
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
    for (let i = 1; i < 1800 * Object.keys(birds).length; i++) {
        ctx.fillStyle = i % 2 ? '#fff2b824' : '#4c32151c';
        ctx.fillRect((i * 87.66) % atlas.width, (i * 33.71) % atlas.height, 2, 1.5);
    }
    atlas.refresh();
}
