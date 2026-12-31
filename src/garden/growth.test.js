import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceGrowth } from './growth.js';

test('the last frame is painted exactly once even during a rush of answers', () => {
    const record = [[], [], [], []];
    let now = 0;
    const jobs = record.map((list, i) => ({
        elapsed: -i * 13, duration: 140, untilPaint: 0,
        render: t => { now += 12; list.push(t); }
    }));
    for (let frame = 0; frame < 20; frame++) {
        const start = now;
        advanceGrowth(jobs, 16, 16, 33, 6, () => now);
        assert.ok(now - start <= 12);
    }
    assert.equal(jobs.length, 0);
    for (const frames of record) {
        assert.ok(frames[0] > 0 && frames[0] < 1);
        assert.ok(frames.every((t, i) => !i || t > frames[i - 1]));
        assert.equal(frames.at(-1), 1);
    }
});

test('fast-forward affects the growth clock without multiplying redraws', () => {
    const record = [];
    const jobs = [{elapsed: -100, duration: 840, untilPaint: 0, render: t => record.push(t)}];
    advanceGrowth(jobs, 80, 20, 40, 5);
    assert.deepEqual(record, []);
    for (let frame = 0; frame < 18; frame++) advanceGrowth(jobs, 80, 20, 40, 5);
    assert.equal(record.length, 6);
    assert.equal(record.at(-1), 1);
});
