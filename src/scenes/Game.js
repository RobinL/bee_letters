import Phaser from 'phaser';
import { BEE_FLIGHT_DURATION, ORBIT_PERIOD, VOICE_DEFAULT_VOLUME } from '../config.js';
import { pictureTray, roundMemory } from '../roundMemory.js';
import { fitCamera, surface, watchSize } from '../display.js';
import { SIDEBAR, playLayout } from '../playLayout.js';
import Garden from '../garden/Garden.js';
import { gardenDeck } from '../garden/places.js';
import { GARDEN_HEIGHT, GARDEN_WIDTH, endingDeck, gardenRandom } from '../garden/planting.js';
import { arrangePetals, BLOOM_STYLES, chooseOpeningBlooms, createBloom, paintBloomPetals, startBloom } from '../flowerBloom.js';
import { copyBloom } from '../garden/plants.js';
import { stopMusic } from '../music.js';
import { attachPictureInput } from './pictureInput.js';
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
        this.items = [];
        this.selected = null;
        this.gameComplete = false;
        this.waitingForEnding = false;
        this.leaving = false;
        controls.hidden = false;
        again.hidden = look.hidden = true;
        this.explorer = null;
        this.sidebarWidth = SIDEBAR;
        // An abandoned round keeps its place in the rotation.
        this.nextEnding ??= endingDeck(Math.random, saved?.ending);
        this.nextGarden ??= gardenDeck(Math.random, saved?.seed);
        this.ending ??= saved?.ending ?? this.nextEnding();
        this.round = saved ?? {
            letters: this.activeLetters, seed: this.nextGarden(),
            ending: this.ending, opening: chooseOpeningBlooms().map(s => s.name), matches: []
        };
        this.tray = pictureTray(this.round);
        const box = { width: board.clientWidth, height: board.clientHeight };
        const { width, height } = playLayout(box);
        this.garden = new Garden(this, SIDEBAR, this.tray.total, {
            seed: this.round.seed, ending: this.ending, paintScale: surface(width, height, box).paintScale
        });
        prepareHalos(this.textures);
        this.paper = this.add.image(0, 0, 'flower_bg').setOrigin(0).setDepth(-1);
        this.seam = this.add.rectangle(0, 0, 4, 4, 0x92763c, 0.67).setDepth(-0.9).setOrigin(0);
        this.halo = this.add.image(0, 0, 'outline').setVisible(false).setDepth(-0.7);
        this.createFlowers();
        this.createCaption();
        this.garland = garland(this, this.tray.total, this.garden.seed, this.garden.paintScale);
        if (saved) this.restorePlants();
        else roundMemory(null);
        this.resetInput = attachPictureInput(this);
        this.explorer = explore(this, look,
            () => this.resizeBoard({ width: board.clientWidth, height: board.clientHeight }),
            () => this.gameComplete && !this.leaving);
        watchSize(this, board, bounds => this.resizeBoard(bounds));
        for (const picture of this.tray.slots.values()) this.spawnItem(picture);
        this.setupControls();
        attachPostcard(this, picture);
        this.showHint();
        this.events.once('shutdown', () => this.cleanupScene());
    }

    resizeBoard(box) {
        this.resetInput();
        const layout = playLayout(box);
        const { width, height, left, portrait, diameter } = layout;
        const size = surface(width, height, box);
        fitCamera(this, size, width, height, left);
        this.explorer.resize();
        this.layout = { ...layout, fit: size.fit };
        if (portrait) {
            this.paper.setPosition(left, GARDEN_HEIGHT).setDisplaySize(width, height - GARDEN_HEIGHT);
            this.seam.setPosition(left, GARDEN_HEIGHT).setDisplaySize(width, 5);
        } else {
            this.paper.setPosition(0, 0).setDisplaySize(SIDEBAR, height);
            this.seam.setPosition(SIDEBAR, 0).setDisplaySize(3, height);
        }
        this.halo.setDisplaySize(diameter * 1.16, diameter * 1.16);
        this.garland.place(SIDEBAR + GARDEN_WIDTH / 2, layout.garlandY, portrait);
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
            const bloom = copyBloom(this.textures, { style, upcoming });
            this.garden.growBorder(bloom);
            this.garland.append(bloom);
        });
        this.garden.instant = false;
    }

    createFlowers() {
        const { seed, matches, opening } = this.round;
        this.flowers = this.activeLetters.map((letter, i) => {
            const turn = matches.map(match => match.letter).lastIndexOf(letter);
            const style = styleByName(turn < 0 ? opening[i] : matches[turn].style);
            const bloom = createBloom(this, 0, 0, 300, style, petalRandom(seed, turn < 0 ? -i - 1 : turn));
            const letterText = this.add.text(0, 0, letter, {
                fontSize: letter.length === 3 ? '74px' : letter.length === 2 ? '88px' : '105px',
                fontFamily: 'Andika, Arial, sans-serif', color: '#ffffff',
                stroke: '#352316', strokeThickness: 9
            }).setOrigin(0.5);
            return { ...bloom, letter, letterText };
        });
    }

    createCaption() {
        this.caption = this.add.text(0, 0, '', {
            fontSize: '50px', fontFamily: 'Andika, Arial, sans-serif',
            color: '#604622', align: 'center'
        }).setOrigin(0.5).setDepth(4);
        this.award = this.add.container(0, 0).setVisible(false).setDepth(4);
        const title = this.add.text(0, 0, 'You grew a garden!', {
            fontSize: '83px', fontFamily: 'Georgia, serif', color: '#39582f'
        }).setOrigin(0.5);
        this.award.add(title);
        for (const side of [-1, 1]) {
            const sprig = this.add.image(side * 483, -2, side > 0 ? 'garden-daisy' : 'garden-poppy');
            sprig.setScale(155 / sprig.height).setRotation(0.23 * side);
            this.award.add(sprig);
        }
    }

    showHint() {
        const { layout, garden } = this;
        const action = this.waitingForEnding ? 'Watch your garden grow' :
            garden.reducedMotion ? 'Look closer at your garden' : prompts[this.finishedWith];
        const message = this.gameComplete ? action :
            this.selected ? 'Tap the matching flower' :
            garden.answered ? '' : 'Match each picture to a sound';
        tip.textContent = message;
        count.textContent = garden.answered + ' / ' + garden.plan.length;
        again.hidden = look.hidden = !this.gameComplete;
        picture.hidden = !this.gameComplete || this.waitingForEnding;
        if (!layout) return;
        const centre = SIDEBAR + GARDEN_WIDTH / 2;
        const middle = GARDEN_HEIGHT + (layout.garlandY - GARDEN_HEIGHT) * 0.45;
        const label = this.gameComplete ? action :
            this.selected ? 'Tap the matching flower' : 'Tap or drag a picture';
        this.award.setVisible(layout.portrait && this.gameComplete).setPosition(centre, middle - 30);
        this.caption.setVisible(layout.portrait).setText(label)
            .setPosition(centre, this.gameComplete ? middle + 95 : GARDEN_HEIGHT + 67);
    }

    setupControls() {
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
                item.glow.setScale(item.glowScale * (0.76 - 0.24 * pulse));
            }
        }
        for (const orbit of this.activeOrbiters) {
            orbit.travelledAngle += Math.PI * 2 * delta / ORBIT_PERIOD;
            this.positionOrbitingItem(orbit);
            paintBloomPetals(this, orbit.flower, orbit.bloom, orbit.travelledAngle);
        }
    }

    positionOrbitingItem({ sprite, flower, startAngle, travelledAngle }) {
        const angle = startAngle + travelledAngle;
        const radius = flower.radius + ORBIT_PICTURE_DIAGONAL / 2 + ORBIT_FLOWER_GAP;
        sprite.setPosition(flower.x + Math.cos(angle) * radius, flower.y + Math.sin(angle) * radius);
    }

    startItemOrbit(sprite, flower) {
        const startAngle = Math.atan2(sprite.y - flower.y, sprite.x - flower.x);
        const bloom = startBloom(flower, startAngle, this.flowers, petalRandom(this.round.seed, this.garden.answered));
        this.garland.append(this.garden.grow(flower));
        if (this.garden.reducedMotion) {
            paintBloomPetals(this, flower, bloom, Math.PI * 2, false);
            sprite.destroy();
            return;
        }
        const orbit = { sprite, flower, bloom, startAngle, travelledAngle: 0 };
        sprite.setDepth(150).setScale(ORBIT_PICTURE_DIAGONAL / Math.hypot(sprite.width, sprite.height));
        this.positionOrbitingItem(orbit);
        this.activeOrbiters.push(orbit);
        this.time.delayedCall(BEE_FLIGHT_DURATION, () => {
            this.tweens.add({
                targets: sprite, alpha: 0, scale: 0, duration: 500, ease: 'Power2',
                onComplete: () => {
                    sprite.destroy();
                    this.activeOrbiters.splice(this.activeOrbiters.indexOf(orbit), 1);
                }
            });
        });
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
        this.startItemOrbit(sprite, flower);
        this.round.matches.push({ slot: item.slot, key: item.key, letter: flower.letter, style: flower.bloom.style.name });
        const next = this.tray.deal(item.slot);
        if (next) this.spawnItem(next);
        roundMemory(this.items.length ? this.round : null);
        if (!this.items.length) {
            this.gameComplete = true;
            this.waitingForEnding = !!this.garden.growing.length;
            this.finishedWith = this.ending;
            this.ending = null;
            this.showCompletionMessage();
        }
        this.showHint();
    }

    onWrongMatch(sprite, flower, item) {
        this.flash(flower, 0xfb896c);
        this.playLetterPulse(flower.letterText, 0.7);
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

    speak(key, next) {
        // Tapping a new picture interrupts the old one. Otherwise late word
        // callbacks overlap or play after the child has left this round.
        this.voice?.destroy();
        this.voice = null;
        if (!this.cache.audio.exists(key)) return next?.();
        const voice = this.voice = this.sound.add(key, { volume: VOICE_DEFAULT_VOLUME });
        voice.once('complete', () => {
            if (this.voice !== voice) return;
            this.voice = null;
            voice.destroy();
            next?.();
        });
        voice.play();
    }

    playItemVoice({ key, letter, targets }) {
        const word = () => this.speak('voice_' + key);
        if (targets.length > 1) word();
        else this.speak('voice_letter_' + letter, word);
    }

    spawnItem(nextItem) {
        const item = {
            ...nextItem, born: this.time.now,
            sprite: this.add.image(0, 0, nextItem.key),
            glow: this.add.image(0, 0, 'item-glow').setDepth(1),
            ring: this.add.image(0, 0, 'outline').setDepth(2).setVisible(false)
        };
        this.items.push(item);
        this.placeItem(item);
    }

    placeItem(item) {
        const { itemSize, portrait } = this.layout;
        const { x, y } = portrait ? this.layout.picture(item.slot) : item.lawn;
        item.originalX = x;
        item.originalY = y;
        const { sprite, glow, ring } = item;
        sprite.setPosition(x, y).setScale(itemSize / Math.max(sprite.width, sprite.height))
            .setAngle(item.angle).setDepth(3);
        item.glowScale = itemSize * 1.96 / glow.width;
        glow.setPosition(x, y).setScale(item.glowScale);
        ring.setPosition(x, y).setDisplaySize(itemSize * 1.3, itemSize * 1.3);
    }

    showCompletionMessage() {
        if (this.layout.portrait) return;
        const message = this.add.text(SIDEBAR + 0.39 * GARDEN_WIDTH, 37, 'You grew a garden!', {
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
        this.voice?.destroy();
        this.voice = null;
        this.garden.destroy();
        this.activeOrbiters = [];
        this.items = [];
    }
}
