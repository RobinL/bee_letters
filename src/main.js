import { registerSW } from 'virtual:pwa-register';
import { setupMobileFullscreen } from './fullscreen.js';
import { soundPicker } from './scenes/Menu.js';
import { startMusic, stopMusic } from './music.js';
import paper from './assets/images/background/flower_background.png';

registerSW({ immediate: true });
setupMobileFullscreen();
document.documentElement.style.setProperty('--paper-texture', 'url("' + paper + '")');

const loading = document.getElementById('loading-status');
let engine;
function prepareGame() {
    return engine ??= import('./play.js').catch(() => { engine = null; });
}

const showMenu = soundPicker(async (letters, saved) => {
    loading.hidden = false;
    loading.textContent = 'Growing your garden…';
    startMusic();
    const player = await prepareGame();
    if (player) {
        player.startRound(letters, showMenu, saved);
    } else {
        stopMusic();
        loading.textContent = 'Couldn’t load the game. Check your connection and try again.';
        window.setTimeout(() => {
            loading.hidden = true;
            showMenu();
        }, 3000);
    }
});

document.getElementById('sounds').addEventListener('pointerdown', prepareGame, { once: true });
