import { registerSW } from 'virtual:pwa-register';
import { setupMobileFullscreen } from './fullscreen.js';
import { startMusic, stopMusic } from './music.js';
import { maps } from './maps.js';
import { preparePictures } from './assets/packs.js';
import paper from './assets/images/background/flower_background.png';

const maths = document.body.classList.contains('maths');
export function launch(picker, direct, voice) {
    // The update helper normally reloads the page when a new worker takes
    // over. In a quick round that would lose the one-use play link and any
    // matches made since opening it. Update in the background instead.
    if (direct && import.meta.env.PROD && import.meta.env.MODE !== 'offline' && 'serviceWorker' in navigator) {
        const installed = navigator.serviceWorker.controller;
        navigator.serviceWorker.register('./sw.js').then(registration => {
            // A second register() for the same URL may reuse the old worker
            // without checking the server when the last visit was recent.
            if (installed && !registration.installing) return registration.update();
        }).catch(() => {});
    } else registerSW();
    setupMobileFullscreen();
    document.documentElement.style.setProperty('--paper-texture', 'url("' + paper + '")');

    const loading = document.getElementById('loading-status');

    let current;
    function prepare(letters, settings) {
        const key = [settings.map, settings.background, ...letters].join('/');
        if (current?.key === key) return current.ready;
        const ready = Promise.all([
            import('./play.js').then(player => player.preparePlayer()),
            maps[settings.map].load(),
            preparePictures(settings, letters)
        ]).then(([player, { default: Landscape }, pictures]) => {
            if (current?.ready === ready) player.install(pictures, Landscape.brushes);
            return { player, Landscape };
        }).catch(error => {
            if (current?.ready === ready) current = null;
            throw error;
        });
        current = { key, ready };
        return ready;
    }

    // Don't start a map download when someone is still browsing the four
    // places. A first sound, a saved round or a direct link is enough.
    function warm(letters, settings) {
        if (maths || letters.length) prepare(letters, settings).catch(() => {});
        else import('./play.js').catch(() => {});
    }

    async function start(letters, settings, saved) {
        loading.hidden = false;
        loading.textContent = 'Getting your ' + maps[settings.map].name.toLowerCase() + ' ready…';
        startMusic();
        try {
            const { player, Landscape } = await prepare(letters, settings);
            player.startRound(letters, showMenu, saved, { ...settings, Landscape, voice });
        } catch (error) {
            console.error(error);
            stopMusic();
            loading.textContent = 'Couldn’t load the game. Check your connection.';
            const actions = document.createElement('div');
            actions.className = 'loading-actions';
            const retry = document.createElement('button');
            retry.textContent = 'Try again';
            retry.onclick = () => start(letters, settings, saved);
            const back = document.createElement('button');
            back.textContent = maths ? 'Settings' : 'Choose sounds';
            back.onclick = () => {
                loading.hidden = true;
                showMenu();
            };
            actions.append(retry, back);
            loading.append(actions);
            retry.focus();
        }
    }

    if (direct) {
        // A link starts a quick round once. Refreshing it later must still
        // offer Continue, including after switching to another place.
        const url = new URL(location.href);
        url.searchParams.delete('play');
        if (url.pathname.endsWith('/play.html')) url.pathname = url.pathname.slice(0, -'play.html'.length);
        history.replaceState(history.state, '', url);
    }
    const showMenu = picker(start, warm, direct);
}
