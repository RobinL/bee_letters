import { GARDEN_HEIGHT, GARDEN_WIDTH } from './planting.js';
import { fitCamera, closeSurface } from '../display.js';

const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
const limit = 3.6;
const step = 1.42;

// Factor 1 is the widest view that fills the board without showing the
// letter strip. Preserve the point under the fingers until we hit an edge.
export function closeView(aspect, x, y, factor, u = 0.5, v = 0.5) {
    const full = Math.min(GARDEN_HEIGHT, GARDEN_WIDTH / aspect);
    const zoom = clamp(factor ?? full / Math.min(GARDEN_HEIGHT, 742 / aspect), 1, limit);
    const height = full / zoom;
    const width = height * aspect;
    return {
        width, height, zoom,
        x: clamp(x + (0.5 - u) * width, width / 2, GARDEN_WIDTH - width / 2),
        y: clamp(y + (0.5 - v) * height, height / 2, GARDEN_HEIGHT - height / 2)
    };
}

export const prompts = {
    borders: 'Tap a flower or the cat by the shed',
    blossom: 'Tap the blossoms or hatch the eggs in the nest',
    orchard: 'Tap the fruit to fill the basket',
    pond: 'Tap the pond to call a fish',
    windmill: 'Tap the sails to make a breeze'
};

export function explore(scene, button, restore, active = () => true, changed = () => {}) {
    const camera = scene.cameras.main;
    const { input, game: { canvas } } = scene;
    const more = document.getElementById('closer');
    const less = document.getElementById('wider');
    const events = new AbortController();
    let view, held, pinch, subject;

    function indicate() {
        const title = !view ? 'Look closer' : scene.items?.length ? 'Resume matching'
            : 'Show the whole ' + (scene.place?.name.toLowerCase() ?? 'garden');
        button.title = title;
        button.setAttribute('aria-label', title);
        button.setAttribute('aria-pressed', String(!!view));
        canvas.style.cursor = view ? 'grab' : '';
        if (more) {
            more.hidden = less.hidden = !view;
            more.disabled = view?.zoom >= limit;
        }
    }

    function fit() {
        const board = canvas.parentElement;
        const size = closeSurface(board.clientWidth, board.clientHeight);
        fitCamera(scene, size, size.width, size.height);
    }

    function show(x, y, factor, at) {
        subject = null;
        const entering = !view;
        if (entering) {
            scene.resetInput?.();
            button.setAttribute('aria-pressed', 'true');
            fit();
        }
        const p = entering && at ? point(at.clientX, at.clientY) : at;
        view = closeView(camera.width / camera.height, x, y, factor, p?.u, p?.v);
        const centre = scene.garden.offsetX + view.x;
        camera.setZoom(camera.width / view.width, camera.height / view.height).centerOn(centre, view.y);
        camera.preRender();
        scene.detail?.focus({ ...view, x: centre, density: camera.zoomX });
        if (entering) {
            scene.garden.wildlife?.detail?.(2);
            scene.garden.guide?.arrange();
            scene.garden.channel?.();
            indicate();
            scene.showHint?.();
        } else if (more && more.disabled !== (view.zoom >= limit)) more.disabled = view.zoom >= limit;
        changed();
        return p;
    }

    function reset() {
        if (!view) return;
        view = held = pinch = subject = null;
        scene.detail?.focus(null);
        scene.garden.wildlife?.detail?.(1);
        scene.garden.guide?.close();
        indicate();
        restore();
        if (canvas.parentElement.id === 'board') canvas.parentElement.focus({ preventScroll: true });
        changed();
    }

    // A subject near an edge cannot sit in the middle of the widest
    // view. Keep its real position across button zooms and rotations.
    // A pan, wheel or pinch calls show directly, releasing that focus.
    function focus(x, y, factor) {
        show(x, y, factor);
        subject = { x, y };
    }

    function open() {
        if (scene.leaving || !scene.garden) return;
        // The centre is kept clear for matching. Frame the latest
        // reward during play and a discovery once the tray is empty.
        const target = (scene.items?.length || (scene.maths && !scene.gameComplete)) ? scene.garden.lookAt : scene.garden.ending?.closeUp?.();
        scene.garden.guide?.close();
        const mill = scene.chapter === 'windmill' || scene.finishedWith === 'windmill';
        if (Number.isFinite(target?.x) && Number.isFinite(target.y)) focus(target.x, target.y);
        else focus(scene.map === 'reef' ? 672 : 619, mill ? 282 : 325);
    }

    function adjust(factor) {
        if (!view) return open();
        scene.garden.guide?.stop();
        if (view.zoom <= 1.01 && factor < 1) return reset();
        const { x, y } = subject ?? view;
        focus(x, y, view.zoom * factor);
    }

    indicate();
    button.onclick = () => view ? reset() : open();
    if (more) {
        more.onclick = () => adjust(step);
        less.onclick = () => adjust(1 / step);
    }

    function point(clientX, clientY) {
        const rect = canvas.getBoundingClientRect();
        // Some WebKit gesture events only report a scale. Use the last
        // pointer position on the canvas in that case.
        if (clientX == null || clientY == null) {
            const pointer = input.activePointer;
            clientX = rect.left + rect.width * (pointer ? pointer.x / camera.width : 0.5);
            clientY = rect.top + rect.height * (pointer ? pointer.y / camera.height : 0.5);
        }
        return { clientX, clientY, u: (clientX - rect.left) / rect.width, v: (clientY - rect.top) / rect.height };
    }

    function anchor({ u, v }) {
        const { x, y } = camera.getWorldPoint(u * camera.width, v * camera.height);
        return { x: x - scene.garden.offsetX, y };
    }

    const zoomEvents = { passive: false, signal: events.signal };
    canvas.addEventListener('wheel', e => {
        if (pinch?.at && e.ctrlKey) return e.preventDefault();
        if (scene.leaving || !e.deltaY || held || pinch || e.metaKey) return;
        if (!view && e.deltaY > 0) return;
        e.preventDefault();
        if (view?.zoom === limit && e.deltaY < 0) return;
        scene.garden.guide?.stop();
        const at = point(e.clientX, e.clientY);
        const { x, y } = anchor(at);
        const amount = clamp(e.deltaY * (e.deltaMode ? 18 : 1), -160, 160);
        const zoom = (view?.zoom ?? 1) * Math.exp(-amount * (e.ctrlKey ? 0.009 : 0.0022));
        if (zoom < 0.98) return reset();
        show(x, y, zoom, at);
    }, zoomEvents);

    // Mac Safari reports a cumulative scale from the start of a trackpad
    // pinch. iOS also emits these events alongside the two touches below.
    if (!window.navigator.maxTouchPoints) {
        canvas.addEventListener('gesturestart', e => {
            if (scene.leaving || held || pinch) return;
            e.preventDefault();
            const at = point(e.clientX, e.clientY);
            pinch = { ...anchor(at), at, zoom: view?.zoom ?? 1 };
            scene.garden.guide?.stop();
        }, zoomEvents);
        canvas.addEventListener('gesturechange', e => {
            if (!pinch?.at || scene.leaving) return;
            e.preventDefault();
            if (!Number.isFinite(e.scale) || e.scale <= 0) return;
            const zoom = pinch.zoom * e.scale;
            if (!view && zoom <= 1.01) return;
            if (zoom < 0.98) return reset();
            if (view?.zoom === clamp(zoom, 1, limit)) return;
            // Entering resizes the canvas. Keep the updated fractions
            // without measuring the board again on each scale change.
            pinch.at = show(pinch.x, pinch.y, zoom, pinch.at);
        }, zoomEvents);
        canvas.addEventListener('gestureend', e => {
            if (!pinch?.at) return;
            e.preventDefault();
            pinch = null;
        }, zoomEvents);
    }

    // Use client coordinates for a pinch. Both fingers arrive together and
    // the canvas can resize under them when the close view first opens.
    function span(touches) {
        const [a, b] = touches;
        return { ...point((a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2),
            distance: Math.max(1, Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY)) };
    }
    const capture = { capture: true, passive: true, signal: events.signal };
    canvas.addEventListener('touchstart', e => {
        if (scene.leaving || e.targetTouches.length !== 2) return;
        held = null;
        scene.resetInput?.();
        scene.garden.guide?.stop();
        const p = span(e.targetTouches);
        pinch = { ...anchor(p), start: p.distance, zoom: view?.zoom ?? 1, open: !!view };
    }, capture);
    canvas.addEventListener('touchmove', e => {
        if (!pinch || e.targetTouches.length !== 2) return;
        const p = span(e.targetTouches);
        if (!pinch.open && !view && p.distance < pinch.start + 7) return;
        const zoom = pinch.zoom * p.distance / pinch.start;
        if (zoom < 0.8) return reset();
        show(pinch.x, pinch.y, zoom, p);
    }, capture);
    function release(e) {
        if (e.targetTouches.length < 2) pinch = null;
    }
    canvas.addEventListener('touchend', release, capture);
    canvas.addEventListener('touchcancel', release, capture);

    window.addEventListener('keydown', event => {
        if (scene.leaving || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey ||
            document.querySelector('dialog[open]') || event.target.closest?.('input,select,textarea,[contenteditable]')) return;
        const key = event.key;
        if (key === '+' || key === '=') adjust(step);
        else if (!view) return;
        else if (key === 'Escape' || key === '0') reset();
        else if (key === '-') adjust(1 / step);
        else {
            const move = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[key];
            if (!move) return;
            scene.garden.guide?.stop();
            show(view.x + move[0] * view.width * 0.14, view.y + move[1] * view.height * 0.14, view.zoom);
        }
        event.preventDefault();
    }, { signal: events.signal });

    input.on('pointerdown', pointer => {
        if (pinch || held || scene.leaving || (!view && !active())) return;
        const ratio = camera.width / canvas.getBoundingClientRect().width;
        held = { pointer, x: pointer.x, y: pointer.y, view, threshold: ratio * (pointer.wasTouch ? 8 : 4) };
        if (scene.garden.guide) {
            const p = camera.getWorldPoint(pointer.x, pointer.y);
            scene.garden.guide.down(p.x, p.y);
        }
        if (view) canvas.style.cursor = 'grabbing';
        else if (scene.garden.ending?.sweep) {
            held.sweep = scene.garden.ending.sweep;
            held.radius = clamp(10 * ratio, 12, 36);
        }
    });

    function move(pointer) {
        if (!held || pinch || pointer !== held.pointer) return;
        const dx = pointer.x - held.x, dy = pointer.y - held.y;
        if (Math.hypot(dx, dy) < (held.moved ? 1 : held.threshold)) return;
        held.moved = true;
        if (held.view) {
            scene.garden.guide?.stop();
            show(held.view.x - dx / camera.zoomX, held.view.y - dy / camera.zoomY, held.view.zoom);
        } else if (held.sweep && !scene.paused && active()) {
            const a = camera.getWorldPoint(held.x, held.y);
            const b = camera.getWorldPoint(pointer.x, pointer.y);
            held.sweep(a, b, held.radius);
            held.x = pointer.x;
            held.y = pointer.y;
        }
    }
    input.on('pointermove', move);
    input.on('pointerup', pointer => {
        if (pointer !== held?.pointer) return;
        const cancelled = pointer.wasCanceled || pointer.event?.type === 'touchcancel';
        if (!cancelled) move(pointer);
        const tap = held && !held.moved && !cancelled;
        held = null;
        if (view) canvas.style.cursor = 'grab';
        if (tap && !scene.paused && (active() || (view && scene.map === 'reef'))) {
            const { x, y } = camera.getWorldPoint(pointer.x, pointer.y);
            const garden = scene.garden;
            if (!garden.cat?.tap(x, y) && !garden.ending?.tap?.(x, y)) garden.wildlife?.tap?.(x, y);
        }
    });

    function cancel() {
        held = pinch = null;
        if (view) canvas.style.cursor = 'grab';
    }
    input.on('pointerupoutside', cancel);
    window.addEventListener('blur', cancel, { signal: events.signal });
    scene.events.once('shutdown', () => {
        events.abort();
        button.onclick = null;
        if (more) more.onclick = less.onclick = null;
        canvas.style.cursor = '';
    });

    return {
        resize() {
            // The tour may grow to fill the phone on entry. Its observer
            // reports that same resize after the gesture has already begun.
            if (view && !scene.layout) {
                const board = canvas.parentElement;
                const size = closeSurface(board.clientWidth, board.clientHeight);
                if (size.width === canvas.width && size.height === canvas.height) return;
            }
            cancel();
            if (view) {
                fit();
                const { x, y } = subject ?? view;
                focus(x, y, view.zoom);
            }
        },
        reset, focus,
        get view() { return view; },
        get zoomed() { return !!view; },
        get panning() { return !!pinch || !!held?.moved; }
    };
}
