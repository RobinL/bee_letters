import { AVAILABLE_SOUNDS } from '../config.js';
import { gridSize } from '../playLayout.js';
import { roundMemory } from '../roundMemory.js';

// Native buttons are sharp at any density, keyboard accessible and ready
// for the first choice while the Phaser code is still arriving.
export function soundPicker(onStart) {
    const menu = document.getElementById('menu');
    const grid = document.getElementById('sounds');
    const start = document.getElementById('start');
    const slots = document.querySelectorAll('#choices span');
    const status = document.getElementById('selection-status');
    const selected = new Set();
    let saved = roundMemory();

    function update() {
        const resume = !selected.size && saved;
        const choices = resume ? saved.round.letters : [...selected];
        for (const button of grid.children) {
            button.setAttribute('aria-pressed', selected.has(button.textContent));
        }
        slots.forEach((slot, i) => slot.textContent = choices[i] ?? '');
        start.disabled = choices.length !== 3;
        start.classList.toggle('resume', !!resume);
        start.querySelector('span').textContent = resume
            ? 'Continue ' + saved.round.matches.length + '/' + saved.total : 'Start game';
        status.textContent = (resume ? 'Continue with ' : choices.length + ' of 3 sounds selected. ') + choices.join(', ');
    }

    for (const sound of AVAILABLE_SOUNDS) {
        const button = document.createElement('button');
        button.classList.toggle('long', sound.length > 1);
        button.textContent = sound;
        button.addEventListener('click', () => {
            if (!selected.delete(sound)) {
                if (selected.size === 3) {
                    status.textContent = 'Tap a selected sound to change it.';
                    document.getElementById('choices').animate?.(
                        [{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'none' }],
                        { duration: 200 });
                    return;
                }
                selected.add(sound);
            }
            update();
        });
        grid.append(button);
    }
    new ResizeObserver(([{ contentRect: { width, height } }]) => {
        if (!width || !height) return;
        const { cell, columns } = gridSize(grid.clientWidth, height, AVAILABLE_SOUNDS.length);
        grid.style.setProperty('--cell', cell + 'px');
        // Keep the last row centred and the reading order left to right.
        grid.style.paddingInline = Math.max(0, (grid.clientWidth - columns * cell) / 2 - 0.25) + 'px';
    }).observe(grid, { box: 'border-box' });

    start.onclick = () => {
        if (start.disabled || menu.hidden) return;
        menu.hidden = true;
        if (!selected.size) onStart(saved.round.letters, saved.round);
        else onStart([...selected]);
    };
    update();

    return () => {
        saved = roundMemory();
        selected.clear();
        update();
        menu.hidden = false;
    };
}
