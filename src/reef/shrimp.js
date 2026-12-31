// Scarlet skunk cleaner shrimp, viewed from the side. Use the same pen
// for the large guide illustration and eight small walking poses. Its
// long white antennae advertise its cleaning station to passing fishes.
export function drawShrimp(ctx, phase) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const cream = '#fff9dc', red = '#d04129', line = '#903c33';
    function stroke(ink, weight) {
        ctx.lineWidth = weight;
        ctx.strokeStyle = ink;
        ctx.stroke();
    }
    function spot(x, y, r, ink) {
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.fillStyle = ink;
        ctx.fill();
    }
    function legs(side) {
        for (let i = 0; i < 5; i++) {
            const beat = phase + i * 2.37 + (side < 0 ? Math.PI : 0);
            const x = i * 3.6, reach = i - 1.7;
            const foot = x + 7 * reach + 3.5 * Math.sin(beat);
            const y = 15 + side - Math.max(0, Math.cos(beat)) * (i === 4 ? 8 : 3);
            ctx.beginPath();
            ctx.moveTo(x, 3);
            ctx.lineTo(x + reach * 2, 7);
            ctx.lineTo(foot - reach * 1.7, 4 + side);
            ctx.lineTo(foot, y);
            stroke(side > 0 ? '#98572d' : '#895241ca', 1.5);
            stroke(i === 4 ? cream : side > 0 ? '#ffce76' : '#d38849', 0.96);
            if (i >= 3) spot(foot, y, 1, cream);
        }
    }
    for (let i = 0; i < 5; i++) {
        ctx.beginPath();
        const x = -3 - i * 3;
        ctx.moveTo(x, 0);
        ctx.quadraticCurveTo(x - 2, 6, x - 7 + Math.cos(phase + i), 8);
        stroke('#cb73469e', 1.84);
        stroke('#ffd492ba', 0.93);
    }
    legs(-1);
    // The uropods flare below the six tapering abdominal segments.
    const wave = Math.cos(phase) * 1.6;
    for (let i = -1; i <= 1; i++) {
        const y = 7 + i * 4 + wave;
        ctx.beginPath();
        ctx.moveTo(-26, 6);
        ctx.quadraticCurveTo(-32, y, -37 + i, y);
        stroke(line, 4.6);
        stroke(red, 3.5);
        spot(-36 + i, y, 1.46, cream);
    }
    ctx.beginPath();
    ctx.moveTo(-30, 4);
    ctx.bezierCurveTo(-19, -14, -8, -12, 1, -10);
    ctx.quadraticCurveTo(13, -8, 25, -7.7);
    ctx.quadraticCurveTo(18, -4, 16, 1);
    ctx.bezierCurveTo(10, 8, -4, 5, -11, 2);
    ctx.quadraticCurveTo(-19, 0, -27, 9);
    ctx.closePath();
    const wash = ctx.createLinearGradient(0, -10, 0, 7);
    wash.addColorStop(0, '#db4a32');
    wash.addColorStop(0.38, '#ff8d4a');
    wash.addColorStop(0.78, '#ffc876');
    wash.addColorStop(1, '#e28a4d');
    ctx.fillStyle = wash;
    ctx.fill();
    stroke(line, 0.86);
    // Flecks of darker pigment are trapped between the translucent plates.
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 137; i++) {
        spot(i * 17 % 49 - 29, i * 8 % 17 - 11, 0.33 + (i * 5 % 11) * 0.041,
            i % 3 ? '#a0442c54' : '#ffe6b99e');
    }
    ctx.restore();
    ctx.beginPath();
    ctx.moveTo(-29, 6);
    ctx.bezierCurveTo(-13, -13, -10, -5, 18, -5.7);
    stroke(red, 4.8);
    stroke(cream, 1.68);
    for (let i = 0; i < 6; i++) {
        const x = -3 - i * 4.4, y = -9.4 + 0.39 * i * i;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x - 3, y + 2, x + i / 3, y + 11 - i);
        stroke('#b252396f', 0.8);
        spot(x + 1.4, y + 7.8, 0.79, cream);
    }
    legs(1);
    // The two long antennae swing independently of the shorter pair.
    for (let i = 0; i < 4; i++) {
        const sway = Math.sin(phase + i * 2.1) * 3;
        const high = [-43, -35, -25, -10][i];
        ctx.beginPath();
        ctx.moveTo(15, -1);
        ctx.quadraticCurveTo(33 + 4 * i, high + sway, [6, 55, 70, 61][i], high + sway + 6);
        stroke('#704339be', 1.66);
        stroke('#fffdf2', 1.08);
    }
    spot(15.5, -3.3, 2.6, '#fff0b1');
    spot(16.1, -3.4, 2.1, '#41262a');
    spot(16.8, -4.1, 0.72, '#fffef8');
}

// The host is in front of the shrimp. It walks out onto the sand to
// forage and retreats tail first when a finger approaches its station.
export function cleaner(reef, patch) {
    const side = patch.cleaner;
    const key = 'reef-shrimp';
    const w = 120, h = 68, scale = 2;
    const sheet = reef.canvas(key, w * 4, h * 2, ctx => {
        for (let i = 0; i < 8; i++) {
            ctx.save();
            ctx.translate(i % 4 * w + 44, Math.floor(i / 4) * h + 46);
            drawShrimp(ctx, i * Math.PI / 4);
            ctx.restore();
        }
    }, scale);
    for (let i = 0; i < 8; i++) {
        sheet.texture.add('pose' + i, 0, i % 4 * w * scale, Math.floor(i / 4) * h * scale, w * scale, h * scale);
    }
    const sprite = reef.scene.add.image(0, 0, key, 'pose0').setDepth(-4.7)
        .setOrigin(44 / w, 46 / h).setScale(0.86 / scale).setFlipX(side < 0);
    const shadow = reef.scene.add.ellipse(0, 0, 48, 7, 0x613025, 0.2).setDepth(-4.71);
    let t = 0, wait = 0, reach = reef.reducedMotion ? 1 : 0;
    const animal = {
        species: 'shrimp',
        portrait(ctx) {
            ctx.save();
            ctx.translate(136, 143);
            ctx.scale(2.95, 2.95);
            drawShrimp(ctx, 1.1);
            ctx.restore();
        },
        update(delta, pointer) {
            t += delta * 0.001;
            const watch = wait > 0 ? patch.x + side * 92 : this.x;
            if (pointer && Math.hypot(pointer.x - watch, pointer.y - this.y) < 64) wait = 1470;
            if (wait > 0) {
                wait -= delta;
                reach = Math.max(0, reach - delta / 245);
            } else {
                reach = Math.min(1, reach + delta / 1550);
            }
            const step = reach * reach * (3 - 2 * reach);
            const { mix = 0, lift = 0, sway = 0 } = this.visit ?? {};
            const beat = 9 * t + Math.sin(t * 2.5) + step * 16 + 2 * sway;
            const wander = 17 * Math.sin(1.2 * t) + 6 * Math.sin(t * 2.61);
            this.x = patch.x + side * step * (92 + wander * (1 - mix) + 5 * lift + 3 * sway);
            this.y = patch.y - 18 + Math.sin(beat) * 0.65 - 2 * Math.sin(t * 1.24) - 29 * lift;
            this.visible = reach > 0.65;
            this.ready = reach === 1 && wait <= 0;
            shadow.setPosition(reef.offsetX + this.x, patch.y - 5).setAlpha(reach * (1 - lift * 0.78));
            const depth = lift > 0 ? -2.5 : -4.7;
            if (sprite.depth !== depth) sprite.setDepth(depth);
            sprite.setRotation(-side * (0.56 * lift + 0.09 * sway));
            sprite.setVisible(reach > 0).setPosition(reef.offsetX + this.x, this.y)
                .setFrame('pose' + (Math.floor(beat * 4 / Math.PI) % 8));
        }
    };
    animal.update(0);
    return animal;
}
