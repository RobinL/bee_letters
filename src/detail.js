import { releasePainting } from './garden/painting.js';

// A drawing has the same pivot, occupied rectangle and moving parent at
// either resolution. Keep its ordinary texture for instant pans and zoom
// out. Redraw the original strokes only for the parts in the close view.
export function detailSize(width, height, density, limit = 3) {
    const scale = Math.min(Math.ceil(density * 2) / 2, limit,
        2048 / Math.max(width, height), Math.sqrt(1750000 / (width * height)));
    return { scale, pixels: Math.ceil(width * scale) * Math.ceil(height * scale) };
}

export function detailCache(scene) {
    const entries = new Set();
    const bounds = {};
    let view, dirty, pending = [], pixels = 0, sequence = 0, settling = 0;
    let density, moved = false, travel = 0;

    function release(entry, restore = true) {
        if (!entry.high) return;
        if (entry.steps) {
            const { canvas } = entry.high;
            canvas.width = canvas.height = 1;
        } else {
            if (restore) entry.swap(entry.base, 1);
            releasePainting(scene.textures, entry.high.key);
        }
        pixels -= entry.cost;
        entry.high = entry.steps = null;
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
        const entry = { image, draw, w, h, base, swap, bounds: geometry?.bounds,
            ceiling: geometry?.ceiling ?? 5, ready: false };
        entries.add(entry);

        // Phaser normally submits every visible sprite, even when it
        // falls entirely outside the camera. Use the current world
        // rectangle, including swaying parents, not the last cache plan.
        const visible = image.willRender;
        const pad = entry.bounds ? 30 : 2;
        if (visible) image.willRender = function (camera) {
            if (!visible.call(this, camera)) return false;
            if (!view || camera.rotation) return true;
            const box = entry.bounds ?? this.getBounds(bounds);
            const rect = camera.worldView;
            return box.x + box.width + pad >= rect.x && box.x - pad <= rect.right &&
                box.y + box.height + pad >= rect.y && box.y - pad <= rect.bottom;
        };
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

    function limit() {
        return scene.displayDensity > 1.1 ? 5 : 3;
    }

    function sameLevel(scale) {
        // Larger steps at high magnification. A single stroke can span
        // several display pixels, so avoid repainting it at every notch.
        const step = density > 3 ? 1 : 0.5;
        return density && density <= limit() && scale >= density - step - 0.08 &&
            (density === limit() || scale <= density + 0.08);
    }

    function focus(next) {
        // The 22-unit margin in plan() is also a safe zone for minor
        // adjustments. Check both edges, including during a pinch.
        if (view && next) {
            // Once both views need the finest brush, continued magnification
            // can't invalidate it. Don't postpone sharpening until release.
            const saturated = view.density >= limit() && next.density >= limit();
            if ((saturated || view.density === next.density || (!dirty && sameLevel(next.density))) &&
                Math.abs(next.x - view.x) + Math.abs(next.width - view.width) / 2 < 20 &&
                Math.abs(next.y - view.y) + Math.abs(next.height - view.height) / 2 < 20) return;
        }
        // While a wheel or pinch is changing the scale, keep the current
        // paintings on screen. Don't flip between two scales with every
        // slight shift of the fingertips at a half-step boundary.
        if (!next || !view) {
            settling = travel = 0;
            moved = false;
            density = null;
        } else if (view.density !== next.density && Math.min(view.density, next.density) < limit()) {
            settling = 2;
        } else {
            moved = true;
        }
        view = next;
        dirty = true;
        if (view) return;
        for (const entry of entries) release(entry);
        pending = [];
    }

    function plan() {
        dirty = false;
        const { x, y, width, height } = view;
        if (!sameLevel(view.density)) {
            density = Math.min(limit(), view.density > 3 ? Math.ceil(view.density) : Math.ceil(view.density * 2) / 2);
        }
        const nearby = [];
        for (const entry of entries) {
            if (!entry.ready) continue;
            const { image } = entry;
            const box = entry.bounds ?? image.getBounds(bounds);
            const dx = Math.abs(x - box.x - box.width / 2);
            const dy = Math.abs(y - box.y - box.height / 2);
            if (dx > (width + box.width) / 2 + 22 || dy > (height + box.height) / 2 + 22 ||
                !image.visible || image.parentContainer?.visible === false) {
                release(entry);
                continue;
            }
            // A branch at the centre may belong to a very wide tree.
            // Rank by distance to the silhouette, with a slight preference
            // for paintings we already have when the camera is moving.
            const gapX = Math.max(0, dx - box.width * 0.4);
            const gapY = Math.max(0, dy - box.height * 0.4);
            entry.distance = (gapX / width) ** 2 + (gapY / height) ** 2 - (entry.high ? 0.01 : 0);
            nearby.push(entry);
        }
        nearby.sort((a, b) => a.distance - b.distance);
        pending = [];
        // Reserve a first step up in clarity for the whole visible scene.
        // Spend the rest on the centre, in half steps. A crowded fruit bed
        // can have more than sixty overlapping layers in a single view.
        const base = scene.garden.paintScale;
        let budget = scene.displayDensity > 1.1 && base >= 1 ? 15500000 : base < 1 ? 4200000 : 7500000;
        for (const entry of nearby) {
            const first = detailSize(entry.w, entry.h, Math.min(density, Math.floor(base * 2 + 1) / 2));
            if (first.scale <= base || first.pixels > budget) {
                entry.target = null;
                continue;
            }
            entry.target = first;
            budget -= first.pixels;
        }
        for (const entry of nearby) {
            let target = entry.target;
            if (target) {
                const available = budget + target.pixels;
                // A sharper painting can also serve the wider view. Keep
                // it if there is room after reserving the outer layers.
                if (entry.high && entry.scale >= density && entry.cost <= available) {
                    target = entry.size;
                }
                const ceiling = Math.min(density, entry.ceiling);
                for (let step = ceiling * 2; step > target.scale * 2; step--) {
                    const size = detailSize(entry.w, entry.h, step / 2, ceiling);
                    if (size.pixels <= available) {
                        target = size;
                        break;
                    }
                }
                budget = available - target.pixels;
            }
            // Reclaim any excess now. Keep a smaller painting in use until
            // its turn in the queue so the scene doesn't blink back to the
            // base textures while the centre is being sharpened.
            if (!target || entry.scale > target.scale) release(entry);
            if (target && (!entry.high || entry.steps || entry.scale < target.scale)) {
                entry.target = target;
                pending.push(entry);
            }
        }
        pending.reverse();
    }

    function update() {
        if (!view) return;
        // A sweep can cross an entire painting in a few frames. Sample
        // the moving view periodically, then fill in at the first pause.
        travel = moved ? travel + 1 : 0;
        moved = false;
        if (settling > 0 || (travel > 1 && travel % 8 !== 0)) {
            if (settling > 0) settling--;
            if (scene.paused) scene.redraw?.();
            return;
        }
        if (dirty) plan();
        if (!pending.length) return;
        const start = performance.now();
        let uploaded = 0;
        do {
            const entry = pending.pop();
            const { scale, pixels: cost } = entry.target;
            if (entry.high && entry.scale !== scale) release(entry);
            if (!entry.high) {
                entry.size = entry.target;
                const canvas = document.createElement('canvas');
                canvas.width = Math.ceil(entry.w * scale);
                canvas.height = Math.ceil(entry.h * scale);
                const high = { canvas, key: 'detail-' + sequence++ };
                const ctx = canvas.getContext('2d');
                ctx.imageSmoothingQuality = 'high';
                // The rounded-up edge must land exactly on the old edge.
                ctx.setTransform(ctx.canvas.width / entry.w, 0, 0, ctx.canvas.height / entry.h, 0, 0);
                const steps = entry.draw(ctx);
                Object.assign(entry, { high, scale, cost, steps });
                pixels += cost;
            }
            // The pond bank and lawn paint in batches. Keep the original
            // until the last layer is ready, even when the tour is paused.
            if (entry.steps && !entry.steps.next().done) {
                pending.push(entry);
                break;
            }
            entry.steps = null;
            // Register once at the end, avoiding an empty GPU upload.
            scene.textures.addImage(entry.high.key, entry.high.canvas);
            entry.swap(entry.high.key, scale);
            uploaded += cost;
        } while (pending.length && travel < 2 && uploaded < 260000 && performance.now() - start < 2.5);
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
