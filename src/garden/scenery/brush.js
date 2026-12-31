// The little landscapes are painted once on the background. A line of
// pencil sits under the washes so edges stay soft at reduced resolution.
export function brushes(ctx, random) {
    const range = (a, b) => a + random() * (b - a);
    const pick = list => list[Math.floor(random() * list.length)];
    function wash(top, bottom, ...colours) {
        const gradient = ctx.createLinearGradient(0, top, 0, bottom);
        colours.forEach((colour, i) => gradient.addColorStop(i / (colours.length - 1), colour));
        return gradient;
    }
    function oval(x, y, w, h, fill, angle = 0) {
        ctx.fillStyle = fill;
        ctx.beginPath();
        ctx.ellipse(x, y, w, h, angle, 0, Math.PI * 2);
        ctx.fill();
    }
    function box(x, y, w, h, fill) {
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, w, h);
    }
    function trace(points, fill, line, width = 0.85) {
        ctx.beginPath();
        for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
        if (fill) {
            ctx.closePath();
            ctx.fillStyle = fill;
            ctx.fill();
        }
        if (line) {
            ctx.strokeStyle = line;
            ctx.lineWidth = width;
            ctx.stroke();
        }
    }
    const line = (points, stroke, width) => trace(points, null, stroke, width);
    function halo(x, y, rx, ry, colour, rim = '#ffead000') {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(rx, ry);
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        glow.addColorStop(0, colour);
        glow.addColorStop(1, rim);
        box(-1, -1, 2, 2, glow);
        ctx.restore();
    }
    return { ctx, range, random, pick, box, trace, line, oval, halo, wash };
}
