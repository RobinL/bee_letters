import Landscape from '../Landscape.js';
import { painting } from '../garden/painting.js';
import { copyBloom } from '../garden/plants.js';
import { gardenRandom } from '../garden/planting.js';
import { finishBeds, paintSoil, shade } from './bed.js';
import { planPatch, roots } from './layout.js';
import { soilLife } from './soilLife.js';
import { makeCrop } from './crops.js';
import { sow, water } from './planting.js';
import { createVisitors } from './visitors.js';
import { createHarvest } from './harvest.js';

export default class VegetablePatch extends Landscape {
    constructor(scene, offsetX, total, options) {
        super(scene, offsetX, options);
        this.plan = planPatch(total, this.seed);
        this.plants = new Map();
        this.art = name => scene.textures.get(name.startsWith('bloom-') ? name : 'patch-' + name).getSourceImage();
        if (!this.reducedMotion) {
            this.visitors = createVisitors(scene, offsetX, gardenRandom(this.seed ^ 0x729c1741));
        }
        scene.add.image(offsetX, 0, 'patch-allotment').setOrigin(0).setDepth(-7);
        const bed = this.canvas(1344, 768, 0, 0, -6);
        finishBeds(bed.ctx, this.plan.plots, this.art, this.seed);
        bed.ctx.translate(0, 668);
        paintSoil(bed.ctx, this.seed);
        bed.texture.refresh();
        for (const plot of this.plan.plots) this.addPlant(plot);
        this.updateSoil = soilLife(this);
    }

    picture(slot) {
        const { x, y } = this.plan.slots[slot];
        return { x: this.offsetX + x, y };
    }

    canvas(w, h, x, y, depth) {
        const key = 'patch-layer-' + this.textures.length;
        this.textures.push(key);
        const texture = painting(this.scene.textures, key, w, h, this.paintScale);
        const image = this.scene.add.image(this.offsetX + x, y, key)
            .setDepth(depth).setOrigin(0).setScale(1 / this.paintScale);
        return { image, texture, ctx: texture.context };
    }

    addPlant(plot) {
        const { x, y, width, height, species, companion } = plot;
        const crop = makeCrop(plot, this.art);
        const root = roots.includes(species);
        const climb = species === 'pea' || species === 'bean';
        const half = Math.ceil(width * 0.73 + 30);
        const top = Math.ceil(height * (plot.border ? 2 : 1.27) + 20);
        const bottom = root ? 97 : 56;
        const { image, texture, ctx } = this.canvas(half * 2, top + bottom, x, y, -5 + y / 768);
        image.setDisplayOrigin(half * this.paintScale, top * this.paintScale);
        ctx.translate(half, top);
        const render = (t, picked = false) => {
            ctx.clearRect(-half, -top, 2 * half, top + bottom);
            ctx.save();
            ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
            shade(ctx, Math.max(climb ? 116 : 0, width * Math.sqrt(t) * 0.84));
            crop.paint(ctx, t, picked);
            ctx.restore();
            texture.refresh();
        };
        if (climb) render(0);
        const plant = { plot, crop, image, render, t: 0, goal: 0, picked: false,
            leaf: { x, y: y - height * 0.55 }, flowers: crop.flowers?.map(() => ({})) ?? [] };
        this.plants.set(plot, plant);
        // The root, pot and rigid poles stay put. The other canopies respond
        // to the garden's local wind and the movement of a passing finger.
        if (this.breeze && !root && !climb) {
            this.breeze.hinge(image, { ...plot, kind: companion ? 'flowers' : 'understory', detail: 'fern' });
        }
    }

    grow(flower) {
        this.advance(flower, this.reducedMotion);
        return copyBloom(this.scene.textures, flower.bloom);
    }

    // Game brackets a saved round's matches with this flag. Several
    // answers can grow the same plant, so upload only its last painting.
    set instant(restoring) {
        if (restoring) this.replay = new Set();
        else {
            this.replay?.forEach(plant => plant.render(plant.t, plant.picked));
            this.replay = null;
        }
    }

    restoreMatch() {
        // Each saved answer earns the same stages without an extra watering
        // animation. The live breeze and the visitors continue as usual.
        this.advance(null, true);
    }

    advance(flower, instant) {
        const steps = this.plan.answers[this.answered++];
        const { plot, sow: planting } = steps[0];
        if (!instant) {
            const x = this.offsetX + plot.x;
            if (planting) sow(this.scene, flower, x, plot.y, plot.species);
            else water(this.scene, x, plot.y, plot.x < 672);
        }
        steps.forEach(({ plot, t, sow }, i) => {
            const plant = this.plants.get(plot);
            plant.goal = t;
            if (instant) {
                plant.t = t;
                if (this.replay) this.replay.add(plant);
                else plant.render(t);
            } else {
                // Continue from the current drawing even during rapid matches.
                if (!plant.job) {
                    plant.job = { render: age => {
                        plant.t = age === 1 ? plant.goal :
                            plant.from + (plant.goal - plant.from) * age * age * (3 - 2 * age);
                        if (plant.picked && plant.t === 1) this.pick(plant);
                        else plant.render(plant.t);
                        if (age === 1) plant.job = null;
                    } };
                    this.growing.push(plant.job);
                }
                plant.from = plant.t;
                plant.job.elapsed = plant.t ? -Math.min(i * 75, 640) : -(sow ? 860 + i * 68 : 60);
                plant.job.duration = Math.min(3650, 930 + 3600 * (t - plant.t));
                plant.job.untilPaint = 0;
            }
        });
        if (this.answered === this.plan.answers.length) this.beginHarvest(instant);
    }

    beginHarvest(instant) {
        this.harvest = createHarvest(this.scene, this.offsetX, this.seed, instant);
        this.ending = { tap: (x, y) => this.pickAt(x, y) };
        // Show one example without requiring a child to read the prompt.
        const show = () => {
            const example = [...this.plants.values()].find(p => p.plot.species === 'carrot' && !p.picked);
            if (example) this.pick(example);
        };
        if (instant) show();
        else {
            this.example = show;
            // Include the example flight when deciding if a postcard is ready.
            this.growing.push({ elapsed: -1610, duration: 1450, untilPaint: 0, render: () => {
                this.example?.();
                this.example = null;
            } });
        }
    }

    pickAt(worldX, y) {
        const x = worldX - this.offsetX;
        if (x < 0 || x > 1344 || y < 0 || y > 768) return false;
        if (Math.abs(x - 672) <= 130 && y > 302 && y < 516) {
            this.gather();
            return true;
        }
        // Young hands often tap the leaves above a carrot, or a different
        // fruit on the same stem. Accept the whole plant as a picking target.
        let nearest, best = Infinity;
        for (const plant of this.plants.values()) {
            const { plot, crop, picked } = plant;
            const fruit = crop.harvest;
            if (picked || !fruit) continue;
            const dx = x - plot.x, dy = y - plot.y;
            const distance = Math.min(
                Math.hypot(dx - fruit.x, dy - fruit.y),
                Math.hypot(dx, Math.max(0, dy, -plot.height - dy))
            );
            if (distance < Math.max(36, plot.width * 0.46) && distance < best) {
                best = distance;
                nearest = plant;
            }
        }
        if (nearest) {
            this.example = null;
            this.pick(nearest);
            return true;
        }
        return false;
    }

    // One tap on the basket sweeps up the rest, even on a small phone.
    gather() {
        if (this.gathering) return;
        this.gathering = true;
        this.example = null;
        const remaining = [...this.plants.values()].filter(p => p.crop.harvest && !p.picked);
        remaining.sort((a, b) => a.plot.y - b.plot.y || a.plot.x - b.plot.x);
        if (this.reducedMotion) remaining.forEach(plant => this.pick(plant));
        else this.queue = { remaining, elapsed: 0 };
    }

    pick(plant) {
        const { plot, crop, render } = plant;
        const fruit = crop.harvest;
        plant.picked = true;
        if (plant.t < 1) return; // Lift it as soon as the last growth finishes.
        render(1, true);
        this.harvest.pick({ ...fruit, x: plot.x + fruit.x, y: plot.y + fruit.y });
    }

    update(delta, growthDelta = Math.min(125, delta)) {
        this.updateSoil(delta);
        if (this.reducedMotion) return;
        super.update(delta, growthDelta);
        if (this.queue) {
            this.queue.elapsed += Math.min(80, delta);
            while (this.queue.elapsed >= 0 && this.queue.remaining.length) {
                const next = this.queue.remaining.shift();
                if (!next.picked) this.pick(next);
                this.queue.elapsed -= 135;
            }
            if (!this.queue.remaining.length) this.queue = null;
        }
        const flowers = [], foliage = [];
        for (const p of this.plants.values()) {
            if (p.t < 0.4 || p.picked) continue;
            const { plot, image, leaf, crop } = p;
            leaf.x = plot.x + plot.height * 0.55 * image.rotation;
            foliage.push(leaf);
            p.flowers.forEach((point, i) => {
                const { x, y, open, close } = crop.flowers[i];
                if (p.t < open || p.t > close) return;
                point.x = plot.x + x - y * image.rotation;
                point.y = plot.y + y + x * image.rotation;
                flowers.push(point);
            });
        }
        this.visitors.update(delta, flowers, foliage);
        this.harvest?.update(delta);
    }

    destroy() {
        this.ending = this.example = this.queue = this.replay = null;
        this.harvest?.destroy();
        this.visitors?.destroy();
        this.plants.clear();
        super.destroy();
        this.textures.length = 0;
    }
}
