// Use actual display pixels on a capable computer. Safari doesn't report
// deviceMemory, so an absent hint isn't evidence of a low-memory device.
// Keep the small-screen path for phones, including in landscape.
export function richDisplay(box, device = globalThis.window) {
    if (!device || Math.min(box.width, box.height) < 540) return false;
    const { hardwareConcurrency, deviceMemory } = device.navigator;
    if (deviceMemory && deviceMemory < 4) return false;
    const touch = device.matchMedia('(pointer: coarse)').matches;
    if (touch) return hardwareConcurrency >= 8 && Math.min(box.width, box.height) >= 720;
    return !hardwareConcurrency || hardwareConcurrency >= 4;
}

const largeSurface = 4096 * 2304;
const phoneSurface = 1850000;

function pixels(width, height, resolution, cap, maxEdge) {
    const scale = Math.min(resolution, maxEdge / Math.max(width, height), Math.sqrt(cap / (width * height)));
    return {
        width: Math.max(2, 2 * Math.round(width * scale / 2)),
        height: Math.max(2, 2 * Math.round(height * scale / 2))
    };
}

// Keep the artwork and hit tests in garden coordinates. For example a
// 1512-point window at 2x needs a 3024px board, not a 1792px one.
export function surface(width, height, box, density = window.devicePixelRatio, rich = richDisplay(box)) {
    const fit = Math.min(box.width / width, box.height / height);
    const phone = Math.min(box.width, box.height) < 540;
    const resolution = phone ? Math.min(1, fit * Math.min(2, Math.max(1.5, density)))
        : Math.max(1, fit * Math.min(2, density));
    const size = pixels(width, height, resolution, rich ? largeSurface : phoneSurface, rich ? 4096 : 3072);
    const scale = size.width / width;
    // Round upwards to a quarter-step. Paint the normal artwork just once
    // at this resolution and reuse it underneath any extra zoom layers.
    const paintScale = phone ? 0.75 : rich && scale > 1.1 ? Math.min(2, Math.ceil(scale * 4) / 4) : 1;
    return { ...size, fit, paintScale, density: Math.min(scale, paintScale) };
}

export function closeSurface(width, height, density = window.devicePixelRatio, rich = richDisplay({ width, height })) {
    const cap = rich ? largeSurface : Math.min(width, height) < 540 ? phoneSurface : 3000000;
    return pixels(width, height, Math.min(Math.max(1, density), 2), cap, rich ? 4096 : 3072);
}

// A window can grow or move to a different screen halfway through a round.
// Reuse the close-up painters for any newly missing resolution.
export function normalView(scene, size, width, height, left = 0) {
    const { density } = size;
    scene.displayDensity = density;
    // In close view explorer.resize() owns the canvas. Allocating a board
    // first would resize the WebGL drawing buffer twice on every frame.
    if (scene.explorer?.zoomed) return;
    fitCamera(scene, size, width, height, left);
    if (!scene.garden) return;
    const sharpen = density > 1.1 && size.paintScale > scene.garden.paintScale;
    scene.detail?.focus(sharpen ? { x: left + width / 2, y: height / 2, width, height, density } : null);
}

// Use the actual space left after browser chrome and the safe area. Changing
// orientation adjusts the camera and input transform without restarting play.
export function fitCamera(scene, size, width, height, left = 0) {
    // The ResizeObserver can beat Phaser's next bounds poll, especially
    // if the tour is paused. Fit the CSS canvas to this orientation now.
    scene.scale.getParentBounds();
    if (scene.scale.width !== size.width || scene.scale.height !== size.height) {
        scene.scale.setGameSize(size.width, size.height);
    } else scene.scale.refresh();
    scene.cameras.main.setSize(size.width, size.height)
        .setZoom(size.width / width, size.height / height)
        .centerOn(left + width / 2, height / 2);
    // getWorldPoint uses the last rendered matrix. A touch can reach
    // WebKit between this resize and the first frame at the new scale.
    scene.cameras.main.preRender();
}

export function watchSize(scene, element, layout) {
    let w = 0, h = 0, ratio, monitor;
    const resize = () => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        if (!width || !height) return;
        if (ratio !== window.devicePixelRatio) {
            ratio = window.devicePixelRatio;
            monitor?.removeEventListener('change', resize);
            monitor = window.matchMedia('(resolution: ' + ratio + 'dppx)');
            monitor.addEventListener('change', resize);
        } else if (w === width && h === height) return;
        w = width;
        h = height;
        layout({ width, height });
    };
    resize();
    // Some Chromium display changes update devicePixelRatio without
    // resizing the window or firing a media-query event. A playing scene
    // can catch these too, without polling the layout or starting a timer.
    let nextCheck = 0;
    function checkDisplay(time) {
        if (time < nextCheck) return;
        nextCheck = time + 500;
        if (ratio !== window.devicePixelRatio) resize();
    }
    scene.events.on('preupdate', checkDisplay);
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    scene.events.once('shutdown', () => {
        scene.events.off('preupdate', checkDisplay);
        observer.disconnect();
        monitor?.removeEventListener('change', resize);
    });
}
