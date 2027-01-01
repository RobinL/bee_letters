import { nextProblem, correct } from './problems.js';

export function attachQuestions(scene, { year, total }) {
    const form = document.getElementById('sum');
    const question = document.getElementById('question');
    const input = document.getElementById('answer');
    const feedback = document.getElementById('feedback');
    const pad = document.getElementById('keypad');
    const result = document.getElementById('result');
    const { round } = scene;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    round.year = year;
    round.total = total;
    round.problem ??= nextProblem(year);

    function focus() {
        if (!form.hidden && !scene.leaving) input.focus({ preventScroll: true });
    }

    function showProblem() {
        const text = round.problem.expression.replaceAll(' - ', ' − ').replace(/ = \?$/, '');
        question.textContent = text + (text.endsWith('?') ? '' : ' =');
        form.classList.toggle('long', text.length > 12);
        form.classList.toggle('wide', text.length > 7 || round.problem.answer.length > 4);
        input.value = '';
        input.readOnly = false;
        feedback.textContent = '';
        delete form.dataset.state;
        focus();
    }

    function edit(key) {
        if (input.readOnly) return;
        let start = input.selectionStart;
        const end = input.selectionEnd;
        if (key === '⌫') {
            if (start === end) start = Math.max(0, start - 1);
            key = '';
        }
        if (input.value.length - end + start + key.length > input.maxLength) return;
        input.setRangeText(key, start, end, 'end');
        input.dispatchEvent(new Event('input'));
        focus();
    }

    pad.replaceChildren();
    for (const key of '123456789.0⌫') {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = key;
        if (key === '⌫') button.setAttribute('aria-label', 'Delete digit');
        button.onclick = () => edit(key);
        pad.append(button);
    }
    const check = document.createElement('button');
    check.type = 'submit';
    check.textContent = 'Check answer';
    pad.append(check);
    pad.addEventListener('pointerdown', event => event.preventDefault(), options);
    input.addEventListener('input', () => {
        input.value = input.value.replace(',', '.').replace(/[^0-9.]/g, '');
        feedback.textContent = '';
        delete form.dataset.state;
    }, options);
    // Keep physical keyboards working after using zoom or a toolbar button.
    window.addEventListener('keydown', event => {
        if (form.hidden || scene.leaving || event.ctrlKey || event.metaKey || event.altKey ||
            event.target.closest?.('input,select,textarea,dialog')) return;
        if (/^[0-9.]$/.test(event.key)) {
            event.preventDefault();
            edit(event.key);
        } else if (event.key === 'Enter' && !event.target.closest?.('button')) {
            event.preventDefault();
            form.requestSubmit();
        }
    }, options);
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (form.hidden || scene.leaving || input.readOnly) return;
        focus();
        if (!input.value) return;
        if (!correct(round.problem, input.value)) {
            form.dataset.state = 'retry';
            feedback.textContent = 'Try again';
            input.select();
            return;
        }
        form.dataset.state = 'right';
        feedback.textContent = 'Well done!';
        input.readOnly = true;
        if (round.matches.length + 1 < total) {
            round.problem = nextProblem(year, round.problem.expression);
            scene.time.delayedCall(500, showProblem);
        }
        scene.solveProblem();
    }, options);
    form.hidden = false;
    showProblem();

    return {
        display(zoom, hint) {
            const wasHidden = form.hidden;
            form.hidden = zoom || scene.gameComplete;
            result.hidden = zoom || !scene.gameComplete;
            if (!result.hidden) {
                result.querySelector('h2').textContent = scene.garden.message ?? scene.place.title;
                result.querySelector('p').textContent = hint;
            }
            if (wasHidden && !form.hidden) queueMicrotask(focus);
        },
        destroy() {
            controller.abort();
            pad.replaceChildren();
            form.hidden = result.hidden = true;
        }
    };
}
