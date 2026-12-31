// The route of a flying light is a centre line, not the outline of a font.
// Each pen lift starts a new line. Ascenders reach 3, short letters start at
// 32, feet sit at 84 and tails dip to 111. The a and g match Andika.
const bowl = [48, 41, [34, 23, 4, 32, 4, 59], [4, 86, 32, 96, 48, 72]];
const arch = [6, 51, [17, 23, 48, 25, 48, 52], [48, 84]];
const alphabet = {
    a: [bowl, [48, 32, [48, 84]]],
    b: [[6, 3, [6, 84]], [6, 43, [23, 22, 51, 32, 51, 58], [51, 83, 25, 94, 6, 75]]],
    c: [[46, 38, [31, 24, 4, 34, 4, 58], [4, 82, 28, 92, 47, 78]]],
    d: [bowl, [48, 3, [48, 84]]],
    e: [[5, 55, [49, 55], [49, 24, 5, 22, 5, 57], [5, 83, 28, 91, 48, 77]]],
    f: [[36, 6, [22, -2, 13, 6, 13, 21], [13, 84]], [1, 34, [34, 34]]],
    g: [bowl, [48, 32, [48, 89], [48, 112, 25, 117, 8, 104]]],
    h: [[6, 3, [6, 84]], arch],
    i: [[7, 32, [7, 84]], [7, 10]],
    j: [[21, 32, [21, 94], [21, 107, 13, 114, 0, 109]], [21, 10]],
    k: [[6, 3, [6, 84]], [45, 32, [6, 60]], [22, 49, [48, 84]]],
    l: [[6, 3, [6, 74], [6, 82, 9, 85, 17, 83]]],
    m: [[6, 32, [6, 84]], [6, 49, [17, 23, 42, 28, 42, 50], [42, 84]],
        [42, 49, [52, 23, 78, 28, 78, 50], [78, 84]]],
    n: [[6, 32, [6, 84]], arch],
    o: [[29, 32, [14, 32, 4, 42, 4, 58], [4, 74, 14, 84, 29, 84],
        [44, 84, 54, 73, 54, 58], [54, 43, 44, 32, 29, 32]]],
    p: [[6, 32, [6, 111]], [6, 43, [23, 22, 51, 32, 51, 58], [51, 83, 25, 94, 6, 75]]],
    q: [bowl, [48, 32, [48, 111], [61, 99]]],
    r: [[6, 32, [6, 84]], [6, 54, [11, 38, 21, 30, 37, 33]]],
    s: [[41, 37, [27, 26, 5, 32, 5, 45], [5, 61, 43, 55, 43, 71], [43, 86, 19, 88, 3, 78]]],
    t: [[16, 12, [16, 68], [16, 84, 22, 87, 37, 81]], [1, 34, [35, 34]]],
    u: [[5, 32, [5, 65], [5, 90, 34, 91, 47, 67]], [47, 32, [47, 84]]],
    v: [[1, 32, [25, 84], [48, 32]]],
    w: [[1, 32, [18, 84], [38, 32], [57, 84], [75, 32]]],
    x: [[3, 32, [47, 84]], [47, 32, [3, 84]]],
    y: [[1, 32, [25, 84]], [47, 32, [20, 96], [15, 109, 9, 111, 1, 111]]],
    z: [[3, 32, [46, 32], [3, 84], [46, 84]]]
};

function flatten([x, y, ...commands]) {
    const points = [{ x, y }];
    for (const command of commands) {
        if (command.length === 2) {
            [x, y] = command;
            points.push({ x, y });
        } else {
            const [a, b, c, d, ex, ey] = command;
            for (let n = 1; n <= 16; n++) {
                const t = n / 16, s = 1 - t;
                points.push({
                    x: s ** 3 * x + 3 * s * s * t * a + 3 * s * t * t * c + t ** 3 * ex,
                    y: s ** 3 * y + 3 * s * s * t * b + 3 * s * t * t * d + t ** 3 * ey
                });
            }
            x = ex;
            y = ey;
        }
    }
    return points;
}

function arrange(sound) {
    const strokes = [];
    let left = 0;
    for (const letter of sound) {
        const glyph = alphabet[letter].map(flatten);
        const xs = glyph.flat().map(p => p.x);
        const shift = left - Math.min(...xs);
        for (const line of glyph) strokes.push(line.map(p => ({ x: shift + p.x, y: p.y })));
        left = shift + Math.max(...xs) + 19;
    }
    const ys = strokes.flat().map(p => p.y);
    const top = Math.min(...ys);
    const width = left - 19;
    const height = Math.max(...ys) - top;
    const scale = Math.min(2.64, 210 / height, 428 / width);
    for (const point of strokes.flat()) {
        point.x = 672 + (point.x - width / 2) * scale;
        point.y = 381 + (point.y - top - height / 2) * scale;
    }
    return strokes;
}

// Equal distances take equal time, including on bends. The first and last
// samples of a stroke are exact so a loop closes and a dot doesn't smear.
export function pointAt(path, distance) {
    const { points } = path;
    const i = points.findIndex(point => point.at >= distance);
    if (i < 0) return points.at(-1);
    if (i === 0) return points[0];
    const a = points[i - 1], b = points[i];
    const t = (distance - a.at) / (b.at - a.at);
    return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function traceSound(sound) {
    const paths = arrange(sound).map(points => {
        let length = 0;
        points.forEach((p, i) => {
            if (i) length += Math.hypot(p.x - points[i - 1].x, p.y - points[i - 1].y);
            p.at = length;
        });
        return { points, length };
    });
    const length = paths.reduce((sum, path) => sum + path.length, 0);
    const speed = Math.max(220, Math.min(450, length / (1.35 + 0.44 * (sound.length - 1))));
    const spacing = Math.max(11, length / 87);
    const lights = [];
    let elapsed = 0;
    for (const path of paths) {
        path.start = elapsed;
        const n = Math.round(path.length / spacing);
        for (let i = 0; i <= n; i++) {
            const distance = n ? path.length * i / n : 0;
            const { x, y } = pointAt(path, distance);
            if (lights.some(l => Math.hypot(l.x - x, l.y - y) < spacing * 0.5)) continue;
            lights.push({ x, y, at: elapsed + distance / speed, dot: !n });
        }
        elapsed += Math.max(0.07, path.length / speed);
        path.end = elapsed;
        elapsed += 0.15;
    }
    return { paths, speed, lights, duration: elapsed };
}
