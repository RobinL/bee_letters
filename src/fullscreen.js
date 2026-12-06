export function setupMobileFullscreen() {
    const game = document.getElementById('game-container');
    const controls = document.getElementById('mobile-fullscreen');
    const button = document.getElementById('fullscreen-toggle');
    const message = document.getElementById('fullscreen-message');
    const appDisplay = matchMedia('(display-mode: standalone), (display-mode: fullscreen)');
    const appleMobile = /iPad|iPhone|iPod/.test(navigator.userAgent)
        || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const mobile = appleMobile || navigator.userAgentData?.mobile || /Android|Mobile|Silk/.test(navigator.userAgent);

    const request = document.fullscreenEnabled && game.requestFullscreen
        ? () => game.requestFullscreen({ navigationUI: 'hide' })
        : document.webkitFullscreenEnabled && game.webkitRequestFullscreen
            ? () => game.webkitRequestFullscreen()
            : null;

    const isFullscreen = () => (document.fullscreenElement ?? document.webkitFullscreenElement) === game;

    function update() {
        const active = isFullscreen();
        controls.hidden = !mobile || (!active && (appDisplay.matches || navigator.standalone || (!request && !appleMobile)));
        button.textContent = active ? 'Exit full screen' : 'Full screen';
        message.hidden = true;
    }

    button.addEventListener('click', async () => {
        try {
            if (isFullscreen()) {
                const exit = document.exitFullscreen ?? document.webkitExitFullscreen;
                await exit.call(document);
                return;
            }
            if (request) {
                await request();
                return;
            }
        } catch {
            // The browser can reject fullscreen even when it exposes the API.
        }

        message.textContent = appleMobile && !isFullscreen()
            ? 'In Safari, tap Share, then Add to Home Screen. Open Bee Letters from there.'
            : 'Full screen couldn’t be changed in this browser.';
        message.hidden = false;
    });

    document.addEventListener('fullscreenchange', update);
    document.addEventListener('webkitfullscreenchange', update);
    appDisplay.addEventListener('change', update);
    update();
}
