import Phaser from 'phaser';
import '@fontsource/andika/latin-400.css';
import Preloader from './scenes/Preloader.js';
import Game from './scenes/Game.js';
import Menu from './scenes/Menu.js';
import { setupMobileFullscreen } from './fullscreen.js';
import { registerSW } from 'virtual:pwa-register';

registerSW({ immediate: true });

// Updating many growing canvas textures through a software WebGL driver
// can stall the entire game, including drag input. Keep hardware WebGL
// where available and draw directly to Canvas on software renderers.
function renderer() {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl', { failIfMajorPerformanceCaveat: true });
    if (!gl) return Phaser.CANVAS;
    const info = gl.getExtension('WEBGL_debug_renderer_info');
    const name = info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software Rasterizer/i.test(name) ? Phaser.CANVAS : Phaser.AUTO;
}

const config = {
    type: renderer(),
    parent: 'game-container',
    width: 1792,
    height: 768,
    backgroundColor: '#fff8e8',
    // Reuse the browser image cache directly for the painted cutouts.
    loader: { imageLoadType: 'HTMLImageElement' },
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    input: {
        // Capture touch events so the browser doesn't swallow drags on mobile
        touch: { capture: true },
        mouse: { preventDefaultDown: true },
        activePointers: 3
    },
    scene: [Menu, Preloader, Game]
};

// Phaser rasterises text once. Load the same letter shapes for the picker and the game.
await document.fonts?.load('44px Andika').catch(() => {});
const game = new Phaser.Game(config);
setupMobileFullscreen();

// A phone can finish resizing its viewport after the orientation event.
// Read the actual container once it settles so both the drawing and touch
// coordinates fit on the first turn to landscape, even on a slow frame.
if (window.ResizeObserver) {
    const observer = new ResizeObserver(() => {
        if (!game.scale?.canvas) return;
        game.scale.getParentBounds();
        game.scale.refresh();
    });
    observer.observe(document.getElementById(config.parent));
    game.events.once(Phaser.Core.Events.DESTROY, () => observer.disconnect());
}
