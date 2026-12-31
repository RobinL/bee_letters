const circle = Math.PI * 2;

// Work in garden pixels. The whole bank, including the smallest flecks of
// moss and the reed reflections, goes into a single still painting.
export function pondBrush(ctx, random, art) {
    const range = (low, high) => low + random() * (high - low);
    const pick = list => list[Math.floor(random() * list.length)];
    ctx.lineCap = ctx.lineJoin = 'round';

    function ink(path, fill, stroke, width = 1) {
        if (typeof path === 'string') path = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(path);
        }
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = width;
            ctx.stroke(path);
        }
        return path;
    }

    function wash(y1, y2, ...colours) {
        const colour = ctx.createLinearGradient(0, y1, 0, y2);
        colours.forEach((c, i) => colour.addColorStop(i / (colours.length - 1), c));
        return colour;
    }

    function line(x1, y1, x2, y2, colour, width = 1) {
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.strokeStyle = colour;
        ctx.lineWidth = width;
        ctx.stroke();
    }

    function oval(x, y, rx, ry, fill, stroke, angle = 0) {
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, angle, 0, circle);
        ctx.fillStyle = fill;
        ctx.fill();
        if (stroke) {
            ctx.strokeStyle = stroke;
            ctx.lineWidth = 0.85;
            ctx.stroke();
        }
    }

    function stamp(name, x, y, width, height, lean = 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(lean);
        if (width < 0) ctx.scale(-1, 1);
        ctx.drawImage(art(name), -Math.abs(width) / 2, -height, Math.abs(width), height);
        ctx.restore();
    }

    function stone(x, y, r, h, slate = false) {
        const edge = slate ? '#625a51' : '#80694c';
        ctx.save();
        ctx.translate(x, y);
        if (random() < 0.5) ctx.scale(-1, 1);
        oval(1, -h * 0.08, r * 1.08, h * 0.36, '#39452751');
        const ridge = slate ? ['#dccfb6', '#aaa398', '#888c81', '#696054']
            : ['#f4e2bd', '#d8c5a8', '#b8a487', '#8a816a'];
        ctx.scale(r, h);
        const curve = random() < 0.5
            ? 'M-1 -0.18Q-0.84 -0.99 -0.26 -1Q0.35 -1.07 0.68 -0.73Q1 -0.44 1 -0.13Q0.78 0.07 -0.12 0.03Q-1 0.05 -1 -0.18Z'
            : 'M-1 -0.17Q-0.95 -0.53 -0.48 -0.89L0.12 -1Q0.72 -1 1 -0.19Q1 0.01 0.33 0.04Q-0.82 0.05 -1 -0.17Z';
        ink(curve, wash(-1, 0, ...ridge), edge, 1 / h);
        ink('M-0.76 -0.53L-0.32 -0.84L0.12 -0.9L0.56 -0.7L0.14 -0.72L-0.23 -0.59Z', '#fff8d860');
        if (r > 12) {
            ink('M0.62 -0.18L0.48 -0.48L0.29 -0.57L0.2 -0.87M0.48 -0.48L0.74 -0.5', null, '#59463075', 0.72 / h);
            for (let i = 0; i < 22; i++) {
                const px = range(-0.72, 0.72);
                const py = range(-0.88 + px * px * 0.56, -0.1);
                line(px, py, px + random() * 0.16, py - 0.03, i % 2 ? '#fff5c9aa' : '#51352762', 0.75 / h);
            }
        }
        ctx.restore();
    }

    function ripple(x, y, w) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(w / 50, 1);
        ink('M-24 0Q-17 2 -6 1M-4 1Q10 2 21 -1M-14 5L4 5', null, '#31665655', 1.65);
        ink('M-24 -1Q-16 1 -7 0M-4 0Q10 1 22 -2M-11 4L5 4', null, '#fffcdccc', 1.3);
        ctx.restore();
    }

    function grain() {
        const paper = document.createElement('canvas');
        paper.width = 61;
        paper.height = 67;
        const pen = paper.getContext('2d');
        for (let i = 0; i < 330; i++) {
            pen.fillStyle = i % 2 ? '#fef5c829' : '#4b3a291e';
            pen.fillRect(random() * 61, random() * 67, range(0.7, 2.4), range(0.6, 1.7));
        }
        ctx.save();
        ctx.resetTransform();
        ctx.globalCompositeOperation = 'source-atop';
        ctx.fillStyle = ctx.createPattern(paper, 'repeat');
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
        ctx.restore();
    }

    return { ctx, random, range, pick, ink, wash, line, oval, stamp, stone, ripple, grain };
}
