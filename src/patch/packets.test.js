import assert from 'node:assert/strict';
import test from 'node:test';
import { playLayout } from '../playLayout.js';
import { planPatch } from './layout.js';
import { makeCrop } from './crops.js';
import { packetLayout, packetName, packetsFor } from './packets.js';

test('one named packet for each variety that grew in this round', () => {
    const names = new Set();
    for (let seed = 0; seed < 40; seed++) {
        const plants = planPatch(9, seed).plots.map(plot => ({
            crop: makeCrop(plot, key => ({ key, width: 56, height: 76 }))
        }));
        const entries = packetsFor(plants);
        const varieties = new Set(plants.filter(p => p.crop.harvest).map(p => p.crop.harvest.key));
        assert.equal(entries.length, varieties.size);
        assert.ok(entries.some(entry => entry.leaf));
        for (const entry of entries) {
            assert.ok(varieties.has(entry.key));
            const name = packetName(entry.key);
            assert.match(name, /^[a-z]+( [a-z]+)?$/);
            names.add(name);
        }
    }
    for (const name of ['peas', 'beetroot', 'red cabbage', 'green grapes', 'yellow courgette', 'plum tomato']) {
        assert.ok(names.has(name), name);
    }
});

test('the harvest fits between the end message and garland or beside the basket', () => {
    for (let height = 260; height <= 1000; height += 10) {
        const layout = playLayout({ width: 390, height });
        for (const side of [-1, 1]) {
            const { cards, awardY } = packetLayout(layout, side);
            for (const card of cards) {
                assert.ok(card.x > card.scale * 118 && card.x + card.scale * 118 < 1344);
                if (cards.length === 3) {
                    assert.ok(card.y - 138 * card.scale > awardY + 124);
                    assert.ok(card.y + 138 * card.scale < layout.garlandY - 54);
                } else {
                    assert.ok(Math.abs(card.x - 672) > 340);
                    assert.ok(card.y > 365 && card.y < 425);
                }
            }
        }
    }
});
