import Landscape, { carryPetal } from '../Landscape.js';
import { gardenRandom } from '../garden/planting.js';
import { copyBloom } from '../garden/plants.js';
import { planJungle } from './plan.js';
import { makePlant, makeSandbar } from './flora.js';
import { makeBranch, makeVine } from './canopy.js';
import { addVisitors, makeHabitat } from './visitors.js';
import { createPollinators } from './pollinators.js';
import { planLogs, FloatingLog } from './logs.js';
import { createRiver } from './river.js';

function design(patch, art, bloom) {
    const { kind, side, width, height, y, bed } = patch;
    if (kind === 'branch') {
        const span = Math.ceil(width + 128);
        const top = patch.swing ? -Math.ceil(y + 16) : -137;
        return { ...makeBranch(patch, art), depth: -3.15, bend: patch.swing ? 0 : 0.009,
            bounds: { left: side === 1 ? -100 : -span, top, width: span + 100, height: 165 - top } };
    }
    if (kind === 'sandbar') return { paint: makeSandbar(patch, art), depth: -5.9, bend: 0 };
    if (kind === 'vine') {
        return { paint: makeVine(patch, art), depth: -3.6, bend: -0.067,
            bounds: { left: -190, top: -20, width: 380, height: Math.ceil(height * 1.47 + 38) } };
    }
    if (patch.guest || kind === 'pool') {
        return { ...makeHabitat(patch, art), depth: kind === 'pool' ? -4.2 : -3.2, bend: 0 };
    }
    const palm = kind === 'palm' || kind === 'fanPalm';
    return { paint: makePlant(patch, art, bloom), depth: bed === 'near' ? -3 : -5 + y / 880,
        bend: palm ? 0.018 : 0.052 };
}

export default class Jungle extends Landscape {
    constructor(scene, offsetX, total) {
        super(scene, offsetX);
        this.message = 'You grew a jungle!';
        const { answers, opening } = planJungle(total, this.seed);
        this.plan = answers;
        this.residents = [];
        this.time = 0;
        this.lastMatch = -10;
        scene.add.image(offsetX, 0, 'jungle-river').setOrigin(0).setDepth(-6);
        this.river = createRiver(scene, offsetX, gardenRandom(this.seed ^ 0x94514f34), this.reducedMotion);
        this.platforms = planLogs(this.seed ^ 0x45728abc).slice(0, total)
            .map(plan => new FloatingLog(scene, offsetX, plan, this.reducedMotion, this.river));
        const clearings = [...opening, ...answers.flat()].filter(p => p.guest).map(p => ({
            x: p.kind === 'branch' ? p.x + p.side * p.width * (p.bed === 'back' ? 0.68 : 0.6) : p.x,
            y: p.y - p.height * 0.5
        }));
        this.pollinators = createPollinators(scene, offsetX, gardenRandom(this.seed ^ 0xbb25abb2),
            this.reducedMotion, clearings);
        for (const patch of opening) this.reveal(patch, null, 0);
    }

    grow(flower) {
        this.lastMatch = this.time;
        const patches = this.plan[this.answered++];
        const first = patches[0];
        if (!this.reducedMotion) {
            const x = first.kind === 'branch' ? first.x + first.side * first.width * 0.62 : first.x;
            carryPetal(this.scene, flower, this.offsetX + x, Math.max(35, Math.min(first.y, 733)));
        }
        const bloom = patches.some(p => p.kind === 'passionflower') ? copyBloom(this.scene.textures, flower.bloom) : null;
        patches.forEach((patch, i) => this.reveal(patch, bloom, 580 + i * 125));
        if (this.answered === this.plan.length) this.river.finish();
    }

    reveal(patch, bloom, delay) {
        const { scene } = this;
        const { x, y, kind, height } = patch;
        const art = name => scene.textures.get('jungle-' + name).getSourceImage();
        const habitat = design(patch, art, bloom);
        const group = scene.add.container(this.offsetX + x, y).setDepth(habitat.depth);
        this.breeze?.plane(group, patch);
        this.breeze?.hinge(group, patch, { bend: habitat.bend });
        const layer = this.layer(group, { ...habitat, x: 0, y: 0 });
        const visitors = patch.guest ? addVisitors(scene, group, patch, habitat, this.reducedMotion) : null;
        const render = t => {
            layer.render(t);
            visitors?.(t, 0);
            if (t !== 1) return;
            if (!this.reducedMotion && (visitors || kind === 'pool')) {
                this.residents.push({
                    visitors, group, pond: kind === 'pool', phase: patch.seed / 1e9, start: this.time,
                    swing: patch.swing && { x: habitat.perch, length: patch.y }
                });
            }
            if (delay && !visitors) {
                this.pollinators.visit(x, kind === 'vine' ? height * 0.81 : y - height * 0.66);
            }
        };
        if (!delay || this.reducedMotion) {
            render(1);
        } else {
            render(0);
            const duration = kind === 'branch' || kind === 'palm' ? 1920 : 1410;
            this.growing.push({ render, elapsed: -delay, duration, nextFrame: 0 });
        }
    }

    update(delta) {
        const dt = delta / 1000;
        this.time += dt;
        for (const log of this.platforms) {
            if (log.group.active && (!this.reducedMotion || !log.rider)) log.update(dt);
        }
        if (this.reducedMotion) return;
        super.update(delta);
        for (const { visitors, group, pond, swing, phase, start } of this.residents) {
            visitors?.(1, this.time - start);
            if (swing) {
                // Pivot the occupied loop about the canopy. A successful match
                // adds a small impulse that damps over the next few swings.
                const elapsed = this.time - this.lastMatch;
                const angle = 0.058 * Math.sin(this.time * 2.32 + phase)
                    + 0.076 * Math.exp(-elapsed) * Math.sin(elapsed * 2.32);
                const sin = Math.sin(angle);
                const shift = 1 - Math.cos(angle);
                group.x += swing.x * shift - swing.length * sin;
                group.y -= swing.length * shift + swing.x * sin;
                group.rotation = angle;
            }
            if (pond) {
                // Breeze positions the raft afresh each frame before it drifts.
                group.x += Math.sin(this.time + phase) * 3;
                group.y += Math.cos(this.time * 1.6 + phase) * 1.8;
            }
        }
        this.pollinators.update(delta);
        this.river.update(delta);
    }

    destroy() {
        this.river.destroy();
        this.pollinators.destroy();
        this.platforms.length = 0;
        this.residents.length = 0;
        super.destroy();
    }
}
