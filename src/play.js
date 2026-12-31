import Phaser from 'phaser';
import Game from './scenes/Game.js';
import { installPictures } from './assets/packs.js';
import { warmVoices } from './voice.js';

// Boot once during sound selection. Keep the render loop asleep on
// the menu and reuse the same renderer and audio context across rounds.
let ready;
export function preparePlayer() {
    if (!ready) ready = new Promise(resolve => {
        new Phaser.Game({
            type: Phaser.AUTO,
            parent: 'board',
            width: 1344,
            height: 768,
            backgroundColor: '#f6f1dc',
            scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
            input: {
                touch: { capture: true },
                mouse: { preventDefaultDown: true },
                activePointers: 2
            },
            callbacks: { postBoot: resolve },
            scene: []
        });
    }).then(game => {
        game.loop.sleep();
        game.scene.add('Game', Game);
        let previous = [];
        return {
            install(images, brushes = []) {
                // These originals are used to paint other canvases. Upload
                // only the finished layers to the GPU. preparePictures gives
                // each installation its own map, separate from the pack cache.
                const sources = new Map();
                for (const key of brushes) {
                    sources.set(key, images.get(key));
                    images.delete(key);
                }
                game.registry.set('brushes', sources);
                installPictures(game.textures, images, previous);
                previous = [...images.keys()];
            },
            startRound(letters, showMenu, saved, settings) {
                game.registry.set('settings', settings);
                game.registry.set('activeLetters', letters);
                game.registry.set('resumeRound', saved);
                game.events.once('picker', () => {
                    game.loop.sleep();
                    showMenu();
                });
                game.scene.start('Game');
                game.loop.wake();
                warmVoices(game.scene.getScene('Game'), letters);
            }
        };
    }).catch(error => {
        ready = null;
        throw error;
    });
    return ready;
}
