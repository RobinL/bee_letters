import Phaser from 'phaser';
import Preloader from './scenes/Preloader.js';
import Game from './scenes/Game.js';

// Use the same texture manager and audio context across rounds, but do
// not run a render loop while the family is choosing sounds.
let game;

export function startRound(letters, showMenu, saved) {
    if (game) {
        game.registry.set('activeLetters', letters);
        game.registry.set('resumeRound', saved);
        game.scene.start('Preloader');
        game.loop.wake();
        return;
    }

    game = new Phaser.Game({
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
        callbacks: {
            preBoot(app) {
                app.registry.set('activeLetters', letters);
                app.registry.set('resumeRound', saved);
                app.events.on('picker', () => {
                    app.loop.sleep();
                    showMenu();
                });
            }
        },
        scene: [Preloader, Game]
    });
}
