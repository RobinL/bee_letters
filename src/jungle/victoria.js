import { Reflection } from './reflections.js';

// Victoria amazonica opens in the evening. Broad pink guard petals spread
// low over the water while the inner petals stay cupped around the stamens.
const clamp = t => Math.max(0, Math.min(1, t));
const ease = t => 0.5 - 0.5 * Math.cos(Math.PI * clamp(t));

export function planVictoria(random) {
    const range = (a, b) => a + random() * (b - a);
    const side = random() < 0.5 ? 1 : -1;
    const inset = range(239, 247);
    const x = side === 1 ? inset : 1344 - inset;
    const y = range(406, 416);
    const width = range(144, 157);
    const pads = [
        { x, y, width, delay: 0.41 },
        { x: x + side * width * 0.37, y: y + width * 0.29, width: width * range(0.45, 0.53), delay: 0.87 }
    ];
    if (random() < 0.6) {
        pads.push({ x: x - side * width * 0.10, y: y + width * 0.31, width: width * 0.24, delay: 1.05 });
    }
    return { pads, side, spin: range(0, Math.PI * 2), blush: random() < 0.5 };
}

function paintFlower(textures, { spin, blush }) {
    const texture = textures.createCanvas('jungle-victoria', 144, 112);
    const ctx = texture.context;
    const image = name => textures.get('bloom-' + name).getSourceImage();
    const petals = [];
    for (const [row, count] of [14, 12, 10].entries()) {
        const colour = row === 0 ? 'clematis-petal-2'
            : row === 1 && blush ? 'dahlia-petal-3' : 'daisy-petal-2';
        for (let i = 0; i < count; i++) {
            const angle = spin + (i + row * 0.5) * Math.PI * 2 / count;
            petals.push({
                image: image(colour), row, depth: Math.sin(angle), lateral: Math.cos(angle),
                length: 48 - row * 8 + 3 * Math.sin(i * 7 + spin)
            });
        }
    }
    petals.sort((a, b) => a.depth - b.depth);
    const heart = image('daisy-centre');
    let previous = -1;
    return growth => {
        // Draw only during the opening. Reuse the finished texture as it
        // bobs, so the number of petals has no effect on the idle scene.
        const frame = Math.floor(growth * 72);
        if (frame === previous) return;
        previous = frame;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, 144, 112);
        ctx.translate(72, 73);
        const bud = ease(growth / 0.32);
        ctx.scale(bud, bud);
        const spread = 1 + ease((growth - 0.17) / 0.56);
        ctx.fillStyle = '#6620304a';
        ctx.beginPath();
        ctx.ellipse(0, 7, spread * 26, spread * 7, 0, 0, 2 * Math.PI);
        ctx.fill();
        ctx.fillStyle = '#cc547b';
        ctx.beginPath();
        ctx.ellipse(0, -7, spread * 13, 14, 0, 0, 2 * Math.PI);
        ctx.fill();
        for (const { image, row, depth, lateral, length } of petals) {
            const open = ease((growth - 0.11 - row * 0.13 - depth * 0.06) / 0.57);
            const angle = 0.18 + open * (1.30 - row * 0.31 + depth * 0.14);
            const dx = lateral * Math.sin(angle);
            const dy = depth * 0.53 * Math.sin(angle) - 0.9 * Math.cos(angle);
            const width = (25 - row * 3) * (0.65 + 0.35 * open);
            const height = length * Math.hypot(dx, dy);
            ctx.save();
            ctx.translate(dx * 7, depth * 3 - row * 3);
            ctx.rotate(Math.atan2(dx, -dy));
            ctx.drawImage(image, -width / 2, -height, width, height);
            ctx.restore();
        }
        const pollen = ease((growth - 0.56) / 0.44);
        ctx.translate(0, -15);
        ctx.scale(pollen, pollen);
        ctx.drawImage(heart, -13, -5, 26, 12);
        for (let i = 0; i < 32; i++) {
            const angle = spin + i * 2.39996;
            const x = Math.cos(angle) * (10 + i % 8);
            const y = Math.sin(angle) * 6 - 4 - i % 4;
            ctx.strokeStyle = '#d58012';
            ctx.lineWidth = 1.25;
            ctx.beginPath();
            ctx.moveTo(x * 0.58, 2);
            ctx.quadraticCurveTo(x * 0.8, y, x, y);
            ctx.stroke();
            ctx.fillStyle = i % 2 ? '#ffb000' : '#ffe777';
            ctx.beginPath();
            ctx.arc(x, y, 1.65, 0, Math.PI * 2);
            ctx.fill();
        }
        texture.refresh();
    };
}

export function addVictoria(scene, offsetX, ink, random, swell = () => 0) {
    const plan = planVictoria(random);
    const paint = paintFlower(scene.textures, plan);
    const leaves = plan.pads.map(({ x, y }) =>
        scene.add.image(offsetX + x, y, 'jungle-pad').setDepth(-4.9 + y / 10000));
    const flower = scene.add.image(0, 0, 'jungle-victoria').setDepth(-4.6).setOrigin(0.5, 73 / 112);
    const pad = new Reflection(scene, leaves[0], 'jungle-pad', 7);
    const petals = new Reflection(scene, flower, 'jungle-victoria', 10);

    function update(seconds) {
        for (const [i, { x, y, width, delay }] of plan.pads.entries()) {
            const t = ease((seconds - delay) / 1.67);
            const wave = plan.spin + seconds * 1.54 + i * 0.83;
            const px = x + 3 * Math.sin(wave * 0.53);
            const size = width * t;
            // Sample both rims so a ripple from one side rolls the leaf
            // before it reaches the flower, then passes on to its neighbour.
            const left = swell(px - size * 0.36, y);
            const right = swell(px + size * 0.36, y);
            const roll = (left - right) * 0.043;
            const py = y + 1.6 * Math.sin(wave) - left - right - 2.6 * swell(px, y);
            leaves[i].setPosition(offsetX + px, py).setScale(size / leaves[i].width).setRotation(roll);
            if (size) {
                ink.fillStyle(0x126f67, 0.28);
                ink.fillEllipse(px + 4, py + size * 0.09, size * 1.08, size * 0.3, 36);
                ink.lineStyle(1.7, 0xfffeed, 0.74 + 0.17 * Math.cos(wave));
                ink.strokeEllipse(px, py + size * 0.06, size * 1.15, size * 0.39, 36);
            }
            if (!i) {
                const dx = plan.side * 13;
                flower.setPosition(offsetX + px + dx, py - 5 + roll * dx);
                flower.rotation = 0.035 * Math.sin(wave + 0.6) + roll;
                paint(clamp((seconds - 1.27) / 3.47));
                const line = py + size * 0.18;
                const impulse = Math.min(1, Math.abs(left) + Math.abs(right));
                pad.draw({
                    x: offsetX + px, y: py, line, width: size, angle: roll,
                    time: seconds, alpha: 0.22 * t, impulse
                });
                petals.draw({
                    x: flower.x, y: flower.y - 17, line, width: flower.width, angle: flower.rotation,
                    time: seconds, alpha: 0.34 * t, impulse
                });
            }
        }
    }

    function destroy() {
        for (const leaf of leaves) leaf.destroy();
        flower.destroy();
        scene.textures.remove('jungle-victoria');
    }
    return { update, destroy, pad: plan.pads[0] };
}
