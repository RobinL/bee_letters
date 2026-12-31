import Phaser from 'phaser';
import { AVAILABLE_SOUNDS, LETTER_ITEMS, LETTER_ITEM_VOICES, STANDALONE_VOICES } from '../config.js';
import { getRoundPictures } from '../phonicsRound.js';
import { BLOOM_TEXTURES } from '../flowerBloom.js';
import { ITEM_IMAGE_MAP } from '../assets/itemAssets.js';
import bee1 from '../assets/images/bees/bee_1.png';
import bee2 from '../assets/images/bees/bee_2.png';
import flowerBg from '../assets/images/background/flower_background.png';
import { showLoading } from './loading.js';
import { loadMap, selectedMap } from '../maps.js';

const toAssetUrl = (mod) => {
    if (typeof mod === 'string') return mod;
    if (mod && typeof mod === 'object' && 'default' in mod) return mod.default;
    return '';
};

const STATIC_IMAGE_URLS = {
    bee_1: toAssetUrl(bee1),
    bee_2: toAssetUrl(bee2),
    flower_bg: toAssetUrl(flowerBg)
};

export default class Preloader extends Phaser.Scene {
    constructor() {
        super('Preloader');
    }

    preload() {
        const map = selectedMap(this);
        const loadingText = showLoading(this, map.title);

        const fallbackPool = AVAILABLE_SOUNDS.length ? AVAILABLE_SOUNDS : Object.keys(LETTER_ITEMS);
        const savedLetters = this.registry.get('activeLetters');
        const providedLetters = Array.isArray(savedLetters) ? savedLetters : [];

        this.activeLetters = providedLetters
            .filter(letter => fallbackPool.includes(letter))
            .slice(0, 3);

        if (!this.activeLetters.length) {
            this.activeLetters = fallbackPool.slice(0, Math.min(3, fallbackPool.length));
        }

        if (this.activeLetters.length === 0) {
            loadingText.setText('No letter items found');
            return;
        }

        // Persist chosen letters so the Game scene can reuse them
        this.registry.set('activeLetters', this.activeLetters);

        BLOOM_TEXTURES.forEach(({ key, url }) => this.load.image(key, url));

        getRoundPictures(this.activeLetters).forEach(({ letter, name, key }) => {
            const itemUrl = ITEM_IMAGE_MAP[letter]?.[name];
            if (itemUrl) this.load.image(key, itemUrl);
            if (LETTER_ITEM_VOICES[letter]?.includes(name)) {
                this.load.audio(`voice_${key}`, `assets/voice/${letter}/${name}.webm`);
            }
        });

        STANDALONE_VOICES.forEach(sound => {
            if (this.activeLetters.includes(sound) && !this.cache.audio.exists('voice_letter_' + sound)) {
                this.load.audio(`voice_letter_${sound}`, `assets/voice/alphabet/${sound}.webm`);
            }
        });

        // Load bee sprites
        this.load.image('bee_1', STATIC_IMAGE_URLS.bee_1);
        if (!this.textures.exists('bee_2')) this.load.image('bee_2', STATIC_IMAGE_URLS.bee_2);

        loadMap(this, map);
        // Load flower column background
        this.load.image('flower_bg', STATIC_IMAGE_URLS.flower_bg);

        // Load background music
        this.load.audio('music', 'assets/music/music.mp3');
    }

    create() {
        this.scene.start('Game');
    }
}
