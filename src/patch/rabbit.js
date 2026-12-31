import { gardenRandom } from '../garden/planting.js';
import { liftPoint } from './picking.js';

// One invitation at a time, alternating between the roots, the two raised
// beds and the pots. Nothing has to be picked in a particular order.
export function rabbitChoice(plants, found, random, lastBed) {
    const choices = new Map();
    for (const plant of plants) {
        const { plot, crop, points, picked } = plant;
        const item = crop.harvest;
        if (!item || found.has(item.key)) continue;
        // Use the most prominent fruit that is still on the plant.
        const point = points.find(p => !picked?.has(p.item));
        if (!point) continue;
        const bed = plot.row ? 'row' : plot.pot ? 'pot' : plot.x < 672 ? 'left' : 'right';
        const score = (bed === lastBed ? 0 : 3) + Math.min(1, point.item.height / 50) + random();
        if (!choices.has(item.key) || choices.get(item.key).score < score) {
            choices.set(item.key, { plant, point, bed, score });
        }
    }
    return [...choices.values()].sort((a, b) => b.score - a.score)[0];
}

function cloud(ctx, fruit, art, side, thanks) {
    ctx.clearRect(-75, -67, 150, 150);
    ctx.save();
    ctx.fillStyle = '#fffbed';
    ctx.strokeStyle = '#ae8656';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#73420e42';
    ctx.shadowOffsetY = 3;
    ctx.shadowBlur = 5;
    for (const [x, y, r] of [[side * 10, 73, 5], [0, 56, 9]]) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-45, 24);
    ctx.bezierCurveTo(-78, 13, -64, -26, -47, -28);
    ctx.bezierCurveTo(-46, -49, -20, -58, -5, -48);
    ctx.bezierCurveTo(11, -63, 41, -53, 45, -32);
    ctx.bezierCurveTo(74, -29, 69, 18, 51, 22);
    ctx.bezierCurveTo(49, 43, 24, 50, 9, 43);
    ctx.bezierCurveTo(-8, 55, -40, 49, -45, 24);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    ctx.save();
    if (thanks) {
        ctx.fillStyle = '#d85946';
        ctx.strokeStyle = '#aa3e37';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, 29);
        ctx.bezierCurveTo(-67, -16, -21, -52, 0, -23);
        ctx.bezierCurveTo(21, -52, 67, -16, 0, 29);
        ctx.fill();
        ctx.stroke();
    } else {
        const image = art(fruit.key);
        const scale = Math.min(84 / image.width, 80 / image.height);
        ctx.rotate(image.height > image.width * 1.32 ? 0.42 : -0.09);
        ctx.drawImage(image, -image.width * scale / 2, -image.height * scale / 2 - 3,
            image.width * scale, image.height * scale);
    }
    ctx.restore();
}

export function rabbitGame(patch, side) {
    const x = 672 + side * 179, y = 292;
    const bubble = patch.canvas(150, 150, x - 75, y - 67, -1.6);
    bubble.ctx.translate(75, 67);
    const ring = patch.scene.add.graphics().setDepth(-1.5);
    const found = new Set();
    let random, request, pause, lastBed;
    function hide() {
        request = null;
        pause = 0;
        bubble.image.setVisible(false);
        ring.clear();
    }
    function ask() {
        hide();
        if (found.size >= 5 || !patch.remaining || patch.gathering) return;
        request = rabbitChoice(patch.plants.values(), found, random, lastBed);
        if (!request) return;
        cloud(bubble.ctx, request.point.item, patch.art, side, false);
        bubble.texture.refresh();
        bubble.image.setVisible(true);
    }
    hide();
    return {
        hide,
        start() {
            found.clear();
            lastBed = null;
            random = gardenRandom(patch.seed ^ 0x719bf345 ^ patch.season);
            ask();
        },
        picked(fruit) {
            if (request?.point.item.key !== fruit.key) return;
            found.add(fruit.key);
            lastBed = request.bed;
            if (!patch.remaining) return hide();
            if (patch.reducedMotion && found.size < 5) return ask();
            request = null;
            ring.clear();
            cloud(bubble.ctx, null, patch.art, side, true);
            bubble.texture.refresh();
            pause = 950;
        },
        tap(px, py) {
            if (!request || Math.abs(px - 672) <= 130) return false;
            const onRabbit = Math.hypot(px - 672 - side * 193, py - 438) < 65;
            if (!onRabbit && Math.hypot(px - x, py - y) > 68) return false;
            if (patch.scene.explorer?.zoomed) patch.scene.explorer.reset();
            const { plant, point } = request;
            const pos = liftPoint(plant, point.item);
            const r = Math.max(26, Math.max(point.width, pos.height) / 2 + 8);
            ring.clear().setPosition(patch.offsetX + pos.x, pos.y);
            ring.lineStyle(9, 0x864613, 0.65).strokeCircle(0, 0, r);
            ring.lineStyle(6, 0xffdf58).strokeCircle(0, 0, r);
            ring.lineStyle(2, 0xfffce4).strokeCircle(0, 0, r + 2);
            return true;
        },
        update(delta) {
            if (!pause) return;
            pause -= delta;
            if (pause <= 0) ask();
        }
    };
}
