const leafColours = ['#899a53', '#a6ae61', '#748c4e', '#96a960', '#758b59'];

function paintLeaf(ctx, { x, y, angle, size, colour }, growth) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(size * growth, size * growth);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-6, -6, -3, -10, 1, -15);
    ctx.quadraticCurveTo(9, -5, 0, 0);
    ctx.fillStyle = colour;
    ctx.fill();
    ctx.strokeStyle = '#495431b0';
    ctx.lineWidth = 0.9;
    ctx.stroke();
    // A pale wash on the sunlit half and a fine pencilled midrib.
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-1, -7, 1, -15);
    ctx.quadraticCurveTo(9, -5, 0, 0);
    ctx.fillStyle = '#fff4a430';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-1, -7, 1, -13);
    ctx.moveTo(0, -5);
    ctx.lineTo(2.5, -8);
    ctx.moveTo(0, -8);
    ctx.lineTo(-2, -10);
    ctx.lineWidth = 0.6;
    ctx.stroke();
    ctx.restore();
}

// Sample the entire plant once, so leaves stay attached as the stem grows.
export function makeClimber(random, width, height, paintBloom) {
    const unit = Math.min(width / 110, height / 170);
    const stems = [];
    const leaves = [];
    const blooms = [];
    for (const side of [-1, 0, 1]) {
        const reach = height * (side ? 0.64 + random() * 0.24 : 0.91);
        const lean = width * (side * 0.3 + (random() - 0.5) * 0.1);
        const wave = 6 + random() * 6;
        const dir = random() < 0.5 ? -1 : 1;
        const delay = side ? random() * 0.18 : 0;
        const points = [];
        const nodes = Math.round(reach / (17 * unit));
        const firstBloom = 2 + Math.floor(random() * 2);
        for (let i = 0; i <= nodes * 6; i++) {
            const t = i / (nodes * 6);
            const x = lean * Math.sin(t * 1.9) + dir * unit * 5 * Math.sin(t * wave);
            const y = -reach * t;
            const start = delay + t * 0.58;
            points.push({ x, y, start });
            if (!i || i % 6) continue;

            for (const sign of [-1, 1]) {
                leaves.push({
                    x, y, start, angle: sign * (0.48 + random() * 0.94),
                    size: unit * (0.73 + random() * 0.44),
                    colour: leafColours[Math.floor(random() * leafColours.length)]
                });
            }
            if ((i / 6 - firstBloom) % 3 === 0) {
                blooms.push({ x, y, start: start + 0.08, diameter: unit * (16 + random() * 9) });
            }
        }

        const tip = points.at(-1);
        for (let i = 1; i <= 18; i++) {
            const r = unit * (6 - 0.26 * i);
            points.push({
                x: tip.x + dir * (6 * unit - r * Math.cos(i * 0.46)),
                y: tip.y - r * Math.sin(i * 0.46),
                start: tip.start + i * 0.01
            });
        }
        stems.push(points);
    }

    return (ctx, growth) => {
        if (growth <= 0) return;
        ctx.save();
        ctx.beginPath();
        ctx.rect(-width / 2, -height, width, height);
        ctx.clip();
        ctx.lineCap = ctx.lineJoin = 'round';
        for (const points of stems) {
            if (growth <= points[0].start) continue;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            for (let i = 1; i < points.length; i++) {
                const { x, y, start } = points[i];
                if (start > growth) {
                    const prev = points[i - 1];
                    const t = (growth - prev.start) / (start - prev.start);
                    ctx.lineTo(prev.x + t * (x - prev.x), prev.y + t * (y - prev.y));
                    break;
                }
                ctx.lineTo(x, y);
            }
            ctx.strokeStyle = '#605232';
            ctx.lineWidth = 2.6 * unit;
            ctx.stroke();
            ctx.strokeStyle = '#98934d';
            ctx.lineWidth = 1.3 * unit;
            ctx.stroke();
        }
        for (const leaf of leaves) {
            if (growth > leaf.start) paintLeaf(ctx, leaf, Math.min(1, (growth - leaf.start) * 7));
        }
        for (const { x, y, start, diameter } of blooms) {
            if (growth > start) paintBloom(ctx, x, y, diameter * Math.min(1, (growth - start) * 7));
        }
        ctx.restore();
    };
}
