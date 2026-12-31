import { randomStream } from './random.js';
import { WIDTH, HEIGHT } from './layout.js';
import { flashlightFish } from './flashlights.js';

const tau = 2 * Math.PI;
const clamp = n => Math.max(0, Math.min(1, n));

// Paint the same water and rock shelves under a pool of silvery light.
// This runs just once on the first visit, not during a pan or a ripple.
function moonWater(ctx, reef) {
    const random = randomStream(reef.seed ^ 845);
    const x = WIDTH * (0.28 + 0.44 * random());
    const source = reef.scene.textures.get('reef-water').getSourceImage();
    ctx.drawImage(source, 0, 0, WIDTH, HEIGHT);
    const ink = ctx.createLinearGradient(0, 0, 0, HEIGHT);
    for (const [v, c] of [[0, '#2c7c96'], [0.18, '#185284'], [0.57, '#102953'], [1, '#291c4f']]) ink.addColorStop(v, c);
    ctx.globalCompositeOperation = 'multiply';
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    ctx.globalCompositeOperation = 'source-over';
    const pool = ctx.createRadialGradient(x, 8, 0, x, 8, 680);
    for (const [v, c] of [[0, '#fffdd6'], [0.06, '#aeffe6de'], [0.24, '#37c9db65'], [0.68, '#07478442'], [1, '#210f3d3e']]) {
        pool.addColorStop(v, c);
    }
    ctx.fillStyle = pool;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);
    for (let i = 0; i < 46; i++) {
        const tip = x + (random() - 0.5) * 280;
        const end = tip + (tip - x) * 2 - 110 + 40 * random();
        const h = 126 + 460 * random();
        const span = random() * 19;
        const ray = ctx.createLinearGradient(0, 0, 0, h);
        ray.addColorStop(0, '#d6fffa1c');
        ray.addColorStop(1, '#62e5fd00');
        ctx.fillStyle = ray;
        ctx.beginPath();
        ctx.moveTo(tip, 0);
        ctx.lineTo(tip + span, 0);
        ctx.lineTo(end + span * 3.2, h);
        ctx.lineTo(end, h);
        ctx.fill();
    }
    // Broken horizontal strokes catch light at the surface.
    ctx.lineCap = 'round';
    for (let i = 0; i < 375; i++) {
        const y = random() ** 1.9 * 100;
        const u = (random() - 0.5) * (190 + y * 6);
        ctx.lineWidth = 0.6 + random() * 3.2;
        ctx.strokeStyle = random() < 0.4 ? '#fcffd3' : '#d0fffb';
        ctx.globalAlpha = random() * (1 - y / 100) * 0.83;
        ctx.beginPath();
        ctx.moveTo(x + u, y);
        ctx.quadraticCurveTo(x + u + 12, y - random() * 4, x + u + 4 + random() * 39, y + random() * 4 - 1);
        ctx.stroke();
    }
    for (let i = 0; i < 1380; i++) {
        const radius = 0.27 + random() ** 5 * 1.47;
        ctx.globalAlpha = random() * 0.5;
        ctx.fillStyle = i % 4 ? '#a5f7ea' : '#ffde88';
        ctx.beginPath();
        ctx.arc(random() * WIDTH, random() * HEIGHT, radius, 0, tau);
        ctx.fill();
    }
    ctx.globalAlpha = 1;
}

function shade(ctx) {
    const ink = ctx.createLinearGradient(0, 0, 0, 160);
    for (const [y, c] of [[0, '#0713480a'], [0.28, '#10195627'], [0.74, '#0e155985'], [1, '#100a46a8']]) {
        ink.addColorStop(y, c);
    }
    ctx.fillStyle = ink;
    ctx.fillRect(0, 0, 64, 160);
}

function spark(ctx, colour, polyp) {
    const halo = ctx.createRadialGradient(48, 48, 0, 48, 48, 48);
    halo.addColorStop(0, '#f9fff9');
    halo.addColorStop(0.095, colour + 'fc');
    halo.addColorStop(0.3, colour + '61');
    halo.addColorStop(1, colour + '00');
    ctx.fillStyle = halo;
    ctx.fillRect(0, 0, 96, 96);
    ctx.translate(48, 48);
    if (polyp) {
        ctx.lineCap = 'round';
        ctx.lineWidth = 3;
        for (let i = 0; i < 12; i++) {
            ctx.rotate(tau / 12);
            ctx.strokeStyle = i % 2 ? colour : '#e1fff9b2';
            ctx.beginPath();
            ctx.moveTo(0, -5);
            ctx.quadraticCurveTo(5, -10, 1, i % 2 ? -17 : -11);
            ctx.stroke();
        }
        ctx.fillStyle = '#46265c';
        ctx.beginPath();
        ctx.arc(0, 0, 5.5, 0, tau);
        ctx.fill();
    }
    ctx.fillStyle = '#fffadb';
    ctx.beginPath();
    ctx.arc(0, 0, polyp ? 3.2 : 5, 0, tau);
    ctx.fill();
}

const pigments = new Set(['brain', 'sponge', 'antler', 'staghorn', 'plate', 'porites', 'table', 'finger']);

// Pick little patches of coral tissue, never the gaps between branches.
// A small copy of each silhouette is enough to find the upper edges.
function fluorescence(reef, add) {
    const random = randomStream(reef.seed ^ 0xb776);
    const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    pen.canvas.width = pen.canvas.height = 40;
    const lights = [];
    const colours = ['#61ffce', '#ffd078', '#ff82ba', '#79daff'];
    colours.forEach((c, i) => reef.canvas('reef-flower-' + i, 96, 96, ctx => spark(ctx, c, true)));
    const colonies = reef.specimens.filter(p => pigments.has(p.key)).sort((a, b) => b.depth - a.depth);
    for (const p of colonies) {
        if (lights.length > 100) break;
        pen.clearRect(0, 0, 40, 40);
        const w = p.width + 24, h = p.height + 24;
        pen.drawImage(p.canvas, 0, 0, 40, 40);
        const data = pen.getImageData(0, 0, 40, 40).data;
        const index = Math.floor(random() * colours.length);
        const phase = random() * tau;
        let count = 0;
        for (let i = 4; i < 36; i += 3 + Math.floor(random() * 3)) {
            let j = 0;
            while (j < 30 && data[4 * (40 * j + i) + 3] < 184) j++;
            if (j >= 30) continue;
            const x = p.x + (i - 19.5) * w / 40;
            const y = p.y + (j + 0.5 - 20) * h / 40;
            const size = 19 + random() * 18;
            const image = add('reef-flower-' + index, x, y, -4.51).setDisplaySize(size, size).setRotation(random() * tau);
            lights.push({ image, x, y, phase: phase + 0.28 * count++ });
        }
    }
    return (alpha, time, light) => {
        const view = !reef.reducedMotion && reef.scene.explorer.view;
        for (const { image, x, y, phase } of lights) {
            const visible = !view || (Math.abs(x - view.x) < view.width / 2 + 28 &&
                Math.abs(y - view.y) < view.height / 2 + 28);
            image.setVisible(visible);
            if (!visible) continue;
            const near = light && (x - light.x) ** 2 + (y - light.y) ** 2 < 125 ** 2;
            image.setAlpha(alpha * (near ? 1 : 0.65 + 0.32 * Math.sin(time * 1.54 + phase)));
        }
    };
}

// Dinoflagellates flash in disturbed water. The short trails are a
// fixed pool of brush stamps, shared by touch and mouse input.
function sparks(reef, add) {
    reef.canvas('reef-sparks', 96, 96, ctx => spark(ctx, '#45fcff', false));
    const random = randomStream(reef.seed ^ 129);
    const pool = Array.from({ length: 54 }, () => ({
        image: add('reef-sparks', 0, 0, -1.35).setVisible(false), age: 2
    }));
    let next = 0;
    function stir(x, y, n) {
        if (reef.reducedMotion) {
            for (const dot of pool) {
                dot.age = 2;
                dot.image.setVisible(false);
            }
        }
        for (let i = 0; i < n; i++) {
            const dot = pool[next];
            next = (next + 1) % pool.length;
            const angle = random() * tau;
            const speed = 13 + random() * 28;
            dot.vx = Math.cos(angle) * speed;
            dot.vy = Math.sin(angle) * speed - 13;
            dot.x = reef.offsetX + x + dot.vx * 0.46;
            dot.y = y + dot.vy * 0.46;
            dot.age = 0;
            dot.life = 0.61 + random() * 1.17;
            dot.scale = 0.1 + 0.46 * random() ** 2;
        }
    }
    function draw(alpha, dt) {
        for (const dot of pool) {
            if (dot.age >= 2) continue;
            dot.age += dt;
            const t = dot.age / dot.life;
            if (t >= 1 || alpha === 0) {
                dot.age = 2;
                dot.image.setVisible(false);
                continue;
            }
            const x = dot.x + dot.vx * dot.age, y = dot.y + dot.vy * dot.age;
            const scale = dot.scale * (1 - 0.6 * t), r = scale * 48;
            dot.image.setVisible(x > reef.offsetX + r && x < reef.offsetX + WIDTH - r && y > r && y < HEIGHT - r)
                .setPosition(x, y).setScale(scale).setAlpha(alpha * Math.min(1, (1 - t) * 1.4));
        }
    }
    return { stir, draw };
}

function nightPainting(reef) {
    const { scene, offsetX } = reef;
    const add = (key, x, y, z) => scene.add.image(offsetX + x, y, key).setDepth(z);
    let ocean, painted = 0;
    function resize() {
        if (reef.waterScale <= painted) return;
        painted = reef.waterScale;
        if (ocean) reef.releaseCanvas('moon-water');
        reef.canvas('moon-water', WIDTH, HEIGHT, ctx => moonWater(ctx, reef), painted > 1 ? painted : 0.875);
        if (ocean) ocean.setTexture('moon-water');
        else ocean = add('moon-water', 0, 0, -5.97).setOrigin(0);
        ocean.setDisplaySize(WIDTH, HEIGHT);
    }
    resize();
    reef.canvas('moon-veil', 64, 160, shade);
    const veil = add('moon-veil', 0, 0, -4.55).setOrigin(0).setDisplaySize(WIDTH, HEIGHT);
    // The letter strip is separate from the painting in landscape.
    // Keep the shell faces and the portrait letter tray on bright paper.
    const panel = scene.add.rectangle(0, 0, offsetX, HEIGHT, 0x0d2558)
        .setDepth(-0.95).setOrigin(0);
    const day = scene.children.list.filter(child => ['reef-water', 'reef-sunlight'].includes(child.texture?.key));
    const shimmer = fluorescence(reef, add);
    const shoal = flashlightFish(reef);
    const flashes = sparks(reef, add);
    let time = 0, light, strength = 0;
    function stir(x, y, n) {
        if (x < 0 || x > WIDTH || y < 0 || y > HEIGHT) return;
        flashes.stir(x, y, n);
        light = { x, y };
        strength = 1.8;
    }
    function update(dt, alpha) {
        time += dt;
        strength -= dt;
        if (strength <= 0 || !alpha) light = null;
        for (const layer of day) layer.visible = alpha < 1;
        panel.setAlpha(0.68 * alpha);
        ocean.setAlpha(alpha);
        veil.setAlpha(alpha);
        shimmer(alpha, time, light);
        shoal.update(dt, light, alpha);
        flashes.draw(alpha, dt);
    }
    return { row: shoal.row, stir, update, resize };
}

const moon = '<path fill="#f5cd70" d="M19.9 14.1A8.9 8.9 0 0 1 9.7 3.2 9 9 0 1 0 19.9 14.1Z"/><path d="M17 3v6M14 6h6"/>';
const sun = '<circle cx="12" cy="12" r="5" fill="#f5cd70"/><path d="M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18.5 18.5L20 20M4 20l1.5-1.5M18.5 5.5L20 4"/>';

export function afterDark(reef, book, changed) {
    const button = document.createElement('button');
    button.id = 'reef-moon';
    button.type = 'button';
    button.hidden = true;
    button.setAttribute('aria-keyshortcuts', 'n');
    book.after(button);
    let night, on = false, level = 0;
    function label() {
        button.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + (on ? sun : moon) + '</svg>';
        button.title = on ? 'Return to daylight' : 'Visit the reef at night';
        button.setAttribute('aria-label', button.title);
    }
    label();
    function tick(ms) {
        if (!night || (!on && !level)) return;
        const dt = reef.reducedMotion ? 0 : Math.min(100, ms) / 1000;
        level = reef.reducedMotion ? Number(on) : clamp(level + (on ? dt : -dt) * 1.24);
        night.update(dt, level * level * (3 - 2 * level));
    }
    function toggle() {
        if (button.hidden) return;
        on = !on;
        night ??= nightPainting(reef);
        const action = reef.reducedMotion ? 'Tap' : 'Stir';
        reef.hint = on ? action + ' the water to see it glow' : undefined;
        reef.scene.showHint();
        label();
        if (!on && !level) night.update(0, 0);
        else tick(0);
        changed();
    }
    button.onclick = toggle;
    return {
        tick, toggle,
        resize() { night?.resize(); },
        show() { button.hidden = false; },
        get visitors() { return on ? night.row : []; },
        get lead() { return on ? night.row[3] : null; },
        stir(x, y, n = 12) {
            if (!on) return;
            night.stir(x, y, n);
            if (reef.reducedMotion) tick(0);
        },
        sweep(a, b) {
            if (!on) return;
            const n = reef.reducedMotion ? 1 : Math.min(8, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 24));
            for (let i = 1; i <= n; i++) {
                const x = a.x + (b.x - a.x) * i / n - reef.offsetX;
                night.stir(x, a.y + (b.y - a.y) * i / n, reef.reducedMotion ? 12 : 3);
            }
            if (reef.reducedMotion) tick(0);
        },
        destroy() { button.remove(); }
    };
}

