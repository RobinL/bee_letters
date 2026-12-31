// The painted falls meet the river at (676, 178). Keep all glints faint, so
// the only things that glow brightly over this water are the draggable pictures.
function fallingWater(ink, glints, time) {
    for (let i = 0; i < 17; i++) {
        const x = 657 + (i * 17 % 38);
        const t = (time * 1.8 + i * 0.37) % 1;
        const y = 124 + 42 * t * t;
        ink.lineStyle(1.5, 0xfffff4, 0.58 * Math.sin(Math.PI * t));
        ink.lineBetween(x, y, x + Math.sin(i) * 2, y + 3 + 9 * t);
        // A little spray drifts outwards at the foot of the falls.
        const puff = (time * 0.85 + i * 0.63) % 1;
        ink.fillStyle(0xfffff6, 0.22 * (1 - puff));
        ink.fillEllipse(x + (x - 676) * puff, 176 - puff * 11, 6 + 12 * puff, 5 + 10 * puff, 10);
    }
    for (const { x, y, phase, width } of glints) {
        const wave = Math.sin(time * 1.7 + phase);
        const height = 0.5 + 0.5 * Math.sin(time * 2.3 + phase);
        ink.fillStyle(0xffffea, 0.58 * height);
        ink.fillRect(x + 6 * wave, y, width * (1.2 + wave), 1.7);
        ink.fillRect(x + width * 0.7 + 4 * wave, y + 4, width * 0.4, 1.3);
    }
}

const clamp = t => Math.max(0, Math.min(1, t));

// Tiny neon tetras follow the same winding current a fraction of a second
// apart. Their two ranks fan out on the bends and close up on the straights.
function createTetras(scene, offsetX, ink, start) {
    const school = [0, 13, -9, 7, -16, 14, -5].map((lane, i) => {
        const sprite = scene.add.image(0, 0, 'jungle-tetra').setDepth(-5.75);
        const width = 25 + 4 * Math.cos(i * 2.6 + start);
        sprite.setScale(width / sprite.width);
        return { sprite, width, lane, dx: 0, dy: 0, kickX: 0, kickY: 0 };
    });

    function disturb(x, y) {
        for (const fish of school) {
            const dx = fish.sprite.x - offsetX - x;
            const dy = fish.sprite.y - y;
            const room = clamp((51 - Math.hypot(fish.dx, fish.dy)) / 26);
            const strength = room * 530 * (1 - Math.hypot(dx, dy) / 190);
            if (strength <= 0) continue;
            const away = Math.atan2(dy, dx) + fish.lane * 0.025;
            fish.kickX = strength * Math.cos(away);
            fish.kickY = strength * Math.sin(away);
        }
    }

    function update(time, dt, alpha) {
        const decay = Math.exp(-4.6 * dt);
        for (const [i, fish] of school.entries()) {
            const { sprite, width, lane } = fish;
            // A short kick away from a lifted picture, then a damped return
            // to the moving shoal. Keep position continuous on repeated taps.
            fish.dx = (fish.dx + fish.kickX * dt) * decay;
            fish.dy = (fish.dy + fish.kickY * dt) * decay;
            fish.kickX *= decay;
            fish.kickY *= decay;

            const t = time - i * 0.08;
            const burst = 2.1 * t + start;
            const angle = start + 0.21 * t + 0.09 * Math.sin(burst) - i * 0.045;
            const rate = 0.21 + 0.189 * Math.cos(burst);
            const beat = t * 6 + i * 1.6;
            // Measure the lane across the current, including at a tight turn.
            const tx = 382 * Math.sin(angle);
            const ty = 176 * Math.cos(2 * angle);
            const across = lane / Math.hypot(tx, ty);
            const x = 672 - 382 * Math.cos(angle) - across * ty + fish.dx;
            const y = 392 + 88 * Math.sin(2 * angle) + across * tx
                + 11 * Math.sin(t * 0.42) + 2 * Math.sin(beat) + fish.dy;
            const vx = tx * rate + fish.kickX - 4.6 * fish.dx;
            const vy = ty * rate + fish.kickY - 4.6 * fish.dy;
            const pitch = Math.atan2(vy, Math.abs(vx) + 16) * Math.sign(vx);
            const shimmer = Math.max(0, Math.sin(t * 3.2 - i * 0.71)) ** 6;
            const light = alpha * (0.46 + 0.15 * Math.abs(Math.sin(angle)) + 0.22 * shimmer);
            sprite.setPosition(offsetX + x, y).setFlipX(vx < 0).setAlpha(light);
            sprite.rotation = 0.72 * pitch + 0.06 * Math.cos(beat);
            ink.fillStyle(0x175a6d, light * 0.22);
            ink.fillEllipse(x + 3, y + 8, width * 0.94, 5, 10);
        }
    }

    function destroy() {
        for (const fish of school) fish.sprite.destroy();
        school.length = 0;
    }

    update(0, 0, 1);
    return { disturb, update, destroy };
}

function splash(foam, x, y, t, size) {
    if (t < 0 || t >= 1) return;
    foam.lineStyle(2, 0xfffcea, (1 - t) * 0.9);
    foam.strokeEllipse(x, y, size * (0.24 + t), size * (0.04 + t * 0.12), 24);
    for (let i = 0; i < 14; i++) {
        const u = t * (1.4 + (i % 5) * 0.19);
        if (u > 1) continue;
        const dx = (i - 6.5) * (0.025 + 0.048 * u);
        const lift = u * (1 - u) * (1 + 0.45 * Math.sin(i * 7.4));
        foam.fillStyle(i % 3 ? 0xffffed : 0x82d8ca, 0.85 * (1 - u));
        foam.fillEllipse(x + dx * size, y - lift * size, 3 + (i % 3), 7 - 4 * u, 8);
    }
}

export function createRiver(scene, offsetX, random, reducedMotion) {
    const pick = values => values[Math.floor(random() * values.length)];
    const glints = Array.from({ length: 19 }, (_, i) => ({
        x: 200 + random() * 944, y: 204 + i * 20, phase: random() * 6.28, width: 10 + random() * 24
    }));
    const ink = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.8);
    const foam = scene.add.graphics().setPosition(offsetX, 0).setDepth(-5.1);
    const objects = [ink, foam];
    const animations = [];
    let time = 0;
    let elapsed = 0;
    fallingWater(ink, glints, 0);
    const start = random() * Math.PI * 2;
    let tetras = reducedMotion ? null : createTetras(scene, offsetX, ink, start);

    function disturb(x, y) {
        if (!animations.length) tetras?.disturb(x, y);
    }

    function animal(species, width, depth) {
        const image = scene.add.image(0, 0, 'jungle-' + species).setDepth(depth);
        image.setScale(width / image.width);
        objects.push(image);
        return image;
    }

    // One current per shoal. Stagger neighbours down a shallow S bend, and
    // let each fish dip into deeper, hazier water to change direction.
    function shoal(species, count, width, y, side) {
        const speed = 0.16 + random() * 0.07;
        // The far shoal enters later, clear of the congratulations message.
        const delay = y < 300 ? 2 : 0;
        for (let i = 0; i < count; i++) {
            const size = width * (0.82 + random() * 0.24);
            const fish = animal(species, size, -5.7);
            const phase = random() * Math.PI * 2;
            const drift = (i - (count - 1) / 2) * width * 1.33 / 310;
            const row = count > 1 ? (i % 2 ? 11 : -11) : 0;
            animations.push(t => {
                const current = speed * (t - delay) + (delay ? 0.23 : 1.12);
                const angle = (reducedMotion ? (delay ? 0.6 : 1.15) : current) + drift;
                const beat = phase + t * 4;
                const forward = side * Math.sin(angle);
                const x = 672 - side * 310 * Math.cos(angle) + Math.sin(beat) * 2;
                const depth = Math.sin(2 * angle + phase * 0.2);
                const bob = y + row + depth * 12 + Math.sin(beat * 0.5) * 4;
                const arrival = clamp((t - 0.15 * i - delay) / 1.3);
                const opacity = arrival * clamp(Math.abs(forward) * 2) * (0.73 + depth * 0.1);
                fish.setPosition(offsetX + x, bob).setFlipX(forward < 0).setAlpha(opacity);
                fish.rotation = 0.065 * Math.cos(beat);
                const bubble = (t * 0.58 + phase) % 1;
                if (bubble < 0.5) {
                    foam.lineStyle(1.5, 0xffffed, opacity * (1 - 2 * bubble));
                    const diameter = 2 + bubble * 10;
                    foam.strokeEllipse(x + Math.sign(forward) * size * 0.47, bob - bubble * 76, diameter, diameter, 10);
                }
            });
        }
    }

    function swimmer(species, width, line, side, period, lag) {
        const under = animal(species, width, -5.5).setTint(0xb2efe2);
        const above = animal(species, width, -5.4);
        // Keep the waterline level even while a dolphin pitches on take-off.
        const clip = scene.make.graphics({ add: false });
        clip.fillRect(offsetX, 0, 1344, line);
        above.setMask(clip.createGeometryMask());
        objects.push(clip);
        const leaper = species === 'dolphin' && !reducedMotion;
        const height = above.displayHeight;

        animations.push(t => {
            const crossing = 0.12 + t / period - lag;
            const angle = Math.PI * crossing;
            const forward = side * Math.sin(angle);
            const dir = Math.sign(forward);
            const x = 672 - side * 340 * Math.cos(angle);
            const alpha = clamp(Math.abs(forward) * 3) * clamp((t - lag * 3) / 1.2);
            const breath = Math.sin(3 * angle) ** 2;
            const dive = 1 - clamp(Math.abs(forward) * 2);
            const offset = height * (0.12 + dive * 0.56 - breath * 0.24);
            const along = ((crossing % 1) - 0.5) * period;
            const arc = leaper ? clamp(1 - (along / 1.42) ** 2) : 0;
            // The painted dolphin's snout already points about 20 degrees up.
            const tilt = Math.sin(1.6 * along) * clamp(2 - Math.abs(along));
            const pitch = leaper ? dir * (0.3 + 0.72 * tilt) : 0;
            const y = line + offset - arc * width * 0.43;
            for (const sprite of [under, above]) {
                sprite.setPosition(offsetX + x, y).setFlipX(dir < 0).setRotation(pitch);
            }
            under.setAlpha(alpha * 0.53);
            above.setAlpha(alpha);

            // The shadow stays on the water. The bow wave trails off as
            // the animal clears the surface, leaving two expanding rings.
            ink.fillStyle(0x1c6e76, alpha * (0.2 - 0.09 * arc));
            ink.fillEllipse(x, line + 5, width * 0.95, width * 0.13, 24);
            const wake = alpha * (1 - arc) * (1 - dive);
            const pulse = (t * 0.8 + lag) % 1;
            foam.lineStyle(1.8, 0xfffdec, wake * (1 - pulse) * 0.8);
            foam.strokeEllipse(x - dir * pulse * 23, line, width * (1 + pulse * 0.4), width * (0.09 + pulse * 0.13), 24);
            foam.fillStyle(0xffffec, 0.73 * wake);
            foam.fillEllipse(x + dir * width * 0.25, line + 1, width * 0.48, 3, 12);
            if (leaper) {
                const travel = dir * 340 * Math.sin(Math.PI * 1.15 / period);
                splash(foam, 672 - travel, line, along + 1.3, width);
                splash(foam, 672 + travel, line, along - 0.93, width);
            }
        });
    }

    function finish() {
        if (animations.length) return;
        const side = random() < 0.5 ? -1 : 1;
        const species = pick(['dolphin', 'dolphin', 'caiman', 'manatee', 'turtle']);
        const period = species === 'dolphin' ? 12 : 14 + random() * 5;
        const width = { dolphin: 165, manatee: 172, caiman: 202, turtle: 101 }[species];
        swimmer(species, width, 388, side, period, 0);
        if (species !== 'caiman') {
            swimmer(species, width * 0.61, 424, side, period, width / 1050);
        }
        if (species === 'turtle') swimmer(species, 54, 359, side, period, 0.19);

        const far = pick(['angelfish', 'discus', 'tetra']);
        shoal(far, 3 + Math.floor(random() * 3), 39, 272, -side);
        const visitor = pick(['arapaima', 'stingray', 'tetra', 'discus'].filter(name => name !== far));
        if (visitor === 'arapaima' || visitor === 'stingray') {
            shoal(visitor, 1, 114, 501, side);
        } else {
            shoal(visitor, 5 + Math.floor(random() * 3), 44, 501, side);
        }
        // A complete, still scene with the family in midstream.
        elapsed = reducedMotion ? period * 0.38 : 0;
        for (const animate of animations) animate(elapsed);
    }

    function update(delta) {
        if (reducedMotion) return;
        time += delta / 1000;
        fallingWater(ink.clear(), glints, time);
        if (animations.length) elapsed += delta / 1000;
        if (tetras && elapsed >= 0.6) {
            tetras.destroy();
            tetras = null;
        }
        tetras?.update(time, delta / 1000, 1 - elapsed / 0.6);
        if (!animations.length) return;
        foam.clear();
        for (const animate of animations) animate(elapsed);
    }

    function destroy() {
        tetras?.destroy();
        for (const object of objects) {
            object.clearMask(true);
            object.destroy();
        }
        animations.length = objects.length = 0;
    }

    return { disturb, finish, update, destroy };
}
