import assert from 'node:assert/strict';
import test from 'node:test';
import { planSwings, swingAt, suspension, sling } from './swings.js';

test('vine lengths vary between staggered rows and both orientations of an arch', () => {
    const shapes = new Set();
    for (let i = 0; i < 64; i++) {
        const seed = Math.round(i * 0xffffffff / 63);
        const { seats, forks } = planSwings(seed, 9);
        assert.deepEqual({ seats, forks }, planSwings(seed, 9));
        assert.equal(seats.length, 5);
        assert.equal(forks.length, 6);
        assert.equal(new Set(seats.map(s => s.colour)).size, 5);
        shapes.add(seats.map(s => Math.round((s.y - 385) / 60)).join(''));
        assert.equal(seats[0].side, 1);
        assert.equal(seats[4].side, -1);
    }
    assert.deepEqual(shapes, new Set(['20202', '02020', '01210', '21012']));
    for (let n = 1; n < 5; n++) {
        const { seats, forks } = planSwings(42, n);
        assert.equal(seats.length, n);
        assert.equal(forks.length, n + 1);
        assert.ok(Math.abs((seats[0].x + seats[n - 1].x) / 2 - 672) <= 2);
    }
});

test('even opposing impulses leave room for fingers, flowers and side visitors', () => {
    for (let i = 0; i < 40; i++) {
        const { seats } = planSwings(Math.round(i * 0xffffffff / 39));
        for (let t = 0; t < 60; t += 0.25) {
            let right = 0;
            for (const [n, seat] of seats.entries()) {
                const push = [0, 100, -100][(4 * t + n) % 3];
                const { x, y, angle } = swingAt(seat, t, push, -8);
                assert.ok(x - 96 > 162 && x + 96 < 1182);
                assert.ok(y - 148 > 218 && y + 8 + 49 < 582);
                assert.ok(Math.abs(angle) < 0.034);
                assert.ok(x - 83 > right);
                right = x + 83;
            }
        }
    }
});

test('suspension lines meet their own fork without crossing the largest picture', () => {
    for (let i = 0; i < 64; i++) {
        const { seats, forks } = planSwings(Math.round(i * 0xffffffff / 63));
        for (const [n, seat] of seats.entries()) {
            for (const push of [-100, -5, 0, 5, 100]) {
                const pose = swingAt(seat, i, push);
                const sin = Math.sin(pose.angle), cos = Math.cos(pose.angle);
                for (const side of [-1, 1]) {
                    const fork = forks[side < 0 ? n : n + 1];
                    const cord = sling(pose, fork, side);
                    const dx = Math.sin(cord.angle), dy = Math.cos(cord.angle);
                    assert.ok(Math.abs(cord.x + cord.length * dx - fork.x) < 1e-9);
                    assert.ok(Math.abs(cord.y - cord.length * dy - fork.y) < 1e-9);
                    // Each cord slopes outwards and stays on its own side of the fork.
                    assert.ok(side * dx > 0);
                    // Signed perpendicular distance from the rotated edge of a
                    // 130px square and the extra 16px of a new picture's drop.
                    for (const top of [0, 146]) {
                        const x = pose.x + side * 65 * cos + top * sin;
                        const y = pose.y + side * 65 * sin - top * cos;
                        const gap = side * ((cord.x - x) * dy + (cord.y - y) * dx);
                        assert.ok(gap > 8, 'clear the climbing shoots');
                    }
                }
            }
        }
    }
});

test('a lifted seat rises, catches its returning weight, then settles at any frame rate', () => {
    for (const seat of planSwings(42).seats) {
        const sample = fps => {
            const motion = suspension(seat);
            function advance(duration, empty) {
                let pose;
                for (let i = 0; i < Math.round(duration * fps); i++) pose = motion.step(1 / fps, empty);
                return pose;
            }
            motion.lift();
            const rise = advance(0.2, true);
            advance(1.8, true);
            motion.land(1, -seat.side);
            const catchUp = advance(0.2, false);
            const settled = advance(9.8, false);
            assert.ok(rise.y < seat.y - 8 && rise.y > seat.y - 12);
            assert.ok(catchUp.y > seat.y + 1 && catchUp.y < seat.y + 4);
            const calm = swingAt(seat, 12);
            assert.ok(Math.hypot(settled.x - calm.x, settled.y - calm.y) < 0.001);
            return [rise, catchUp, settled];
        };
        const slow = sample(20), fast = sample(120);
        for (const [i, p] of slow.entries()) {
            assert.ok(Math.hypot(p.x - fast[i].x, p.y - fast[i].y) < 1e-8);
            assert.ok(Math.abs(p.angle - fast[i].angle) < 1e-8);
        }
    }
});
