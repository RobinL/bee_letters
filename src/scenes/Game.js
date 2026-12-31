import Phaser from 'phaser';
import {
    SIDEBAR_RATIO,
    DROP_DISTANCE,
    BEE_FLIGHT_DURATION,
    ORBIT_PERIOD,
    AVAILABLE_SOUNDS,
    MUSIC_DEFAULT_VOLUME,
    VOICE_DEFAULT_VOLUME
} from '../config.js';
import { getRoundPictures } from '../phonicsRound.js';
import Reef from '../reef/Reef.js';
import { BUBBLE_RADIUS, bubblePosition } from '../reef/layout.js';
import Garden from '../garden/Garden.js';
import { chooseOpeningBlooms, createBloom, paintBloomPetals, startBloom } from '../flowerBloom.js';

const ORBIT_PICTURE_DIAGONAL = 40;
const ORBIT_FLOWER_GAP = 6;

export default class Game extends Phaser.Scene {
    constructor() {
        super('Game');
        this.activeOrbiters = []; // Track orbiting pictures
        this.backHoldTimer = null;
        this.backHoldTriggered = false;
    }

    create() {
        const { width, height } = this.cameras.main;
        const savedLetters = this.registry.get('activeLetters');
        const availableLetters = AVAILABLE_SOUNDS;

        // Reset transient scene state on every run (scene instances are reused).
        this.activeOrbiters = [];
        this.gameComplete = false;

        if (Array.isArray(savedLetters) && savedLetters.length) {
            this.activeLetters = [...savedLetters];
        } else {
            this.activeLetters = Phaser.Utils.Array.Shuffle([...availableLetters]).slice(0, 3);
        }

        if (!this.activeLetters.length) {
            this.activeLetters = availableLetters.slice(0, 3);
        }

        this.sidebarWidth = width * SIDEBAR_RATIO;

        const pictures = getRoundPictures(this.activeLetters);
        this.isReef = this.registry.get('map') === 'reef';
        const Habitat = this.isReef ? Reef : Garden;
        this.habitat = new Habitat(this, this.sidebarWidth, pictures.length);
        this.stillReef = this.isReef && this.habitat.reducedMotion;
        this.controls = this.isReef
            ? { paper: 0xfffaea, edge: 0x81a2a1, fill: 0x5e9495, ink: '#4f4c40', held: 0xc4e3da }
            : { paper: 0xfff7e6, edge: 0xd9b26f, fill: 0x94c973, ink: '#8b4513', held: 0xffe6b8 };
        if (!this.isReef) {
            this.createFlowerBackground(this.sidebarWidth, height);
            this.drawLayoutZones(this.sidebarWidth, width, height);
        }

        // Draw the three drop targets before the pictures.
        this.createFlowerColumn(this.sidebarWidth, height);

        this.spawnItems(this.sidebarWidth, width, height, pictures);

        // Setup drag and drop input
        this.setupDragAndDrop();

        // Start background music
        this.startMusic();

        // Shared layout for the top-right controls
        const controlWidth = 140;
        const controlHeight = 38;
        const controlY = 36;
        const rightMargin = 16;
        const gap = 12;
        const backX = width - rightMargin - controlWidth / 2;
        const volumeX = backX - controlWidth - gap;

        // Create volume slider UI (to the left)
        this.createVolumeSlider(width, height, {
            cardX: volumeX,
            cardY: controlY,
            cardWidth: controlWidth,
            cardHeight: controlHeight
        });

        // Navigation back to the menu (top-right)
        this.createBackButton(width, {
            x: backX,
            y: controlY,
            width: controlWidth,
            height: controlHeight
        });

        // Show quick instructions in the top-right corner
        this.instructionText = this.createInstructionText();

        // Clean up when leaving the scene
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupScene());
    }

    update(time, delta) {
        this.habitat.update(delta);
        // Update all orbiting pictures
        this.activeOrbiters = this.activeOrbiters.filter(orbitData => this.updateOrbitingItem(orbitData, delta));
    }

    updateOrbitingItem(orbitData, delta) {
        if (!orbitData || !orbitData.sprite || !orbitData.sprite.active || !orbitData.sprite.scene) {
            return false;
        }

        orbitData.travelledAngle += (Math.PI * 2 * delta) / ORBIT_PERIOD;
        this.positionOrbitingItem(orbitData);
        if (orbitData.bloom) paintBloomPetals(this, orbitData.flower, orbitData.bloom, orbitData.travelledAngle);
        return true;
    }

    positionOrbitingItem({ sprite, flower, radius, startAngle, travelledAngle }) {
        const angle = startAngle + travelledAngle;
        sprite.setPosition(
            flower.x + Math.cos(angle) * radius,
            flower.y + Math.sin(angle) * radius
        );
    }

    startItemOrbit(sprite, flower) {
        const startAngle = Math.atan2(sprite.y - flower.y, sprite.x - flower.x);
        const orbitData = {
            sprite,
            flower,
            bloom: this.isReef ? null : startBloom(flower, startAngle, this.flowers),
            startAngle,
            travelledAngle: 0,
            radius: flower.radius + ORBIT_PICTURE_DIAGONAL / 2 + ORBIT_FLOWER_GAP
        };

        // Leave room for the whole picture outside the petals, even at the closest edge.
        sprite.setDepth(150);
        sprite.setScale(ORBIT_PICTURE_DIAGONAL / Math.hypot(sprite.width, sprite.height));
        this.positionOrbitingItem(orbitData);

        this.activeOrbiters.push(orbitData);

        // Remove item after duration
        this.time.delayedCall(BEE_FLIGHT_DURATION, () => {
            if (!sprite || !sprite.active || !sprite.scene) {
                const staleIndex = this.activeOrbiters.indexOf(orbitData);
                if (staleIndex > -1) {
                    this.activeOrbiters.splice(staleIndex, 1);
                }
                return;
            }

            // Fade out item
            this.tweens.add({
                targets: sprite,
                alpha: 0,
                scale: 0,
                duration: 500,
                ease: 'Power2',
                onComplete: () => {
                    sprite.destroy();
                    const index = this.activeOrbiters.indexOf(orbitData);
                    if (index > -1) {
                        this.activeOrbiters.splice(index, 1);
                    }
                }
            });
        });
    }

    setupDragAndDrop() {
        // Enable drag events
        this.input.on('dragstart', (pointer, gameObject) => {
            if (gameObject === this.sliderKnob) return;
            // A second drag can begin while the previous wrong answer is returning.
            this.tweens.killTweensOf(gameObject);
            // Bring to top when dragging
            this.children.bringToTop(gameObject);
            gameObject.setTint(0xcccccc);
        });

        this.input.on('drag', (pointer, gameObject, dragX, dragY) => {
            if (gameObject === this.sliderKnob) return;
            gameObject.x = dragX;
            gameObject.y = dragY;

            // Move glow effect with item
            if (gameObject.glowEffect) {
                gameObject.glowEffect.setPosition(dragX, dragY);
            }
        });

        this.input.on('dragend', (pointer, gameObject) => {
            if (gameObject === this.sliderKnob) return;
            gameObject.clearTint();

            // Check if dropped on a flower
            const itemData = this.items.find(item => item.sprite === gameObject);
            if (!itemData) return;

            // Find the closest flower
            let closestFlower = null;
            let closestDistance = Infinity;

            this.flowers.forEach(flower => {
                const distance = Phaser.Math.Distance.Between(
                    gameObject.x, gameObject.y,
                    flower.x, flower.y
                );
                if (distance < closestDistance) {
                    closestDistance = distance;
                    closestFlower = flower;
                }
            });

            // Check if close enough to a flower
            if (closestFlower && closestDistance < DROP_DISTANCE) {
                if (itemData.targets.includes(closestFlower.letter)) {
                    // Correct match!
                    this.onCorrectMatch(gameObject, closestFlower, itemData);
                } else {
                    // Wrong match - return to original position
                    this.onWrongMatch(gameObject, closestFlower, itemData);
                }
            }
        });
    }

    onCorrectMatch(sprite, flower, itemData) {
        // Remove from items list and prevent further dragging
        const index = this.items.indexOf(itemData);
        if (index > -1) {
            this.items.splice(index, 1);
        }
        sprite.disableInteractive();
        sprite.clearTint();
        sprite.setAngle(0);

        // Flash the flower green
        flower.sprite.setTint(0x00ff00);
        this.time.delayedCall(300, () => {
            flower.sprite.clearTint();
        });
        this.playLetterPulse(flower.letterText);

        // Circle the matching target and grow the selected map.
        if (this.isReef) this.instructionText.setVisible(false);
        this.tweens.killTweensOf(sprite.glowEffect);
        sprite.glowEffect.destroy();
        sprite.glowEffect = null;
        if (this.stillReef) {
            sprite.destroy();
        } else {
            this.startItemOrbit(sprite, flower);
        }
        this.habitat.grow(flower);

        // Add a new item if any remain in the pool
        this.spawnItemFromPool();

        // Check if the game is complete
        this.checkForCompletion();

        console.log('Correct! 🎉');
    }

    onWrongMatch(sprite, flower, itemData) {
        // Keep the glow or bubble attached on the way back.
        this.tweens.add({
            targets: sprite,
            x: itemData.originalX,
            y: itemData.originalY,
            duration: this.stillReef ? 1 : 300,
            ease: 'Back.easeOut',
            onUpdate: () => sprite.glowEffect?.setPosition(sprite.x, sprite.y)
        });

        // Flash the flower red and shrink the letter before restoring it
        if (flower && flower.sprite) {
            flower.sprite.setTint(0xff0000);
            this.time.delayedCall(300, () => {
                flower.sprite.clearTint();
            });
        }

        if (flower && flower.letterText) {
            this.playLetterShrink(flower.letterText);
        }

        console.log('Try again!');
    }

    createFlowerBackground(sidebarWidth, height) {
        // Centered in the left column
        const centerX = sidebarWidth / 2;
        const centerY = height / 2;

        const flowerBg = this.add.image(centerX, centerY, 'flower_bg');

        // Stretch to fit the sidebar exactly (allow aspect ratio change)
        flowerBg.setDisplaySize(sidebarWidth, height);
        flowerBg.setDepth(-1);
    }

    drawLayoutZones(sidebarWidth, width, height) {
        // Draw separator line
        const graphics = this.add.graphics();
        graphics.lineStyle(3, 0x228B22, 1); // Forest green line
        graphics.beginPath();
        graphics.moveTo(sidebarWidth, 0);
        graphics.lineTo(sidebarWidth, height);
        graphics.strokePath();
    }

    createFlowerColumn(sidebarWidth, height) {
        const centerX = sidebarWidth / 2;
        const bloomStyles = this.isReef ? [] : chooseOpeningBlooms();
        const letters = this.activeLetters.slice(0, 3);

        // Store flower references for later collision detection
        this.flowers = [];

        const flowerCount = letters.length;
        const verticalStart = flowerCount === 1 ? 0.5 : 0.19;
        const verticalStep = flowerCount <= 1 ? 0 : (1 - verticalStart * 2) / (flowerCount - 1);

        for (let i = 0; i < flowerCount; i++) {

            const yPos = height * (verticalStart + i * verticalStep);

            const bloom = this.isReef
                ? this.habitat.target(centerX, yPos, i)
                : createBloom(this, centerX, yPos, sidebarWidth * 0.425, bloomStyles[i]);

            // Keep longer sounds inside the pearl.
            const sizes = this.isReef ? ['64px', '52px', '43px'] : ['64px', '52px', '52px'];
            const letterText = this.add.text(centerX, yPos, letters[i], {
                fontSize: sizes[letters[i].length - 1],
                fontFamily: 'Andika, Arial, sans-serif',
                fill: this.isReef ? '#403631' : '#ffffff',
                stroke: this.isReef ? '#403631' : '#000000',
                strokeThickness: this.isReef ? 1 : 4
            });
            letterText.setOrigin(0.5, 0.5);
            // Keep letters above all sprites and graphics
            letterText.setDepth(1000);
            letterText.setInteractive({ useHandCursor: true });
            letterText.on('pointerover', () => this.playLetterPulse(letterText));
            letterText.on('pointerout', () => this.resetLetterScale(letterText));

            // Store flower data
            this.flowers.push({
                ...bloom,
                letter: letters[i],
                letterText
            });
        }
    }

    playLetterPulse(letterText) {
        if (!letterText || this.stillReef) return;
        this.tweens.killTweensOf(letterText);
        letterText.setScale(1);

        letterText.pulseTween = this.tweens.add({
            targets: letterText,
            scale: 2,
            duration: 280,
            ease: 'Sine.easeInOut',
            yoyo: true,
            onComplete: () => {
                letterText.setScale(1);
                letterText.pulseTween = null;
            }
        });
    }

    playLetterShrink(letterText) {
        if (!letterText || this.stillReef) return;
        this.tweens.killTweensOf(letterText);

        this.tweens.add({
            targets: letterText,
            scale: 0,
            duration: 220,
            ease: 'Back.easeIn',
            yoyo: true,
            onComplete: () => {
                letterText.setScale(1);
            }
        });
    }

    resetLetterScale(letterText) {
        if (!letterText || this.stillReef) return;
        this.tweens.killTweensOf(letterText);
        letterText.setScale(1);
    }

    spawnItems(sidebarWidth, width, height, pictures) {
        this.remainingItemPool = Phaser.Utils.Array.Shuffle(pictures);

        // Calculate items area dimensions
        const itemsAreaWidth = width - sidebarWidth;
        const itemsAreaHeight = height;

        // Leave a full picture radius between the spawn area and the scenery.
        const margin = this.isReef ? 11 : 0;
        const horizontalMargin = itemsAreaWidth * 0.175 + margin;
        const verticalMargin = itemsAreaHeight * 0.36 + margin;

        // Store spawn boundaries for later use when adding new items
        this.spawnBounds = {
            minX: sidebarWidth + horizontalMargin,
            maxX: width - horizontalMargin,
            minY: verticalMargin + 34,
            maxY: height - verticalMargin
        };

        // Store item references
        this.items = [];

        // Spawn initial batch (max 5 or pool size)
        const initialCount = Math.min(5, this.remainingItemPool.length);
        for (let i = 0; i < initialCount; i++) {
            this.spawnItemFromPool();
        }
    }

    playItemVoice(letter, name, wordOnly) {
        if (!this.sound) return;

        const letterKey = `voice_letter_${letter}`;
        const wordKey = `voice_${letter}_${name}`;

        const letterLoaded = !wordOnly && this.cache.audio.exists(letterKey);
        const wordLoaded = this.cache.audio.exists(wordKey);

        if (!letterLoaded && !wordLoaded) return;

        const playWord = () => {
            if (!wordLoaded) return;
            const wordSound = this.sound.add(wordKey, { volume: VOICE_DEFAULT_VOLUME });
            wordSound.once('complete', () => {
                wordSound.destroy();
            });
            wordSound.play();
        };

        if (letterLoaded) {
            const letterSound = this.sound.add(letterKey, { volume: VOICE_DEFAULT_VOLUME });
            letterSound.once('complete', () => {
                letterSound.destroy();
                playWord();
            });
            letterSound.play();
        } else {
            playWord();
        }
    }

    spawnItemFromPool() {
        if (!this.remainingItemPool || this.remainingItemPool.length === 0) return;
        if (!this.spawnBounds) return;

        const nextItem = this.remainingItemPool.pop();

        // Generate a non-overlapping random position in play zone
        const targetSize = 130;
        const { x, y } = this.isReef
            ? bubblePosition(this.spawnBounds, this.items)
            : this.findSpawnPosition(targetSize);

        // Create item sprite
        const item = this.add.sprite(x, y, nextItem.key);

        // Scale items to a reasonable size
        const scale = targetSize / Math.max(item.width, item.height);
        item.setScale(scale);

        // Add slight random rotation for visual interest
        item.setAngle(Phaser.Math.Between(-15, 15));

        // Move this backdrop with the picture, including on a wrong match.
        if (this.isReef) item.glowEffect = this.habitat.addBubble(item);
        else this.addItemGlow(item);

        // Let a child grab the rim, even on a thin picture like a pencil.
        if (this.isReef) {
            const hitArea = new Phaser.Geom.Circle(item.width / 2, item.height / 2, BUBBLE_RADIUS / scale);
            item.setInteractive({ hitArea, hitAreaCallback: Phaser.Geom.Circle.Contains, draggable: true });
        } else {
            item.setInteractive({ draggable: true });
        }
        item.on('pointerdown', () => {
            this.playItemVoice(nextItem.letter, nextItem.name, nextItem.targets.length > 1);
        });

        this.items.push({
            ...nextItem,
            sprite: item,
            originalX: x,
            originalY: y
        });
    }

    findSpawnPosition(targetSize) {
        const { minX, maxX, minY, maxY } = this.spawnBounds;

        const candidateRadius = targetSize / 2;
        const buffer = 12; // Extra breathing room between items
        let fallback;
        let bestClearance = -Infinity;

        for (let i = 0; i < 40; i++) {
            const x = Phaser.Math.Between(minX, maxX);
            const y = Phaser.Math.Between(minY, maxY);
            let clearance = Infinity;
            for (const { sprite } of this.items) {
                const otherRadius = Math.max(sprite.displayWidth, sprite.displayHeight) / 2;
                const minDistance = candidateRadius + otherRadius + buffer;
                clearance = Math.min(clearance, Phaser.Math.Distance.Between(x, y, sprite.x, sprite.y) - minDistance);
            }

            if (clearance >= 0) return { x, y };
            if (clearance > bestClearance) {
                bestClearance = clearance;
                fallback = { x, y };
            }
        }

        // Prefer the widest remaining gap when the play area is crowded.
        return fallback;
    }

    checkForCompletion() {
        if (this.gameComplete) return;

        const noActiveItems = this.items.length === 0;
        const noRemainingPool = !this.remainingItemPool || this.remainingItemPool.length === 0;

        if (noActiveItems && noRemainingPool) {
            this.gameComplete = true;
            this.showCompletionMessage();
        }
    }

    addItemGlow(item) {
        // Create a soft white glow circle behind the item
        const glowSize = Math.max(item.displayWidth, item.displayHeight) * 1.3;
        const glow = this.add.graphics();

        // Draw a radial gradient-like glow using concentric circles
        const centerX = 0;
        const centerY = 0;
        const layers = 8;

        for (let i = layers; i >= 0; i--) {
            const ratio = i / layers;
            const radius = (glowSize / 2) * (0.5 + ratio * 0.5);
            const alpha = (1 - ratio) * 0.4; // Fade out towards edges

            glow.fillStyle(0xffffff, alpha);
            glow.fillCircle(centerX, centerY, radius);
        }

        // Position glow behind item
        glow.setPosition(item.x, item.y);
        glow.setDepth(item.depth - 1);

        // Store reference on item for cleanup and position sync
        item.glowEffect = glow;

        // Pulse from 0 up to a little larger than the sprite (capped at ~2x the sprite size)
        const maxGlowScale = Math.min(
            2,
            (Math.max(item.displayWidth, item.displayHeight) * 2) / glowSize
        );
        glow.setScale(0);
        this.tweens.add({
            targets: glow,
            scaleX: { from: 0.3, to: maxGlowScale },
            scaleY: { from: 0.3, to: maxGlowScale },
            alpha: 0.7,
            duration: 1800,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut'
        });
    }

    showCompletionMessage() {
        this.instructionText.setVisible(false);
        const x = (this.sidebarWidth + this.cameras.main.width) / 2;
        const title = this.isReef ? 'You grew a coral reef!' : 'You grew a garden!';
        const message = this.add.text(x, this.isReef ? 205 : 277, title, {
            fontSize: '40px',
            fontFamily: 'Andika, Arial, sans-serif',
            fill: this.isReef ? '#356663' : '#47512c',
            stroke: '#fff8df',
            strokeThickness: 7,
            align: 'center'
        });
        message.setOrigin(0.5);
        message.setDepth(500);
        this.tweens.add({ targets: message, delay: 2900, duration: 900, alpha: 0 });
    }

    startMusic() {
        // Start background music at low volume, looping
        this.music = this.sound.add('music', {
            volume: MUSIC_DEFAULT_VOLUME,
            loop: true
        });
        this.music.play();
    }

    createVolumeSlider(width, height, layout = {}) {
        const sliderWidth = 90;
        const sliderHeight = 10;

        const cardX = layout.cardX ?? (width - 100);
        const cardY = layout.cardY ?? 30;
        const cardWidth = layout.cardWidth ?? sliderWidth + 140;
        const cardHeight = layout.cardHeight ?? 46;

        const cardLeft = cardX - cardWidth / 2;
        const iconX = cardLeft + 18;
        const sliderX = cardLeft + 44; // start of the track/fill
        const sliderCenterY = cardY;
        this.sliderPosition = { x: sliderX, y: sliderCenterY, width: sliderWidth };

        // Match the back button styling.
        this.volumeBg = this.add.rectangle(
            cardX,
            cardY,
            cardWidth,
            cardHeight,
            this.controls.paper,
            0.96
        );
        this.volumeBg.setDepth(180);
        this.volumeBg.setStrokeStyle(2, this.controls.edge, 1);

        // Volume icon (speaker emoji as text)
        this.volumeIcon = this.add.text(iconX, sliderCenterY, '🔊', {
            fontSize: '20px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: this.controls.ink
        });
        this.volumeIcon.setOrigin(0.5, 0.5);
        this.volumeIcon.setDepth(200);
        this.volumeIcon.setInteractive({ useHandCursor: true });

        // Click icon to mute/unmute
        this.volumeIcon.on('pointerdown', () => {
            if (this.music.volume > 0) {
                this.lastVolume = this.music.volume;
                this.music.setVolume(0);
                this.volumeIcon.setText('🔇');
                this.updateSliderKnob(0);
            } else {
                const vol = this.lastVolume || MUSIC_DEFAULT_VOLUME;
                this.music.setVolume(vol);
                this.volumeIcon.setText('🔊');
                this.updateSliderKnob(vol);
            }
        });

        // Slider background (track)
        this.sliderTrack = this.add.rectangle(
            sliderX + sliderWidth / 2,
            sliderCenterY,
            sliderWidth,
            sliderHeight,
            this.controls.edge,
            0.4
        );
        this.sliderTrack.setDepth(200);

        // Slider fill (shows current volume)
        this.sliderFill = this.add.rectangle(
            sliderX,
            sliderCenterY,
            sliderWidth * MUSIC_DEFAULT_VOLUME,
            sliderHeight,
            this.controls.fill,
            0.95
        );
        this.sliderFill.setOrigin(0, 0.5);
        this.sliderFill.setDepth(201);

        // Slider knob
        this.sliderKnob = this.add.circle(
            sliderX + sliderWidth * MUSIC_DEFAULT_VOLUME,
            sliderCenterY,
            10,
            this.controls.paper,
            1
        );
        this.sliderKnob.setDepth(202);
        this.sliderKnob.setStrokeStyle(2, this.controls.edge, 1);
        this.sliderKnob.setInteractive({ useHandCursor: true, draggable: true });

        // Store slider bounds for drag calculation
        this.sliderBounds = {
            x: sliderX,
            width: sliderWidth
        };

        // Handle knob drag
        this.input.on('drag', (pointer, gameObject, dragX, dragY) => {
            if (gameObject === this.sliderKnob) {
                // Clamp to slider bounds
                const minX = this.sliderBounds.x;
                const maxX = this.sliderBounds.x + this.sliderBounds.width;
                const clampedX = Phaser.Math.Clamp(dragX, minX, maxX);

                // Update knob position
                this.sliderKnob.x = clampedX;

                // Calculate volume (0-1)
                const volume = (clampedX - minX) / this.sliderBounds.width;

                // Update fill width
                this.sliderFill.width = this.sliderBounds.width * volume;

                // Set music volume
                this.music.setVolume(volume);

                // Update icon
                this.volumeIcon.setText(volume > 0 ? '🔊' : '🔇');
            }
        });

        // Click on track to set volume
        this.sliderTrack.setInteractive({ useHandCursor: true });
        this.sliderTrack.on('pointerdown', (pointer) => {
            const volume = (pointer.x - this.sliderBounds.x) / this.sliderBounds.width;
            const clampedVolume = Phaser.Math.Clamp(volume, 0, 1);

            this.music.setVolume(clampedVolume);
            this.updateSliderKnob(clampedVolume);
            this.volumeIcon.setText(clampedVolume > 0 ? '🔊' : '🔇');
        });
    }

    createBackButton(width, layout = {}) {
        const buttonWidth = layout.width ?? 120;
        const buttonHeight = layout.height ?? 36;
        const containerX = layout.x ?? width - 100;
        const containerY = layout.y ?? 30;

        const container = this.add.container(containerX, containerY);
        const bg = this.add.rectangle(0, 0, buttonWidth, buttonHeight, this.controls.paper, 0.95);
        bg.setStrokeStyle(2, this.controls.edge, 1);
        const label = this.add.text(0, 0, 'Back (hold)', {
            fontSize: '14px',
            fontFamily: 'Andika, Arial, sans-serif',
            color: this.controls.ink
        });
        label.setOrigin(0.5);

        const hitZone = this.add.zone(0, 0, buttonWidth, buttonHeight);
        hitZone.setOrigin(0.5);
        hitZone.setInteractive({ useHandCursor: true });

        container.add([bg, label, hitZone]);
        container.setSize(buttonWidth, buttonHeight);
        container.setDepth(205);

        hitZone.on('pointerdown', () => this.startBackHold(bg));
        hitZone.on('pointerup', () => this.releaseBackHold(bg));
        hitZone.on('pointerout', () => this.clearBackHold(bg));

        this.backButtonBg = bg;
    }

    startBackHold(bg) {
        this.clearBackHold(bg, false);
        this.backHoldTriggered = false;
        if (bg) {
            bg.setFillStyle(this.controls.held, 0.98);
        }
        this.backHoldTimer = this.time.delayedCall(600, () => {
            this.backHoldTriggered = true;
            this.returnToMenu();
        });
    }

    releaseBackHold(bg) {
        const alreadyTriggered = this.backHoldTriggered;
        this.clearBackHold(bg);
        if (!alreadyTriggered) {
            this.returnToMenu();
        }
    }

    clearBackHold(bg, resetColor = true) {
        if (this.backHoldTimer) {
            this.backHoldTimer.remove(false);
            this.backHoldTimer = null;
        }
        this.backHoldTriggered = false;
        if (bg && resetColor) {
            bg.setFillStyle(this.controls.paper, 0.95);
            bg.setAlpha(1);
        }
    }

    returnToMenu() {
        this.clearBackHold(this.backButtonBg);
        this.activeOrbiters = [];
        if (this.music) {
            this.music.stop();
        }
        this.scene.start('Menu');
    }

    cleanupScene() {
        this.habitat.destroy();
        this.clearBackHold(this.backButtonBg);
        this.activeOrbiters = [];
        this.music?.destroy();
        this.music = null;
    }

    updateSliderKnob(volume) {
        this.sliderKnob.x = this.sliderBounds.x + this.sliderBounds.width * volume;
        this.sliderFill.width = this.sliderBounds.width * volume;
    }

    createInstructionText() {
        const padding = 16;
        const instructions = this.activeLetters.some(sound => sound.length > 1)
            ? 'Drag each picture to a matching sound'
            : this.isReef ? 'Drag the bubbles to the letters' : 'Drag the glowing items to the letters';
        const instruction = this.add.text(
            padding,
            8,
            instructions,
            {
                fontSize: '18px',
                fontFamily: 'Andika, Arial, sans-serif',
                fill: '#4b2e1f',
                align: 'left'
            }
        );
        instruction.setOrigin(0, 0);
        instruction.setDepth(250);
        return instruction;
    }
}
