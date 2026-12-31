import Phaser from 'phaser';
import { AVAILABLE_SOUNDS, STANDALONE_VOICES } from '../config.js';
import { maps, loadMap, selectedMap } from '../maps.js';
import { showLoading } from './loading.js';
import { cardWidth, cardHeight, cardY, drawPicker } from './pickerArt.js';
import { createVoice, recording, voiceClip } from '../voice.js';
import bee from '../assets/images/bees/bee_2.png';

export default class Menu extends Phaser.Scene {
    constructor() {
        super('Menu');
        this.selectedLetters = [];
        this.letterButtons = new Map();
    }

    preload() {
        // A link into a habitat doesn't need to download the other three
        // landscape paintings. The first visit to the picker will load them.
        const play = new URLSearchParams(location.search).get('play');
        this.quickStart = !this.registry.has('map') && maps.find(map => map.id === play);
        if (this.quickStart) return;
        showLoading(this, 'Bee Letters');
        if (!this.textures.exists('bee_2')) this.load.image('bee_2', bee);
        maps.forEach(map => loadMap(this, map, true));
    }

    create() {
        const { width, height } = this.scale;
        // A play link opens a short first round. Leaving it returns to the
        // usual sound picker and never launches the link a second time.
        if (this.quickStart) {
            this.registry.set('map', this.quickStart.id);
            this.registry.set('quick', true);
            this.registry.set('activeLetters', ['s', 'a', 't']);
            this.scene.start('Preloader');
            return;
        }
        if (this.artworkMissing) return;

        if (!AVAILABLE_SOUNDS.length) {
            this.cameras.main.setBackgroundColor('#f6f1ea');
            this.add.text(width / 2, height / 2, 'No sounds available', {
                fontSize: '28px',
                fontFamily: 'Andika, Arial, sans-serif',
                color: '#5f4b32'
            }).setOrigin(0.5);
            return;
        }

        // Returning from a round should take only a new place and Start.
        // Keep the choices in this tab, including those from a play link.
        this.selectedLetters = [...(this.registry.get('activeLetters') ?? [])];
        this.letterButtons.clear();

        this.cameras.main.setBackgroundColor('#f6f1ea');
        const soundsX = width * 0.35;
        const mapsX = width * 0.78;
        drawPicker(this, maps, mapsX);
        const bee = this.add.image(248, 74, 'bee_2').setDisplaySize(92, 92);
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
            this.tweens.add({
                targets: bee, y: 64, angle: 6, duration: 1360,
                ease: 'Sine.easeInOut', yoyo: true, repeat: -1
            });
        }
        this.drawHeader(444, 'Bee Letters', 55);
        this.drawHeader(815, 'Pick three sounds');
        this.pips = [0, 1, 2].map(i =>
            this.add.circle(1019 + i * 38, 80, 13, 0xfffcf0).setStrokeStyle(2, 0x839b78));
        this.clearButton = this.add.container(1057, 80, [
            this.add.graphics().fillStyle(0xfffdf2).fillRoundedRect(-62, -29, 124, 58, 29)
                .lineStyle(2, 0x729773).strokeRoundedRect(-62, -29, 124, 58, 29),
            this.add.text(0, -2, 'Clear', {
                fontFamily: 'Andika, sans-serif', fontSize: '29px', color: '#214f39'
            }).setOrigin(0.5)
        ]).setSize(136, 84).setInteractive({ useHandCursor: true });
        this.clearButton.on('pointerdown', () => {
            this.preview = null;
            this.voice.stop();
            this.warningText.setAlpha(0);
            this.selectedLetters = [];
            this.updateLetterStyles();
            this.updateStartButtonState();
        });
        this.voice = createVoice(this);
        this.preview = null;
        const ready = key => {
            if (this.preview && key === voiceClip(this, this.preview)?.key) this.voice.speak(this.preview);
        };
        this.load.on('filecomplete', ready);
        this.events.once('shutdown', () => {
            this.load.off('filecomplete', ready);
            this.preview = null;
            this.voice.stop();
        });
        this.drawHeader(mapsX, 'Pick a place');
        this.createLetterGrid(soundsX);
        this.createMapPicker(mapsX);
        this.createLengthPicker(mapsX);
        this.createStartButton(mapsX);
        this.createWarningText(soundsX, height);
        this.updateLetterStyles();
        this.updateStartButtonState();
    }

    drawHeader(x, text, size = 38) {
        const title = this.add.text(x, 76, text, {
            fontSize: size + 'px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: '#234d3a'
        });
        title.setOrigin(0.5);
    }

    createLetterGrid(center) {
        const columns = 9;
        const spacingX = 112;
        const spacingY = 110;
        const startY = 192;
        const buttonSize = 102;

        AVAILABLE_SOUNDS.forEach((letter, index) => {
            const col = index % columns;
            const row = Math.floor(index / columns);
            const rowSize = Math.min(columns, AVAILABLE_SOUNDS.length - row * columns);
            const x = center + (col - (rowSize - 1) / 2) * spacingX;
            const y = startY + row * spacingY;

            const container = this.add.container(x, y);
            const circle = this.add.image(0, 0, 'picker-blank');
            const label = this.add.text(0, 0, letter, {
                fontSize: letter.length > 1 ? '39px' : '48px',
                fontFamily: 'Andika, Arial, sans-serif',
                color: '#234d3a'
            });
            label.setOrigin(0.5);

            const hitZone = this.add.zone(0, 0, buttonSize, buttonSize);
            hitZone.setOrigin(0.5);
            hitZone.setInteractive({ useHandCursor: true });
            hitZone.on('pointerdown', () => this.toggleLetter(letter));

            container.add([circle, label, hitZone]);
            container.setSize(buttonSize, buttonSize);

            this.letterButtons.set(letter, { container, circle });
        });
    }

    // Don't make the opening page wait for 41 separate voice downloads.
    hear(letter) {
        this.preview = letter;
        this.voice.stop();
        if (!STANDALONE_VOICES.includes(letter)) return;
        const clip = voiceClip(this, letter);
        if (!clip) return;
        if (this.cache.audio.exists(clip.key)) {
            this.voice.speak(letter);
            return;
        }
        this.load.audio(clip.key, recording(clip.url));
        if (!this.load.isLoading()) this.load.start();
    }

    toggleLetter(letter) {
        const isSelected = this.selectedLetters.includes(letter);
        this.warningText.setAlpha(0);
        if (isSelected) {
            this.preview = null;
            this.voice.stop();
            this.selectedLetters = this.selectedLetters.filter(l => l !== letter);
        } else if (this.selectedLetters.length < 3) {
            this.selectedLetters.push(letter);
            this.hear(letter);
        } else {
            this.showSelectionWarning();
        }

        this.updateLetterStyles();
        this.updateStartButtonState();
    }

    updateLetterStyles() {
        const canAddMore = this.selectedLetters.length < 3;

        this.letterButtons.forEach((button, letter) => {
            const isSelected = this.selectedLetters.includes(letter);
            button.circle.setTexture(isSelected ? 'picker-flower' : 'picker-blank');
            button.container.setAlpha(isSelected || canAddMore ? 1 : 0.63);
        });
        this.clearButton.setVisible(!canAddMore);
        this.pips.forEach((pip, i) => {
            pip.setVisible(canAddMore);
            const filled = i < this.selectedLetters.length;
            pip.setFillStyle(filled ? 0xffc455 : 0xfffcf0);
            pip.setStrokeStyle(2, filled ? 0xac6b1b : 0x839b78);
        });
    }

    createMapPicker(x) {
        const width = cardWidth;
        const height = cardHeight;
        const cards = maps.map(({ id, title }, index) => {
            const y = cardY(index);
            const frame = this.add.graphics();
            const label = this.add.text(x - 152, y - 2, title, {
                fontSize: '30px', fontFamily: 'Andika, Arial, sans-serif', color: '#214f39'
            }).setOrigin(0, 0.5);
            const badge = this.add.graphics().fillStyle(0xfffbea, 0.96);
            badge.fillRoundedRect(x - 210, y - 27, label.width + 78, 54, 27);
            this.children.bringToTop(label);
            this.add.circle(x - 182, y, 17, 0xffffff).setStrokeStyle(2.5, 0x85a07e);
            const tick = this.add.graphics().setPosition(x - 182, y);
            tick.fillStyle(0x206746).fillCircle(0, 0, 19);
            tick.lineStyle(4, 0xffffff).beginPath().moveTo(-10, -1).lineTo(-3, 7).lineTo(11, -8).strokePath();

            this.add.zone(x, y, width, height).setInteractive({ useHandCursor: true })
                .on('pointerdown', () => select(id));
            return selected => {
                const active = selected === id;
                tick.setVisible(active);
                frame.clear().lineStyle(active ? 7 : 2, active ? 0x206746 : 0xbfb9a1);
                frame.strokeRoundedRect(x - width / 2 - 4, y - height / 2 - 4, width + 8, height + 8, 22);
            };
        });

        const select = id => {
            this.registry.set('map', id);
            cards.forEach(update => update(id));
        };
        select(selectedMap(this).id);
    }

    createLengthPicker(x) {
        const y = 604;
        const half = cardWidth / 2;
        this.add.graphics().fillStyle(0xfffbea).fillRoundedRect(x - half, y - 30, cardWidth, 60, 30)
            .lineStyle(2.5, 0x759675).strokeRoundedRect(x - half, y - 30, cardWidth, 60, 30);
        const selected = this.add.graphics().fillStyle(0x3a7552).fillRoundedRect(-half / 2, -30, half, 60, 30);
        const options = ['9 pictures', 'All pictures'].map((text, i) => {
            const left = x + (i - 0.5) * half;
            const label = this.add.text(left, y - 2, text, {
                fontSize: '27px', fontFamily: 'Andika, Arial, sans-serif'
            }).setOrigin(0.5);
            this.add.zone(left, y, half, 64).setInteractive({ useHandCursor: true })
                .on('pointerdown', () => select(i));
            return label;
        });
        const select = index => {
            this.registry.set('quick', index === 0);
            selected.setPosition(options[index].x, y);
            options.forEach((option, i) => option.setColor(i === index ? '#ffffff' : '#214f39'));
        };
        select(this.registry.get('quick') ? 0 : 1);
    }

    createStartButton(x) {
        const buttonWidth = 448;
        const buttonHeight = 82;
        this.startButton = this.add.container(x, 699);
        const background = this.add.graphics();
        const label = this.add.text(-20, -3, 'Start game', {
            fontSize: '38px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: '#ffffff'
        });
        label.setOrigin(0.5);

        const hitZone = this.add.zone(0, 0, buttonWidth, buttonHeight);
        hitZone.setOrigin(0.5);
        hitZone.setInteractive({ useHandCursor: true });
        hitZone.on('pointerdown', () => this.handleStart());

        this.startButton.add([background, label, hitZone]);
        this.startButton.setSize(buttonWidth, buttonHeight);
        this.startButtonBg = background;
    }

    updateStartButtonState() {
        const ready = this.selectedLetters.length === 3;
        const { width, height } = this.startButton;
        this.startButtonBg.clear()
            .fillStyle(ready ? 0x17432f : 0x66715c)
            .fillRoundedRect(-width / 2, -height / 2 + 6, width, height, 35)
            .fillStyle(ready ? 0x237052 : 0x849478)
            .fillRoundedRect(-width / 2, -height / 2, width, height, 35)
            .fillStyle(ready ? 0xffd264 : 0xffffff)
            .fillTriangle(110, -18, 110, 14, 135, -2);
    }

    createWarningText(x, height) {
        this.warningText = this.add.text(x, height * 0.93, '', {
            fontSize: '26px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: '#b14d24'
        });
        this.warningText.setOrigin(0.5);
        this.warningText.setAlpha(0);
    }

    showSelectionWarning() {
        if (!this.warningText) return;
        this.tweens.killTweensOf(this.warningText);
        this.warningText.setText(this.selectedLetters.length === 3
            ? 'Tap a flower to change a sound.'
            : 'Pick three sounds to start.');
        this.warningText.setAlpha(1);
        this.tweens.add({
            targets: this.warningText,
            alpha: 0,
            duration: 1500,
            ease: 'Sine.easeOut',
            delay: 800
        });
    }

    handleStart() {
        if (this.selectedLetters.length !== 3) {
            this.showSelectionWarning();
            return;
        }
        this.registry.set('activeLetters', [...this.selectedLetters]);
        this.scene.start('Preloader');
    }
}
