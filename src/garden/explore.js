import { GARDEN_HEIGHT, GARDEN_WIDTH } from './planting.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));

// In portrait the close view fills the screen from the sky to the front
// border. Drag along the fence to see the rest. On wider screens both axes
// are available. Never show the letter column or leave the painted area.
export function closeView(aspect, x, y) {
    const height = Math.min(GARDEN_HEIGHT, 742 / aspect);
    const width = height * aspect;
    return {
        width, height,
        x: clamp(x, width / 2, GARDEN_WIDTH - width / 2),
        y: clamp(y, height / 2, GARDEN_HEIGHT - height / 2)
    };
}

export const prompts = {
    borders: 'Tap a flower or the cat by the shed',
    blossom: 'Tap the blossoms or hatch the eggs in the nest',
    orchard: 'Tap the fruit to fill the basket',
    pond: 'Tap the pond to call a fish',
    windmill: 'Tap the sails to make a breeze'
};

// The same camera and the same living plants serve both views. Panning
// doesn't allocate a second garden, snapshot or full-screen canvas.
export function explore(scene, button, restore, active = () => true, changed = () => {}) {
    const camera = scene.cameras.main;
    const input = scene.input;
    let view, held;

    function show(x, y) {
        view = closeView(camera.width / camera.height, x, y);
        camera.setZoom(camera.width / view.width, camera.height / view.height)
            .centerOn(scene.garden.offsetX + view.x, view.y);
        camera.preRender();
    }

    function indicate() {
        const title = view ? 'Show the whole ' + (scene.place?.name.toLowerCase() ?? 'garden') : 'Look closer';
        button.title = title;
        button.setAttribute('aria-label', title);
        button.setAttribute('aria-pressed', String(!!view));
        scene.game.canvas.style.cursor = view ? 'grab' : '';
    }

    function reset() {
        if (!view) return;
        view = held = null;
        restore();
        indicate();
        changed();
    }

    indicate();
    button.onclick = () => {
        if (view) return reset();
        // The focus of each painting lies slightly left of the centre.
        show(619, scene.chapter === 'windmill' || scene.finishedWith === 'windmill' ? 282 : 325);
        indicate();
        changed();
    };

    input.on('pointerdown', pointer => {
        if (!active() || held) return;
        held = { pointer, x: pointer.x, y: pointer.y, view };
    });
    input.on('pointermove', pointer => {
        if (pointer !== held?.pointer || !held.view) return;
        const dx = pointer.x - held.x, dy = pointer.y - held.y;
        if (Math.hypot(dx, dy) < 8) return;
        held.moved = true;
        show(held.view.x - dx / camera.zoomX, held.view.y - dy / camera.zoomY);
        changed();
    });
    input.on('pointerup', pointer => {
        if (pointer !== held?.pointer) return;
        const tap = !held.moved && pointer.event?.type !== 'touchcancel';
        held = null;
        if (tap && active() && !scene.paused) {
            const { x, y } = camera.getWorldPoint(pointer.x, pointer.y);
            const garden = scene.garden;
            if (!garden.cat?.tap(x, y) && !garden.ending?.tap?.(x, y)) garden.wildlife?.tap?.(x, y);
        }
    });
    input.on('pointerupoutside', () => { held = null; });
    scene.events.once('shutdown', () => {
        button.onclick = null;
        scene.game.canvas.style.cursor = '';
    });

    return {
        resize() {
            held = null;
            if (view) show(view.x, view.y);
        },
        reset,
        get zoomed() { return !!view; }
    };
}
