import assert from 'node:assert/strict';
import test from 'node:test';
import { makeBrush } from '../garden/botany.js';
import { gardenRandom } from '../garden/planting.js';
import { potatoes } from './potatoes.js';
import { stamps } from './recordPaint.js';

const sizes = {
    potato: [192, 119], 'red-potato': [192, 127],
    'potato-leaf': [127, 192], 'potato-flower': [192, 176]
};
function art(key) {
    const [width, height] = sizes[key.replace(/^young-/, '')];
    return { key, width, height };
}
const make = plot => potatoes(plot, makeBrush(gardenRandom(plot.seed), art, 0), art);
const plots = ['potato', 'red-potato'].flatMap(cultivar => Array.from({ length: 48 }, (_, i) => ({
    species: 'potato', cultivar, seed: Math.round(i * 0xffffffff / 47),
    width: i % 2 ? 88 : 102, height: i % 4 < 2 ? 101 : 123
})));
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} differs from ${b}`);

test('the planted potato shrivels as shoots emerge, blossom opens and daughter tubers appear', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const seed = 'young-' + plot.cultivar;
        assert.deepEqual(stamps(crop, 0), []);
        const spring = stamps(crop, 0.17);
        const planted = spring.find(p => p.key === seed);
        assert.ok(planted.y > 0);
        assert.ok(spring.some(p => p.key === 'potato-leaf' && p.y < 0));
        assert.ok(!spring.some(p => p.key === plot.cultivar || p.key === 'potato-flower'));
        const summer = stamps(crop, 0.62);
        assert.ok(summer.find(p => p.key === seed).width < planted.width);
        assert.ok(summer.some(p => p.key === plot.cultivar && p.y > 0));
        assert.ok(crop.flowers.some(f => f.open <= 0.62 && f.close > 0.62));
        for (const f of crop.flowers) {
            const open = stamps(crop, (f.open + f.close) / 2);
            assert.ok(open.some(p => p.key === 'potato-flower' && Math.hypot(p.x - f.x, p.y - f.y) < 0.01));
        }
        assert.deepEqual(stamps(crop, 1), stamps(make(plot), 1));
        assert.deepEqual(stamps(crop, 0.62), summer);
    }
});

test('daughter potatoes bulk along their own stolons and stay under the soil in their patch of bed', () => {
    const counts = new Set();
    for (const plot of plots) {
        const crop = make(plot);
        const tubers = t => stamps(crop, t).filter(p => p.key === plot.cultivar);
        const young = tubers(0.81), ripe = tubers(1);
        counts.add(ripe.length);
        assert.ok(ripe.length >= 3 && ripe.length <= 5);
        assert.equal(young.length, ripe.length);
        for (const [i, p] of ripe.entries()) {
            const c = Math.cos(p.angle), s = Math.sin(p.angle);
            const rx = (p.width * c + p.height * Math.abs(s)) / 2;
            const ry = (p.height * c + p.width * Math.abs(s)) / 2;
            assert.ok(Math.abs(p.x) + rx < plot.width / 2);
            assert.ok(p.y - ry > 10 && p.y + ry < 89);
            const start = young[i];
            assert.ok(start.height < p.height);
            close(start.angle, p.angle);
            close((p.x - start.x) * s, (p.y - start.y) * c);
            for (const q of ripe.slice(0, i)) {
                assert.ok(Math.hypot(p.x - q.x, p.y - q.y) > 14);
            }
        }
    }
    assert.ok(counts.size > 1);
});

test('each lift starts at the painted tuber, leaving every undug potato in place', () => {
    for (const plot of plots) {
        const crop = make(plot);
        const { picks } = crop;
        const tubers = picked => stamps(crop, 1, picked).filter(p => p.key === plot.cultivar);
        const all = tubers();
        assert.equal(crop.harvest, picks[0]);
        assert.equal(picks.length, all.length);
        for (const [i, pick] of picks.entries()) {
            assert.equal(pick.key, plot.cultivar);
            assert.equal(pick.leaf, undefined);
            for (const k of ['x', 'y', 'angle', 'height']) close(all[i][k], pick[k]);
        }
        const ends = new Set([picks[0], picks.at(-1)]);
        assert.deepEqual(tubers(ends), all.slice(1, -1));
        assert.deepEqual(stamps(crop, 1, new Set(make(plot).picks)), stamps(crop, 1));
        assert.deepEqual(tubers(new Set(picks)), []);
    }
});
