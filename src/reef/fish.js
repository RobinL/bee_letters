import { artKey } from './art.js';
import { grid } from './grid.js';

const residents = new Set(['clown', 'butterfly', 'tang', 'parrot', 'longnose']);
const visitors = new Set(['reefShark', 'leopardShark', 'dolphin', 'eagleRay', 'whaleShark', 'manta', 'turtle']);
const rays = new Set(['manta', 'eagleRay']);
const turnFrames = 8;
const turnStart = 0.84;
const headingAt = i => turnStart * (1 - (i + 1) / turnFrames);
function bodyDepth(species) {
    if (rays.has(species)) return 0.64;
    if (species === 'turtle') return 0.65;
    return visitors.has(species) ? 0.31 : 0.275;
}
const clamp = x => Math.max(0, Math.min(1, x));

// Coordinates on the paintings, from tail to nose. Each skin point carries
// the sine and cosine components of its stroke. There are no cut edges at
// the tail or shoulders, even when an entire animal is almost transparent.
function skin(species, x, y) {
    if (rays.has(species)) {
        const eagle = species === 'eagleRay';
        const far = eagle ? y < 0.52 : x > 0.64;
        const wing = clamp((eagle ? Math.abs(y - 0.52) : 0.59 - y) * 1.98);
        const flap = wing * (0.36 + 0.64 * wing);
        const reach = far ? -1 : 1;
        const tail = Math.max(0, 1 - x * 3);
        return [0.054 * reach * flap, 0.068 * flap, (eagle && !far ? -1 : 1) * flap * (eagle ? 0.16 : 0.18), tail * 0.08];
    }
    if (species === 'turtle') {
        const arm = clamp((y - 0.51) * 2.1) * clamp((x - 0.36) * 12);
        const far = clamp((x - 0.74) * 12);
        const foot = clamp((0.3 - x) * 3.3);
        return [arm * (0.114 - 0.18 * far), arm * 0.028,
            arm * (-0.097 - 0.06 * far), 0.045 * foot + arm * 0.08];
    }

    // A travelling wave starts behind the gills. The caudal fin trails the
    // peduncle and shortens in projection at the extremes of its sweep.
    const dolphin = species === 'dolphin';
    const large = visitors.has(species);
    const trailing = clamp(1 - x / (large ? 0.79 : 0.66));
    const phase = 4.8 * trailing;
    const flex = trailing ** 1.65;
    const fin = clamp(1 - Math.abs(x - 0.59) * 5) * clamp((y - 0.5) * 2);
    const swing = dolphin ? 0.22 : large ? 0.125 : 0.117;
    return [dolphin ? -0.056 * flex : 0, -fin * 0.034,
        swing * flex * Math.cos(phase) + 0.063 * fin,
        -swing * flex * Math.sin(phase), flex * (dolphin ? 0.022 : 0.095)];
}

// A school shares one grid. Each fish flexes the points as it draws
// and Phaser copies them into its sprite batch.
function webglSkin({ species, width, height }) {
    const large = visitors.has(species);
    const columns = large ? 18 : 7, rows = large ? 10 : 2;
    const { points, draw } = grid(columns, rows, (i, j) => {
        const u = i / columns, v = j / rows;
        const [a, b, d, e, f = 0] = skin(species, u, v);
        return { u, v, x: 0, y: 0, a, b, d, e, f };
    });
    return (renderer, src, camera) => {
        const s = Math.sin(src.beat), c = Math.cos(src.beat);
        for (const p of points) {
            p.x = width * (p.u - 0.5 + p.a * s + p.b * c + p.f * s * s);
            p.y = height * (p.v - 0.5 + p.d * s + p.e * c);
        }
        draw(renderer, src, camera);
    };
}

// A flexible skin for the Canvas renderer. Adjacent strips share their
// endpoints. Let the broad fins of rays and the turtle sweep sideways,
// and the tails of fish and dolphins swing up and down.
function canvasSkin({ species, width, height }, source) {
    const across = rays.has(species) || species === 'turtle';
    const steps = visitors.has(species) ? 13 : residents.has(species) ? 7 : 5;
    const edge = across ? source.height : source.width;
    const joints = Array.from({ length: steps + 1 }, (_, i) => {
        const n = Math.round(i * edge / steps);
        const u = across ? species === 'turtle' ? 0.59 : 0.38 : n / edge;
        const v = across ? n / edge : 0.5;
        return { n, weights: skin(species, u, v), x: 0, y: 0 };
    });
    return (renderer, src, camera) => {
        const s = Math.sin(src.beat), c = Math.cos(src.beat);
        for (const joint of joints) {
            const [a, b, d, e, f = 0] = joint.weights;
            joint.x = source.width * (a * s + b * c + f * s * s);
            joint.y = source.height * (d * s + e * c);
        }
        camera.addToRenderList(src);
        const ctx = renderer.currentContext;
        ctx.save();
        camera.matrix.setToContext(ctx);
        ctx.globalAlpha = src.alpha * camera.alpha;
        ctx.translate(src.x - camera.scrollX, src.y - camera.scrollY);
        ctx.rotate(src.rotation);
        ctx.scale(src.scaleX * width / source.width, src.scaleY * height / source.height);
        ctx.translate(-source.width / 2, -source.height / 2);
        for (let i = 0; i < steps; i++) {
            const a = joints[i], b = joints[i + 1], d = b.n - a.n;
            const dx = (b.x - a.x) / d, dy = (b.y - a.y) / d;
            ctx.save();
            if (across) {
                ctx.transform(1, 0, dx, 1 + dy, a.x, a.n + a.y);
                ctx.drawImage(source, 0, a.n, source.width, d, 0, 0, source.width, d);
            } else {
                ctx.transform(1 + dx, dy, 0, 1, a.n + a.x, a.y);
                ctx.drawImage(source, a.n, 0, d, source.height, 0, 0, d, source.height);
            }
            ctx.restore();
        }
        ctx.restore();
    };
}

// Cull at render time. Panning, including while the game is still, can
// change the view between updates. Keep simulation and guide hits live.
function cull(image, skin) {
    const visible = image.willRender;
    image.willRender = camera => {
        if (!visible.call(image, camera)) return false;
        if (camera.rotation) return true;
        const { x, y, right, bottom } = camera.worldView;
        if (image.x >= x && image.x <= right && image.y >= y && image.y <= bottom) return true;
        // Use the rig's own dimensions even as texture resolution changes.
        // Allow for the maximum tail, wing and flipper strokes on each axis.
        const w = Math.abs(image.scaleX) * (skin ? 0.65 * skin.width : image.width / 2);
        const h = image.scaleY * (skin ? 0.77 * skin.height : image.height / 2);
        const cos = Math.abs(Math.cos(image.rotation)), sin = Math.abs(Math.sin(image.rotation));
        // Phaser rounds the view origin and dimensions to world pixels.
        const dx = 2 + w * cos + h * sin, dy = 2 + w * sin + h * cos;
        return image.x + dx >= x && image.x - dx <= right && image.y + dy >= y && image.y - dy <= bottom;
    };
}

// Only the turn poses need an atlas. Each sample lies on an original
// scanline, so interpolate just the two nearest horizontal pixels.
function sample(out, index, source, x, y) {
    const { width, data } = source;
    if (x < 0 || x >= width - 1) return;
    const pixel = Math.floor(x);
    const t = x - pixel;
    const left = 4 * (pixel + y * width);
    for (let k = 0; k < 4; k++) {
        out[index + k] = data[left + k] * (1 - t) + data[left + k + 4] * t;
    }
}

// Each painted row wraps around an elliptical cross section. As it turns,
// follow the visible half of the ellipse all the way round to the other
// cheek. Both eyes are visible briefly when the fish faces the child.
function turns(species, source, frame) {
    const { width, height, data } = source;
    const turtle = species === 'turtle';
    const breadth = bodyDepth(species);
    const views = Array.from({ length: turnFrames }, (_, i) => {
        const cos = headingAt(i);
        const sin = Math.sqrt(1 - cos * cos);
        return { tile: frame('turn' + i), cos, sin, curve: 0.31 * sin ** 4 };
    });
    return function row(y) {
        const painted = x => data[(y * width + x) * 4 + 3] >= 96;
        let x = 0;
        const v = 2 * y / height - 1;
        const depth = breadth * Math.sqrt(Math.max(0, 1 - v * v));
        while (x < width) {
            while (x < width && !painted(x)) x++;
            const left = x;
            while (x < width && painted(x)) x++;
            const length = x - left;
            if (!length) break;

            function section(a, b, thick, flank = 0, flat = 0, far = false) {
                if (b - a < 1) return;
                const size = b - a;
                const centre = (a + b - 1) * 0.5;
                for (const { tile, cos, sin, curve } of views) {
                    const across = size * cos, side = thick * sin;
                    const diameter = Math.sqrt(across * across + side * side) * (far ? 1 - cos * 0.82 : 1);
                    if (!diameter) continue;
                    const shift = far ? width * 0.32 : centre - width / 2;
                    const middle = width / 2 + shift * cos + flank * (1 - cos) * width;
                    const start = Math.max(0, Math.ceil(middle - diameter / 2));
                    const end = Math.min(width - 1, Math.floor(middle + diameter / 2));
                    if (start > end) continue;
                    tile.trim = Math.min(tile.trim, start, width - 1 - end);
                    for (let j = start; j <= end; j++) {
                        const u = 2 * (j - middle) / diameter;
                        const cheek = Math.sqrt(Math.max(0, 1 - u * u));
                        const phi = (across * u + side * cheek) / diameter;
                        const curved = phi - (1 - phi * phi) * curve;
                        const projected = flat * (far ? -u : u) + (1 - flat) * curved;
                        tile.write(j, y, centre + Math.max(0, size - 2.8) * projected / 2, y);
                    }
                }
            }

            // Keep the shell rigid. The near flipper sweeps left as its
            // counterpart emerges beyond the other side of the head.
            const thick = depth * width * clamp(length / (width * 0.59));
            if (turtle && y > height * 0.56) {
                // At finer resolutions little streaks of pigment bridge
                // the shell and each limb. Split at the shoulder and hip.
                if (left < width * 0.34 && (x > width * 0.2 || v > 0.24)) {
                    section(left, Math.min(x, width * 0.345), 0, -0.29, 1);
                }
                if (left < width * 0.77 && x > width * 0.36) {
                    const spread = 0.136 + v * 0.16;
                    const joint = y < height * 0.64 ? Math.max(left, width * 0.51) : left;
                    const tip = Math.min(x, width * 0.74);
                    section(joint, tip, (tip - joint) * 0.95, -spread, 1);
                    section(joint, tip, (tip - joint) * 0.92, spread, 1, true);
                }
            } else if (turtle && x > width * 0.74 && v < -0.16) {
                const neck = width * 0.738;
                section(left, neck, thick, 0, 1);
                section(Math.max(left, neck - 3), x, (x - neck) * 1.04);
            } else if (species === 'manta' && v < 0.073) {
                // Join the wings before bending the body under them.
                const wing = clamp((0.073 - v) / 0.111);
                const pos = (left + x) / (2 * width) - 0.5;
                section(left, x, thick * (1 - wing) + length * wing, pos * wing, wing);
            } else if (species === 'manta') {
                // Preserve the mouth between the two rolled cephalic fins.
                const jaw = clamp((v - 0.16) / 0.18);
                const chin = Math.min(x, width * (1 - 0.20 * jaw));
                if (left < width * 0.7) {
                    const span = clamp((chin - left) / (width * 0.71));
                    section(left, chin, depth * width * span, 0, 0.21 * jaw);
                }
                if (x > width * 0.89 && v > 0.17) {
                    const lobe = Math.max(left, width * 0.895);
                    section(lobe, x, x - lobe, 0.247, 1);
                    section(lobe, x, x - lobe, -0.247, 1, true);
                }
            } else section(left, x, thick, 0, turtle ? 1 : 0);
        }
    };
}

// Work in short bands while the new arrivals swim in profile. A turn
// that begins earlier can finish its species' atlas immediately. Only
// the completed, tightly packed painting ever reaches the GPU.
function prepareTurns(scene, rig, source) {
    const { species, width, height } = rig;
    const large = visitors.has(species);
    const pixels = large ? (scene.displayDensity > 1.1 ? 224 : 198) : residents.has(species) ? 164 : 118;
    const lines = Math.round(source.height * pixels / source.width);
    const brush = document.createElement('canvas');
    brush.width = pixels;
    brush.height = lines;
    const pen = brush.getContext('2d', { willReadFrequently: true });
    pen.imageSmoothingQuality = 'high';
    pen.drawImage(source, 0, 0, pixels, lines);
    const painting = pen.getImageData(0, 0, pixels, lines);
    const w = pixels + 2, h = lines + 2;
    const atlas = pen.createImageData(w, h * turnFrames);
    const tiles = [];
    const paint = turns(species, painting, name => {
        const top = tiles.length * h;
        const base = 1 + (top + 1) * w;
        const tile = { name, top, trim: Math.floor(pixels / 2), write(x, y, u, v) {
            sample(atlas.data, 4 * (base + y * w + x), painting, u, v);
        } };
        tiles.push(tile);
        return tile;
    });
    let row = 0;
    return function prepare(deadline) {
        do {
            const stop = Math.min(lines, row + 4);
            while (row < stop) paint(row++);
            if (row === lines) break;
        } while (!deadline || performance.now() < deadline);
        if (row < lines) return false;
        // Pair the broadest view with the narrowest, trimming equal
        // margins on both sides to preserve the centre of rotation.
        const rows = turnFrames / 2;
        const frames = [];
        let span = 0;
        for (let i = 0; i < rows; i++) {
            let left = 0;
            for (const tile of [tiles[i], tiles[turnFrames - 1 - i]]) {
                const size = w - 2 * tile.trim;
                frames.push({ tile, left, top: i * h, size });
                left += size;
            }
            span = Math.max(span, left);
        }
        brush.width = span;
        brush.height = h * rows;
        for (const { tile, left, top, size } of frames) {
            pen.putImageData(atlas, left - tile.trim, top - tile.top, tile.trim, tile.top, size, h);
        }
        rig.key = 'reef-rig-' + species;
        rig.turnX = width / pixels;
        rig.turnY = height / lines;
        const texture = scene.textures.addImage(rig.key, brush);
        for (const { tile, left, top, size } of frames) texture.add(tile.name, 0, left, top, size, h);
        return true;
    };
}

export function makeRig(scene, species, still = false) {
    const source = scene.textures.get(artKey(species)).getSourceImage();
    const large = visitors.has(species);
    const mesh = Boolean(scene.sys.game.renderer.gl);
    const width = large ? 166 : residents.has(species) ? 122 : 86;
    const height = Math.round(source.height * width / source.width);
    // WebGL downsamples the full painting poorly at the normal scale.
    // Give the entire school one small, area-filtered image. Zoom rebinds
    // the original texture without changing geometry or allocating canvases.
    const rig = { species, width, height, still, mesh, details: [] };
    if (mesh && !large) {
        const small = document.createElement('canvas');
        small.width = width;
        small.height = height;
        const brush = small.getContext('2d', { willReadFrequently: true });
        brush.imageSmoothingQuality = 'high';
        brush.drawImage(source, 0, 0, width, height);
        rig.thumbnail = 'reef-small-' + species;
        scene.textures.addImage(rig.thumbnail, small);
    }
    if (!still) {
        rig.draw = mesh ? webglSkin(rig) : canvasSkin(rig, source);
        let paint;
        rig.prepare = deadline => {
            paint ??= prepareTurns(scene, rig, source);
            if (paint(deadline)) rig.prepare = null;
        };
    }
    return rig;
}

export function swimmer(scene, rig, offset, z, bounds) {
    const { species, width, height, mesh } = rig;
    const image = scene.add.image(0, 0, artKey(species)).setDepth(z);
    cull(image, rig.still ? null : rig);
    if (rig.thumbnail) rig.details.push(close => {
        image.setTexture(close || scene.displayDensity > 1.1 ? artKey(species) : rig.thumbnail);
        if (rig.still && bounds.width) image.setDisplaySize(bounds.width, bounds.height);
    });
    if (rig.still) {
        return (x, y, size, turn, pitch, beat, alpha) => {
            image.setPosition(offset + x, y).setDisplaySize(size, size * height / width).setFlipX(turn < 0)
                .setRotation(pitch).setAlpha(alpha);
            Object.assign(bounds, { x, y, width: size, height: size * height / width, alpha });
        };
    }
    if (mesh) image.renderWebGL = rig.draw;
    else image.renderCanvas = rig.draw;
    const first = scene.add.image(0, 0, artKey(species)).setDepth(z);
    const second = scene.add.image(0, 0, artKey(species)).setDepth(z);
    cull(first);
    cull(second);
    const breadth = bodyDepth(species);
    const diameter = c => Math.sqrt(c * c + breadth * breadth * (1 - c * c));
    const stages = Array.from({ length: turnFrames }, (_, i) => diameter(headingAt(i)));

    return function pose(x, y, size, turn, pitch, beat, alpha, hidden = false) {
        const depth = hidden ? -5.81 : z;
        const side = Math.sign(turn || 1);
        const heading = Math.min(1, Math.abs(turn));
        const stage = turnFrames * Math.max(0, 1 - heading / turnStart);
        const step = Math.floor(stage);
        const t = stage - step;
        const s = Math.sin(beat);
        const bank = 1 - heading * heading;
        const angle = pitch + turn * (0.022 * s - 0.17 * bank);
        const scale = size / width;
        const sx = side * scale * diameter(heading);
        const sy = scale * (1 - bank * 0.074 + 0.012 * Math.cos(beat));
        bounds.x = x;
        bounds.y = y;
        bounds.width = Math.abs(width * sx);
        bounds.height = height * sy;
        bounds.alpha = hidden ? 0 : alpha;
        // Keep the same apparent opacity where two adjacent poses overlap.
        const top = alpha * t;
        const base = (alpha - top) / (1 - 0.985 * top);
        function show(image, name, value, projected) {
            image.setVisible(value > 0);
            if (!value) return;
            if (image.depth !== depth) image.setDepth(depth);
            rig.prepare?.();
            if (image.texture.key === rig.key) image.setFrame(name);
            else image.setTexture(rig.key, name);
            image.setPosition(offset + x, y).setRotation(angle)
                .setScale(sx * rig.turnX / projected, sy * rig.turnY).setAlpha(value);
        }
        image.setVisible(!step && base > 0);
        if (image.visible) {
            if (image.depth !== depth) image.setDepth(depth);
            image.beat = beat;
            image.setPosition(offset + x, y).setRotation(angle).setScale(sx, sy).setAlpha(base);
        }
        if (step) show(first, 'turn' + (step - 1), base, stages[step - 1]);
        else first.setVisible(false);
        if (stage && step < turnFrames) show(second, 'turn' + step, top, stages[step]);
        else second.setVisible(false);
    };
}
