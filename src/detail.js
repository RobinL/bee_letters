import { painting, releasePainting } from './garden/painting.js';

// A drawing has the same pivot, occupied rectangle and moving parent at
// either resolution. Keep its ordinary texture for instant pans and zoom
// out. Redraw the original strokes only for the parts in the close view.
export function detailSize(width, height, density) {
    const scale = Math.min(Math.ceil(density * 2) / 2, 3,
        2048 / Math.max(width, height), Math.sqrt(1750000 / (width * height)));
    return { scale, pixels: Math.ceil(width * scale) * Math.ceil(height * scale) };
}

export function detailCache(scene) {
    const entries = new Set();
    let view, dirty, pending = [], pixels = 0, sequence = 0;

    function release(entry, restore = true) {
        if (!entry.high) return;
        if (restore) entry.swap(entry.base, 1);
        releasePainting(scene.textures, entry.high.key);
        pixels -= entry.cost;
        entry.high = null;
    }

    function track(image, draw, geometry) {
        const base = image.texture.key;
        const { width, height, scaleX, scaleY, originX, originY } = image;
        // Use the actual (rounded) extent of the original canvas.
        const w = geometry?.width ?? width * scaleX;
        const h = geometry?.height ?? height * scaleY;
        const swap = geometry?.swap ?? (key => {
            image.setTexture(key).setOrigin(originX, originY).setDisplaySize(w, h);
        });
        const entry = { image, draw, w, h, base, swap, bounds: geometry?.bounds, ready: false };
        entries.add(entry);
        image.once('destroy', () => {
            entries.delete(entry);
            release(entry, false);
            dirty = true;
        });
        // Never re-run the game's onComplete callbacks from a repaint.
        // In particular, picking fruit must invalidate its previous image.
        return ready => {
            if (!ready && !entry.ready) return;
            release(entry);
            entry.ready = ready;
            dirty = true;
        };
    }

    function focus(next) {
        if (view && next && view.density === next.density && view.width === next.width &&
            view.height === next.height && Math.abs(next.x - view.x) < 14 && Math.abs(next.y - view.y) < 14) return;
        view = next;
        dirty = true;
        if (view) return;
        for (const entry of entries) release(entry);
        pending = [];
    }

    function plan() {
        dirty = false;
        const { x, y, width, height, density } = view;
        const nearby = [];
        for (const entry of entries) {
            if (!entry.ready) continue;
            const { image, w, h } = entry;
            const box = entry.bounds ?? image.getBounds();
            const dx = Math.abs(x - box.x - box.width / 2);
            const dy = Math.abs(y - box.y - box.height / 2);
            if (dx > (width + box.width) / 2 + 22 || dy > (height + box.height) / 2 + 22 ||
                !image.visible || image.parentContainer?.visible === false) {
                release(entry);
                continue;
            }
            entry.distance = (dx / width) ** 2 + (dy / height) ** 2;
            entry.size = detailSize(w, h, density);
            nearby.push(entry);
        }
        nearby.sort((a, b) => a.distance - b.distance);
        pending = [];
        // Cap the sum of the backing stores, not the number of objects.
        // One large tree may need as much memory as fifty little flowers.
        let budget = scene.garden.paintScale < 1 ? 4200000 : 7500000;
        for (const entry of nearby) {
            const { scale, pixels } = entry.size;
            if (pixels > budget || scale <= scene.garden.paintScale) {
                release(entry);
                continue;
            }
            budget -= pixels;
            if (!entry.high || entry.scale !== scale) pending.push(entry);
        }
        pending.reverse();
    }

    function update() {
        if (!view) return;
        if (dirty) plan();
        if (!pending.length) return;
        const start = performance.now();
        let uploaded = 0;
        do {
            const entry = pending.pop();
            const { scale, pixels: cost } = entry.size;
            release(entry);
            const high = painting(scene.textures, 'detail-' + sequence++, entry.w, entry.h, scale);
            const ctx = high.context;
            ctx.imageSmoothingQuality = 'high';
            // The rounded-up edge must land exactly on the old edge.
            ctx.setTransform(ctx.canvas.width / entry.w, 0, 0, ctx.canvas.height / entry.h, 0, 0);
            entry.draw(ctx);
            high.refresh();
            entry.swap(high.key, scale);
            Object.assign(entry, { high, scale, cost });
            pixels += cost;
            uploaded += cost;
        } while (pending.length && uploaded < 260000 && performance.now() - start < 2.5);
        if (pending.length && scene.paused) scene.redraw?.();
    }

    scene.events.on('postupdate', update);
    scene.events.once('shutdown', () => {
        scene.events.off('postupdate', update);
        for (const entry of entries) release(entry, false);
        entries.clear();
        pending = [];
    });
    return { track, focus, get pixels() { return pixels; } };
}
