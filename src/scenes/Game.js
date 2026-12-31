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
import { getRoundPictures, quickPictures, takePicture } from '../phonicsRound.js';
import { createRoundControls } from '../roundControls.js';
import { spreadOrbit } from '../orbit.js';
import { createMatching } from '../matching.js';
import { createVoice } from '../voice.js';
import { selectedMap } from '../maps.js';
import { chooseOpeningBlooms, createBloom, paintBloomPetals, startBloom } from '../flowerBloom.js';

const ORBIT_PICTURE_DIAGONAL = 40;
const ORBIT_FLOWER_GAP = 6;

export default class Game extends Phaser.Scene {
    constructor() {
        super('Game');
        this.activeOrbiters = []; // Track orbiting pictures
    }

    create() {
        const { width, height } = this.cameras.main;
        const savedLetters = this.registry.get('activeLetters');
        const availableLetters = AVAILABLE_SOUNDS;

        // Reset transient scene state on every run (scene instances are reused).
        this.activeOrbiters = [];
        this.gameComplete = false;
        this.finishedFor = 0;
        this.voice = createVoice(this, VOICE_DEFAULT_VOLUME);

        if (Array.isArray(savedLetters) && savedLetters.length) {
            this.activeLetters = [...savedLetters];
        } else {
            this.activeLetters = Phaser.Utils.Array.Shuffle([...availableLetters]).slice(0, 3);
        }

        if (!this.activeLetters.length) {
            this.activeLetters = availableLetters.slice(0, 3);
        }

        this.sidebarWidth = width * SIDEBAR_RATIO;

        let pictures = getRoundPictures(this.activeLetters);
        if (this.registry.get('quick')) {
            pictures = quickPictures(Phaser.Utils.Array.Shuffle(pictures), this.registry.get('lastQuick'));
            this.registry.set('lastQuick', pictures.map(item => item.name));
        }
        const { Landscape, background } = selectedMap(this);
        this.landscape = new Landscape(this, this.sidebarWidth, pictures.length, background);

        // Add flower background on the left side (flower area)
        this.createFlowerBackground(this.sidebarWidth, height);

        // Separator line between areas
        this.drawLayoutZones(this.sidebarWidth, width, height);

        // Step 4: Render the flower column
        this.createFlowerColumn(this.sidebarWidth, height);

        // Step 5: Spawn random items on the right
        this.spawnItems(this.sidebarWidth, width, height, pictures);

        this.matching = createMatching(this, DROP_DISTANCE);

        // Start background music
        this.startMusic();

        this.controls = createRoundControls(this, this.music);
        document.getElementById('game-container').classList.add('playing');

        // Show the instructions above the top flower until the first match
        this.instructionText = this.createInstructionText();

        // Clean up when leaving the scene
        this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.cleanupScene());
    }

    update(time, delta) {
        this.landscape.update(delta);
        this.matching.update(delta);
        this.controls.update();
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

    positionOrbitingItem({ sprite, flower, radius, angle, settled, scale }, opacity = 1) {
        // Settle into a slightly flatter ellipse to leave a gap between
        // pictures sharing the space between two neighbouring flowers.
        sprite.setPosition(
            flower.x + Math.cos(angle) * (radius + settled * 15),
            flower.y + Math.sin(angle) * (radius - settled * 20)
        );
        sprite.setScale(scale * (1 - 0.16 * settled) * opacity).setAlpha(opacity);
    }

    startItemOrbit(sprite, flower) {
        const startAngle = Math.atan2(sprite.y - flower.y, sprite.x - flower.x);
        const orbitData = {
            sprite,
            flower,
            bloom: startBloom(flower, startAngle, this.flowers),
            startAngle,
            angle: startAngle, age: 0, settled: 0,
            scale: ORBIT_PICTURE_DIAGONAL / Math.hypot(sprite.width, sprite.height),
            radius: flower.radius + ORBIT_PICTURE_DIAGONAL / 2 + ORBIT_FLOWER_GAP
        };

        // Leave room for the whole picture outside the petals, even at the closest edge.
        sprite.setDepth(150);
        this.positionOrbitingItem(orbitData);

        // Hide the glow effect when orbiting
        if (sprite.glowEffect) {
            this.tweens.killTweensOf(sprite.glowEffect);
            sprite.glowEffect.destroy();
            sprite.glowEffect = null;
        }

        if (this.landscape.reducedMotion) {
            sprite.destroy();
            return;
        }
        this.activeOrbiters.push(orbitData);
    }

    onCorrectMatch(sprite, flower, itemData) {
        // Remove from items list and prevent further dragging
        const index = this.items.indexOf(itemData);
        if (index > -1) {
            this.items.splice(index, 1);
        }
        sprite.platform?.release();
        sprite.platform = null;
        sprite.disableInteractive();
        sprite.clearTint();
        sprite.setAngle(0);

        flower.retry?.setVisible(false);
        this.playLetterPulse(flower.letterText);

        // Clear the hint once the child has made a match, leaving space above
        // the top flower for the pictures circling it.
        this.instructionText.setVisible(false);

        // Circle the flower and replace its petals as the picture passes.
        this.startItemOrbit(sprite, flower);
        this.landscape.grow(flower, itemData);
        if (this.landscape.reducedMotion) {
            // First let the landscape copy the incoming petals.
            paintBloomPetals(this, flower, flower.bloom, Math.PI * 2, false);
        }

        // Add a new item if any remain in the pool
        this.spawnItemFromPool();

        // Check if the game is complete
        this.checkForCompletion();
    }

    onWrongMatch(sprite, flower, itemData) {
        if (sprite.platform) {
            if (sprite.platform.held) sprite.platform.land();
        } else if (this.landscape.reducedMotion) {
            sprite.setPosition(itemData.originalX, itemData.originalY);
            sprite.glowEffect?.setPosition(sprite.x, sprite.y);
        } else {
            this.tweens.killTweensOf(sprite);
            this.tweens.add({
                targets: sprite,
                x: itemData.originalX,
                y: itemData.originalY,
                duration: 300,
                ease: 'Back.easeOut',
                onUpdate: () => sprite.glowEffect?.setPosition(sprite.x, sprite.y)
            });
        }

        // Tint is WebGL-only. Two little amber brackets also work on
        // Canvas, and stay visible with the letter animation turned off.
        if (!flower.retry) {
            const marks = this.add.graphics().setPosition(flower.x, flower.y);
            for (const side of [0, Math.PI]) {
                for (const [width, colour] of [[12, 0xfffee3], [6, 0xc46b25]]) {
                    marks.lineStyle(width, colour).beginPath()
                        .arc(0, 0, flower.radius + 3, side - 0.59, side + 0.59)
                        .strokePath();
                }
            }
            flower.retry = marks;
        }
        flower.retry.setVisible(true);
        flower.reset?.remove();
        flower.reset = this.time.delayedCall(510, () => flower.retry.setVisible(false));
        this.playLetterShrink(flower.letterText);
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
        const bloomStyles = chooseOpeningBlooms();
        const letters = this.activeLetters.slice(0, 3);

        // Store flower references for later collision detection
        this.flowers = [];

        const flowerCount = letters.length;
        const verticalStart = flowerCount === 1 ? 0.5 : 0.19;
        const verticalStep = flowerCount <= 1 ? 0 : (1 - verticalStart * 2) / (flowerCount - 1);

        for (let i = 0; i < flowerCount; i++) {

            const yPos = height * (verticalStart + i * verticalStep);

            const bloom = createBloom(this, centerX, yPos, sidebarWidth * 0.425, bloomStyles[i]);

            // Add letter text in center of flower
            const letterText = this.add.text(centerX, yPos, letters[i], {
                fontSize: letters[i].length > 1 ? '52px' : '64px',
                fontFamily: 'Andika, Arial, sans-serif',
                fill: '#ffffff',
                stroke: '#000000',
                strokeThickness: 4
            });
            letterText.setOrigin(0.5, 0.5);
            // Keep letters above all sprites and graphics
            letterText.setDepth(1000);
            const flower = { ...bloom, letter: letters[i], letterText };
            this.flowers.push(flower);
        }
    }

    playLetterPulse(letterText) {
        if (!letterText || this.landscape.reducedMotion) return;
        this.tweens.killTweensOf(letterText);
        letterText.setScale(1);

        letterText.pulseTween = this.tweens.add({
            targets: letterText,
            scale: 1.25,
            duration: 225,
            ease: 'Sine.easeInOut',
            yoyo: true,
            onComplete: () => {
                letterText.setScale(1);
                letterText.pulseTween = null;
            }
        });
    }

    playLetterShrink(letterText) {
        if (!letterText || this.landscape.reducedMotion) return;
        this.tweens.killTweensOf(letterText);

        this.tweens.add({
            targets: letterText,
            scale: 0.78,
            duration: 180,
            ease: 'Sine.easeInOut',
            yoyo: true,
            onComplete: () => {
                letterText.setScale(1);
            }
        });
    }

    resetLetterScale(letterText) {
        if (!letterText || this.landscape.reducedMotion) return;
        this.tweens.killTweensOf(letterText);
        letterText.setScale(1);
    }

    spawnItems(sidebarWidth, width, height, pictures) {
        this.remainingItemPool = Phaser.Utils.Array.Shuffle(pictures);

        // Calculate items area dimensions
        const itemsAreaWidth = width - sidebarWidth;
        const itemsAreaHeight = height;

        // Leave a full picture radius between the spawn area and the scenery.
        const horizontalMargin = itemsAreaWidth * 0.175;
        const verticalMargin = itemsAreaHeight * 0.36;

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

    spawnItemFromPool() {
        if (!this.remainingItemPool || this.remainingItemPool.length === 0) return;
        if (!this.spawnBounds) return;

        const nextItem = takePicture(this.remainingItemPool, this.items);

        // A replacement rides the same platform as the picture just matched.
        const targetSize = 130;
        const platform = this.landscape.platforms?.find(p => !p.rider && !p.departure);
        const position = platform ? platform.group : this.findSpawnPosition(targetSize);
        const item = this.add.sprite(position.x, position.y, nextItem.key);

        // Scale items to a reasonable size
        const scale = targetSize / Math.max(item.width, item.height);
        item.setScale(scale);

        // Add slight random rotation for visual interest
        if (!platform) item.setAngle(Phaser.Math.Between(-15, 15));

        // Add glowing highlight effect to make items pop
        this.addItemGlow(item);

        // Make item interactive and draggable
        item.setInteractive({ draggable: true });
        if (platform) {
            item.platform = platform;
            platform.board(item);
        }
        item.on('pointerdown', () => {
            this.voice.speak(nextItem.letter, nextItem.name, nextItem.targets.length > 1);
        });

        this.items.push({
            ...nextItem,
            sprite: item,
            originalX: item.x,
            originalY: item.y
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

        // Prefer the widest remaining gap when the picture area is crowded.
        return fallback;
    }

    checkForCompletion() {
        if (this.gameComplete) return;

        const noActiveItems = this.items.length === 0;
        const noRemainingPool = !this.remainingItemPool || this.remainingItemPool.length === 0;

        if (noActiveItems && noRemainingPool) {
            this.gameComplete = true;
            this.controls.finish();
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
        if (this.landscape.reducedMotion) {
            glow.setScale(1.18).setAlpha(0.66);
            return;
        }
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
        const x = (this.sidebarWidth + this.cameras.main.width) / 2;
        const message = this.add.text(x, this.landscape.messageY ?? 277, this.landscape.message, {
            fontSize: '40px',
            fontFamily: 'Andika, Arial, sans-serif',
            fill: '#47512c',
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
            volume: this.registry.get('musicVolume') ?? MUSIC_DEFAULT_VOLUME,
            loop: true
        });
        this.music.play();
    }

    cleanupScene() {
        this.voice.stop();
        this.landscape.destroy();
        this.controls.destroy();
        document.getElementById('game-container').classList.remove('playing');
        this.activeOrbiters = [];
        this.music?.destroy();
        this.music = null;
    }

    createInstructionText() {
        const padding = 16;
        const instructions = 'Drag or tap a picture, then its flower';
        const instruction = this.add.text(
            padding,
            8,
            instructions,
            {
                fontSize: '20px',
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
