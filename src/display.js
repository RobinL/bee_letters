// Keep the artwork and hit tests in garden coordinates. On small screens
// we need at most two physical pixels for each CSS pixel, even with DPR 3+.
export function surface(width, height, box, density = window.devicePixelRatio) {
    const fit = Math.min(box.width / width, box.height / height);
    const phone = Math.min(box.width, box.height) < 540;
    const resolution = phone ? Math.min(1, fit * Math.min(2, Math.max(1.5, density)))
        : Math.max(1, fit * Math.min(2, density));
    const scale = Math.min(resolution, Math.sqrt(1850000 / (width * height)));
    return {
        width: Math.max(2, 2 * Math.round(width * scale / 2)),
        height: Math.max(2, 2 * Math.round(height * scale / 2)),
        paintScale: phone ? 0.75 : 1, fit
    };
}

// Fill the available area in inspection mode, including the margins
// normally reserved for the wide letter board. Resize only on entry and
// rotation, never during a pinch. Keep the framebuffer within mobile limits.
export function closeSurface(width, height, density = window.devicePixelRatio) {
    const cap = Math.min(width, height) < 540 ? 1850000 : 3000000;
    const scale = Math.min(Math.max(1, density), 2, 3072 / Math.max(width, height),
        Math.sqrt(cap / (width * height)));
    return {
        width: Math.max(2, 2 * Math.round(width * scale / 2)),
        height: Math.max(2, 2 * Math.round(height * scale / 2))
    };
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
    let w = 0, h = 0;
    const resize = () => {
        const width = element.clientWidth;
        const height = element.clientHeight;
        if (!width || !height || (w === width && h === height)) return;
        w = width;
        h = height;
        layout({ width, height });
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    scene.events.once('shutdown', () => observer.disconnect());
}
