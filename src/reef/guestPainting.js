import { releasePainting } from '../garden/painting.js';

// Positions and reactions advance during swim(). Paint just before Phaser
// draws, when the camera has its latest bounds even in a paused, still reef.
export function guestPainting(scene, key, width, height, draw) {
    const image = scene.add.image(0, 0, '__DEFAULT').setDepth(-2);
    const visible = image.willRender;
    let close = false, frame, time = 0, painted = -1, hidden = false;

    function inView(camera) {
        if (!visible.call(image, camera)) return false;
        if (camera.rotation) return true;
        const view = camera.worldView;
        const c = Math.abs(Math.cos(image.rotation)), s = Math.abs(Math.sin(image.rotation));
        const dx = 2 + (width * c + height * s) / 2;
        const dy = 2 + (height * c + width * s) / 2;
        return image.x + dx >= view.x && image.x - dx <= view.right &&
            image.y + dy >= view.y && image.y - dy <= view.bottom;
    }

    image.willRender = camera => {
        if (!inView(camera)) {
            hidden = true;
            return false;
        }
        const scale = close || scene.displayDensity > 1.1 ? 2 : 1;
        if (frame?.scale !== scale) {
            // Paint before registration for a single upload. Only one
            // texture is retained across normal, Retina and zoomed views.
            const canvas = document.createElement('canvas');
            canvas.width = width * scale;
            canvas.height = height * scale;
            const ctx = canvas.getContext('2d');
            ctx.scale(scale, scale);
            ctx.translate(width / 2, height / 2);
            draw(ctx);
            const next = scale === 2 ? key + '-fine' : key;
            const texture = scene.textures.addImage(next, canvas);
            image.setTexture(next).setScale(1 / scale);
            if (frame) releasePainting(scene.textures, frame.key);
            frame = { scale, key: next, ctx, texture };
            painted = time;
        } else if (Math.floor(time * 24) !== Math.floor(painted * 24) || (hidden && time !== painted)) {
            frame.ctx.clearRect(-width / 2, -height / 2, width, height);
            draw(frame.ctx);
            frame.texture.source[0].update();
            painted = time;
        }
        hidden = false;
        return true;
    };

    return {
        image,
        detail(value) { close = value; },
        move(t, x, y, alpha, pitch = 0) {
            time = t;
            image.setPosition(x, y).setAlpha(alpha).setRotation(pitch);
        },
        destroy() {
            image.destroy();
            if (frame) releasePainting(scene.textures, frame.key);
            frame = null;
        }
    };
}
