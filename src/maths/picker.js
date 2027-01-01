import { launch } from '../launch.js';
import { roundMemory } from '../roundMemory.js';
import { savedMaths, years } from './problems.js';
import { attachQuestions } from './questions.js';

function mathsPicker(start, warm) {
    const menu = document.getElementById('menu');
    const places = menu.querySelectorAll('#places button');
    const year = document.getElementById('year');
    const length = document.getElementById('length');
    const habitat = document.getElementById('habitat');
    const play = document.getElementById('start');
    const board = document.getElementById('board');
    document.getElementById('stage').prepend(board);
    board.setAttribute('aria-label', 'Explore your growing world');
    board.removeAttribute('aria-keyshortcuts');
    document.getElementById('back').setAttribute('aria-label', 'Back to settings');
    document.querySelector('#back span').textContent = 'Settings';
    document.querySelector('#leave [value=leave]').textContent = 'Change settings';

    years.forEach((value, i) => year.add(new Option(i ? 'Year ' + i : 'Reception', value)));
    let saved = roundMemory(undefined, savedMaths);
    let map = saved?.map ?? 'garden';
    year.value = saved?.year ?? 'reception';
    length.value = saved?.total ?? 9;
    habitat.value = saved?.background ?? 'river';

    function settings() {
        return { map, background: map === 'jungle' ? habitat.value : undefined,
            maths: { year: year.value, total: Number(length.value), attach: attachQuestions } };
    }

    function resume() {
        const { background, maths } = settings();
        return saved && saved.map === map && saved.background === background &&
            saved.year === maths.year && saved.total === maths.total;
    }

    function update() {
        for (const button of places) button.setAttribute('aria-pressed', button.dataset.map === map);
        habitat.parentElement.hidden = map !== 'jungle';
        play.querySelector('span').textContent = resume()
            ? 'Continue ' + saved.matches.length + '/' + saved.total : 'Start game';
        warm([], settings());
    }

    for (const button of places) button.onclick = () => {
        map = button.dataset.map;
        update();
    };
    year.onchange = length.onchange = habitat.onchange = update;
    play.onclick = () => {
        menu.hidden = true;
        start([], settings(), resume() ? saved : null);
    };
    update();
    return () => {
        saved = roundMemory(undefined, savedMaths);
        update();
        menu.hidden = false;
        play.focus();
    };
}

launch(mathsPicker);
