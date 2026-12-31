import assert from 'node:assert/strict';
import test from 'node:test';
import manifest from '../generated/letterManifest.json' with { type: 'json' };
import { traceSound } from './letters.js';
import { leaderAt } from './fireflies.js';

const sounds = Object.keys(manifest.items);
const start = { x: -142, y: 628 };

test('every playable sound fits the open water and can be written in one short visit', () => {
    for (const sound of sounds) {
        const route = traceSound(sound);
        assert.ok(route.duration < 3.5, sound);
        assert.ok(route.lights.length > 8 && route.lights.length <= 96, sound);
        for (const { x, y, at } of route.lights) {
            assert.ok(x >= 458 && x <= 886 && y >= 275 && y <= 487, sound);
            assert.ok(at >= 0 && at <= route.duration);
            const lead = leaderAt(route, start, at);
            assert.ok(Math.hypot(lead.x - x, lead.y - y) < 0.001, sound);
        }
    }
});

test('the leader crosses gaps without drawing a line, including the dots on i and j', () => {
    for (const letter of ['i', 'j', 'igh', 'ai', 'oi']) {
        const route = traceSound(letter);
        const dots = route.lights.filter(l => l.dot);
        assert.equal(dots.length, 1);
        const dot = route.paths.findIndex(path => !path.length);
        const stem = route.paths[dot - 1];
        assert.ok(stem.end < route.paths[dot].start);
        assert.ok(stem.points[0].y > dots[0].y + 20);
        assert.deepEqual(leaderAt(route, start, -0.72), start);
    }
});

test('a second or third character never shares an illuminated stroke with its neighbour', () => {
    for (const sound of sounds.filter(s => s.length > 1)) {
        const { paths } = traceSound(sound);
        let first = 0, last = 0;
        for (const char of sound) {
            const count = traceSound(char).paths.length;
            const xs = paths.slice(first, first + count).flatMap(path => path.points.map(p => p.x));
            assert.ok(Math.min(...xs) - last >= 28, sound);
            last = Math.max(...xs);
            first += count;
        }
        assert.equal(first, paths.length);
    }
});
