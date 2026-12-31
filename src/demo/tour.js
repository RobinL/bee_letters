import Phaser from 'phaser';
import { arrangePetals, BLOOM_STYLES } from '../flowerBloom.js';
import { loadGardenArt } from '../garden/assets.js';
import Garden from '../garden/Garden.js';
import { copyBloom } from '../garden/plants.js';
import { ENDINGS, GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom } from '../garden/planting.js';
import { ENDING_TIME } from '../garden/endings.js';
import { fitCamera, surface, watchSize } from '../display.js';
import { painting, releasePainting } from '../garden/painting.js';
import { explore, prompts } from '../garden/explore.js';
import { gardenDeck, places, placeFor, seedIn } from '../garden/places.js';
import { nextVariant, variations } from '../garden/variations.js';

const chapters = ['borders', ...ENDINGS];
const buttons = Array.from(document.querySelectorAll('[data-chapter]'));
const stage = document.getElementById('stage');
const toggle = document.getElementById('toggle');
const isolate = document.getElementById('isolate');
const status = document.getElementById('status');
const loading = document.getElementById('loading');
const look = document.getElementById('look');
const hint = document.getElementById('hint');
const landscape = document.getElementById('place');
const nameplate = document.getElementById('location');
for (const place of places) landscape.add(new Option(place.name, place.id));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const url = new URL(location.href);
const option = url.searchParams.get('ending');
const seed = url.searchParams.get('seed');
const newSeed = () => Math.floor(Math.random() * 4294967296);
const total = 30, interval = 175, borderSpeed = 4, finaleSpeed = 1.35;

// The tour is also a direct entry point. A relative URL registers the
// same worker as the game on either of the supported installation paths.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('../sw.js').catch(() => {});
}

function indicatePause(paused) {
    toggle.title = paused ? 'Resume' : 'Pause';
    toggle.setAttribute('aria-label', toggle.title);
}

// Changing gardens starts a fresh scene. While comparing endings we keep
// every planted border in place, including any visiting birds and insects.
class Tour extends Phaser.Scene {
    constructor() {
        super('Tour');
        this.seed = /^\d{1,10}$/.test(seed) ? Number(seed) >>> 0 : newSeed();
        this.nextGarden = gardenDeck(Math.random, this.seed);
        this.selection = chapters.includes(option) ? option : reduced.matches ? ENDINGS[0] : null;
        this.auto = !this.selection;
        this.variants = {};
        const requested = url.searchParams.get('variant');
        if (ENDINGS.includes(option) && Object.hasOwn(variations[option], requested)) {
            this.variants[option] = requested;
        }
    }

    preload() {
        this.failed = false;
        this.load.on('loaderror', () => { this.failed = true; });
        this.load.on('progress', fraction => {
            loading.textContent = 'Planting seeds… ' + Math.round(fraction * 100) + '%';
        });
        loadGardenArt(this.load);
    }

    create() {
        if (this.failed) {
            if (!this.retrying) {
                this.retrying = true;
                loading.textContent = 'Trying to load the missing pictures…';
                this.time.delayedCall(700, () => this.scene.restart());
                return;
            }
            const retry = document.createElement('button');
            retry.textContent = 'Try again';
            retry.onclick = () => {
                this.retrying = false;
                this.scene.restart();
            };
            loading.textContent = 'A few pictures are missing.';
            loading.append(retry);
            return;
        }
        if (!loading.hidden) {
            loading.hidden = true;
            document.querySelectorAll('button').forEach(button => button.disabled = false);
            for (const button of buttons) {
                const name = button.dataset.chapter;
                button.onclick = () => {
                    const cycle = this.chapter === name && this.garden.ending && !this.auto;
                    this.select(name, cycle ? nextVariant(name, this.garden.ending.variant) : undefined);
                };
            }
            document.getElementById('all').onclick = () => this.select(null);
            isolate.onchange = () => {
                this.garden.setBordersVisible(!isolate.checked);
                this.redraw();
            };
            landscape.disabled = false;
            landscape.onchange = () => {
                this.seed = seedIn(places[landscape.selectedIndex]);
                this.nextGarden = gardenDeck(Math.random, this.seed);
                this.select(this.selection);
            };
            document.getElementById('shuffle').onclick = () => {
                this.seed = this.nextGarden();
                this.select(this.selection);
            };
            toggle.onclick = () => {
                this.paused = !this.paused;
                this.time.paused = this.paused;
                if (this.paused) {
                    this.tweens.pauseAll();
                    this.game.loop.sleep();
                } else {
                    this.tweens.resumeAll();
                    this.game.loop.wake();
                }
                indicatePause(this.paused);
                this.showHint();
            };
        }
        this.paused = this.time.paused = false;
        this.tweens.resumeAll();
        indicatePause(false);
        const { seed, selection } = this;
        const place = placeFor(seed);
        nameplate.textContent = place.name;
        landscape.value = stage.dataset.place = place.id;
        stage.setAttribute('aria-label', 'A cottage garden growing in ' + place.name);
        // The address of the very first view is shareable too.
        if (url.searchParams.get('seed') !== String(seed)) {
            url.searchParams.set('seed', seed);
            history.replaceState(null, '', url);
        }
        const ending = ENDINGS.includes(selection) ? selection : ENDINGS[0];
        const restore = () => fitCamera(this, this.size, GARDEN_WIDTH, GARDEN_HEIGHT);
        this.explorer = explore(this, look, restore, () => true, () => {
            this.showHint();
            this.redraw();
        });
        watchSize(this, stage, box => {
            this.size = surface(GARDEN_WIDTH, GARDEN_HEIGHT, box);
            restore();
            this.explorer.resize();
            // Resizing clears a canvas. Repaint the still frame before
            // WebKit composites this orientation.
            if (this.paused) this.game.loop.tick();
        });
        this.garden = new Garden(this, 0, total, { seed, ending, paintScale: this.size.paintScale });
        this.events.once('shutdown', () => this.garden.destroy());
        const random = gardenRandom(seed ^ 0xe5ab1f16);
        const styles = Array.from({ length: 3 }, () => BLOOM_STYLES[Math.floor(random() * BLOOM_STYLES.length)]);
        this.blooms = Array.from({ length: total }, (_, i) => {
            const style = styles[i % 3];
            return copyBloom(this.textures, { style, upcoming: arrangePetals(style, random) });
        });
        this.garden.instant = ENDINGS.includes(selection);
        if (this.garden.instant || reduced.matches) {
            for (const bloom of this.blooms) this.garden.growBorder(bloom);
        }
        this.garden.instant = false;
        this.begin(selection ?? 'borders');
    }

    redraw() {
        if (!this.paused || this.frameRequested) return;
        this.frameRequested = requestAnimationFrame(() => {
            this.frameRequested = null;
            if (this.paused) this.game.loop.tick();
        });
    }

    showHint() {
        const prompt = this.garden.reducedMotion || this.paused || this.settled === null
            ? null : prompts[this.chapter];
        hint.textContent = this.explorer.zoomed ? 'Drag to explore the garden'
            : prompt ?? 'Use the magnifier to look closer';
    }

    changeEnding(name) {
        this.paused = this.time.paused = false;
        this.tweens.resumeAll();
        indicatePause(false);
        if (this.previous) {
            this.tweens.killTweensOf(this.previous);
            this.previous.destroy();
        }
        if (!this.garden.reducedMotion && !this.explorer.zoomed) {
            const canvas = this.game.canvas;
            const previous = painting(this.textures, 'last-garden', canvas.width, canvas.height);
            previous.context.drawImage(canvas, 0, 0);
            const old = this.add.image(0, 0, previous.key).setOrigin(0).setDepth(1)
                .setDisplaySize(GARDEN_WIDTH, GARDEN_HEIGHT);
            this.previous = old;
            old.once('destroy', () => {
                this.previous = null;
                releasePainting(this.textures, previous.key);
            });
            this.tweens.add({ targets: old, alpha: 0, duration: 460, ease: 'Sine.easeInOut',
                onComplete: () => old.destroy() });
        }
        this.garden.clearEnding();
        this.begin(name);
    }

    select(name, variant) {
        this.game.loop.wake();
        if (!name || name === 'borders') isolate.checked = false;
        if (!name || this.garden.seed !== this.seed) this.variants = {};
        if (variant) this.variants[name] = variant;
        this.selection = name;
        this.auto = !name;
        url.searchParams.set('seed', this.seed);
        if (name) url.searchParams.set('ending', name);
        else url.searchParams.delete('ending');
        if (this.variants[name]) url.searchParams.set('variant', this.variants[name]);
        else url.searchParams.delete('variant');
        history.replaceState(null, '', url);
        if (ENDINGS.includes(name) && this.garden.answered === total &&
            (this.chapter !== 'borders' || this.settled !== null) &&
            this.garden.seed === this.seed && this.garden.reducedMotion === reduced.matches) {
            return this.changeEnding(name);
        }
        this.scene.restart();
    }

    begin(chapter) {
        this.chapter = stage.dataset.chapter = chapter;
        this.elapsed = 0;
        this.settled = null;
        this.active = buttons.find(b => b.dataset.chapter === chapter);
        for (const button of buttons) {
            button.setAttribute('aria-pressed', button === this.active);
            delete button.querySelector('span').dataset.variant;
            button.removeAttribute('aria-label');
            button.removeAttribute('title');
        }
        delete stage.dataset.variant;
        this.active.style.setProperty('--progress', 0);
        status.textContent = this.active.textContent;
        stage.dataset.state = 'growing';
        isolate.disabled = chapter === 'borders';
        toggle.disabled = !this.auto && this.garden.reducedMotion;
        if (chapter !== 'borders') {
            this.garden.finish(this.blooms.at(-1), chapter, this.variants[chapter]);
            this.garden.setBordersVisible(!isolate.checked);
            const variant = stage.dataset.variant = this.garden.ending.variant;
            const label = variations[chapter][variant];
            status.textContent += ', ' + label;
            if (!this.auto) this.offerVariation();
        }
        this.showHint();
    }

    offerVariation() {
        this.active.querySelector('span').dataset.variant = variations[this.chapter][this.garden.ending.variant];
        this.active.title = 'Tap again to see another design';
        this.active.setAttribute('aria-label', status.textContent + '. Show another design');
    }

    update(_, delta) {
        if (this.paused || this.failed) return;
        // Keep the tour short on slower devices. The smoothed physics step
        // can discard time while many stems unfurl in the same frame.
        const elapsedFrame = Math.min(150, this.game.loop.rawDelta || delta);
        this.elapsed += elapsedFrame;
        const { garden, elapsed, chapter } = this;
        const borders = chapter === 'borders';
        if (borders) {
            while (garden.answered < total && elapsed >= interval * garden.answered) {
                garden.growBorder(this.blooms[garden.answered]);
            }
        }
        const speed = borders ? borderSpeed : chapter === 'pond' ? 1 : finaleSpeed;
        garden.update(delta, elapsedFrame * speed);
        if (this.settled === null) {
            const expected = borders ? interval * total + 1350 : chapter === 'pond' ? 6200 : ENDING_TIME / speed;
            const done = garden.answered === total && !garden.growing.length;
            this.active.style.setProperty('--progress', done ? 1 : Math.min(0.99, elapsed / expected));
            if (!done) return;
            this.settled = elapsed;
            stage.dataset.state = 'grown';
            this.showHint();
        }
        if (!this.auto || elapsed - this.settled < (borders ? 1200 : 4200)) return;
        const next = chapters[chapters.indexOf(chapter) + 1];
        if (!next) {
            this.auto = false;
            this.offerVariation();
            toggle.disabled = garden.reducedMotion;
        } else if (borders) this.begin(next);
        else this.changeEnding(next);
    }
}

new Phaser.Game({
    type: Phaser.CANVAS,
    parent: stage,
    width: GARDEN_WIDTH,
    height: GARDEN_HEIGHT,
    audio: { noAudio: true },
    backgroundColor: '#f6f1dc',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    scene: [Tour]
});
