import Phaser from 'phaser';
import { AVAILABLE_SOUNDS, LETTER_ITEMS, LETTER_ITEM_VOICES, STANDALONE_VOICES } from '../config.js';
import { getRoundPictures, quickPictures } from '../phonicsRound.js';
import { BLOOM_TEXTURES } from '../flowerBloom.js';
import { ITEM_IMAGE_MAP } from '../assets/itemAssets.js';
import bee1 from '../assets/images/bees/bee_1.png';
import bee2 from '../assets/images/bees/bee_2.png';
import flowerBg from '../assets/images/background/flower_background.png';
import { showLoading } from './loading.js';
import { loadMap, selectedMap } from '../maps.js';
import { recording, voiceClip } from '../voice.js';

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
        this.pictures = new Set();
        this.voices = new Set();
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

        this.registry.set('activeLetters', this.activeLetters);

        // Choose once, before loading any word art or recordings. A short
        // game can start without fetching the rest of the vocabulary.
        this.round = getRoundPictures(this.activeLetters);
        if (this.registry.get('quick')) {
            this.round = quickPictures(Phaser.Utils.Array.Shuffle(this.round), this.registry.get('lastQuick'));
        }
        // The longest decode can run alongside the smaller pictures.
        if (!this.cache.audio.exists('music')) {
            this.load.audio('music', recording('assets/music/music.mp3'));
        }
        for (const { key, url } of BLOOM_TEXTURES) {
            if (!this.textures.exists(key)) this.load.image(key, url);
        }

        const pictures = new Set();
        const voices = new Map();
        const queueVoice = (letter, name) => {
            const clip = voiceClip(this, letter, name);
            if (clip) voices.set(clip.key, clip.url);
        };
        this.round.forEach(({ letter, name, key }) => {
            const itemUrl = ITEM_IMAGE_MAP[letter]?.[name];
            pictures.add(key);
            if (itemUrl && !this.textures.exists(key)) this.load.image(key, itemUrl);
            if (LETTER_ITEM_VOICES[letter]?.includes(name)) queueVoice(letter, name);
        });

        STANDALONE_VOICES.forEach(sound => {
            if (this.activeLetters.includes(sound)) queueVoice(sound);
        });
        // Phaser keeps decoded audio and image textures across scene
        // changes. Reuse shared words and release the previous set before
        // the next one loads, including on a quick replay.
        for (const key of this.pictures) {
            if (!pictures.has(key) && this.textures.exists(key)) this.textures.remove(key);
        }
        for (const key of this.voices) {
            if (!voices.has(key)) this.cache.audio.remove(key);
        }
        this.pictures = pictures;
        this.voices = new Set(voices.keys());
        for (const [key, url] of voices) {
            if (!this.cache.audio.exists(key)) this.load.audio(key, recording(url));
        }

        for (const [key, url] of Object.entries(STATIC_IMAGE_URLS)) {
            if (!this.textures.exists(key)) this.load.image(key, url);
        }
        loadMap(this, map);
    }

    create() {
        if (!this.activeLetters.length || this.artworkMissing) return;
        if (this.registry.get('quick')) {
            this.registry.set('lastQuick', this.round.map(item => item.name));
        }
        this.scene.start('Game', { letters: this.activeLetters, pictures: this.round });
    }
}
