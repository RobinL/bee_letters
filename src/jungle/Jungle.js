import Landscape, { carryPetal } from '../Landscape.js';
import { GARDEN_WIDTH, GARDEN_HEIGHT, gardenRandom } from '../garden/planting.js';
import { copyBloom } from '../garden/plants.js';
import { planJungle } from './plan.js';
import { seasonFor } from './seasons.js';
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

function followRider({ item, rider, held }) {
    if (!item || held) return;
    item.originalX = rider.x;
    item.originalY = rider.y;
    item.glow.setPosition(rider.x, rider.y);
    item.ring.setPosition(rider.x, rider.y);
}

export default class Jungle extends Landscape {
    constructor(scene, offsetX, total, { background = 'river', ...options } = {}) {
        super(scene, offsetX, options);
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
        this.platforms = [];
        this.rides = Array(Math.min(total, 5)).fill(0);
        this.time = 0;
        this.lastMatch = -10;
        scene.add.image(offsetX, 0, 'jungle-' + background).setOrigin(0).setDepth(-6);
        const light = this.layer(scene.add.container(offsetX, 0).setDepth(-5.95), makeLight(this.seed, skylight, background));
        light.image.setScale(2 / this.paintScale);
        light.render(1);
        this.sky = createSky(this, plan);
        this.flock = createFlock(this, total);
        this.garland = scene.maths ? null : createGarland(this, total);
        const createStory = { river: createNest, canopy: createButterflies, creek: createNursery }[background];
        this.story = createStory(scene, offsetX, this.seed, plan, this.reducedMotion);
        this.shower = createShower(scene, offsetX, this.seed, plan, this.reducedMotion, background);
        this.clearing = forest ? createGlade(this) : createRiver(this);
        if (background === 'creek') this.dragonfly = createDragonfly(scene, offsetX, this.seed, this.reducedMotion, plan);
        if (!this.reducedMotion) {
            this.petals = createPetalFall(scene, offsetX, this.seed, this.clearing, forest);
        }
        // The shared close view distinguishes taps from pans. In the
        // full view, touches can also trace a letter or slide along the vine.
        this.ending = {
            // The nest, butterfly host and tadpole pool all have a
            // clearing reserved for them among the surrounding plants.
            closeUp: () => this.story.closeUp?.() ?? this.story.clearing,
            tap: (x, y) => {
                if (scene.explorer?.zoomed) this.explore(x - offsetX, y);
                return true;
            }
        };
        this.touch = p => {
            if (!scene.gameComplete || scene.leaving || scene.explorer?.zoomed) return;
            this.touchGround(p);
        };
        this.move = p => {
            if (!scene.gameComplete || scene.leaving || scene.explorer?.zoomed) return;
            const point = scene.cameras.main.getWorldPoint(p.x, p.y);
            this.garland?.move(p, point.x, point.y);
            if (p === this.finger?.pointer) this.followFinger(point);
        };
        scene.input.on('pointerdown', this.touch);
        scene.input.on('pointermove', this.move);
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

    resize(layout) {
        this.finger = null;
        if (!this.garland) return;
        this.garland.resize(layout);
        // In portrait the pictures sit on the paper. Release the platforms
        // with their reflections, then rebuild only on turning back.
        if (layout.portrait) {
            for (const platform of this.platforms) platform.group.destroy();
            this.platforms.length = 0;
            return;
        }
        const total = this.plan.length;
        if (this.platforms.length || this.answered === total) return;
        const { scene, offsetX, seed, reducedMotion, clearing, background } = this;
        if (background === 'creek') {
            this.platforms = createRafts(scene, offsetX, seed, total, reducedMotion, clearing);
        } else if (background === 'canopy') {
            this.platforms = createSwings(scene, offsetX, seed, total, reducedMotion);
        } else {
            this.platforms = planLogs(seed ^ 0x45728abc).slice(0, total)
                .map(plan => new FloatingLog(scene, offsetX, plan, reducedMotion, clearing));
        }
        this.platforms.forEach((platform, slot) => {
            if (!scene.tray.slots.has(slot)) platform.group.destroy();
            else platform.restore?.(this.rides[slot]);
        });
    }

    placeItem(item) {
        const platform = this.platforms[item.slot];
        const { sprite } = item;
        sprite.setAlpha(1);
        if (!platform) return;
        if (platform.item === item && platform.size === sprite.displayWidth) {
            // Selection or cancellation. Reuse the measured footprint.
            platform.held = false;
            platform.returning = null;
            platform.update(0);
        } else {
            platform.item = item;
            platform.size = sprite.displayWidth;
            platform.board(sprite);
        }
        followRider(platform);
    }

    itemAt(x, y) {
        return this.platforms.find(p => p.item && p.contains(x, y))?.item;
    }

    liftItem(item) {
        const platform = this.platforms[item.slot];
        if (platform && !platform.held) platform.lift();
    }

    landItem(item) {
        const platform = this.platforms[item.slot];
        if (!platform) return false;
        item.sprite.setDepth(3);
        platform.land();
        followRider(platform);
        return true;
    }

    touchGround(pointer) {
        this.finger = null;
        const { scene } = this;
        const { x, y } = scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
        if (this.fireflies) {
            const flower = scene.flowers.find(f => Math.hypot(f.x - x, f.y - y) <= f.radius * 1.2);
            if (flower) {
                this.garland?.close();
                scene.voice.speak(flower.letter);
                scene.playLetterPulse(flower.letterText);
                this.listen(flower);
                return;
            }
        }
        this.explore(x - this.offsetX, y, pointer);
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
        if (this.fireflies && this.garland?.touch(x, y, pointer)) {
            this.fireflies.clear();
            return;
        }
        if (x < 0 || x > GARDEN_WIDTH || y < 0 || y > GARDEN_HEIGHT || (x > 1010 && y < 71)) return;
        if (this.answered !== this.plan.length) {
            if (this.reducedMotion) return;
            if (!this.greet(x, y) && x > 146 && x < 1198 && y > 211 && y < 582) {
                this.clearing.disturb(x, y);
            }
            return;
        }
        if (this.sky.touch(x, y)) {
            this.fireflies.clear();
            return;
        }
        if (this.shower.touch(x, y) || this.story.touch(x, y)) return;
        if (this.fireflies.trace(x, y)) {
            if (pointer) this.finger = { pointer, x, y, tracing: true };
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
    followFinger(point) {
        const finger = this.finger;
        const { pointer } = finger;
        const { x: worldX, y } = point ?? this.scene.cameras.main.getWorldPoint(pointer.x, pointer.y);
        const x = worldX - this.offsetX;
        if (!pointer.isDown || this.scene.explorer?.zoomed || x < 146 || x > 1198 || y < 211 || y > 582) {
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
        const platform = this.platforms[picture.slot];
        if (platform) {
            platform.release();
            platform.item = null;
        }
        const bloom = copyBloom(this.scene.textures, flower.bloom);
        this.advance(bloom, picture, flower);
        return bloom;
    }

    restoreMatch(bloom, match) {
        this.advance(bloom, match);
    }

    advance(bloom, picture, flower) {
        const instant = !flower;
        this.rides[picture.slot]++;
        const patches = this.plan[this.answered++];
        this.sky.grow(this.answered, instant);
        this.shower.grow(this.answered, instant);
        if (!instant || this.reducedMotion) this.flock.grow(this.answered);
        this.story.grow(this.answered, instant);
        this.climbers(this.answered, instant);
        const first = patches[0];
        const limb = first.kind === 'branch' || first.kind === 'crown';
        const x = limb ? first.x + first.side * first.width * 0.62 : first.x;
        this.lookAt = { x, y: first.y };
        if (!instant && !this.reducedMotion) {
            carryPetal(this.scene, flower, this.offsetX + x, Math.max(35, Math.min(first.y, 733)));
        }
        const letter = flower?.letter ?? picture.letter;
        this.garland?.grow(this.answered, bloom, letter, picture, instant);
        const stagger = Math.min(230, 1950 / patches.length);
        patches.forEach((patch, i) => this.reveal(patch, bloom, 710 + i * stagger, instant));
        if (this.answered === this.plan.length) {
            this.clearing.finish();
            const lastFlower = flower ?? this.scene.flowers.find(f => f.letter === letter);
            this.fireflies = createFireflies(this.scene, this.offsetX, this.seed, this.reducedMotion, lastFlower);
            this.hint = this.fireflies.hint;
            const loop = this.plan.flat().find(p => p.form === 'loop');
            if (!instant) this.petals?.finish(flower.bloom.upcoming.map(p => p.texture), { x: loop.x, y: loop.height * 0.75 });
        }
    }

    reveal(patch, bloom, delay, instant) {
        const { scene } = this;
        const { x, y, kind, height } = patch;
        const art = name => scene.textures.get('jungle-' + name).getSourceImage();
        const habitat = design(patch, art, bloom, !this.reducedMotion);
        const group = scene.add.container(this.offsetX + x, y).setDepth(habitat.depth);
        this.breeze?.plane(group, patch);
        this.breeze?.hinge(group, patch, { bend: habitat.bend });
        // During the petal's flight, size one layer at a time. New canvases
        // are already transparent, so only visitors need an initial pose.
        const parts = [{ ...habitat, x: 0, y: 0 }, ...habitat.stems ?? []];
        const layers = [];
        let visitors, ants;
        const prepare = all => {
            do {
                const part = parts[layers.length];
                const layer = this.layer(group, part);
                if (layers.length) this.breeze?.hinge(layer.image, patch, part);
                layers.push(layer);
            } while (all && layers.length < parts.length);
            if (layers.length < parts.length) return false;
            if (patch.guest) visitors = addVisitors(scene, group, patch, habitat, this.reducedMotion);
            if (patch.ants) ants = addLeafcutters(scene, group, patch, habitat.surface, this.reducedMotion);
            if (!all) visitors?.(0, 0);
            return true;
        };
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
        if (!delay || instant || this.reducedMotion) {
            prepare(true);
            render(1);
        } else {
            const woody = ['branch', 'vine', 'crown', 'palm', 'fanPalm'].includes(kind);
            const duration = (woody ? 2750 : 1610) + 5 * height + patch.seed / 2 ** 32 * 380;
            this.growing.push({ prepare, render, elapsed: -delay, duration, untilPaint: 0 });
        }
    }

    update(delta, growthDelta = delta) {
        const dt = delta / 1000;
        this.time += dt;
        if (this.fireflies && this.hint !== this.fireflies.hint) {
            this.hint = this.fireflies.hint;
            this.scene.showHint();
        }
        for (const platform of this.platforms) {
            if (!platform.group.active || (this.reducedMotion && platform.rider)) continue;
            platform.update(dt);
            followRider(platform);
        }
        if (this.reducedMotion) {
            if (this.lastDusk !== this.sky.dusk) {
                this.lastDusk = this.sky.dusk;
                this.clearing.update(0, this.lastDusk);
            }
            return;
        }
        super.update(delta, growthDelta);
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
        for (const platform of this.platforms) platform.group.destroy();
        this.platforms.length = 0;
        this.residents.length = 0;
        super.destroy();
    }
}
