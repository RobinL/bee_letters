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
    const t = x - Math.floor(x);
    const left = 4 * (Math.floor(x) + y * width);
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
        return { write: frame('turn' + i), cos, sin, curve: 0.31 * sin ** 4 };
    });
    for (let y = 0; y < height; y++) {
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
                for (const { write, cos, sin, curve } of views) {
                    const diameter = Math.hypot(size * cos, thick * sin) * (far ? 1 - cos * 0.82 : 1);
                    const shift = far ? width * 0.32 : centre - width / 2;
                    const middle = width / 2 + shift * cos + flank * (1 - cos) * width;
                    for (let j = Math.ceil(middle - diameter / 2); j <= middle + diameter / 2; j++) {
                        if (j < 0 || j >= width) continue;
                        const u = 2 * (j - middle) / diameter;
                        const cheek = Math.sqrt(Math.max(0, 1 - u * u));
                        const phi = (cos * size * u + thick * sin * cheek) / diameter;
                        const curved = phi - (1 - phi * phi) * curve;
                        const projected = flat * (far ? -u : u) + (1 - flat) * curved;
                        write(j, y, centre + Math.max(0, size - 2.8) * projected / 2, y);
                    }
                }
            }

            // Keep the shell rigid. The near flipper sweeps left as its
            // counterpart emerges beyond the other side of the head.
            const thick = depth * width * clamp(length / (width * 0.59));
            if (turtle && y > height * 0.57 && length < width * 0.35) {
                const centre = (left + x) / (2 * width);
                if (centre > 0.36 && centre < 0.77) {
                    const spread = 0.136 + v * 0.16;
                    section(left, x, length * 0.95, -spread, 1);
                    section(left, x, length * 0.92, spread, 1, true);
                } else if (centre < 0.36) {
                    section(left, x, 0, -0.29, 1);
                }
            } else if (turtle && x > width * 0.74 && v < -0.16) {
                const neck = width * 0.738;
                section(left, neck, thick, 0, 1);
                section(Math.max(left, neck - 3), x, (x - neck) * 1.04);
            } else if (species === 'manta' && v < 0.09) {
                const wing = clamp((0.09 - v) / 0.29);
                const pos = (left + x) / (2 * width) - 0.5;
                section(left, x, thick * (1 - wing) + length * wing, pos * wing, wing);
            } else section(left, x, thick, 0, turtle ? 1 : 0);
        }
    }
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
    if (still && (!mesh || large)) return rig;
    const small = document.createElement('canvas');
    small.width = width;
    small.height = height;
    const brush = small.getContext('2d', { willReadFrequently: true });
    brush.imageSmoothingQuality = 'high';
    brush.drawImage(source, 0, 0, width, height);
    if (mesh && !large) {
        rig.thumbnail = 'reef-small-' + species;
        scene.textures.addImage(rig.thumbnail, small);
    }
    if (still) return rig;

    // Build the whole sprite sheet in CPU memory first. Registering the
    // texture only after drawing avoids a blank upload and GPU readback
    // on the frame a new animal arrives.
    const painting = brush.getImageData(0, 0, width, height);
    const w = width + 2, h = height + 2;
    const key = 'reef-rig-' + species;
    const frames = [];
    const sheet = document.createElement('canvas');
    sheet.width = w * 4;
    sheet.height = h * turnFrames / 4;
    const ctx = sheet.getContext('2d');
    const atlas = ctx.createImageData(sheet.width, sheet.height);
    function frame(name) {
        const left = frames.length % 4 * w;
        const top = Math.floor(frames.length / 4) * h;
        frames.push({ name, left, top });
        const base = left + 1 + (top + 1) * atlas.width;
        return (x, y, u, v) => sample(atlas.data, 4 * (base + y * atlas.width + x), painting, u, v);
    }
    turns(species, painting, frame);
    ctx.putImageData(atlas, 0, 0);
    const texture = scene.textures.addImage(key, sheet);
    for (const { name, left, top } of frames) texture.add(name, 0, left, top, w, h);
    rig.key = key;
    rig.draw = mesh ? webglSkin(rig) : canvasSkin(rig, source);
    return rig;
}

export function swimmer(scene, rig, offset, z, bounds) {
    const { key, species, width, height, mesh } = rig;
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
    const first = scene.add.image(0, 0, key, 'turn0').setDepth(z);
    const second = scene.add.image(0, 0, key, 'turn0').setDepth(z);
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
            image.setFrame(name).setPosition(offset + x, y).setRotation(angle)
                .setScale(sx / projected, sy).setAlpha(value);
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
