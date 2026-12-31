import { gardenRandom } from '../garden/planting.js';
import { smooth } from './sky.js';
import { createFernwood } from './fernwood.js';

const GLOW = 'glade-glow';

// The small sunlit patches follow one gust between the crowns. At dusk
// the same paper texture carries the blue light from the gills of fungi.
function glow(textures) {
    const texture = textures.createCanvas(GLOW, 160, 80);
    const ctx = texture.context;
    for (const [i, colour] of ['#ffffb3', '#6dffce'].entries()) {
        const x = 40 + i * 80;
        const halo = ctx.createRadialGradient(x, 40, 0, x, 40, 40);
        halo.addColorStop(0, colour + 'fa');
        halo.addColorStop(0.17, colour + '9f');
        halo.addColorStop(0.59, colour + '34');
        halo.addColorStop(1, colour + '00');
        ctx.fillStyle = halo;
        ctx.fillRect(x - 40, 0, 80, 80);
        texture.add(i, 0, x - 40, 0, 80, 80);
    }
    texture.refresh();
}

export function planAir(seed) {
    const random = gardenRandom(seed ^ 0x18acecee);
    const left = 564 + random() * 207;
    const direction = random() > 0.5 ? 1 : -1;
    return Array.from({ length: 69 }, (_, i) => ({
        x: left + (random() - 0.5) * (i < 24 ? 730 : 1040),
        y: random() * 600, angle: random() * Math.PI * 2, side: direction,
        radius: 0.7 + random() ** 2 * 1.85, rate: 0.32 + 0.46 * random()
    }));
}

// Tiny floating seeds cross the sunbeams, climbing in warm eddies. Age wraps
// only while the seed is invisible behind the upper or lower foliage.
export function moteAt(p, time) {
    const angle = p.angle + time * p.rate;
    const height = (p.y + 31 * p.rate * time) % 600;
    const x = p.x + 29 * Math.sin(angle) + p.side * 42 * (height / 600 - 0.5);
    const y = 670 - height + 8 * Math.cos(angle * 1.5);
    const alpha = Math.sin(height * Math.PI / 600) * (0.34 + 0.53 * Math.cos(angle) ** 2);
    return { x, y, alpha };
}

export function createGlade(landscape) {
    const { scene, offsetX, seed, reducedMotion } = landscape;
    const random = gardenRandom(seed ^ 0xbc102035);
    const ferns = createFernwood(landscape);
    glow(scene.textures);
    const motes = planAir(seed);
    const flecks = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.65);
    const sparks = scene.add.graphics().setPosition(offsetX, 0).setDepth(-2.3);
    const sources = [];
    const puffs = [];
    const bright = Array.from({ length: 22 }, (_, i) => {
        const x = 179 + 985 * random();
        const y = 671 - 69 * ((x - 672) / 545) ** 2 + random() * 54;
        const sprite = scene.add.image(offsetX + x, y, GLOW, 0).setDepth(-5.82)
            .setScale(0.44 + random() * 1.24, 0.15 + random() * 0.23).setRotation(random() * 0.41 - 0.205);
        return { x, sprite, phase: i * 0.47 + 0.33 * random() };
    });
    let time = 0;

    function settle(group, caps) {
        if (!caps) return;
        for (const { x, y, r } of caps) {
            const halo = scene.add.image(x, y, GLOW, 1)
                .setScale(0.28 + r / 42, 0.16 + r / 68).setAlpha(0);
            group.add(halo);
            sources.push({ group, x, y, r, halo, phase: x * 0.04, lit: -100 });
        }
    }

    function shine(x, y, reach) {
        for (const source of sources) {
            const d = Math.hypot(x + offsetX - source.group.x - source.x, y - source.group.y - source.y);
            if (d < reach) source.lit = time + d / 378;
        }
    }

    function disturb(x, y) {
        if (reducedMotion) return;
        shine(x, y, 216);
        if (puffs.length === 5) puffs.shift();
        puffs.push({ x, y, start: time, phase: random() * 6.28 });
    }

    function update(delta, dusk = 0) {
        time += delta / 1000;
        ferns(time, dusk);
        for (const { x, sprite, phase } of bright) {
            const drift = Math.sin(time * 0.84 + phase);
            sprite.setX(offsetX + x + 9 * drift).setAlpha((1 - dusk) * (0.42 + 0.25 * drift));
        }
        flecks.clear();
        for (const mote of motes) {
            const { x, y, alpha } = moteAt(mote, time);
            if (x < 78 || x > 1266) continue;
            flecks.fillStyle(0xfffbb3, alpha * (1 - dusk * 0.89)).fillCircle(x, y, mote.radius);
        }
        for (const { group, halo, lit, phase } of sources) {
            const beat = 0.72 + 0.24 * Math.sin(phase + group.x * 0.011 - time * 1.57);
            const elapsed = time - lit;
            const flash = smooth(-0.09, 0.16, elapsed) * (1 - smooth(0.16, 1.54, elapsed));
            halo.setAlpha(Math.min(1, dusk * beat + flash));
        }
        sparks.clear();
        while (puffs.length && time - puffs[0].start > 1.7) puffs.shift();
        for (const puff of puffs) {
            const age = (time - puff.start) / 1.7;
            for (let i = 0; i < 15; i++) {
                const phase = puff.phase + i * 2.4;
                const r = Math.sqrt(age) * (19 + i * 2.9);
                const x = puff.x + Math.sin(phase + age * 1.7) * r;
                const y = puff.y - age * 58 + Math.cos(phase + age) * r * 0.68;
                if (x < 4 || x > 1340) continue;
                const alpha = Math.sin(Math.PI * Math.sqrt(age));
                sparks.fillStyle(i % 3 ? 0xfaff97 : 0x8effcc, 0.87 * alpha).fillCircle(x, y, 1.2 + i % 3);
            }
        }
    }
    function finish() {
        if (!reducedMotion) shine(672, 658, 830);
    }
    function destroy() {
        for (const { halo } of sources) halo.destroy();
        for (const { sprite } of bright) sprite.destroy();
        flecks.destroy();
        sparks.destroy();
        scene.textures.remove(GLOW);
    }
    update(0);
    return { update, settle, disturb, finish, destroy };
}
