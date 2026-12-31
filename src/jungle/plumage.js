export const FRAMES = 20;
export const FLOCK = 'jungle-flock';

const plumage = {
    river: { ink: '#542e39', chest: '#e84426', light: '#ff9852', cover: '#ffc230', tips: '#135caa', rim: '#48c2ef' },
    canopy: { ink: '#263c3a', chest: '#63992c', light: '#ffd954', cover: '#87c830', tips: '#00737e', rim: '#44d9b0' },
    creek: { ink: '#485268', chest: '#fffcdf', light: '#ffffff', cover: '#fcfcf1', tips: '#c0d2df', rim: '#fffffd' }
};

function wash(ctx, path, fill, line, width = 0.8) {
    if (typeof path === 'string') path = new Path2D(path);
    if (fill) {
        ctx.fillStyle = fill;
        ctx.fill(path);
    }
    if (line) {
        ctx.strokeStyle = line;
        ctx.lineWidth = width;
        ctx.stroke(path);
    }
}

function mix(ctx, x, y, endX, endY, colours) {
    const fill = ctx.createLinearGradient(x, y, endX, endY);
    colours.forEach((c, i) => fill.addColorStop(i / (colours.length - 1), c));
    return fill;
}

function eye(ctx, x, y) {
    ctx.fillStyle = '#161633';
    ctx.beginPath();
    ctx.arc(x, y, 1.25, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillRect(x, y - 0.8, 0.7, 0.7);
}

function parrot(ctx, { ink, chest, light, tips }, macaw) {
    ctx.save();
    if (!macaw) ctx.scale(0.84, 1);
    wash(ctx, 'M-6 -3 Q-23 -2 -39 6 L-19 3 L-43 10 Q-26 9 -5 4',
        mix(ctx, -10, 0, -35, 4, [chest, chest, tips]), ink);
    wash(ctx, 'M-12 0 L-33 6 M-17 4 L-37 9', null, '#fff2ac', 0.6);
    ctx.restore();
    wash(ctx, 'M-19 2 Q-3 -9 8 -8 Q22 -16 22 -2 Q13 11 -3 7Z',
        mix(ctx, 0, -9, 0, 9, [light, chest, chest, ink]), ink);
    wash(ctx, 'M18 -9 Q26 -9 24 0 Q22 -4 18 -2Z', macaw ? '#ffe8bc' : '#c9672d', ink);
    wash(ctx, 'M10 -6 Q15 -12 19 -7 L18 -2 Q11 1 10 -6', macaw ? '#fffbea' : light);
    eye(ctx, 15.6, -5.3);
}

function egret(ctx, { ink }) {
    // Fold the neck behind the bill, with the long legs trailing in a V.
    wash(ctx, 'M-6 1 L-33 6 M-9 0 L-34 3', null, '#403442', 1.48);
    wash(ctx, 'M-33 6 L-38 7 M-34 3 L-39 3', null, '#fdaf13', 1.64);
    wash(ctx, 'M-22 3 Q-11 -9 4 -6 Q15 -2 9 -9 L5 -12 Q21 -10 23 -6 L18 -4 Q12 -5 14 -2 Q19 5 7 6 Q0 8 -14 4Z',
        mix(ctx, 0, -8, 1, 7, ['#fff', '#fffdeb', '#a5b1c6']), ink);
    wash(ctx, 'M20 -8 L37 -3 L21 -4Z', '#ffba0e', '#765333');
    eye(ctx, 18, -7);
}

// Project two jointed wings. On the recovery stroke the wrist leads
// and the long primary feathers fold back. The far wing catches less light.
function wing(ctx, palette, phase, side, egret) {
    const { ink, light, chest, cover, tips, rim } = palette;
    const angle = Math.PI * 2 * phase;
    const recovery = Math.max(0, Math.cos(angle));
    const lift = 0.17 + Math.sin(angle) * 1.24;
    const fold = lift - 0.51 * Math.cos(angle);
    const wristX = 6 + side * 7 * Math.cos(lift) - recovery;
    const wristY = -16 * Math.sin(lift) + side * 5 * Math.cos(lift);
    const tipX = wristX + side * 11 * Math.cos(fold) - 8 - 9 * recovery;
    const tipY = wristY - 23 * Math.sin(fold) + side * 8 * Math.cos(fold);
    const shape = new Path2D();
    shape.moveTo(4, -3);
    shape.quadraticCurveTo(4 + wristX * 0.69, wristY * 0.62, wristX, wristY);
    const fingers = [];
    for (let i = 0; i <= 7; i++) {
        const x = tipX - 3.25 * i;
        const y = tipY + (wristY - tipY) * (egret ? 0.018 : 0.079) * i - 0.009 * i * i * tipY;
        if (i === 0) shape.quadraticCurveTo(wristX + 1, tipY * 0.86, x, y);
        else shape.quadraticCurveTo(x + 1.2, y + (wristY - y) * 0.31, x, y);
        fingers.push([x, y]);
    }
    shape.quadraticCurveTo(wristX - 25, wristY * 0.63, -10, 2);
    shape.closePath();
    ctx.save();
    ctx.clip(shape);
    wash(ctx, shape, mix(ctx, 0, 0, tipX * 0.28, tipY,
        [chest, light, cover, rim, tips, tips]), ink, 1.32);
    for (const [i, [x, y]] of fingers.entries()) {
        const base = wristX - 2.61 * i;
        const feather = new Path2D();
        feather.moveTo(base, wristY * 0.95);
        feather.quadraticCurveTo(base - 4, tipY * 0.77, x, y);
        wash(ctx, feather, null, i % 2 ? ink + 'a3' : '#fff7b894', 0.84);
    }
    if (side < 0) wash(ctx, shape, '#2427594f');
    ctx.restore();
}

export function paintFlock(textures, background) {
    const tile = 236;
    const atlas = textures.createCanvas(FLOCK, tile * 5, tile * Math.ceil(FRAMES / 5));
    const ctx = atlas.context;
    const palette = plumage[background];
    const wet = background === 'creek';
    for (let frame = 0; frame < FRAMES; frame++) {
        const x = frame % 5 * tile, y = Math.floor(frame / 5) * tile;
        ctx.save();
        ctx.translate(x + tile / 2, y + tile / 2);
        ctx.scale(2, 2);
        ctx.lineJoin = ctx.lineCap = 'round';
        wing(ctx, palette, frame / FRAMES, -1, wet);
        if (wet) egret(ctx, palette);
        else parrot(ctx, palette, background === 'river');
        wing(ctx, palette, frame / FRAMES, 1, wet);
        ctx.restore();
        atlas.add(frame, 0, x, y, tile, tile);
    }
    atlas.refresh();
}
