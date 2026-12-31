import Phaser from 'phaser';
import gardenPreview from '../assets/images/background/garden.webp';
import { loadReefArt, paintings } from '../reef/art.js';
import { paintPreview } from '../reef/preview.js';
import { AVAILABLE_SOUNDS } from '../config.js';

export default class Menu extends Phaser.Scene {
    constructor() {
        super('Menu');
        this.selectedLetters = [];
        this.letterButtons = new Map();
    }

    preload() {
        this.load.image('map-garden', gardenPreview);
        loadReefArt(this, true);
    }

    create() {
        const { width, height } = this.scale;

        if (!AVAILABLE_SOUNDS.length) {
            this.cameras.main.setBackgroundColor('#f6f1ea');
            this.add.text(width / 2, height / 2, 'No sounds available', {
                fontSize: '28px',
                fontFamily: 'Andika, Arial, sans-serif',
                color: '#5f4b32'
            }).setOrigin(0.5);
            return;
        }

        this.selectedLetters = [];
        this.letterButtons.clear();

        this.cameras.main.setBackgroundColor('#f6f1ea');
        const soundsX = width / 2 + 230;
        this.createMapPicker(width / 2 - 555);
        this.drawHeader(soundsX, 'Pick three sounds');
        this.createLetterGrid(soundsX, height);
        this.createStartButton(soundsX, height);
        this.createWarningText(soundsX, height);
        this.updateLetterStyles();
        this.updateStartButtonState();
    }

    createMapPicker(x) {
        this.drawHeader(x, 'Pick a map');
        if (!this.registry.has('map')) this.registry.set('map', 'reef');
        if (!this.textures.exists('map-reef')) {
            const preview = this.textures.createCanvas('map-reef', 712, 348);
            paintPreview(preview.context, preview.width, preview.height, paintings(this));
            preview.refresh();
        }

        const maps = [
            { name: 'reef', title: 'Coral reef', colour: 0x517f82 },
            { name: 'garden', title: 'Garden', colour: 0x507d3d }
        ];
        const frames = this.add.graphics();
        const select = name => {
            this.registry.set('map', name);
            frames.clear();
            maps.forEach(({ name: key, colour }, i) => {
                const selected = name === key;
                const y = 117 + 257 * i;
                frames.fillStyle(0xffffff).fillRoundedRect(x - 188, y, 376, 233, 18);
                frames.lineStyle(selected ? 6 : 2, selected ? colour : 0xcec9bc)
                    .strokeRoundedRect(x - 188, y, 376, 233, 18);
                frames.lineStyle(2, selected ? colour : 0xcec9bc).strokeCircle(x - 152, y + 205, 14);
                if (selected) {
                    frames.fillStyle(colour).fillCircle(x - 152, y + 205, 14);
                    frames.lineStyle(3, 0xffffff).beginPath().moveTo(x - 160, y + 205)
                        .lineTo(x - 154, y + 211).lineTo(x - 144, y + 199).strokePath();
                }
            });
        };
        maps.forEach(({ name, title }, i) => {
            const y = 117 + 257 * i;
            this.add.image(x, y + 96, 'map-' + name).setDisplaySize(356, 174);
            this.add.text(x, y + 205, title, {
                fontSize: '29px', fontFamily: 'Andika, Arial, sans-serif', color: '#3c3a2d'
            }).setOrigin(0.5);
            this.add.zone(x, y + 116, 376, 233).setInteractive({ useHandCursor: true })
                .on('pointerdown', () => select(name));
        });
        select(this.registry.get('map'));
    }

    drawHeader(centerX, label) {
        const title = this.add.text(centerX, 65, label, {
            fontSize: '42px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: '#3c3a2d'
        });
        title.setOrigin(0.5);
    }

    createLetterGrid(centerX, height) {
        const columns = 9;
        const spacingX = 112;
        const spacingY = 100;
        const startY = height * 0.21;
        const buttonSize = 90;

        AVAILABLE_SOUNDS.forEach((letter, index) => {
            const col = index % columns;
            const row = Math.floor(index / columns);
            const rowSize = Math.min(columns, AVAILABLE_SOUNDS.length - row * columns);
            const x = centerX + (col - (rowSize - 1) / 2) * spacingX;
            const y = startY + row * spacingY;

            const container = this.add.container(x, y);
            const circle = this.add.circle(0, 0, buttonSize / 2, 0xffffff, 0.95);
            circle.setStrokeStyle(3, 0x94c973, 1);
            const label = this.add.text(0, 0, letter, {
                fontSize: letter.length > 1 ? '38px' : '44px',
                fontFamily: 'Andika, Arial, sans-serif',
                color: '#3c3a2d'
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

    toggleLetter(letter) {
        const isSelected = this.selectedLetters.includes(letter);
        if (isSelected) {
            this.selectedLetters = this.selectedLetters.filter(l => l !== letter);
        } else if (this.selectedLetters.length < 3) {
            this.selectedLetters.push(letter);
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
            const fillColor = isSelected ? 0xfff3c4 : 0xffffff;
            const strokeColor = isSelected ? 0xf2a65a : 0x94c973;
            button.circle.setFillStyle(fillColor, 0.98);
            button.circle.setStrokeStyle(3, strokeColor, 1);
            button.container.setAlpha(isSelected || canAddMore ? 1 : 0.45);
        });
    }

    createStartButton(centerX, height) {
        const y = height * 0.85;
        const buttonWidth = 260;
        const buttonHeight = 70;

        this.startButton = this.add.container(centerX, y);
        const background = this.add.rectangle(0, 0, buttonWidth, buttonHeight, 0x94c973, 1);
        background.setStrokeStyle(3, 0x6a8b5c, 1);
        const label = this.add.text(0, 0, 'Start game', {
            fontSize: '28px',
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
        this.startButtonBg.setFillStyle(ready ? 0x94c973 : 0xd8d8d8, 1);
        this.startButton.setAlpha(ready ? 1 : 0.6);
    }

    createWarningText(centerX, height) {
        this.warningText = this.add.text(centerX, height * 0.93, '', {
            fontSize: '20px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: '#b14d24'
        });
        this.warningText.setOrigin(0.5);
        this.warningText.setAlpha(0);
    }

    showSelectionWarning() {
        if (!this.warningText) return;
        this.tweens.killTweensOf(this.warningText);
        this.warningText.setText('Pick 3 sounds. Tap one again to unselect.');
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
        if (this.selectedLetters.length !== 3) return;
        this.registry.set('activeLetters', [...this.selectedLetters]);
        this.scene.start('Preloader');
    }
}
