import Landscape, { carryPetal } from '../Landscape.js';
import { gardenRandom } from '../garden/planting.js';
import { copyBloom } from '../garden/plants.js';
import { planJungle } from './plan.js';
import { freshSeed, seasonFor } from './seasons.js';
import { createClimbers } from './climbers.js';
import { createFlock } from './flock.js';
import { makePlant, makeSandbar } from './flora.js';
import { wetlandPlan, makeWetlandPlant } from './wetland.js';
import { createDragonfly } from './wetlandDragonfly.js';
import { forestPlan, makeFungi } from './forest.js';
import { createGlade } from './glade.js';
import { makeBranch, makeCrown } from './canopy.js';
import { makeVine } from './lianas.js';
import { addVisitors, makeHabitat } from './visitors.js';
import { addLeafcutters } from './leafcutters.js';
import { createPollinators } from './pollinators.js';
import { planLogs, FloatingLog } from './logs.js';
import { createRafts } from './rafts.js';
import { createSwings } from './swings.js';
import { createGarland } from './garland.js';
import { createFireflies } from './fireflies.js';
import { createNest } from './nest.js';
import { createButterflies } from './butterflies.js';
import { createNursery } from './tadpoles.js';
import { createShower } from './shower.js';
import { createSky } from './sky.js';
import { makeLight } from './light.js';
import { createPetalFall } from './petals.js';
import { createRiver } from './river.js';

function design(patch, art, bloom, moving) {
    const { kind, side, width, height, y, bed } = patch;
    if (kind === 'bracket' || kind === 'parasol' || kind === 'buttons') return makeFungi(patch, art);
    if (kind === 'crown') {
        const span = Math.ceil(width + 116);
        return { paint: makeCrown(patch, art), depth: -3.9, bend: 0,
            bounds: { left: side === 1 ? -20 : -span, top: -12, width: span + 20, height: 245 } };
    }
    if (kind === 'branch') {
        const span = Math.ceil(width + 128);
        const top = patch.swing ? -Math.ceil(y + 16) : -137;
        return { ...makeBranch(patch, art), depth: -3.15, bend: patch.swing ? 0 : 0.009,
            bounds: { left: side === 1 ? -100 : -span, top, width: span + 100, height: 165 - top } };
    }
    if (kind === 'sandbar' && !patch.wetland) return { paint: makeSandbar(patch, art), depth: -5.9, bend: 0 };
    if (kind === 'vine') {
        const span = Math.ceil(width / 2 + 80);
        return { ...makeVine(patch, art), depth: -3.6, bend: 0,
            bounds: { left: -span, top: -14, width: span * 2, height: Math.ceil(height + 54) } };
    }
    if (patch.guest || kind === 'pool') {
        return { ...makeHabitat(patch, art), depth: kind === 'pool' ? -4.2 : -3.2, bend: 0 };
    }
    const plant = (patch.wetland ? makeWetlandPlant : makePlant)(patch, art, bloom, moving);
    if (kind === 'sandbar') return { ...plant, depth: -5.9, bend: 0 };
    return { ...plant, depth: bed === 'near' ? -3 : -5 + y / 880, bend: plant.stems.length ? 0 : 0.038 };
}

export default class Jungle extends Landscape {
    constructor(scene, offsetX, total, background = 'river') {
        const last = 'previous-' + background;
        super(scene, offsetX, candidate => freshSeed(candidate, scene.registry.get(last)));
        scene.registry.set(last, this.seed);
        this.background = background;
        this.message = {
            creek: 'The creek is alive!', canopy: 'You grew a forest!', river: 'You grew a jungle!'
        }[background];
        this.messageY = 209; // Clear the shoals and the dolphin's leap, even in the still scene.
        const layout = planJungle(total, this.seed, background);
        const forest = background === 'canopy';
        const plan = forest ? forestPlan(layout, this.seed) :
            background === 'creek' ? wetlandPlan(layout, this.seed) : layout;
        const { answers, opening, skylight } = plan;
        this.plan = answers;
        this.residents = [];
        this.time = 0;
        this.lastMatch = -10;
        scene.add.image(offsetX, 0, 'jungle-' + background).setOrigin(0).setDepth(-6);
        const light = this.layer(scene.add.container(offsetX, 0).setDepth(-5.95), makeLight(this.seed, skylight, background));
        light.image.setScale(2);
        light.render(1);
        this.sky = createSky(this, plan);
        this.flock = createFlock(this, total);
        this.garland = createGarland(this, total);
        const createStory = { river: createNest, canopy: createButterflies, creek: createNursery }[background];
        this.story = createStory(scene, offsetX, this.seed, plan, this.reducedMotion);
        this.shower = createShower(scene, offsetX, this.seed, plan, this.reducedMotion, background);
        this.clearing = forest ? createGlade(this) :
            createRiver(scene, offsetX, gardenRandom(this.seed ^ 0x94514f34), this.reducedMotion, background);
        if (background === 'creek') this.dragonfly = createDragonfly(scene, offsetX, this.seed, this.reducedMotion, plan);
        if (!this.reducedMotion) {
            this.petals = createPetalFall(scene, offsetX, this.seed, this.clearing, forest);
        }
        this.touch = (p, hits) => {
            this.finger = null;
            if (hits.length && this.answered < this.plan.length) return;
            this.explore(p.x - this.offsetX, p.y, p);
        };
        this.move = p => {
            this.garland.move(p);
            if (p === this.finger?.pointer) this.followFinger();
        };
        scene.input.on('pointerdown', this.touch);
        scene.input.on('pointermove', this.move);
        if (background === 'creek') {
            this.platforms = createRafts(scene, offsetX, this.seed, total, this.reducedMotion, this.clearing);
        } else if (background === 'canopy') {
            this.platforms = createSwings(scene, offsetX, this.seed, total, this.reducedMotion);
        } else {
            this.platforms = planLogs(this.seed ^ 0x45728abc).slice(0, total)
                .map(plan => new FloatingLog(scene, offsetX, plan, this.reducedMotion, this.clearing));
        }
        const clearings = [...opening, ...answers.flat()].filter(p => p.guest).map(p => ({
            x: p.kind === 'branch' ? p.x + p.side * p.width * (p.bed === 'back' ? 0.68 : 0.6) : p.x,
            y: p.y - p.height * 0.5
        }));
        clearings.push(this.story.clearing);
        this.climbers = createClimbers(this, seasonFor(this.seed), clearings, total);
        this.pollinators = createPollinators(scene, offsetX, gardenRandom(this.seed ^ 0xbb25abb2),
            this.reducedMotion, clearings);
        for (const patch of opening) this.reveal(patch, null, 0);
    }

    greet(x, y) {
        for (const resident of this.residents) {
            if (!resident.visitors) continue;
            const { group, perch, patch } = resident;
            const dx = x + this.offsetX - group.x - perch;
            const dy = y - group.y + patch.height * 0.45;
            const radius = patch.kind === 'branch' ? 69 : patch.width * 0.63;
            if (Math.abs(dx) > radius || Math.abs(dy) > patch.height * 0.66) continue;
            if (this.time - resident.tapped > 0.72) resident.tapped = this.time;
            return true;
        }
        return false;
    }

    // Scenery only receives presses on empty ground during a round. Every
    // platform and flower keeps its full hit area, even under a long tail.
    explore(x, y, pointer) {
        if (this.answered !== this.plan.length) {
            if (this.reducedMotion || x < 0 || (x > 1010 && y < 71)) return;
            if (!this.greet(x, y) && x > 146 && x < 1198 && y > 211 && y < 582) {
                this.clearing.disturb(x, y);
            }
            return;
        }
        if (this.garland.touch(x, y, pointer) || this.sky.touch(x, y)) {
            this.fireflies.clear();
            return;
        }
        if (x < 0 || (x > 1010 && y < 71)) return;
        if (this.shower.touch(x, y) || this.story.touch(x, y)) return;
        if (pointer && this.fireflies.trace(x, y)) {
            this.finger = { pointer, x, y, tracing: true };
            return;
        }
        if (this.reducedMotion) {
            this.fireflies.clear();
            return;
        }
        if (this.greet(x, y)) return;
        this.petals.touch(x, y);
        this.story.beckon?.(x, y);
        if (this.background === 'canopy' && y > 582) this.clearing.disturb(x, y);
        if (pointer && x > 146 && x < 1198 && y > 211 && y < 582) {
            this.fireflies.clear();
            this.finger = { pointer, x, y, last: this.time };
        }
    }

    // Start a trail only if the press began on the clearing after the last
    // drop. A drag from a picture, flower or volume slider can't draw one.
    followFinger() {
        const finger = this.finger;
        const { pointer } = finger;
        const x = pointer.x - this.offsetX, y = pointer.y;
        if (!pointer.isDown || x < 146 || x > 1198 || y < 211 || y > 582) {
            this.finger = null;
            return;
        }
        if (Math.hypot(x - finger.x, y - finger.y) < 7) return;
        if (finger.tracing) {
            this.fireflies.trace(x, y, finger);
        } else {
            this.fireflies.brush(x, y);
            if (this.time - finger.last > 0.21) {
                this.clearing.disturb(x, y);
                this.story.beckon?.(x, y);
                finger.last = this.time;
            }
        }
        finger.x = x;
        finger.y = y;
    }

    listen(flower) {
        if (!this.fireflies) return;
        this.finger = null;
        this.sky.choose('night');
        if (this.reducedMotion) this.clearing.update(0, this.sky.dusk);
        this.fireflies.write(flower);
    }

    grow(flower, picture) {
        this.lastMatch = this.time;
        const patches = this.plan[this.answered++];
        this.sky.grow(this.answered);
        this.shower.grow(this.answered);
        this.flock.grow(this.answered);
        this.story.grow(this.answered);
        this.climbers(this.answered);
        const first = patches[0];
        if (!this.reducedMotion) {
            const limb = first.kind === 'branch' || first.kind === 'crown';
            const x = limb ? first.x + first.side * first.width * 0.62 : first.x;
            carryPetal(this.scene, flower, this.offsetX + x, Math.max(35, Math.min(first.y, 733)));
        }
        const bloom = copyBloom(this.scene.textures, flower.bloom);
        this.garland.grow(this.answered, bloom, flower.letter, picture);
        patches.forEach((patch, i) => this.reveal(patch, bloom, 710 + i * Math.min(230, 1950 / patches.length)));
        if (this.answered === this.plan.length) {
            this.clearing.finish();
            this.fireflies = createFireflies(this.scene, this.offsetX, this.seed, this.reducedMotion, flower);
            const loop = this.plan.flat().find(p => p.form === 'loop');
            this.petals?.finish(flower.bloom.upcoming.map(p => p.texture), { x: loop.x, y: loop.height * 0.75 });
        }
    }

    reveal(patch, bloom, delay) {
        const { scene } = this;
        const { x, y, kind, height } = patch;
        const art = name => scene.textures.get('jungle-' + name).getSourceImage();
        const habitat = design(patch, art, bloom, !this.reducedMotion);
        const group = scene.add.container(this.offsetX + x, y).setDepth(habitat.depth);
        this.breeze?.plane(group, patch);
        this.breeze?.hinge(group, patch, { bend: habitat.bend });
        const layers = [this.layer(group, { ...habitat, x: 0, y: 0 })];
        for (const stem of habitat.stems ?? []) {
            const layer = this.layer(group, stem);
            this.breeze?.hinge(layer.image, patch, stem);
            layers.push(layer);
        }
        const visitors = patch.guest ? addVisitors(scene, group, patch, habitat, this.reducedMotion) : null;
        const ants = patch.ants && addLeafcutters(scene, group, patch, habitat.surface, this.reducedMotion);
        const render = t => {
            for (const layer of layers) layer.render(t);
            visitors?.(t, 0);
            if (t !== 1) return;
            this.shower.settle(patch, group, layers);
            this.dragonfly?.settle(patch, group, habitat, layers);
            this.clearing.settle?.(group, habitat.caps);
            this.story.settle?.(patch, group, habitat, layers);
            if (ants) {
                ants(0);
                this.ants = { update: ants, start: this.time };
            }
            if (!this.reducedMotion && (visitors || kind === 'pool')) {
                this.residents.push({
                    visitors, group, patch, perch: habitat.perch ?? 0, tapped: -10,
                    pond: kind === 'pool', phase: patch.seed / 1e9, start: this.time,
                    swing: patch.swing && { x: habitat.perch, length: patch.y }
                });
            }
            if (delay && !visitors) {
                this.pollinators.visit(patch, group, habitat, layers);
            }
        };
        if (!delay || this.reducedMotion) {
            render(1);
        } else {
            render(0);
            const woody = ['branch', 'vine', 'crown', 'palm', 'fanPalm'].includes(kind);
            const duration = (woody ? 2750 : 1610) + 5 * height + patch.seed / 2 ** 32 * 380;
            this.growing.push({ render, elapsed: -delay, duration, nextFrame: 0 });
        }
    }

    update(delta) {
        const dt = delta / 1000;
        this.time += dt;
        for (const platform of this.platforms) {
            if (platform.group.active && (!this.reducedMotion || !platform.rider)) platform.update(dt);
        }
        if (this.reducedMotion) {
            if (this.lastDusk !== this.sky.dusk) {
                this.lastDusk = this.sky.dusk;
                this.clearing.update(0, this.lastDusk);
            }
            return;
        }
        super.update(delta);
        this.dragonfly?.update(delta);
        for (const { visitors, group, pond, swing, phase, start, tapped } of this.residents) {
            if (swing) {
                // Pivot the occupied loop about the canopy. A successful match
                // adds a small impulse that damps over the next few swings.
                const elapsed = this.time - Math.max(tapped, this.lastMatch);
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
            visitors?.(1, this.time - start, this.time - tapped);
        }
        if (this.answered) this.ants?.update(this.time - this.ants.start);
        this.pollinators.update(delta);
        this.petals.update(dt);
        this.clearing.update(delta, this.sky.dusk);
        this.story.update(delta, this.sky.dusk);
        this.shower.update(delta);
        this.flock.update(delta, this.shower.shade, this.sky.dusk);
        this.sky.update(delta, this.shower.shade);
        if (this.finger) this.followFinger();
        this.fireflies?.update(dt, this.sky.dusk);
    }

    destroy() {
        this.scene.input.off('pointerdown', this.touch);
        this.scene.input.off('pointermove', this.move);
        this.finger = null;
        this.ants = null;
        this.fireflies?.destroy();
        this.story.destroy();
        this.dragonfly?.destroy();
        this.shower.destroy();
        this.flock.destroy();
        this.clearing.destroy();
        this.pollinators.destroy();
        this.platforms.length = 0;
        this.residents.length = 0;
        super.destroy();
    }
}
