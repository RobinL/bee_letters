import Phaser from 'phaser';
import { BEE_FLIGHT_DURATION, ORBIT_PERIOD, VOICE_DEFAULT_VOLUME } from '../config.js';
import { pictureTray, roundMemory } from '../roundMemory.js';
import { normalView, surface, watchSize } from '../display.js';
import { SIDEBAR, playLayout } from '../playLayout.js';
import { maps } from '../maps.js';
import { spreadOrbit } from '../orbit.js';
import { gardenDeck } from '../garden/places.js';
import { GARDEN_HEIGHT, GARDEN_WIDTH, endingDeck, gardenRandom } from '../garden/planting.js';
import { arrangePetals, BLOOM_STYLES, chooseOpeningBlooms, createBloom, paintBloomPetals, startBloom } from '../flowerBloom.js';
import { copyBloom } from '../garden/plants.js';
import { stopMusic } from '../music.js';
import { attachPictureInput } from './pictureInput.js';
import { detailCache } from '../detail.js';
import { explore, prompts } from '../garden/explore.js';
import { garland } from '../garden/garland.js';
import { attachPostcard } from '../garden/postcard.js';

const ORBIT_PICTURE_DIAGONAL = 40;
const ORBIT_FLOWER_GAP = 6;
const board = document.getElementById('board');
const controls = document.getElementById('play-bar');
const again = document.getElementById('again');
const look = document.getElementById('look');
const picture = document.getElementById('picture');
const count = document.getElementById('count');
const tip = document.getElementById('tip');
const leave = document.getElementById('leave');
const styleByName = name => BLOOM_STYLES.find(style => style.name === name) ?? BLOOM_STYLES[0];
const petalRandom = (seed, turn) => gardenRandom(seed ^ Math.imul(0x9e3779b9, turn + 4));

// Draw each halo once. All five toys share it, including the glow pulse.
// No graphics paths or geometry allocation are needed on animation frames.
function prepareHalos(textures) {
    if (textures.exists('item-glow')) return;
    for (const name of ['item-glow', 'outline']) {
        const texture = textures.createCanvas(name, 192, 192);
        const ctx = texture.context;
        if (name === 'item-glow') {
            const glow = ctx.createRadialGradient(96, 96, 6, 96, 96, 96);
            glow.addColorStop(0, '#fffffff2');
            glow.addColorStop(0.54, '#fffef3ce');
            glow.addColorStop(1, '#fffef300');
            ctx.fillStyle = glow;
            ctx.fillRect(0, 0, 192, 192);
        } else {
            ctx.beginPath();
            ctx.arc(96, 96, 89, 0, Math.PI * 2);
            ctx.lineWidth = 10;
            ctx.strokeStyle = '#fffbe4';
            ctx.stroke();
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#d88c1b';
            ctx.stroke();
        }
        texture.refresh();
    }
}

export default class Game extends Phaser.Scene {
    constructor() {
        super('Game');
    }

    create() {
        this.activeLetters = this.registry.get('activeLetters');
        const saved = this.registry.get('resumeRound');
        this.registry.remove('resumeRound');
        this.activeOrbiters = [];
        this.finishedFor = 0;
        this.items = [];
        this.selected = null;
        this.gameComplete = false;
        this.waitingForEnding = false;
        this.leaving = false;
        controls.hidden = false;
        again.hidden = look.hidden = true;
        this.explorer = null;
        const { map, background, quick, Landscape, maths, voice } = this.registry.get('settings');
        this.maths = maths;
        this.sidebarWidth = maths ? 0 : SIDEBAR;
        this.map = map;
        this.place = maps[map];
        this.voice = voice?.createVoice(this, VOICE_DEFAULT_VOLUME);
        // A half-finished garden keeps its place in the four-ending rotation.
        if (map === 'garden') {
            this.nextEnding ??= endingDeck(Math.random, saved?.ending);
            this.nextGarden ??= gardenDeck(Math.random, saved?.seed);
            this.ending ??= saved?.ending ?? this.nextEnding();
        } else if (map === 'reef') {
            this.nextReef ??= Landscape.seedDeck(Math.random, saved?.seed);
        } else if (map === 'patch') {
            this.nextPatch ??= Landscape.seedDeck(Math.random, saved?.seed);
        }
        const deck = map === 'garden' ? this.nextGarden : map === 'patch' ? this.nextPatch
            : map === 'reef' ? this.nextReef : null;
        this.round = saved ?? {
            letters: this.activeLetters, map, background, quick, previous: quick ? this.previousWords : undefined,
            seed: deck ? deck() : Math.floor(Math.random() * 4294967296),
            ending: map === 'garden' ? this.ending : undefined,
            opening: chooseOpeningBlooms().map(s => s.name), matches: []
        };
        this.tray = maths ? { total: maths.total } : pictureTray(this.round);
        // Reserve the keypad before measuring the visible planting area.
        if (maths) this.questions = maths.attach(this, maths);
        this.boardLayout = maths ? () => ({ width: GARDEN_WIDTH, height: GARDEN_HEIGHT,
            left: SIDEBAR, portrait: false, garlandY: GARDEN_HEIGHT }) : playLayout;
        const box = { width: board.clientWidth, height: board.clientHeight };
        const { width, height } = this.boardLayout(box);
        const size = surface(width, height, box);
        this.displayDensity = size.density;
        this.detail = detailCache(this);
        if (map === 'patch') {
            this.round.frontTarget = Landscape.frontTarget(GARDEN_WIDTH * size.fit, this.round.frontTarget);
        }
        this.garden = new Landscape(this, SIDEBAR, this.tray.total, {
            seed: this.round.seed, ending: this.round.ending, background, paintScale: size.paintScale,
            frontTarget: this.round.frontTarget
        });
        if (maths) {
            this.flowers = [];
        } else {
            prepareHalos(this.textures);
            this.paper = this.add.image(0, 0, 'flower_bg').setOrigin(0).setDepth(-1);
            this.seam = this.add.rectangle(0, 0, 4, 4, 0x92763c, 0.67).setDepth(-0.9).setOrigin(0);
            this.halo = this.add.image(0, 0, 'outline').setVisible(false).setDepth(-0.7);
            this.createFlowers();
            this.createCaption();
        }
        this.garland = garland(this, this.tray.total, this.garden.seed, this.garden.paintScale);
        if (saved) this.restorePlants();
        else roundMemory(null);
        this.resetInput = maths ? () => {} : attachPictureInput(this);
        this.explorer = explore(this, look,
            () => this.resizeBoard({ width: board.clientWidth, height: board.clientHeight }),
            () => this.gameComplete && !this.leaving);
        watchSize(this, board, bounds => this.resizeBoard(bounds));
        if (!maths) for (const picture of this.tray.slots.values()) this.spawnItem(picture);
        this.setupControls();
        attachPostcard(this, picture);
        this.showHint();
        this.events.once('shutdown', () => this.cleanupScene());
        document.getElementById('loading-status').hidden = true;
    }

    resizeBoard(box) {
        this.resetInput();
        const layout = this.boardLayout(box);
        const { width, height, left, portrait, diameter } = layout;
        const size = surface(width, height, box);
        const sharper = this.displayDensity > 1.1;
        normalView(this, size, width, height, left);
        if (!this.maths && sharper !== (this.displayDensity > 1.1)) {
            const resolution = this.displayDensity > 1.1 ? 2 : 1;
            // Phaser's Canvas renderer reads the texture source. setResolution
            // alone only updates the text style used by the WebGL renderer.
            const labels = this.flowers.map(flower => flower.letterText);
            labels.push(this.caption, this.award.first);
            for (const label of labels) {
                label.frame.source.resolution = resolution;
                label.setResolution(resolution);
            }
            this.garden.wildlife?.detail?.(this.explorer.zoomed ? 2 : 1);
        }
        this.explorer.resize();
        this.layout = { ...layout, fit: size.fit };
        this.garden.resize?.(this.layout);
        if (this.maths) return this.showHint();
        this.paper.setTexture(!portrait && this.place.panel ? this.place.panel : 'flower_bg');
        if (portrait) {
            this.paper.setPosition(left, GARDEN_HEIGHT).setDisplaySize(width, height - GARDEN_HEIGHT);
            this.seam.setPosition(left, GARDEN_HEIGHT).setDisplaySize(width, 5);
        } else {
            this.paper.setPosition(0, 0).setDisplaySize(SIDEBAR, height);
            this.seam.setPosition(SIDEBAR, 0).setDisplaySize(3, height);
        }
        this.halo.setDisplaySize(diameter * 1.16, diameter * 1.16);
        this.garland.place(SIDEBAR + GARDEN_WIDTH / 2, layout.garlandY, portrait && this.map !== 'jungle');
        this.flowers.forEach((flower, i) => {
            const { x, y } = layout.flower(i);
            flower.x = x;
            flower.y = y;
            flower.radius = diameter / 2;
            flower.head.setPosition(x, y).setScale(diameter / flower.diameter);
            this.tweens.killTweensOf(flower.letterText);
            flower.letterText.setPosition(x, y).setScale(diameter / flower.diameter).setDepth(100);
        });
        for (const item of this.items) {
            this.tweens.killTweensOf(item.sprite);
            this.placeItem(item);
        }
        for (const orbit of this.activeOrbiters) this.positionOrbitingItem(orbit);
        this.showHint();
    }

    restorePlants() {
        this.garden.instant = true;
        this.round.matches.forEach((match, i) => {
            const style = styleByName(match.style);
            const upcoming = arrangePetals(style, petalRandom(this.round.seed, i));
            const bloom = this.garden.souvenir?.(this.maths ? i % 3 : this.activeLetters.indexOf(match.letter))
                ?? copyBloom(this.textures, { style, upcoming });
            if (this.garden.restoreMatch) this.garden.restoreMatch(bloom, match);
            else this.garden.growBorder(bloom);
            this.garland.append(bloom);
        });
        this.garden.instant = false;
    }

    createFlowers() {
        const { seed, matches, opening } = this.round;
        this.flowers = this.activeLetters.map((letter, i) => {
            const turn = matches.map(match => match.letter).lastIndexOf(letter);
            const style = styleByName(turn < 0 ? opening[i] : matches[turn].style);
            const shell = this.garden.target?.(0, 0, i, letter);
            const bloom = shell ?? createBloom(this, 0, 0, 300, style, petalRandom(seed, turn < 0 ? -i - 1 : turn));
            const letterText = this.add.text(0, 0, letter, {
                resolution: this.displayDensity > 1.1 ? 2 : 1,
                fontSize: (shell ? [0, 88, 72, 59] : [0, 105, 88, 74])[letter.length] + 'px',
                fontFamily: 'Andika, Arial, sans-serif', color: shell ? '#403631' : '#ffffff',
                stroke: '#352316', strokeThickness: shell ? 1 : 9
            }).setOrigin(0.5);
            return { ...bloom, letter, letterText };
        });
    }

    createCaption() {
        this.caption = this.add.text(0, 0, '', {
            resolution: this.displayDensity > 1.1 ? 2 : 1,
            fontSize: '50px', fontFamily: 'Andika, Arial, sans-serif',
            color: '#604622', align: 'center'
        }).setOrigin(0.5).setDepth(4);
        this.award = this.add.container(0, 0).setVisible(false).setDepth(4);
        const title = this.add.text(0, 0, this.garden.message ?? this.place.title, {
            resolution: this.displayDensity > 1.1 ? 2 : 1,
            fontSize: '83px', fontFamily: 'Georgia, serif', color: '#39582f'
        }).setOrigin(0.5);
        this.award.add(title);
        for (const side of [-1, 1]) {
            const art = this.map === 'reef' ? ['painting-star', 'painting-clown'] : ['garden-poppy', 'garden-daisy'];
            const sprig = this.add.image(side * 483, -2, art[side > 0 ? 1 : 0]);
            sprig.setScale(155 / sprig.height).setRotation(0.23 * side);
            this.award.add(sprig);
        }
    }

    showHint() {
        const { layout, garden } = this;
        const action = this.waitingForEnding ? 'Watch your ' + this.place.name.toLowerCase() + ' grow' :
            garden.hint ?? this.place.hint ?? (garden.reducedMotion ? 'Look closer at your garden' : prompts[this.finishedWith]);
        const instruction = this.map === 'reef' ? 'Tap the matching shell' : 'Tap the matching flower';
        const zoom = this.explorer?.zoomed;
        const message = zoom ? 'Drag to explore · Done to return' :
            this.maths && !this.gameComplete ? 'Solve each problem to grow your ' + this.place.name.toLowerCase() :
            this.keyboardPlaying && !this.gameComplete ? '← → pictures · ↑ ↓ sounds · Enter to match' :
            this.gameComplete ? action :
            this.selected ? instruction :
            garden.answered ? '' : 'Match each picture to a sound';
        tip.textContent = message;
        count.textContent = garden.answered + ' / ' + this.tray.total;
        again.hidden = !this.gameComplete;
        look.hidden = false;
        // The magnifier is available between matches. Keep the original
        // tray, platforms and score intact while inspecting the artwork.
        for (const item of this.items) {
            item.sprite.setVisible(!zoom);
            item.glow.setVisible(!zoom);
        }
        for (const platform of garden.platforms ?? []) {
            if (platform.group.active) platform.group.setVisible(!zoom);
        }
        picture.hidden = !this.gameComplete || this.waitingForEnding;
        if (this.maths) return this.questions.display(zoom, action);
        if (!layout) return;
        const centre = SIDEBAR + GARDEN_WIDTH / 2;
        const middle = garden.awardY ?? GARDEN_HEIGHT + (layout.garlandY - GARDEN_HEIGHT) * 0.45;
        const label = this.gameComplete ? action :
            this.selected ? instruction : 'Tap or drag a picture';
        this.award.setVisible(layout.portrait && this.gameComplete).setPosition(centre, middle - 30);
        this.caption.setVisible(layout.portrait).setText(label)
            .setPosition(centre, this.gameComplete ? middle + 95 : GARDEN_HEIGHT + 67);
    }

    setupControls() {
        document.getElementById('leave-title').textContent = 'Leave this ' + this.place.name.toLowerCase() + '?';
        picture.title = this.place.name + ' postcard';
        picture.setAttribute('aria-label', picture.title);
        document.getElementById('back').onclick = () => {
            if (!this.garden.answered || this.gameComplete) return this.returnToMenu();
            this.resetInput();
            this.leaving = true;
            leave.returnValue = 'stay';
            leave.showModal();
        };
        leave.onclose = () => {
            this.leaving = false;
            if (leave.returnValue === 'leave') this.returnToMenu();
        };
        again.onclick = () => {
            if (this.gameComplete) this.scene.restart();
        };
    }

    update(time, delta) {
        this.garden.update(delta, Math.min(125, this.game.loop.rawDelta || delta));
        if (this.waitingForEnding && !this.garden.growing.length) {
            this.waitingForEnding = false;
            this.showHint();
        }
        for (const item of this.items) {
            if (!this.garden.reducedMotion) {
                const pulse = Math.cos((time - item.born) * Math.PI / 1800);
                item.glow.setScale(item.glowScale * (this.map === 'reef' ? 1.0225 - 0.0225 * pulse : 0.76 - 0.24 * pulse));
            }
        }
        if (this.gameComplete) this.finishedFor += delta;
        if (this.activeOrbiters.length) this.updateOrbiters(delta);
    }

    updateOrbiters(delta) {
        for (const flower of this.flowers) {
            const ring = [];
            for (const p of this.activeOrbiters) {
                if (p.flower !== flower) continue;
                p.age += delta;
                if (flower.bloom === p.bloom && p.age - delta < ORBIT_PERIOD) {
                    const travel = Math.PI * 2 * Math.min(1, p.age / ORBIT_PERIOD);
                    p.angle = p.startAngle + travel;
                    paintBloomPetals(this, flower, p.bloom, travel);
                } else {
                    ring.push(p);
                }
            }
            spreadOrbit(ring, delta);
        }
        this.activeOrbiters = this.activeOrbiters.filter(p => {
            // Leave time for the last full sweep, then clear the column
            // before the fireflies invite another tap.
            const past = Math.max(p.age - BEE_FLIGHT_DURATION, this.finishedFor - ORBIT_PERIOD - 200);
            if (past >= 500) {
                p.sprite.destroy();
                return false;
            }
            this.positionOrbitingItem(p, 1 - Math.max(0, past) / 500);
            return true;
        });
    }

    positionOrbitingItem({ sprite, flower, angle, settled, scale }, opacity = 1) {
        const radius = flower.radius + ORBIT_PICTURE_DIAGONAL / 2 + ORBIT_FLOWER_GAP;
        // Settle into a slightly flatter ellipse to leave a gap between
        // pictures sharing the space between two neighbouring flowers.
        sprite.setPosition(
            flower.x + Math.cos(angle) * (radius + settled * 15),
            flower.y + Math.sin(angle) * (radius - settled * 20)
        );
        sprite.setScale(scale * (1 - 0.16 * settled) * opacity).setAlpha(opacity);
    }

    startItemOrbit(sprite, flower, item) {
        if (this.map === 'reef') {
            const index = this.flowers.indexOf(flower);
            this.garland.append(this.garden.souvenir(index));
            this.garden.grow(flower, item);
            sprite.destroy();
            return this.round.opening[index];
        }
        const startAngle = Math.atan2(sprite.y - flower.y, sprite.x - flower.x);
        const bloom = startBloom(flower, startAngle, this.flowers, petalRandom(this.round.seed, this.garden.answered));
        this.garland.append(this.garden.grow(flower, item));
        if (this.garden.reducedMotion) {
            paintBloomPetals(this, flower, bloom, Math.PI * 2, false);
            sprite.destroy();
        } else {
            const scale = ORBIT_PICTURE_DIAGONAL / Math.hypot(sprite.width, sprite.height);
            const orbit = { sprite, flower, bloom, startAngle, angle: startAngle, age: 0, settled: 0, scale };
            sprite.setDepth(150);
            this.positionOrbitingItem(orbit);
            this.activeOrbiters.push(orbit);
        }
        return flower.bloom.style.name;
    }

    onCorrectMatch(sprite, flower, item) {
        const index = this.items.indexOf(item);
        if (index < 0) return;
        this.items.splice(index, 1);
        item.glow.destroy();
        item.ring.destroy();
        sprite.setAngle(0);
        this.flash(flower, 0xa3dd51);
        this.playLetterPulse(flower.letterText);
        const style = this.startItemOrbit(sprite, flower, item);
        this.round.matches.push({ slot: item.slot, key: item.key, letter: flower.letter, style });
        const next = this.tray.deal(item.slot);
        if (next) this.spawnItem(next);
        roundMemory(this.items.length ? this.round : null);
        if (!this.items.length) this.completeRound();
        this.showHint();
    }

    solveProblem() {
        // Send the same petal or pearl from the equation to the next
        // planting site. No phonics sprites or sound packs are needed.
        const { matches, seed } = this.round;
        const i = matches.length;
        const random = petalRandom(seed, i);
        const style = BLOOM_STYLES[Math.floor(random() * BLOOM_STYLES.length)];
        const reward = { x: SIDEBAR + GARDEN_WIDTH / 2, y: GARDEN_HEIGHT / 2, radius: 0,
            bloom: { style, upcoming: arrangePetals(style, petalRandom(seed, i)) } };
        const match = { slot: i % 5, style: style.name };
        const bloom = this.garden.grow(reward, match);
        this.garland.append(this.garden.souvenir?.(i % 3) ?? bloom);
        matches.push(match);
        if (matches.length === this.tray.total) this.completeRound();
        roundMemory(this.gameComplete ? null : this.round);
        this.showHint();
    }

    completeRound() {
        this.gameComplete = true;
        this.waitingForEnding = !!this.garden.growing.length;
        this.finishedWith = this.round.ending;
        if (this.map === 'garden') this.ending = null;
        if (this.round.quick) this.previousWords = this.round.matches.map(m => m.key.slice(m.key.indexOf('_') + 1));
        this.showCompletionMessage();
    }

    onWrongMatch(sprite, flower, item) {
        this.flash(flower, 0xfb896c);
        this.playLetterPulse(flower.letterText, 0.7);
        if (this.garden.landItem?.(item)) return;
        if (this.garden.reducedMotion) return this.placeItem(item);
        item.glow.setPosition(item.originalX, item.originalY);
        this.tweens.add({
            targets: sprite, x: item.originalX, y: item.originalY, duration: 300, ease: 'Back.easeOut',
            onComplete: () => this.placeItem(item)
        });
    }

    flash(flower, color) {
        flower.sprite.setTint(color);
        this.time.delayedCall(300, () => flower.sprite.clearTint());
    }

    playLetterPulse(text, factor = 1.32) {
        if (this.garden.reducedMotion) return;
        this.tweens.killTweensOf(text);
        const normal = this.layout.diameter / 300;
        text.setScale(normal);
        this.tweens.add({
            targets: text, scale: normal * factor, duration: 235, ease: 'Sine.easeInOut', yoyo: true
        });
    }

    playItemVoice({ name, letter, targets }) {
        this.voice.speak(letter, name, targets.length > 1);
    }

    spawnItem(nextItem) {
        const item = {
            ...nextItem, born: this.time.now,
            sprite: this.add.image(0, 0, nextItem.key),
            glow: this.add.image(0, 0, this.map === 'reef' ? 'reef-bubble' : 'item-glow').setDepth(1),
            ring: this.add.image(0, 0, 'outline').setDepth(2).setVisible(false)
        };
        this.items.push(item);
        this.placeItem(item);
    }

    placeItem(item) {
        const { itemSize, portrait } = this.layout;
        const { x, y } = portrait ? this.layout.picture(item.slot) : this.garden.picture?.(item.slot) ?? item.lawn;
        item.originalX = x;
        item.originalY = y;
        const { sprite, glow, ring } = item;
        sprite.setPosition(x, y).setScale(itemSize / Math.max(sprite.width, sprite.height))
            .setAngle(item.angle).setDepth(3);
        item.glowScale = itemSize * (this.map === 'reef' ? 152 / 130 : 1.96) / glow.width;
        glow.setPosition(x, y).setScale(item.glowScale);
        ring.setPosition(x, y).setDisplaySize(itemSize * 1.3, itemSize * 1.3);
        this.garden.placeItem?.(item);
    }

    showCompletionMessage() {
        if (this.layout.portrait) return;
        const message = this.add.text(SIDEBAR + 0.39 * GARDEN_WIDTH, 37, this.garden.message ?? this.place.title, {
            resolution: this.displayDensity > 1.1 ? 2 : 1,
            fontSize: '34px', fontFamily: 'Andika, Arial, sans-serif',
            color: '#47512c', stroke: '#fff8df', strokeThickness: 7
        }).setOrigin(0.5).setDepth(500);
        this.tweens.add({ targets: message, delay: 2900, duration: 900, alpha: 0 });
    }

    returnToMenu() {
        roundMemory(null);
        this.leaving = true;
        stopMusic();
        this.events.once('shutdown', () => this.game.events.emit('picker'));
        this.scene.stop();
    }

    cleanupScene() {
        controls.hidden = true;
        document.getElementById('back').onclick = again.onclick = leave.onclose = null;
        if (this.maths) this.questions.destroy();
        else this.voice.stop();
        this.voice = null;
        this.garden.destroy();
        this.activeOrbiters = [];
        this.items = [];
    }
}
