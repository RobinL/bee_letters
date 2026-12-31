import { GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom, planGarden } from './planting.js';
import { copyBloom, makePatch } from './plants.js';
import { createWildlife } from './wildlife.js';
import { revealPond } from './pond.js';
import { createBirds } from './birds.js';
import Landscape, { carryPetal } from '../Landscape.js';

export default class Garden extends Landscape {
    constructor(scene, offsetX, total) {
        super(scene, offsetX);
        this.message = 'You grew a garden!';
        this.plan = planGarden(total, gardenRandom(this.seed));
        scene.add.image(offsetX, 0, 'garden-cottage').setOrigin(0).setDepth(-6);
        // Flights must never advance the random stream used for future plants.
        this.wildlife = createWildlife(scene, offsetX, GARDEN_WIDTH, GARDEN_HEIGHT,
            gardenRandom(this.seed ^ 0x7f71b9cd), this.reducedMotion, this.breeze);
        this.birds = createBirds(scene, offsetX, gardenRandom(this.seed ^ 0x5b183ca3), this.reducedMotion);
    }

    grow(flower) {
        const patches = this.plan[this.answered++];
        const progress = this.answered / this.plan.length;
        const bloom = copyBloom(this.scene.textures, flower.bloom);
        if (!this.reducedMotion) {
            const { x, y } = patches[0].kind === 'bough' ? { x: 86, y: 45 } : patches[0];
            carryPetal(this.scene, flower, this.offsetX + x, Math.min(y, GARDEN_HEIGHT - 30), 960);
        }
        patches.forEach((patch, i) => {
            // Lead with the patch the petal landed on. The rest of the bed
            // follows in a ripple, even if the next answer arrives quickly.
            const lag = patch.bed === 'bank' ? 195 : 360;
            this.plant(patch, bloom, progress, 820 + i * lag);
        });
        if (progress === 1) {
            const { seed, accent, pool } = patches[0];
            const pond = revealPond(this.scene, this.offsetX, this.reducedMotion, gardenRandom(seed), accent, pool, this.breeze);
            this.breeze?.plane(pond, { bed: 'bank' });
        }
    }

    plant(patch, bloom, progress, delay) {
        const { scene, offsetX } = this;
        const { x, y, kind } = patch;
        const art = name => scene.textures.get(name.startsWith('bloom-') ? name : `garden-${name}`).getSourceImage();
        const { paint, perch, stems } = makePatch(patch, art, bloom, !this.reducedMotion);
        const feature = ['hive', 'toadstool', 'pots', 'bough'].includes(kind);
        // The far lip tucks behind the water, the near lip overlaps it.
        const depth = kind === 'visitor' ? -3.95 : -5 + y / GARDEN_HEIGHT;
        const group = scene.add.container(offsetX + x, y).setDepth(feature ? -3.9 : depth);
        const plane = this.breeze?.plane(group, patch);
        if (!stems.length || kind === 'bough' || kind === 'climber') this.breeze?.hinge(group, patch);

        // Separate the tall stems from the shorter companions. Trusses hang
        // in front of their supporting branches and move with that parent.
        const base = { x: 0, y: 0, paint };
        const aboveLeaves = stems[0]?.length < 0 || kind === 'understory';
        const parts = aboveLeaves ? [base, ...stems] : [...stems, base];
        let tallest = 0;
        const layers = parts.map(part => {
            const layer = this.layer(group, part, kind === 'bough');
            if (part !== base) this.breeze.hinge(layer.image, patch, part);
            if (part.length > tallest) {
                plane.stalk = layer.image;
                tallest = part.length;
            }
            return layer;
        });
        const render = t => {
            for (const layer of layers) layer.render(t);
            if (t === 1 && kind !== 'grove') this.wildlife.visit(perch.x, perch.y, progress, patch, plane);
        };
        if (this.reducedMotion) {
            render(1);
        } else {
            const woody = ['tree', 'climber', 'bough', 'arch'].includes(kind);
            const duration = (woody || patch.web ? 3920 : 2420) + 6 * patch.height + 360 * patch.seed / 2 ** 32;
            this.growing.push({ render, elapsed: -delay, duration, nextFrame: 0 });
        }
    }

    update(delta) {
        super.update(delta);
        this.wildlife.update(delta);
        if (this.answered) this.birds.update(delta);
    }

    destroy() {
        this.wildlife.destroy();
        this.birds.destroy();
        super.destroy();
    }
}
