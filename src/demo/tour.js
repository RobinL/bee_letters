import Phaser from 'phaser';
import { arrangePetals, BLOOM_STYLES } from '../flowerBloom.js';
import { loadGardenArt } from '../garden/assets.js';
import Garden from '../garden/Garden.js';
import { copyBloom } from '../garden/plants.js';
import { ENDINGS, GARDEN_HEIGHT, GARDEN_WIDTH, gardenRandom } from '../garden/planting.js';
import { ENDING_TIME } from '../garden/endings.js';
import { illustrate } from './thumbnails.js';

const chapters = ['borders', ...ENDINGS];
const buttons = Array.from(document.querySelectorAll('[data-chapter]'));
const stage = document.getElementById('stage');
const toggle = document.getElementById('toggle');
const isolate = document.getElementById('isolate');
const status = document.getElementById('status');
const loading = document.getElementById('loading');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const url = new URL(location.href);
const option = url.searchParams.get('ending');
const seed = url.searchParams.get('seed');
const newSeed = () => Math.floor(Math.random() * 4294967296);
const total = 30, interval = 175, borderSpeed = 4, finaleSpeed = 1.35;

function indicatePause(paused) {
    toggle.title = paused ? 'Resume' : 'Pause';
    toggle.setAttribute('aria-label', toggle.title);
}

// A fresh scene resets every tween, texture and contact (including a
// frog mid-leap). Replay the identical border seed instantly when comparing
// individual endings, or let all thirty planting steps play in sequence.
class Tour extends Phaser.Scene {
    constructor() {
        super('Tour');
        this.seed = /^\d{1,10}$/.test(seed) ? Number(seed) >>> 0 : newSeed();
        this.selection = chapters.includes(option) ? option : reduced.matches ? ENDINGS[0] : null;
        this.auto = !this.selection;
    }

    preload() {
        if (this.textures.exists('garden-cottage')) return;
        this.load.on('progress', fraction => {
            loading.textContent = 'Planting seeds… ' + Math.round(fraction * 100) + '%';
        });
        loadGardenArt(this.load);
    }

    create() {
        if (!loading.hidden) {
            loading.hidden = true;
            document.querySelectorAll('button').forEach(button => button.disabled = false);
            const queue = [...buttons];
            const next = () => {
                illustrate(queue.shift(), this.textures);
                if (queue.length) requestAnimationFrame(next);
            };
            requestAnimationFrame(next);
            for (const button of buttons) {
                button.onclick = () => this.select(button.dataset.chapter);
            }
            document.getElementById('all').onclick = () => this.select(null);
            isolate.onchange = () => this.garden.setBordersVisible(!isolate.checked);
            document.getElementById('shuffle').onclick = () => {
                this.seed = newSeed();
                this.select(null);
            };
            toggle.onclick = () => {
                this.paused = !this.paused;
                this.time.paused = this.paused;
                if (this.paused) this.tweens.pauseAll();
                else this.tweens.resumeAll();
                indicatePause(this.paused);
            };
        }
        this.paused = this.time.paused = false;
        this.tweens.resumeAll();
        indicatePause(false);
        const { seed, selection } = this;
        const ending = ENDINGS.includes(selection) ? selection : ENDINGS[0];
        this.garden = new Garden(this, 0, total, { seed, ending });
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
        if (this.textures.exists('last-garden')) {
            const old = this.add.image(0, 0, 'last-garden').setOrigin(0).setDepth(1);
            old.once('destroy', () => this.textures.remove('last-garden'));
            this.tweens.add({ targets: old, alpha: 0, duration: 590, ease: 'Sine.easeInOut',
                onComplete: () => old.destroy() });
        }
    }

    select(name) {
        if (!name || name === 'borders') isolate.checked = false;
        this.selection = name;
        this.auto = !name;
        url.searchParams.set('seed', this.seed);
        if (name) url.searchParams.set('ending', name);
        else url.searchParams.delete('ending');
        history.replaceState(null, '', url);
        this.scene.restart();
    }

    begin(chapter) {
        this.chapter = stage.dataset.chapter = chapter;
        this.elapsed = 0;
        this.settled = null;
        this.active = buttons.find(b => b.dataset.chapter === chapter);
        for (const button of buttons) button.setAttribute('aria-pressed', button === this.active);
        this.active.style.setProperty('--progress', 0);
        status.textContent = this.active.textContent;
        stage.dataset.state = 'growing';
        isolate.disabled = chapter === 'borders';
        toggle.disabled = !this.auto && this.garden.reducedMotion;
        if (chapter !== 'borders') {
            this.garden.finish(this.blooms.at(-1));
            this.garden.setBordersVisible(!isolate.checked);
        }
    }

    update(_, delta) {
        if (this.paused) return;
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
        }
        if (!this.auto || elapsed - this.settled < (borders ? 1200 : 4200)) return;
        const next = chapters[chapters.indexOf(chapter) + 1];
        if (!next) {
            this.auto = false;
            toggle.disabled = garden.reducedMotion;
        } else if (borders) this.begin(next);
        else {
            // Dissolve only the old centre. The surrounding plants are
            // drawn at the same coordinates in the next chapter.
            if (!garden.reducedMotion) {
                const previous = this.textures.createCanvas('last-garden', GARDEN_WIDTH, GARDEN_HEIGHT);
                previous.context.drawImage(this.game.canvas, 0, 0);
                previous.refresh();
            }
            this.selection = next;
            this.scene.restart();
        }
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
