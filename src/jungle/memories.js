import { rosette } from '../garden/rosettes.js';

// One page at a time, showing the original picture beside the exact
// flower it went to. The droplet is the same texture on every visit.
function paintMemory(ctx, scene, { key, bloom, letter }) {
    ctx.save();
    ctx.shadowColor = '#13344666';
    ctx.shadowBlur = 13;
    ctx.shadowOffsetY = 8;
    const glass = ctx.createRadialGradient(-36, -62, 56, 0, 0, 147);
    glass.addColorStop(0, '#fffdfa');
    glass.addColorStop(0.86, '#fff9e5');
    glass.addColorStop(1, '#e1efc4');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.arc(0, 0, 146, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#fffdf1';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 137, Math.PI, 4.35);
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'white';
    ctx.stroke();

    const image = scene.textures.get(key).getSourceImage();
    const scale = 210 / Math.max(image.width, image.height);
    const w = image.width * scale, h = image.height * scale;
    ctx.drawImage(image, -9 - w / 2, -7 - h / 2, w, h);
    const leaf = scene.textures.get('jungle-monstera').getSourceImage();
    ctx.translate(111, 98);
    for (const side of [-1, 1]) {
        ctx.save();
        ctx.rotate(side === 1 ? 0.29 : -1.93);
        ctx.drawImage(leaf, -42, -93, 84, 97);
        ctx.restore();
    }
    rosette('echo', { x: 0, y: 0, at: 0 }, 128, 0, null, bloom, (a, b) => b)(ctx, 1);
    ctx.font = (letter.length > 1 ? 40 : 51) + 'px Andika, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 5;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#30241e';
    ctx.fillStyle = '#fff';
    ctx.strokeText(letter, 0, -1);
    ctx.fillText(letter, 0, -1);
}

// On press, account for the alternating sides of the vine. When sliding
// along it, use height alone so a child doesn't have to zigzag.
export function nearestBloom(memories, x, y, sliding) {
    let distance = Infinity, closest;
    for (const m of memories) {
        const d = (sliding ? 0 : (x - m.x) ** 2) + (y - m.y) ** 2;
        if (d < distance) {
            closest = m;
            distance = d;
        }
    }
    return closest;
}

export function createMemories(landscape, memories, vine, width) {
    const { scene, offsetX, reducedMotion } = landscape;
    const group = scene.add.container(offsetX + 672, 373).setDepth(12).setVisible(false);
    const mark = scene.add.graphics().setVisible(false);
    vine.add(mark);
    let current, page, repeat, hide, finger;
    function close() {
        repeat?.remove();
        hide?.remove();
        finger = current = null;
        scene.tweens.killTweensOf(group);
        group.setVisible(false);
        mark.setVisible(false);
    }
    function show(memory, sliding) {
        if (!memory || (current === memory && sliding)) return;
        current = memory;
        page ??= landscape.layer(group, {
            x: 0, y: 0, bounds: { left: -180, top: -182, width: 390, height: 381 },
            paint: ctx => paintMemory(ctx, scene, current)
        });
        page.render(1);
        mark.clear().setPosition(memory.x, memory.y).setVisible(true);
        mark.lineStyle(4, 0x9e611c).strokeCircle(0, 0, memory.size / 2 + 4);
        mark.lineStyle(3, 0xfffa9b).strokeCircle(0, 0, memory.size / 2 + 2);
        group.setVisible(true).setScale(1).setAlpha(1);
        scene.tweens.killTweensOf(group);
        if (!reducedMotion && !sliding) {
            group.setScale(0.74);
            scene.tweens.add({ targets: group, scale: 1, duration: 280, ease: 'Back.easeOut' });
        }

        // The displayed picture follows immediately. Wait for the finger
        // to settle before starting a new spoken word during a swipe.
        repeat?.remove();
        hide?.remove();
        // Saved matches keep the chosen flower, which can be a different
        // sound from the artwork's original recording in a mixed round.
        const split = memory.key.indexOf('_');
        const speak = () => scene.voice.speak(memory.key.slice(0, split), memory.key.slice(split + 1), true);
        if (sliding) repeat = scene.time.delayedCall(145, speak);
        else speak();
        hide = scene.time.delayedCall(4200, () => {
            if (reducedMotion) close();
            else scene.tweens.add({ targets: group, alpha: 0, duration: 430, onComplete: close });
        });
    }
    function touch(worldX, worldY, p) {
        close();
        const { x, y } = vine.getLocalTransformMatrix().applyInverse(worldX, worldY);
        if (x < 0 || x >= width || y < 0 || y > 768 || !memories.length) return false;
        finger = p;
        show(nearestBloom(memories, x, y, false), false);
        return true;
    }
    function move(p, worldX, worldY) {
        if (p !== finger || !p.isDown) return;
        const { x, y } = vine.getLocalTransformMatrix().applyInverse(worldX, worldY);
        if (Math.abs(x - width / 2) > 112) return;
        show(nearestBloom(memories, x, y, true), true);
    }
    return { touch, move, close };
}
