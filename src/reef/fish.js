import { artKey } from './art.js';
import { painting as makePainting } from '../garden/painting.js';

const TAU = Math.PI * 2;
const residents = new Set(['clown', 'butterfly', 'tang', 'parrot', 'longnose']);
const visitors = new Set(['reefShark', 'leopardShark', 'dolphin', 'eagleRay', 'whaleShark', 'manta', 'turtle']);
const rays = new Set(['manta', 'eagleRay']);
const swimFrames = 16;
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

// A continuous skin for the big animals. Only a few hundred points move,
// with the painting already in Phaser's batch. No texture writes per frame.
function makeSkin(scene, species, z, width, height) {
    const mesh = scene.add.mesh(0, 0, artKey(species)).setDepth(z);
    mesh.setOrtho(mesh.width, mesh.height);
    mesh.ignoreDirtyCache = true;
    mesh.hideCCW = false;
    const points = [];
    const columns = 18, rows = 10;
    for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= columns; i++) {
            const u = i / columns, v = j / rows;
            const vertex = mesh.addVertex(0, 0, 0, u, v);
            const n = points.length;
            points.push({ vertex, u, v, weights: skin(species, u, v) });
            if (!i || !j) continue;
            const left = points[n - 1].vertex;
            const above = points[n - columns - 1].vertex;
            mesh.addFace(points[n - columns - 2].vertex, left, above);
            mesh.addFace(above, left, vertex);
        }
    }
    return (x, y, scaleX, scaleY, rotation, beat, alpha) => {
        mesh.setVisible(alpha > 0);
        mesh.setActive(alpha > 0);
        if (!alpha) return;
        mesh.setPosition(x, y).setRotation(rotation).setScale(scaleX, scaleY).setAlpha(alpha);
        const s = Math.sin(beat), c = Math.cos(beat);
        for (const { vertex, u, v, weights } of points) {
            const [a, b, d, e, f = 0] = weights;
            vertex.x = width * (u - 0.5 + a * s + b * c + f * s * s);
            vertex.y = height * (0.5 - v - d * s - e * c);
        }
    };
}

// Sample the painting between texels. This only runs when building a rig,
// once for the whole shoal, not when an individual fish moves.
function sample(out, index, source, x, y) {
    const { width, height, data } = source;
    if (x < 0 || x >= width - 1 || y < 0 || y >= height - 1) return;
    const dx = x - Math.floor(x), dy = y - Math.floor(y);
    const top = 4 * (Math.floor(x) + Math.floor(y) * width);
    const bottom = top + 4 * width;
    for (let k = 0; k < 4; k++) {
        const a = data[top + k] * (1 - dx) + data[top + k + 4] * dx;
        const b = data[bottom + k] * (1 - dx) + data[bottom + k + 4] * dx;
        out[index + k] = a * (1 - dy) + b * dy;
    }
}

// For small fish and the Canvas renderer, share a loop of stroke poses.
// Use the same weights as the live mesh, looking back into the unbent fish.
function strokes(species, source, frame) {
    const { width, height } = source;
    const poses = Array.from({ length: swimFrames }, (_, i) => {
        const beat = TAU * i / swimFrames;
        return { write: frame('swim' + i), s: Math.sin(beat), c: Math.cos(beat) };
    });
    for (let y = -Math.ceil(height * 0.24); y < height * 1.24; y++) {
        for (let x = -Math.ceil(width * 0.14); x < width * 1.14; x++) {
            const [a, b, d, e, f = 0] = skin(species, x / width, y / height);
            for (const { write, s, c } of poses) {
                write(x, y, x - width * (a * s + b * c + f * s * s), y - height * (d * s + e * c));
            }
        }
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
        return { write: frame('turn' + i), cos, sin: Math.sqrt(1 - cos * cos) };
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
                for (const { write, cos, sin } of views) {
                    const diameter = Math.hypot(size * cos, thick * sin) * (far ? 1 - cos * 0.82 : 1);
                    const shift = far ? width * 0.32 : centre - width / 2;
                    const middle = width / 2 + shift * cos + flank * (1 - cos) * width;
                    for (let j = Math.ceil(middle - diameter / 2); j <= middle + diameter / 2; j++) {
                        if (j < 0 || j >= width) continue;
                        const u = 2 * (j - middle) / diameter;
                        const cheek = Math.sqrt(Math.max(0, 1 - u * u));
                        const phi = (cos * size * u + thick * sin * cheek) / diameter;
                        const curved = phi - (1 - phi * phi) * 0.31 * sin ** 4;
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

export function makeRig(scene, species) {
    const source = scene.textures.get(artKey(species)).getSourceImage();
    const large = visitors.has(species);
    const mesh = large && Boolean(scene.sys.game.renderer.gl);
    const width = large ? 158 : residents.has(species) ? 100 : 64;
    const height = Math.round(source.height * width / source.width);
    const padX = mesh ? 1 : Math.ceil(width * 0.14) + 1;
    const padY = mesh ? 1 : Math.ceil(height * 0.24) + 1;
    const w = width + padX * 2, h = height + padY * 2;
    const key = 'reef-rig-' + species;
    const texture = makePainting(scene.textures, key, w * 4, h * (mesh ? 2 : 6));
    const ctx = texture.context;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, 0, 0, width, height);
    const painting = ctx.getImageData(0, 0, width, height);
    const atlas = ctx.createImageData(texture.width, texture.height);
    let next = 0;
    function frame(name) {
        const left = next % 4 * w;
        const top = Math.floor(next / 4) * h;
        texture.texture.add(name, 0, left, top, w, h);
        next++;
        const base = left + padX + (top + padY) * atlas.width;
        return (x, y, u, v) => sample(atlas.data, 4 * (base + y * atlas.width + x), painting, u, v);
    }
    if (!mesh) strokes(species, painting, frame);
    turns(species, painting, frame);
    ctx.putImageData(atlas, 0, 0);
    texture.refresh();
    return { key, width, height, species, mesh };
}

export function swimmer(scene, rig, offset, z) {
    const { key, species, width, height, mesh } = rig;
    const live = mesh && makeSkin(scene, species, z, width, height);
    const first = scene.add.image(0, 0, key, 'turn0').setDepth(z);
    const second = scene.add.image(0, 0, key, 'turn0').setDepth(z);
    const breadth = bodyDepth(species);
    const diameter = c => Math.sqrt(c * c + breadth * breadth * (1 - c * c));
    const stages = Array.from({ length: turnFrames }, (_, i) => diameter(headingAt(i)));

    return function pose(x, y, size, turn, pitch, beat, alpha) {
        const side = Math.sign(turn || 1);
        const heading = Math.min(1, Math.abs(turn));
        const stage = turnFrames * Math.max(0, 1 - heading / turnStart);
        const phase = beat * swimFrames / TAU;
        const current = Math.floor(phase);
        const step = Math.floor(stage);
        const t = stage ? stage - step : phase - current;
        const s = Math.sin(beat);
        const bank = 1 - heading * heading;
        const angle = pitch + turn * (0.022 * s - 0.17 * bank);
        const scale = size / width;
        const sx = side * scale * diameter(heading);
        const sy = scale * (1 - bank * 0.074 + 0.012 * Math.cos(beat));
        // Keep the same apparent opacity where two adjacent poses overlap.
        const top = alpha * t;
        const base = (alpha - top) / (1 - 0.985 * top);
        const stroke = i => 'swim' + ((i % swimFrames + swimFrames) % swimFrames);
        function show(image, name, value, projected) {
            image.setVisible(value > 0);
            if (!value) return;
            image.setFrame(name).setPosition(offset + x, y).setRotation(angle)
                .setScale(sx / projected, sy).setAlpha(value);
        }
        if (live) live(offset + x, y, sx, sy, angle, beat, step ? 0 : stage ? base : alpha);
        if (step) show(first, 'turn' + (step - 1), base, stages[step - 1]);
        else if (!mesh) show(first, stroke(current), base, 1);
        else first.setVisible(false);
        if (stage && step < turnFrames) show(second, 'turn' + step, top, stages[step]);
        else if (!stage && !mesh) show(second, stroke(current + 1), top, 1);
        else second.setVisible(false);
    };
}
