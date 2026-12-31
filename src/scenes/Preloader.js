import Phaser from 'phaser';
import { AVAILABLE_SOUNDS, LETTER_ITEMS, LETTER_ITEM_VOICES, STANDALONE_VOICES } from '../config.js';
import { getRoundPictures } from '../phonicsRound.js';
import { loadGardenArt } from '../garden/assets.js';
import { getItemImageUrl } from '../assets/itemAssets.js';
import { loadRoundAssets } from '../assets/roundAssets.js';
import { stopMusic } from '../music.js';
import flowerBg from '../assets/images/background/flower_background.png';

const status = document.getElementById('loading-status');
// Phaser probes WebM/Vorbis. Check the codec used by our recordings directly.
const supportsOpus = Boolean(document.createElement('audio').canPlayType('audio/webm; codecs="opus"'));

function voiceUrl(path) {
    return supportsOpus ? `assets/voice/${path}.webm` : `assets/voice-mp3/${path}.mp3`;
}

function roundAssets(letters) {
    const images = new Map(), voices = new Map();
    for (const { letter, name, key } of getRoundPictures(letters)) {
        const url = getItemImageUrl(letter, name);
        if (url) images.set(key, url);
        if (LETTER_ITEM_VOICES[letter]?.includes(name)) {
            voices.set(`voice_${key}`, voiceUrl(`${letter}/${name}`));
        }
    }
    for (const sound of letters) {
        if (STANDALONE_VOICES.includes(sound)) {
            voices.set(`voice_letter_${sound}`, voiceUrl(`alphabet/${sound}`));
        }
    }
    return { images, voices };
}

export default class Preloader extends Phaser.Scene {
    constructor() {
        super('Preloader');
        this.previous = { images: new Map(), voices: new Map() };
        this.retrying = false;
    }

    preload() {
        const pool = AVAILABLE_SOUNDS.length ? AVAILABLE_SOUNDS : Object.keys(LETTER_ITEMS);
        const saved = this.registry.get('activeLetters');
        const selected = Array.isArray(saved) ? saved.filter(sound => pool.includes(sound)) : [];
        const letters = (selected.length ? selected : pool).slice(0, 3);
        this.registry.set('activeLetters', letters);
        this.showProgress();
        this.imageFailed = false;
        this.load.on('loaderror', file => {
            if (file.type === 'image') this.imageFailed = true;
        });

        loadGardenArt(this.load);
        if (!this.textures.exists('flower_bg')) this.load.image('flower_bg', flowerBg);

        const audio = this.game.device.audio;
        if (supportsOpus) audio.webm = true;
        const current = roundAssets(letters);
        if (!supportsOpus && !audio.mp3) current.voices.clear();
        loadRoundAssets(this.load, this.previous, current);
        this.previous = current;
    }

    showProgress() {
        status.hidden = false;
        this.events.once('shutdown', () => { status.hidden = true; });
        let last = -1;
        const update = fraction => {
            const percent = Math.floor(fraction * 20) * 5;
            if (percent === last) return;
            last = percent;
            status.textContent = `Growing your garden… ${percent}%`;
        };
        update(0);
        this.load.on('progress', update);
    }

    create() {
        // The game can run with missing recordings, but every picture
        // needs to be visible to make a match. Retry missing files once.
        if (this.imageFailed && !this.retrying) {
            this.retrying = true;
            status.textContent = 'Trying to load the missing pictures…';
            this.time.delayedCall(700, () => this.scene.restart());
            return;
        }
        this.retrying = false;
        if (!this.imageFailed) return this.scene.start('Game');

        const actions = document.createElement('div');
        actions.className = 'loading-actions';
        const retry = document.createElement('button');
        retry.textContent = 'Try again';
        retry.onclick = () => {
            actions.remove();
            this.scene.restart();
        };
        const back = document.createElement('button');
        back.textContent = 'Choose sounds';
        back.onclick = () => {
            actions.remove();
            stopMusic();
            this.events.once('shutdown', () => this.game.events.emit('picker'));
            this.scene.stop();
        };
        actions.append(retry, back);
        status.replaceChildren('Some pictures couldn’t load. Check your connection.', actions);
        retry.focus();
    }
}
