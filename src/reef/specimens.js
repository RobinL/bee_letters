// Register a colony only when it has finished growing. The card can then
// repeat the same brush strokes at print resolution, with the very same
// branches and colours as the one the child touched.
export function specimen(patch, depth, canvas, draw) {
    const { species, x, y, width, height } = patch;
    const item = {
        key: species, depth, x, y: y - height / 2, width, height, canvas,
        follow: () => item,
        portrait(ctx) {
            const scale = Math.min(324 / width, 181 / height);
            ctx.translate(180, 103 + height * scale / 2);
            ctx.scale(scale, scale);
            draw(ctx, 1);
        }
    };
    return item;
}

// Sample a tiny silhouette only for colonies beneath a tap. A finger in
// the fork of a fan can find the sponge behind it. The original painting
// stays available even when the magnified texture changes or is released.
export function colonyAt(items, x, y, mask) {
    const n = 32;
    let winner;
    for (const item of items) {
        const { width, height, canvas } = item;
        const u = (x - item.x) / width + 0.5;
        const v = (y - item.y) / height + 0.5;
        if (u < 0 || v < 0 || u >= 1 || v >= 1 || winner?.depth > item.depth) continue;
        if (!item.coverage) {
            // Twelve world units of clear margin surround each painting.
            mask.clearRect(0, 0, n, n);
            const dx = 12 * n / width, dy = 12 * n / height;
            mask.drawImage(canvas, -dx, -dy, n + 2 * dx, n + 2 * dy);
            const data = mask.getImageData(0, 0, n, n).data;
            item.coverage = new Uint8Array(n * n);
            for (let i = 0; i < n * n; i++) item.coverage[i] = data[i * 4 + 3];
        }
        if (item.coverage[Math.floor(v * n) * n + Math.floor(u * n)] > 44) winner = item;
    }
    return winner;
}

