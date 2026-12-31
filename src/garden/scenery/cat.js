import { ATLAS } from '../insectArt.js';
import { painting } from '../painting.js';
import { gardenRandom } from '../planting.js';
import { brushes } from './brush.js';

const coats = [
    ['#efaa49', '#ab4e1d', '#693717'],
    ['#a6adb3', '#666775', '#39323b'],
    ['#454451', '#2d2930', '#181722'],
    ['#fff2d4', '#ce762f', '#383036'],
    ['#f2d8af', '#927667', '#533b32']
];

const paper = '#fff5d9',
    ink = '#422c24',
    key = 'garden-cat';
const smooth = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));

// Each frame is painted once. The feet, tail and eyes can move independently
// without repainting the fur or changing the texture behind the cat.
function catArt(garden, random) {
    const atlas = painting(garden.scene.textures, key, 256, 192);
    garden.textures.push(key);
    const { ctx, pick, range, oval, line, wash } = brushes(atlas.context, random);
    const pattern = pick(coats);
    const [coat, shade, stripe] = pattern;
    const tabby = pattern === coats[0] || pattern === coats[1];
    const calico = pattern === coats[3];
    const points = pattern === coats[4];
    const iris = points ? '#95d5eb' : pick(['#a8c879', '#e9b34b', '#aad9a3']);
    const bib = points ? shade : paper;
    const paws = points ? stripe : paper;
    const origins = {};
    function frame(name, x, y, w, h, ox, oy) {
        ctx.setTransform(1, 0, 0, 1, x + ox, y + oy);
        atlas.texture.add(name, 0, x, y, w, h);
        origins[name] = [ox / w, oy / h];
    }
    function shape(d, fill, stroke = ink, width = 1.75) {
        const p = new Path2D(d);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(p);
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke(p);
        }
        return p;
    }
    ctx.lineJoin = ctx.lineCap = 'round';
    frame('body', 0, 92, 96, 96, 48, 87);
    const silhouette = shape(
        'M-22 -70 Q-24 -57 -32 -39 C-48 -26 -41 -6 -31 -4 Q-13 1 24 -3 C50 -3 40 -38 31 -40 Q28 -48 21 -71Z',
        wash(-60, 0, coat, shade)
    );
    ctx.save();
    ctx.clip(silhouette);
    if (calico) {
        oval(35, -21, 22, 23, stripe);
        oval(-27, -38, 18, 18, coat);
    }
    for (const side of [-1, 1]) {
        if (tabby)
            for (let i = 0; i < 3; i++) {
                const y = -36 + 8 * i;
                oval(35 * side, y, range(10, 16), 2.6, stripe, -side * 0.31);
            }
        oval(side * 26, -6, 8.5, 5, paws);
    }
    shape('M-19 -60 Q-22 -41 -11 -29 L-11 -34 Q-4 -21 0 -20 Q7 -25 12 -35 L12 -30 Q20 -44 18 -60Z', bib, null);
    const collar = pick(['#b13b2e', '#328581', '#366d8f']);
    shape('M-26 -65 Q-3 -55 26 -65 L25 -54 Q0 -44 -25 -54Z', collar);
    oval(0, -48, 6, 6, ink);
    oval(0, -48, 4.9, 5, '#efae36');
    oval(-1.5, -49, 1.95, 2, '#fff495');
    ctx.restore();

    frame('tail', 112, 0, 92, 96, 12, 84);
    const tail = shape(
        'M-5 -18 Q31 -14 25 -53 C18 -80 62 -87 71 -60 Q73 -47 60 -51 C49 -64 39 -58 43 -43 Q48 8 -4 -3Z',
        wash(-74, -7, shade, coat)
    );
    ctx.save();
    ctx.clip(tail);
    for (let i = 0; i < 4; i++) oval(33 - 3 * i, -50 + 13 * i, 15, 3.8, tabby ? stripe : shade, -i * 0.32);
    oval(66, -61, 14, 18, points ? stripe : paper, -0.58);
    ctx.restore();

    frame('leg', 210, 0, 40, 76, 20, 16);
    shape('M-10 0Q-8 -13 7 -5Q13 5 9 37L-9 39Z', wash(0, 38, coat, shade));
    if (tabby) for (let i = 0; i < 3; i++) oval(4, 9 + i * 8, 6, 2.3, stripe, -0.18);
    shape('M-9 30Q0 35 9 29Q12 33 11 40C10 51 -10 50 -11 42Z', paws);
    for (const x of [-4, 3]) line([x, 43, x, 47], '#754a3d', 1.3);

    frame('face', 0, 0, 112, 90, 56, 49);
    const face = shape(
        'M-36 -7 Q-39 -18 -36 -43 Q-25 -40 -15 -24 Q-4 -29 16 -24 Q25 -40 35 -43 Q40 -29 36 -6 L39 6 L36 5 C37 32 -26 38 -36 9 L-39 11Z',
        wash(-33, 32, coat, shade)
    );
    ctx.save();
    ctx.clip(face);
    if (calico) {
        oval(-22, -15, 25, 29, stripe, -0.22);
        oval(29, -19, 19, 34, shade, 0.45);
    }
    if (points) {
        oval(0, 2, 31, 22, shade);
        oval(0, 6, 21, 17, stripe);
    }
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.scale(side, 1);
        shape('M21 -21Q28 -32 33 -35 L32 -11Z', '#d88674', stripe, 1.6);
        if (tabby) {
            shape('M40 0 L23 4 L37 6 M38 9 L22 11 L35 15 M18 -26 L7 -11 L11 -27Z', stripe, null);
        }
        ctx.restore();
    }
    if (tabby) shape('M-4 -26Q-1 -19 0 -10Q3 -20 4 -26Z', stripe, null);
    for (let i = 0; i < 87; i++) {
        const x = range(-38, 38),
            y = range(-28, 26);
        line([x, y, x + Math.sign(x) * range(1, 4), y + 3], i % 3 ? '#fff2ce43' : '#4a281b2b', 0.97);
    }
    shape('M0 -7Q-4 10 -18 11L-22 26Q0 37 21 25L18 12Q6 11 0 -7Z', points ? '#c5977b' : paper, null);
    ctx.restore();
    for (const side of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            const y = 11 + i * 3;
            const points = [side * 11, y, side * 29, y + i - 2, side * (48 - i * 3), y + i * 3 - 4];
            line(points, '#432f22a1', 2.2);
            line(points, '#fffbdf', 1.1);
        }
    }
    shape('M-5 10Q-1 8 5 10Q2 16 0 15Q-3 15 -5 10Z', '#d47769', ink, 1.4);
    shape('M-9 18Q-5 23 0 16 Q5 23 9 18', null, ink, 1.8);
    frame('eyes', 112, 108, 64, 24, 32, 12);
    for (const side of [-1, 1]) {
        const x = 15 * side;
        oval(x, 0, 8.1, 8.5, '#241e20');
        oval(x, 1, 6.6, 6.9, iris);
        oval(x, 0, 4.2, 6.5, '#231c22');
        oval(x - 2, -3, 2.4, 2.5, '#ffffff');
    }
    frame('closed', 112, 134, 64, 20, 32, 10);
    shape('M-22 -2Q-15 5 -9 -1 M9 -1Q15 5 22 -2', null, ink, 3.4);
    frame('shadow', 112, 160, 128, 24, 64, 12);
    oval(0, 0, 58, 10, '#43291f63');
    oval(-3, 0, 42, 7, '#43291f57');
    atlas.refresh();
    return origins;
}

// The near foreleg pivots at the shoulder. The seed falls within its reach,
// then leaves on the tangent of the swing and drifts back into the breeze.
export function swat(t) {
    const strike = smooth((t - 0.81) / 0.34);
    const release = smooth((t - 1.15) / 0.58);
    const reach = strike - release;
    const lift = smooth(t / 1.09) - smooth((t - 1.21) / 1.5);
    const u = Math.min(1, t / 1.15);
    const v = Math.max(0, t - 1.15);
    return {
        paw: -1.98 * reach,
        tilt: -0.38 * lift + 0.24 * reach,
        x: 55 + (1 - u) * (65 + 19 * Math.sin(6.28 * u)) - v * (32 + 18 * Math.sin(v * 3)),
        y: -75 - 108 * (1 - u) ** 2 - 83 * (1 - Math.exp(-v * 3)) + 19 * v,
        alpha: smooth(t * 5) * smooth((3.3 - t) * 1.6)
    };
}

export function cottageCat(garden, group, patch) {
    const random = gardenRandom(patch.seed ^ 0xdbc19a71);
    const origin = catArt(garden, random);
    const { scene, reducedMotion } = garden;
    const part = (name, x = 0, y = 0) => scene.add.image(x, y, key, name).setOrigin(...origin[name]);
    const tail = part('tail', 20, -3);
    const left = part('leg', -12, -44).setFlipX(true);
    const right = part('leg', 12, -44);
    const eyes = part('eyes');
    const head = scene.add.container(0, -81, [part('face'), eyes]);
    const kitten = scene.add.container(19, 0, [part('shadow'), tail, part('body'), left, head, right]);
    group.add(kitten);
    const seed = scene.add.image(0, 0, ATLAS, 'dandelion').setVisible(false).setScale(0.92);
    kitten.add(seed);
    const size = 0.54 + random() * 0.075;
    const sign = random() < 0.5 ? 1 : -1;
    const blink = 4.36 + random() * 2;
    const restored = garden.instant || reducedMotion;
    let age = restored ? 2 : 0;
    let last = -10;
    let gaze = 0;
    function tap(x, y) {
        if (!group.visible || age < 1 || reducedMotion || Math.hypot(x - group.x - 19, y - group.y + 32) > 62)
            return false;
        if (age - last >= 3.3) last = age;
        return true;
    }
    function pose(dt) {
        if (!group.visible) return;
        age += dt;
        const step = smooth(age / 1.23);
        const walk = Math.sin(step * Math.PI * 4) * Math.sin(step * Math.PI);
        kitten.setPosition(19, -19 * (1 - step)).setAlpha(smooth(step * 3));
        const scale = size * (0.82 + 0.18 * step);
        kitten.setScale(sign * scale, scale);
        const t = age - last;
        const playing = t < 3.3;
        const action = playing ? swat(t) : null;
        const pointer = scene.input.activePointer;
        const aiming = pointer.wasTouch ? pointer.isDown : scene.input.isOver;
        const aim = aiming
            ? Math.max(-1, Math.min(1, ((pointer.worldX - group.x - 19) * sign) / 218))
            : Math.sin(age * 0.7);
        gaze += (aim - gaze) * Math.min(1, dt * 6);
        const look = action ? Math.max(-1, Math.min(1, action.x / 55)) : gaze;
        head.setPosition(look * 3.9, -81 + 2 * Math.sin(age * 2.2) + Math.abs(walk) * 4);
        head.setRotation(action ? action.tilt : 0.1 * look + 0.04 * Math.sin(age * 3.1));
        tail.setRotation(-0.2 + 0.18 * Math.sin(age * 2.1) + 0.058 * Math.sin(age * 4.6));
        left.setPosition(-12, -44 + 9 * Math.min(0, walk));
        right.setPosition(12, -44 - 9 * Math.max(0, walk)).setRotation(action?.paw ?? 0);
        const closed = playing ? t > 1.15 && t < 1.39 : age % blink < 0.19;
        eyes.setFrame(closed ? 'closed' : 'eyes').setX(look * 2.8);
        seed.setVisible(playing);
        if (playing)
            seed.setPosition(action.x, action.y)
                .setAlpha(action.alpha)
                .setRotation(0.56 * Math.cos(t * 6));
    }
    pose(0);
    return {
        tap,
        update: delta => {
            if (!reducedMotion) pose(Math.min(80, delta) / 1000);
        }
    };
}
