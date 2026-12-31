import assert from 'node:assert/strict';

// Track the canvas transform to recover the centre and size of each image
// on a plant, including rotated, mirrored or folded leaves and fruit.
export function stamps(crop, t, picked = false) {
    const stack = [], images = [];
    let a = 1, b = 0, c = 0, d = 1, x = 0, y = 0;
    const ctx = {
        beginPath() {}, fill() {}, stroke() {}, moveTo() {}, lineTo() {}, ellipse() {},
        quadraticCurveTo() {}, bezierCurveTo() {}, fillRect() {},
        createRadialGradient() { return { addColorStop() {} }; },
        save() { stack.push([a, b, c, d, x, y]); },
        restore() { [a, b, c, d, x, y] = stack.pop(); },
        translate(u, v) { x += a * u + c * v; y += b * u + d * v; },
        rotate(angle) {
            const co = Math.cos(angle), si = Math.sin(angle);
            [a, b, c, d] = [a * co + c * si, b * co + d * si, c * co - a * si, d * co - b * si];
        },
        scale(u, v) { a *= u; b *= u; c *= v; d *= v; },
        drawImage(image, ...rects) {
            // Only the destination rectangle affects the footprint of a crop.
            const [left, top, width = image.width, height = image.height] = rects.slice(-4);
            const u = left + width * 0.5, v = top + height * 0.5;
            images.push({ key: image.key, a, b, c, d, x: x + a * u + c * v, y: y + b * u + d * v,
                width: width * Math.hypot(a, b), height: height * Math.hypot(c, d), angle: Math.atan2(b, a) });
        }
    };
    crop.paint(ctx, t, picked === true ? new Set([crop.harvest]) : picked || undefined);
    assert.equal(stack.length, 0);
    return images;
}
