import { previewSound } from '../voice.js';
import { AVAILABLE_SOUNDS } from '../config.js';
import { gridSize } from '../playLayout.js';
import { roundMemory } from '../roundMemory.js';

// Native buttons are sharp at any density, keyboard accessible and ready
// for the first choice while the Phaser code is still arriving.
export function soundPicker(onStart, onPrepare, direct) {
    const menu = document.getElementById('menu');
    const grid = document.getElementById('sounds');
    const start = document.getElementById('start');
    const slots = document.querySelectorAll('#choices span');
    const status = document.getElementById('selection-status');
    const selected = new Set();
    const places = document.querySelectorAll('#places button');
    const length = document.getElementById('length');
    const habitat = document.getElementById('habitat');
    let saved = roundMemory();
    let map = direct?.map ?? saved?.round.map ?? 'garden';
    habitat.value = direct?.background ?? saved?.round.background ?? 'river';
    length.value = direct || saved?.round.quick ? 'quick' : 'all';

    function settings() {
        return { map, quick: length.value === 'quick', background: map === 'jungle' ? habitat.value : undefined };
    }

    function canResume() {
        return !selected.size && saved && map === (saved.round.map ?? 'garden')
            && settings().quick === !!saved.round.quick && settings().background === saved.round.background;
    }

    for (const button of places) {
        button.onclick = () => {
            map = button.dataset.map;
            update();
        };
    }
    length.onchange = habitat.onchange = update;

    function update() {
        for (const button of places) button.setAttribute('aria-pressed', button.dataset.map === map);
        habitat.hidden = map !== 'jungle';
        const resume = canResume();
        const choices = resume ? saved.round.letters : [...selected];
        onPrepare(choices, settings());
        for (const button of grid.children) {
            button.setAttribute('aria-pressed', selected.has(button.textContent));
        }
        slots.forEach((slot, i) => slot.textContent = choices[i] ?? '');
        clear.hidden = !selected.size;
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
                previewSound(sound);
            } else previewSound();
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

    const clear = document.getElementById('clear');
    clear.onclick = () => {
        previewSound();
        selected.clear();
        update();
    };
    start.onclick = () => {
        if (start.disabled || menu.hidden) return;
        previewSound();
        menu.hidden = true;
        const round = canResume() ? saved.round : null;
        if (round) round.letters.forEach(letter => selected.add(letter));
        onStart([...selected], settings(), round);
    };
    if (direct) {
        menu.hidden = true;
        ['s', 'a', 't'].forEach(letter => selected.add(letter));
        queueMicrotask(() => onStart([...selected], settings(), null));
    } else update();

    return () => {
        saved = roundMemory();
        if (saved) selected.clear();
        update();
        menu.hidden = false;
    };
}
