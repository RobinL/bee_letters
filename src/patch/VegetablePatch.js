import Landscape from '../Landscape.js';
import { painting } from '../garden/painting.js';
import { copyBloom } from '../garden/plants.js';
import { gardenRandom } from '../garden/planting.js';
import { bedLayers, dugHole, paintSoil, rowMarker, shade } from './bed.js';
import { patchDeck, planPatch, roots } from './layout.js';
import { frontTarget } from './rows.js';
import { alliums } from './kitchen.js';
import { soilLife } from './soilLife.js';
import { makeCrop } from './crops.js';
import { sow, water } from './planting.js';
import { createVisitors } from './visitors.js';
import { createHarvest } from './harvest.js';
import { patchArt } from './watercolours.js';
import { harvestFocus, liftPoint, pickingPoints, pickingTarget, sweptFruit } from './picking.js';
import { createBirds } from '../garden/birds.js';
import { feederPath } from './feeders.js';
import { rabbitGame } from './rabbit.js';
import { nextSowing, sprinkle, wateringRoute } from './secondSowing.js';
import { createPackets } from './packets.js';

export default class VegetablePatch extends Landscape {
    static seedDeck = patchDeck;
    static frontTarget = frontTarget;

    constructor(scene, offsetX, total, options) {
        super(scene, offsetX, options);
        this.plan = planPatch(total, this.seed, options.frontTarget);
        this.plants = new Map();
        this.art = patchArt(scene.textures);
        if (!this.reducedMotion) {
            this.visitors = createVisitors(scene, offsetX, gardenRandom(this.seed ^ 0x729c1741));
        }
        scene.add.image(offsetX, 0, 'patch-' + this.plan.setting).setOrigin(0).setDepth(-7);
        for (const layer of bedLayers(this.plan.plots, this.art, this.seed)) {
            const bed = this.canvas(layer.width, layer.height, layer.left, layer.top, -6);
            layer.paint(bed.ctx);
            bed.texture.refresh();
        }
        // Give the pebbles their own thin strip. This can stay sharp at
        // the roots without allocating another full-sized garden.
        const soil = this.canvas(1344, 100, 0, 668, -5.98, Math.max(1.5, this.paintScale));
        paintSoil(soil.ctx, this.seed);
        soil.texture.refresh();
        this.labels = new Map();
        for (const row of this.plan.rows) {
            const layer = this.canvas(92, 100, row.x - 46, 575, -5.75, 2);
            this.labels.set(row, layer);
            this.markRow(row, row.cultivar);
        }
        for (const plot of this.plan.plots) this.addPlant(plot, this.labels.get(plot.row)?.image);
        this.updateSoil = soilLife(this);
        this.birds = createBirds(scene, offsetX, gardenRandom(this.seed ^ 0x02cb9d4a),
            this.reducedMotion, feederPath(this.plan.setting));
    }

    picture(slot) {
        const { x, y } = this.plan.slots[slot];
        return { x: this.offsetX + x, y };
    }

    resize(layout) {
        this.packets?.resize(layout);
    }

    canvas(w, h, x, y, depth, scale = this.paintScale) {
        const key = 'patch-layer-' + this.textures.length;
        this.textures.push(key);
        const texture = painting(this.scene.textures, key, w, h, scale);
        const image = this.scene.add.image(this.offsetX + x, y, key)
            .setDepth(depth).setOrigin(0).setScale(1 / scale);
        return { image, texture, ctx: texture.context };
    }

    markRow(row, cultivar) {
        const layer = this.labels.get(row);
        layer.image.setAlpha(1);
        if (layer.cultivar === cultivar) return;
        layer.ctx.clearRect(0, 0, 92, 100);
        rowMarker(layer.ctx, { ...row, cultivar }, this.art, this.seed ^ Math.round(row.x * 1031));
        layer.texture.refresh();
        layer.cultivar = cultivar;
    }

    addPlant(plot, label) {
        const { x, y, width, height, species, companion } = plot;
        const crop = makeCrop(plot, this.art);
        const uprooted = roots.includes(species) || alliums.includes(species);
        // Every crop in the front row now has an underground portion.
        // Keep their roots in the earth as the pot plants catch the wind.
        const root = !!plot.row;
        const points = pickingPoints(crop, this.art);
        const half = Math.ceil(width * 0.73 + 30);
        const top = Math.ceil(height * (plot.border ? 2 : 1.27) + 20);
        const bottom = root ? 97 : 56;
        const { image, texture, ctx } = this.canvas(half * 2, top + bottom, x, y, -5 + (plot.depthY ?? y) / 768);
        image.setDisplayOrigin(half * this.paintScale, top * this.paintScale);
        ctx.translate(half, top);
        const draw = (pen, t, picked) => {
            shade(pen, Math.max(plot.support ? 116 : 0, width * Math.sqrt(t) * 0.84));
            if (picked && uprooted) dugHole(pen, plot, plant.points[0]);
            plant.crop.paint(pen, t, picked);
        };
        const detail = this.scene.detail?.track(image, pen => {
            pen.translate(half, top);
            draw(pen, plant.t, plant.picked);
        });
        const render = (t, picked) => {
            if (label?.alpha) label.setAlpha(Math.min(label.alpha, Math.max(0, (0.63 - t) * 4)));
            ctx.clearRect(-half, -top, 2 * half, top + bottom);
            ctx.save();
            ctx.imageSmoothingQuality = t === 1 ? 'high' : 'low';
            draw(ctx, t, picked);
            ctx.restore();
            texture.refresh();
            detail?.(t > 0 && t === plant.goal);
        };
        const plant = { plot, crop, image, render, t: 0, goal: 0, points,
            leaf: { x, y: y - height * 0.55 }, flowers: crop.flowers?.map(() => ({ edible: !companion })) ?? [] };
        this.plants.set(plot, plant);
        if (plot.support) render(0);
        // The root, pot and rigid poles stay put. The other canopies respond
        // to the garden's local wind and the movement of a passing finger.
        if (this.breeze && !root && !plot.support) {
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
        this.lookAt = { x: plot.x, y: plot.y - plot.height * steps[0].t * 0.55 };
        if (!instant) {
            const x = this.offsetX + plot.x;
            if (planting && !plot.woody) sow(this.scene, flower, x, plot.y, plot);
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
                        if (plant.pending && plant.t === 1) this.lift(plant);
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
        this.packets = createPackets(this);
        this.season = 0;
        this.rabbit = rabbitGame(this, this.harvest.side);
        this.can = this.scene.add.image(this.offsetX + 762, 266, 'patch-can')
            .setDepth(-1.1).setVisible(false);
        this.can.setScale(118 / this.can.width);
        this.remaining = 0;
        for (const plant of this.plants.values()) this.remaining += plant.points.length;
        this.ending = {
            closeUp: () => harvestFocus(this.plants.values()),
            tap: (x, y) => this.pickAt(x, y),
            sweep: (a, b, radius) => this.sweep(a, b, radius)
        };
        // Show one example without requiring a child to read the prompt.
        const show = () => {
            const example = [...this.plants.values()].find(p => roots.includes(p.plot.species) && !p.picked);
            if (example) this.pick(example);
        };
        if (instant) {
            show();
            this.rabbit.start();
        }
        else {
            this.example = show;
            this.invite = true;
            // Include the example flight when deciding if a postcard is ready.
            this.growing.push({ elapsed: -1610, duration: 1450, untilPaint: 0, render: () => {
                this.example?.();
                this.example = null;
            } });
        }
    }

    pickAt(worldX, y) {
        const x = worldX - this.offsetX;
        if (!this.remaining && this.can.visible && Math.abs(worldX - this.can.x) < 70 && Math.abs(y - this.can.y) < 49) {
            this.resow();
            return true;
        }
        if (this.birds.tap(x, y) || this.rabbit.tap(x, y) || this.packets.tap(x, y)) return true;
        if (x < 0 || x > 1344 || y < 0 || y > 768) return false;
        const basket = Math.abs(x - 672) <= 130 && y > 302 && y < 516;
        if (basket && !this.remaining) {
            // On phones the packets sit in the empty picture tray, outside
            // the magnified view. Keep close-up picking until review starts.
            this.packets.show();
            return true;
        }
        if (basket) {
            this.gather();
            return true;
        }
        const target = pickingTarget(this.plants.values(), x, y, !this.remaining);
        if (!target) {
            this.packets.hide();
            return false;
        }
        this.example = null;
        if (this.remaining) {
            this.pick(target.plant, target.fruit);
            this.rabbit.picked(target.fruit);
        }
        this.packets.show(target.fruit, target.plant);
        return true;
    }

    // Keep the finished letters and the same beds. Only the crops change,
    // so repeated harvests reuse every plant texture and the same basket.
    resow() {
        this.scene.explorer?.reset();
        this.can.setVisible(false);
        this.season++;
        this.harvest.empty();
        this.rabbit.hide();
        this.gathering = false;
        this.queue = null;
        this.example = null;
        this.hint = null;
        const route = this.reducedMotion ? null : wateringRoute(this.plan.plots, this.season);
        for (const [bed, plant] of this.plants) {
            if (bed.companion) continue;
            const plot = nextSowing(bed, this.season);
            if (plot.row && route) this.markRow(plot.row, plot.cultivar);
            if (plot !== bed) {
                plant.plot = plot;
                plant.crop = makeCrop(plot, this.art);
                plant.points = pickingPoints(plant.crop, this.art);
                plant.flowers = plant.crop.flowers?.map(() => ({ edible: true })) ?? [];
            }
            plant.picked = null;
            this.remaining += plant.points.length;
            const grow = age => {
                plant.t = age;
                if (plant.pending && age === 1) this.lift(plant);
                else plant.render(age);
            };
            if (this.reducedMotion) grow(1);
            else {
                grow(0);
                const { delay, duration } = route.times.get(bed);
                this.growing.push({ elapsed: -delay, duration, untilPaint: 0, render: grow });
            }
        }
        if (route) this.sprinkle = sprinkle(this, route);
        this.packets.resow();
        if (this.reducedMotion) this.rabbit.start();
        else this.invite = true;
        this.scene.showHint();
    }

    sweep(a, b, radius) {
        const start = { x: a.x - this.offsetX, y: a.y };
        const end = { x: b.x - this.offsetX, y: b.y };
        if (!this.remaining) return this.packets.slide(start, end);
        if (this.gathering) return;
        for (const plant of this.plants.values()) {
            if (!plant.points.length || plant.t !== 1 || plant.picked?.size === plant.points.length) continue;
            const items = sweptFruit(plant, start, end, radius);
            if (!items.length) continue;
            this.example = null;
            this.packets.hide();
            this.pickMany(plant, items);
            this.rabbit.picked(items[0]);
        }
    }

    // One tap on the basket sweeps up the rest, even on a small phone.
    gather() {
        if (this.gathering) return;
        this.gathering = true;
        this.invite = false;
        this.rabbit.hide();
        this.packets.hide();
        this.example = null;
        const remaining = [...this.plants.values()].filter(p => p.points.length && p.picked?.size !== p.points.length);
        remaining.sort((a, b) => a.plot.y - b.plot.y || a.plot.x - b.plot.x);
        if (this.reducedMotion) remaining.forEach(plant => this.pick(plant));
        else this.queue = { remaining, elapsed: 0 };
    }

    // Reserve taps during the final growth spurt. A whole truss can be
    // gathered together with one repaint, even if one fruit is in flight.
    pick(plant, fruit) {
        this.pickMany(plant, fruit ? [fruit] : plant.points.map(point => point.item));
    }

    pickMany(plant, items) {
        for (const item of items) {
            if (plant.picked?.has(item)) continue;
            (plant.picked ??= new Set()).add(item);
            (plant.pending ??= []).push(item);
        }
        if (plant.pending && plant.t === 1) this.lift(plant);
    }

    lift(plant) {
        plant.render(1, plant.picked);
        for (const fruit of plant.pending) this.harvest.pick(liftPoint(plant, fruit), plant.plot, !this.gathering && plant.pending.length === 1);
        this.remaining -= plant.pending.length;
        plant.pending = null;
        if (!this.remaining) {
            this.can.setVisible(true);
            this.hint = 'Tap the basket to see what grew';
            this.scene.showHint();
        }
    }

    update(delta, growthDelta = Math.min(125, delta)) {
        this.updateSoil(delta);
        this.birds.update(delta);
        if (this.reducedMotion) return;
        super.update(delta, growthDelta);
        if (this.sprinkle && !this.sprinkle(growthDelta)) this.sprinkle = null;
        if (this.queue) {
            this.queue.elapsed += Math.min(80, delta);
            while (this.queue.elapsed >= 0 && this.queue.remaining.length) {
                const next = this.queue.remaining.shift();
                this.pick(next);
                this.queue.elapsed -= 135;
            }
            if (!this.queue.remaining.length) this.queue = null;
        }
        const flowers = [], foliage = [];
        for (const p of this.plants.values()) {
            if (p.t < 0.4 || p.picked?.size === p.points.length) continue;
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
        this.packets?.update(growthDelta);
        if (this.invite && !this.growing.length) {
            this.invite = false;
            this.rabbit.start();
        }
        this.rabbit?.update(delta);
    }

    destroy() {
        this.ending = this.example = this.queue = this.replay = this.packets = this.rabbit = null;
        this.harvest?.destroy();
        this.visitors?.destroy();
        this.birds.destroy();
        this.plants.clear();
        this.labels.clear();
        this.art = null;
        super.destroy();
        this.textures.length = 0;
    }
}
