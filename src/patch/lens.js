import { paintSoil } from './bed.js';

// Keep the same baseline through the whole sequence. Leave extra room
// under the soil for the front bed, and at the sides for trailing vines.
export function lensView({ width, height, row, support }) {
    const above = height * 1.11;
    const below = row ? 90 : 36;
    const scale = Math.min(241 / (above + below), 216 / (width * (support ? 1.05 : 1.1)));
    return { scale, ground: (above - below) * scale / 2 };
}

function band(ctx, x, y, stops) {
    const g = ctx.createLinearGradient(-x, -y, x, y);
    stops.forEach((colour, i) => g.addColorStop(i / (stops.length - 1), colour));
    return g;
}

function circle(ctx, r) {
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
}

function frame(ctx, side) {
    const bronze = ['#8b5a35', '#fff5ae', '#d6ac58', '#986039', '#ffdf8b', '#996339'];
    ctx.save();
    ctx.rotate(side * -0.87);
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#6e4226';
    for (const [top, length, w, colours] of [
        [147, 97, 18, ['#582913', '#ab4d20', '#e89c4d', '#a55922', '#592b1c']],
        [142, 32, 19, bronze], [168, 8, 21, bronze], [226, 12, 19, bronze]
    ]) {
        ctx.beginPath();
        ctx.roundRect(-w, top, 2 * w, length, Math.min(w, length / 3));
        ctx.fillStyle = band(ctx, w, 0, colours);
        ctx.fill();
        ctx.stroke();
    }
    ctx.restore();
    circle(ctx, 149);
    ctx.fillStyle = band(ctx, 66, 132, bronze);
    ctx.fill();
    ctx.strokeStyle = '#6c4529';
    ctx.lineWidth = 2;
    ctx.stroke();
    circle(ctx, 140);
    ctx.stroke();
}

function landscape(patch, { plot }, ground) {
    // Borrow the sky, distant fields, grass and loam from this very garden.
    const paper = document.createElement('canvas');
    paper.width = paper.height = 280;
    const ctx = paper.getContext('2d');
    const art = patch.art(patch.plan.setting);
    const lip = 140 + ground;
    ctx.drawImage(art, 0, 0, 390, 144, 0, 0, 280, lip - 16);
    ctx.drawImage(art, 420, 284, 280, 160, 0, lip - 16, 280, 160);
    ctx.fillStyle = '#fffce288';
    ctx.fillRect(0, 0, 280, 280);
    ctx.translate(0, lip - 11);
    ctx.drawImage(art, 230, 684, 280, 84, 0, 12, 280, 158);
    ctx.scale(1, (152 - ground) / 88);
    paintSoil(ctx, plot.seed);
    return paper;
}

export function createLens(patch, side) {
    const x = 672 - side * 348, y = 393;
    const { ctx, texture, image } = patch.canvas(492, 330, x - 246, y - 165, -0.52);
    ctx.translate(246, 165);
    ctx.save();
    ctx.shadowColor = '#59412770';
    ctx.shadowBlur = 9;
    ctx.shadowOffsetY = 6;
    frame(ctx, side);
    ctx.restore();
    let plant, view, paper, time, next, step;
    function paint(t) {
        ctx.save();
        circle(ctx, 139);
        ctx.clip();
        ctx.drawImage(paper, -140, -140);
        ctx.save();
        ctx.translate(0, view.ground);
        ctx.scale(view.scale, view.scale);
        plant.crop.paint(ctx, t);
        ctx.restore();
        ctx.beginPath();
        ctx.arc(0, 0, 130, 3.55, 4.37);
        ctx.strokeStyle = '#ffffffaa';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.stroke();
        ctx.restore();
        texture.refresh();
    }
    function start() {
        time = 0;
        next = 50;
        step = 0;
        paint(patch.reducedMotion ? 1 : 0.15);
    }
    return {
        show(selection) {
            plant = selection;
            view = lensView(plant.plot);
            paper = landscape(patch, plant, view.ground);
            image.setVisible(true);
            start();
        },
        hide() { image.setVisible(false); },
        tap(px, py) {
            if (!image.visible || Math.abs(px - 672) <= 130 || (Math.hypot(px - x, py - y) > 152 &&
                Math.hypot(px - x - side * 157, py - y - 132) > 46)) return false;
            if (patch.reducedMotion) {
                step = (step + 1) % 4;
                paint([1, 0.24, 0.6, 0.8][step]);
            } else start();
            return true;
        },
        update(delta) {
            if (!image.visible || time >= 4400) return;
            time += delta;
            if (time < next && time < 4400) return;
            next = time + 50;
            paint(Math.min(1, 0.15 + 0.85 * time / 4400));
        }
    };
}

