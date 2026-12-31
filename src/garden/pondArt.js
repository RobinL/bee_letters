import { floatLilies, lilySites } from './waterLilies.js';
import { painting, releasePainting } from './painting.js';

// Broken arcs follow the white pencil marks already painted on the water.
// A single wake replaces a filled ellipse and a second, stroked outline.
function reflections(frame, pen) {
    frame('wake', 0, 0, 192, 48);
    pen('M-31 0Q-31 -7 2 -6T33 0Q30 7 -1 6T-31 0', '#2a676441');
    pen('M-45 7Q-33 8 -22 5M-42 -6L-25 -4M-27 4Q-10 9 22 5Q38 3 30 -2', null, '#34726d85', 2.3);
    pen('M-45 5Q-36 7 -23 4M-38 -7L-22 -4M-18 6Q-8 8 16 6M21 5Q39 3 32 -2L27 -4', null, '#ffffe8ed', 1.7);
    pen('M-37 9L-29 9M-9 10L0 9M36 3Q40 1 36 -2', null, '#ffffebd6', 1);

    frame('ring', 192, 0, 192, 48);
    pen('M-44 1C-47 -7 -15 -9 8 -8M22 -7C61 -4 47 8 7 9Q-30 10 -41 4', null, '#3e7e7ad1', 2.2);
    pen('M-45 1C-49 -8 -19 -10 12 -9M25 -8C56 -5 47 5 18 7M11 8Q-29 10 -41 3', null, '#ffffdf', 1.65);
    pen('M-33 -1Q-33 -5 -12 -5M32 0Q25 4 7 4M-28 2L-22 4', null, '#ffffeecc', 1.1);
}

function splash(frame, pen) {
    frame('glint', 0, 48, 80, 32);
    pen('M-16 -1L-8 0L6 -1.5L13 -1M2 3L9 4L16 3', null, '#fffbea', 1.4);

    frame('spark', 0, 80, 80, 32);
    pen('M-18 0Q-2 0 -1 -3L0 -7Q1 -1 4 -1L16 0L4 1Q1 1 0 7Q-1 2 -4 1Z', '#fffef6');
    pen('M-5 3L-12 4M8 -3L14 -4', null, '#ffffeac9', 1.2);

    frame('splash', 80, 48, 128, 64);
    pen('M-17 9Q-9 6 -19 -5Q-8 -3 -5 3Q-2 -13 0 -9Q6 1 4 5Q13 -8 21 -6Q13 1 16 9Q3 15 -17 9Z',
        '#a3dfdaef', '#558d83', 1.1);
    pen('M-14 -2L-8 6M-3 5L-1 -4M5 8L15 -2M-10 8Q0 13 10 9', null, '#fffde3', 1.6);
    for (const x of [-26, -12, 8, 22]) {
        const y = x === 22 || x === -12 ? -12 : -8;
        pen(`M${x} ${y}q-4 2 0 5q5 -4 0 -5`, '#f3fff9', '#569c9e', 0.9);
    }
}

// A small copper goldfish seen through the water. Its tail pivots from
// the narrow end of the body as it follows a ripple towards the surface.
function goldfish(ctx, frame, pen, coat) {
    const pale = coat === 'pearl';
    frame('tail', 208, 48, 64, 64);
    pen('M2 1Q-5 -10 -14 -10Q-14 -4 -8 0Q-13 4 -13 10Q-4 10 2 1Z',
        pale ? '#ffeac2' : '#ee8a37', '#a45538', 1);
    pen('M-2 0L-10 -6M-3 1L-10 6', null, pale ? '#e89a78' : '#ffd578', 1.3);

    frame('fish', 272, 48, 96, 64);
    for (const y of [-11, 11]) {
        pen(`M6 0Q9 ${y} -5 ${y}L-2 0Z`, '#fba541', '#b26938');
    }
    const glow = ctx.createLinearGradient(0, -8, 0, 8);
    glow.addColorStop(0, pale ? '#f2c6a6' : '#fbba37');
    glow.addColorStop(0.33, pale ? '#fffce9' : '#ffe479');
    glow.addColorStop(0.65, pale ? '#ffe5d6' : '#ff9128');
    glow.addColorStop(1, pale ? '#df9b7d' : '#dc4d29');
    pen('M-14 1C-9 -5 9 -13 15 -1Q17 3 8 6Q-2 10 -14 1Z', glow, '#a55b33', 1.1);
    pen('M-7 2Q-1 3 -4 -5Q3 -9 0 0L3 6Q-4 7 -7 2', pale ? '#df5235' : '#fff1c5df');
    if (coat === 'calico') {
        pen('M-11 1L-6 -3Q2 1 -5 4ZM2 3Q4 -2 8 4L7 6L4 6ZM5 -5Q7 1 0 -3L0 -6Z', '#654341');
    }
    pen('M7 -5Q3 0 7 5M-9 1L-4 -1M-2 -2Q0 0 -2 2', null, '#c35b29', 1);
    pen('M0 -4L5 -5', null, '#fffdda', 1.7);
    for (const y of [-3, 3]) {
        pen(`M11 ${y - 1.6}a1.7 1.7 0 1 1 -0.01 0`, '#442f23', '#fff4b8', 0.7);
    }
}

export function paintPond(scene, garden, flock, random, habitat, reducedMotion) {
    const key = 'garden-pond-detail';
    const sites = lilySites(random, habitat);
    const top = sites.length * 96;
    const atlas = painting(scene.textures, key, 384, top + (reducedMotion ? 48 : 112));
    const ctx = atlas.context;
    const lilies = floatLilies(scene, garden, flock, random, atlas, sites, reducedMotion);
    function frame(name, x, y, w, h) {
        atlas.texture.add(name, 0, x, top + y, w, h);
        ctx.setTransform(2, 0, 0, 2, x + w / 2, top + y + h / 2);
        ctx.lineCap = ctx.lineJoin = 'round';
    }
    function pen(path, fill, edge, width = 1) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (edge) {
            ctx.strokeStyle = edge;
            ctx.lineWidth = width;
            ctx.stroke(shape);
        }
    }
    reflections(frame, pen);
    if (!reducedMotion) {
        splash(frame, pen);
        goldfish(ctx, frame, pen, habitat.coat);
    }
    // Repeat a small grain sample across the sheet rather than painting
    // thousands of individual flecks when the last letter is matched.
    const paper = document.createElement('canvas');
    paper.width = 43;
    paper.height = 47;
    const grain = paper.getContext('2d');
    for (let i = 0; i < 108; i++) {
        grain.fillStyle = i % 2 ? '#fff4b639' : '#6947312a';
        grain.fillRect(i * 97.73 % 43, i * 67.43 % 47, 2, 2);
    }
    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = ctx.createPattern(paper, 'repeat');
    ctx.fillRect(0, 0, atlas.width, atlas.height);
    atlas.refresh();
    garden.once('destroy', () => releasePainting(scene.textures, key));
    const image = frame => scene.add.image(0, 0, key, frame).setScale(0.5);
    return { image, lilies };
}
