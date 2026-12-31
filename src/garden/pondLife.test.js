import assert from 'node:assert/strict';
import test from 'node:test';
import { gardenRandom } from './planting.js';
import { pondHabitat } from './pondHabitat.js';
import { pondFish, pondFrog, rippleWidth, swim } from './pondLife.js';

const inPond = ({ bank }, x, y) => y > bank(x, false) && y < bank(x, true);
const habitats = Array.from({ length: 32 }, (_, i) =>
    pondHabitat(gardenRandom(i * 16843009), i % 2 ? 1 : -1));

test('touches in the grass are ignored and rings fit inside the curved waterline', () => {
    for (const pond of habitats) {
        assert.equal(rippleWidth(0, 34, pond), 125);
        assert.equal(rippleWidth(0, pond.bank(0, false) - 1, pond), 0);
        assert.equal(rippleWidth(0, pond.bank(0, true) + 1, pond), 0);
        assert.equal(rippleWidth(pond.radius, 34, pond), 0);
        assert.ok(rippleWidth(pond.radius - 40, 34, pond) > 0);
        assert.ok(rippleWidth(pond.radius - 40, 34, pond) < 79);
        for (let x = -285; x <= 285; x += 19) {
            for (let y = -94; y <= 116; y += 11) {
                const width = rippleWidth(x, y, pond);
                if (!width) continue;
                for (let i = 0; i < 16; i++) {
                    const a = i * Math.PI / 8;
                    assert.ok(inPond(pond, x + Math.cos(a) * width / 2, y + Math.sin(a) * width * 0.11));
                }
            }
        }
    }
});

test('the fish surfaces near a ripple, stays in the water and dives on either side', () => {
    const point = {};
    for (const side of [1, -1]) {
        for (const [x, y] of [[1, 36], [102, -16], [119, 80], [236, 20]]) {
            let last = -Infinity;
            for (let i = 0; i <= 100; i++) {
                swim(x * side, y, i / 100, point);
                for (const pond of habitats) assert.ok(inPond(pond, point.x, point.y));
                assert.ok(point.x * side > last);
                last = point.x * side;
                if (i === 0 || i === 100) assert.ok(point.alpha < 0.001);
                if (i === 50) {
                    assert.ok(point.alpha > 0.9);
                    if (x < 160) assert.ok(Math.abs(last + 16 - x) < 6);
                }
            }
        }
    }
});

function sprite(x, y) {
    return {
        x, y, visible: true,
        setVisible(value) { this.visible = value; return this; },
        setPosition(x, y) { this.x = x; this.y = y; return this; },
        setOrigin() { return this; }, setDisplaySize() { return this; }, setFlipX() { return this; },
        setScale() { return this; }, setAlpha() { return this; }, setRotation() { return this; }
    };
}

test('the fry follow in order, ignore repeat splashes mid-swim and dive between visits', () => {
    const scene = { add: { container: sprite } };
    for (const shoal of [false, true]) {
        const fish = [];
        const actor = pondFish(scene, { add(child) { fish.push(child); } }, sprite, shoal);
        assert.equal(fish.length, shoal ? 3 : 1);
        const visible = () => fish.filter(f => f.visible).length;
        assert.equal(visible(), 0);
        actor.visit(0, 120, 25);
        actor.update(0.1);
        assert.equal(visible(), 1);
        actor.visit(0.18, -120, 25);
        actor.update(0.9);
        assert.equal(visible(), fish.length);
        for (const [i, f] of fish.entries()) {
            assert.ok(f.x > 0);
            if (i) assert.ok(f.x < fish[i - 1].x);
        }
        actor.update(2.1);
        assert.equal(visible(), shoal ? 1 : 0);
        actor.update(2.2);
        assert.equal(visible(), 0);
        actor.visit(2.5, -120, 25);
        actor.update(3.4);
        assert.ok(fish.every(f => f.visible && f.x < 0));
    }
});

test('a tap starts one hop, ripples settle and the frog returns without more input', () => {
    for (const pond of habitats) {
        const { rock, pad } = pond;
        const children = [];
        const garden = { add(child) { children.push(...[child].flat()); } };
        const actor = pondFrog({ add: { image: sprite } }, garden, sprite, pond, false);
        const [ring, drops, frog] = children;
        assert.equal(actor.tap(2, 0, 30), false);
        assert.equal(actor.tap(2, rock.x, rock.y - 9), true);
        actor.update(2.3);
        assert.ok(frog.y < rock.y);
        actor.tap(2.4, rock.x, rock.y - 9);
        actor.update(2.7);
        assert.ok(Math.hypot(frog.x - pad.x, frog.y - pad.y) < 0.001);
        assert.equal(frog.rotation, 0);
        assert.ok(ring.visible && drops.visible);
        actor.update(3.3);
        assert.ok(ring.visible && !drops.visible);
        actor.update(3.8);
        assert.ok(!ring.visible);
        actor.update(7.9);
        assert.ok(ring.visible);
        actor.update(8.1);
        assert.ok(pad.y - frog.y > 48);
        assert.equal(actor.tap(8.1, pad.x, pad.y - 17), true);
        assert.equal(actor.tap(8.1, 0, 30), false);
        actor.update(8.6);
        assert.ok(Math.hypot(frog.x - rock.x, frog.y - rock.y) < 0.001);
        assert.equal(frog.rotation, 0);
        assert.equal(actor.tap(8.6, pad.x, pad.y - 17), false);
    }
});
