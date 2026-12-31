const clamp = n => Math.max(0, Math.min(1, n));

// Ripples travel through the image in the water. Near the contact line
// the image stays almost continuous. Farther away the crests stretch,
// break and take on more of the colour of the river.
export function reflectionAt(height, phase, impulse = 0, wave = {}) {
    const distance = clamp(height / 185);
    const swell = Math.sin(phase - height * 0.17);
    const riffle = Math.sin(phase * 1.61 - height * 0.49 + swell);
    const disturbance = impulse * Math.sin(phase * 4 - height * 0.33);
    const strength = 0.22 + distance * 1.43 + impulse * 0.78;
    wave.x = strength * (4.1 * swell + 4.6 * riffle + disturbance * 3);
    wave.y = strength * (1.4 * riffle + disturbance);
    wave.stretch = 1 + strength * (0.064 * riffle - 0.02 * swell);
    wave.thickness = 0.92 + 0.15 * riffle + 0.05 * swell;
    wave.alpha = (1 - distance) * (0.8 + 0.2 * riffle) * (1 - 0.39 * impulse);
    return wave;
}

// A row samples its original painting in both renderers. No framebuffer
// reads or per-frame texture uploads. The common transform mirrors the
// painting about the waterline, foreshortened towards the viewer.
export class Reflection {
    constructor(scene, owner, texture, count) {
        this.plane = scene.add.container().setDepth(-5.84).setScale(1, -0.48).setAlpha(0);
        this.wave = {};
        this.rows = Array.from({ length: count }, () =>
            scene.add.image(0, 0, texture).setTint(0xc2eee6));
        this.plane.add(this.rows);
        this.use(texture);
        owner.once('destroy', () => {
            this.plane.destroy();
            this.rows.length = 0;
        });
    }

    use(texture) {
        for (const [i, row] of this.rows.entries()) {
            if (row.texture.key !== texture) row.setTexture(texture);
            const step = row.height / this.rows.length;
            row.setCrop(0, step * i, row.width, step);
            row.setDisplayOrigin(row.width / 2, step * (i + 0.5));
        }
    }

    // Use the centre of the original image. A negative width mirrors
    // left and right when a swimmer turns around.
    draw({ x, y, line, width, angle, alpha, time, impulse = 0 }) {
        this.plane.setPosition(x, line).setAlpha(alpha);
        if (!alpha) return;
        const scale = Math.abs(width) / this.rows[0].width;
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const phase = time * 2.56 + x * 0.016;
        const edge = Math.abs(sin * width) / 2;
        for (const row of this.rows) {
            const offset = (row.displayOriginY - row.height / 2) * scale;
            const height = line - y - cos * offset;
            // A leaping dolphin can put just one end of a row above water.
            if (height < -edge) {
                row.setAlpha(0);
                continue;
            }
            const wave = reflectionAt(height, phase, impulse, this.wave);
            row.setPosition(wave.x - offset * sin, wave.y - height)
                .setScale(width / row.width * wave.stretch, scale * wave.thickness)
                .setRotation(angle).setAlpha(wave.alpha);
        }
    }
}
