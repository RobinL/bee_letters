import assert from 'node:assert/strict';
import test from 'node:test';
import { playLayout } from '../playLayout.js';
import { planPatch } from './layout.js';
import { makeCrop } from './crops.js';
import { packetLayout, packetName, packetsFor } from './packets.js';
import { lensView, lensStage } from './lens.js';
import { pickingPoints, pickingTarget, liftPoint } from './picking.js';
import { stamps } from './recordPaint.js';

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

test('the glass keeps every variety in view and replays picked plants without restoring them', () => {
    const art = key => ({ key, width: 56, height: 76 });
    const keys = new Set();
    for (let seed = 0; seed < 72; seed++) {
        for (const plot of planPatch(9, seed).plots) {
            if (plot.companion) continue;
            const crop = makeCrop(plot, art);
            const points = crop.picks ?? [crop.harvest];
            const { scale, ground } = lensView(plot);
            for (const { x, y, key } of points) {
                keys.add(key);
                assert.ok(Math.hypot(x * scale, y * scale + ground) < 138, key + ' seed ' + seed);
            }
            if (seed > 4) continue;
            const picked = new Set(points);
            const plant = { plot, crop, points: pickingPoints(crop, art), image: { rotation: 0 }, picked };
            const { x, y } = liftPoint(plant, crop.harvest);
            assert.equal(pickingTarget([plant], x, y), undefined);
            assert.equal(pickingTarget([plant], x, y, true).plant, plant);
            const mature = stamps(crop, 1);
            const bare = stamps(crop, 1, picked);
            for (const t of [0.24, 0.6, 0.8]) stamps(crop, t);
            assert.deepEqual(stamps(crop, 1), mature);
            assert.deepEqual(stamps(crop, 1, picked), bare);
        }
    }
    assert.equal(keys.size, 48);
});

test('sliding through the glass rewinds the same stages and reaches ripe fruit before the rim', () => {
    for (const reduced of [false, true]) {
        const ages = Array.from({ length: 301 }, (_, i) => lensStage(i - 150, reduced));
        assert.deepEqual(ages, [...ages].sort((a, b) => a - b));
        assert.equal(ages[260], 1);
        assert.equal(ages[0], reduced ? 0.24 : 0.15);
        if (reduced) assert.deepEqual([...new Set(ages)], [0.24, 0.6, 0.8, 1]);
        else assert.ok(new Set(ages).size > 200);
    }
});
