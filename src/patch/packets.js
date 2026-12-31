import { createLens } from './lens.js';
import { gardenRandom } from '../garden/planting.js';

// These are the foods in the child's basket, including the colour
// varieties. Use the same UK names and lower case as the sound pictures.
const labels = {
    'gold-beet': 'golden beetroot', 'striped-aubergine': 'striped aubergine', pattypan: 'pattypan squash',
    butternut: 'butternut squash', beet: 'beetroot', purple: 'red cabbage', 'purple-carrot': 'purple carrot',
    'pea-pod': 'peas', 'bean-pod': 'runner bean', chard: 'rainbow chard',
    pepper: 'red pepper', 'gold-pepper': 'yellow pepper', 'orange-pepper': 'orange pepper',
    'gold-tomato': 'golden tomato', 'roma-tomato': 'plum tomato', 'red-onion': 'red onion',
    'red-potato': 'red potato', grape: 'purple grapes', 'green-grape': 'green grapes',
    courgette: 'yellow courgette', 'green-courgette': 'green courgette'
};

export function packetName(key) {
    return labels[key] ?? key;
}

// A packet for each distinct variety that actually grew in this garden.
// Walk the beds in order, keeping repeat picks of one variety together.
export function packetsFor(plants) {
    const index = new Map();
    for (const { crop } of plants) {
        const fruit = crop.harvest;
        if (fruit && !index.has(fruit.key)) index.set(fruit.key, fruit);
    }
    return [...index.values()];
}

function illustrate(ctx, fruit, art) {
    const { key, leaf } = fruit;
    const skin = art(key);
    const name = packetName(key);
    const lines = name.length > 10 ? name.split(' ') : [name];
    const room = lines.length === 2 ? 107 : 128;
    const scale = Math.min(142 / skin.width, room / skin.height) * (leaf ? 0.79 : 1);
    const h = skin.height * scale, w = skin.width * scale;
    ctx.save();
    ctx.translate(114, lines.length === 2 ? 109 : 119);
    if (leaf) {
        ctx.translate(-4, 13);
        ctx.rotate(0.34);
        const sprig = art(leaf);
        for (const angle of [-0.51, 0.05, 0.57]) {
            ctx.save();
            ctx.translate(0, -h * 0.46);
            ctx.rotate(angle);
            ctx.drawImage(sprig, -12, -39, 24, 39);
            ctx.restore();
        }
    } else if (h > w * 1.45) ctx.rotate(-0.28);
    ctx.drawImage(skin, -w / 2, -h / 2, w, h);
    ctx.restore();
    ctx.fillStyle = '#354625';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const [i, line] of lines.entries()) {
        ctx.font = '34px Andika, sans-serif';
        const size = Math.min(34, 34 * 169 / ctx.measureText(line).width);
        ctx.font = size + 'px Andika, sans-serif';
        ctx.fillText(line, 114, (lines.length === 1 ? 210 : 186) + i * 35);
    }
}

// A tall phone has space where the matching toys used to be. Use it for
// a spread of readable packets. On a short screen the one open packet
// sits on the lawn beside the basket, clear of both pots.
export function packetLayout({ portrait, garlandY }, side) {
    const gap = garlandY - 768;
    if (!portrait || gap < 710) {
        return { cards: [{ x: 672 + side * 353, y: 397, scale: 1, turn: 0.046 * side, offset: 0 }] };
    }
    const awardY = 768 + gap * 0.213;
    const top = awardY + 162, bottom = garlandY - 90;
    const size = Math.min(2.04, (bottom - top) / 281);
    const cards = [0, -1, 1].map(offset => ({
        x: 672 + offset * Math.min(418, 216 * size),
        y: (top + bottom) / 2 + (offset ? size * 16 : 0),
        scale: size * (offset ? 0.84 : 1), turn: offset * 0.108, offset
    }));
    return { awardY, cards };
}

export function packetSide(seed) {
    return gardenRandom(seed ^ 0xd28fc3ab)() > 0.5 ? 1 : -1;
}

export function createPackets(patch) {
    let entries = packetsFor(patch.plants.values());
    const side = packetSide(patch.seed);
    const layers = [];
    const paper = patch.art('envelope');
    // Start with the same root that demonstrates picking.
    let index = entries.findIndex(fruit => fruit.leaf);
    let open = false, cards, lens;
    function render(animate) {
        const { tweens } = patch.scene;
        for (const { image } of layers) {
            tweens.killTweensOf(image);
            image.setVisible(false);
        }
        if (!open && cards.length === 1) return;
        cards.forEach(({ x, y, scale, turn, offset }, i) => {
            const layer = layers[i] ??= patch.canvas(228, 272, x, y, -0.55);
            const { image, texture, ctx } = layer;
            const fruit = entries[(index + offset + entries.length) % entries.length];
            if (fruit !== layer.fruit) {
                ctx.clearRect(0, 0, 228, 272);
                ctx.save();
                ctx.shadowColor = '#4a311457';
                ctx.shadowBlur = 8;
                ctx.shadowOffsetY = 5;
                ctx.drawImage(paper, 11, 7, 206, 252);
                ctx.restore();
                illustrate(ctx, fruit, patch.art);
                texture.refresh();
                layer.fruit = fruit;
            }
            image.setOrigin(0.5).setScale(scale / patch.paintScale).setRotation(turn)
                .setVisible(true).setAlpha(1).setPosition(patch.offsetX + x, y);
            if (animate && !patch.reducedMotion) {
                image.setAlpha(0.65).setY(y + 13);
                tweens.add({ targets: image, alpha: 1, y, duration: 220, ease: 'Sine.easeOut' });
            }
        });
    }
    function resize(layout) {
        const positions = packetLayout(layout, side);
        patch.awardY = positions.awardY;
        cards = positions.cards;
        render(false);
    }
    function show(entry, plant) {
        index = entry ? entries.findIndex(fruit => fruit.key === entry.key) : (index + 1) % entries.length;
        if (patch.remaining === 0) {
            patch.scene.explorer?.reset();
            lens ??= createLens(patch, side);
            lens.show(plant ?? [...patch.plants.values()].find(p => p.crop.harvest === entries[index]));
            patch.hint = 'Tap the glass to watch it grow';
            patch.scene.showHint();
        }
        open = true;
        render(true);
    }
    resize(patch.scene.layout);
    return {
        show, resize,
        resow() {
            entries = packetsFor(patch.plants.values());
            index = entries.findIndex(fruit => fruit.leaf);
            open = false;
            lens?.hide();
            render(false);
        },
        update(delta) { lens?.update(delta); },
        hide() {
            if (!open) return;
            if (lens && !patch.remaining) {
                lens.hide();
                patch.hint = 'Tap the basket to see what grew';
                patch.scene.showHint();
            }
            open = false;
            if (cards.length === 1) render(false);
        },
        tap(px, py) {
            if (lens?.tap(px, py)) {
                patch.hint = 'Tap the can to plant again';
                patch.scene.showHint();
                return true;
            }
            const i = cards.findIndex(({ x, y, scale }, j) => layers[j]?.image.visible &&
                Math.abs(x - px) < 106 * scale && Math.abs(y - py) < 128 * scale);
            if (i < 0) return false;
            show(cards[i].offset ? layers[i].fruit : undefined);
            return true;
        }
    };
}
