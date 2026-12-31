export function setupMobileFullscreen() {
    const game = document.getElementById('game-container');
    const controls = document.getElementById('mobile-fullscreen');
    const button = document.getElementById('fullscreen-toggle');
    const label = document.getElementById('fullscreen-label');
    const help = document.getElementById('fullscreen-help');
    const message = document.getElementById('fullscreen-message');
    const openLink = document.getElementById('fullscreen-open');
    const appDisplay = matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
    const touchInput = matchMedia('(pointer: coarse) and (hover: none)');
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const mobileBrowser = appleMobile || navigator.userAgentData?.mobile || /Android|Mobile|Silk/.test(navigator.userAgent);
    const embedded = window.self !== window.top;
    openLink.href = window.location.href;

    const isFullscreen = () => (document.fullscreenElement ?? document.webkitFullscreenElement) === game;

    function update() {
        const active = isFullscreen();
        const mobile = mobileBrowser || (navigator.maxTouchPoints > 0 && touchInput.matches);
        const installed = appDisplay.matches || navigator.standalone;
        controls.hidden = !mobile || (!active && installed);
        label.textContent = active ? 'Exit full screen' : 'Full screen';
        help.hidden = true;
        button.setAttribute('aria-expanded', 'false');
    }

    function showHelp() {
        if (embedded && !isFullscreen()) {
            message.textContent = 'Open Bee Letters in its own tab to use full screen.';
            openLink.hidden = false;
        } else if (appleMobile && !isFullscreen()) {
            message.textContent = 'In Safari, tap Share, then Add to Home Screen. Turn on Open as Web App if offered, then launch Bee Letters from your Home Screen.';
        } else {
            message.textContent = 'Full screen is unavailable in this browser.';
        }
        help.hidden = false;
        button.setAttribute('aria-expanded', 'true');
    }

    // Phaser also listens on window. The browser button and its help
    // bubble should never tap a picture or letter underneath.
    for (const event of ['touchstart', 'mousedown']) {
        controls.addEventListener(event, e => e.stopPropagation());
    }
    button.addEventListener('click', async () => {
        if (!help.hidden) {
            update();
            return;
        }
        try {
            if (isFullscreen()) {
                const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
                await exit.call(document);
                return;
            }
            if (document.fullscreenEnabled && game.requestFullscreen) {
                await game.requestFullscreen({ navigationUI: 'hide' });
                return;
            }
            if (document.webkitFullscreenEnabled && game.webkitRequestFullscreen) {
                await game.webkitRequestFullscreen();
                return;
            }
        } catch {
            // The browser can reject fullscreen even when it exposes the API.
        }
        showHelp();
    });

    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    game.addEventListener('webkitfullscreenerror', showHelp);
    appDisplay.addEventListener?.('change', update);
    touchInput.addEventListener?.('change', update);
    update();
}
