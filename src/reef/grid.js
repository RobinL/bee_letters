// A flexible 2D painting, drawn through Phaser's normal sprite batch.
// Sample the corners of each cell once. Positions are in local pixels
// (positive y down) and can change every draw, UVs follow the whole image.
// The faces all sit in one plane so no 3D projection or sort is needed.
export function grid(columns, rows, sample, diagonal = false) {
    const stride = columns + 1;
    const points = [];
    const cells = [];
    for (let j = 0; j <= rows; j++) {
        for (let i = 0; i <= columns; i++) {
            const p = sample(i, j);
            const n = points.length;
            points.push(p);
            if (!i || !j) continue;
            const left = points[n - 1], above = points[n - stride], corner = points[n - stride - 1];
            // batchQuad splits from first to third corner. Preserve the
            // original diagonal so even a bending fin has the same shape.
            if (diagonal) cells.push(corner, left, p, above);
            else cells.push(above, p, left, corner);
        }
    }

    function draw(renderer, src, camera) {
        camera.addToRenderList(src);
        const { a, b, c, d, e, f } = camera.matrix;
        const x = src.x - camera.scrollX, y = src.y - camera.scrollY;
        const ox = x * a + y * c + e, oy = x * b + y * d + f;
        const cos = Math.cos(src.rotation), sin = Math.sin(src.rotation);
        const xx = src.scaleX * (cos * a + sin * c), xy = src.scaleX * (cos * b + sin * d);
        const yx = src.scaleY * (cos * c - sin * a), yy = src.scaleY * (cos * d - sin * b);
        const right = camera.x + camera.width, bottom = camera.y + camera.height;
        for (const p of points) {
            const px = ox + p.x * xx + p.y * yx, py = oy + p.x * xy + p.y * yy;
            p.tx = camera.roundPixels ? Math.round(px) : px;
            p.ty = camera.roundPixels ? Math.round(py) : py;
            // One bit for each side of the viewport. At high zoom only
            // part of a large painting may need to reach the GPU.
            p.clip = (px < camera.x ? 1 : px > right ? 2 : 0) | (py < camera.y ? 4 : py > bottom ? 8 : 0);
        }

        const pipeline = renderer.pipelines.set(src.pipeline, src);
        renderer.pipelines.preBatch(src);
        if (pipeline.shouldFlush(columns * rows * 6)) pipeline.flush();
        const unit = pipeline.setGameObject(src);
        const tint = ((camera.alpha * src.alpha * 255) << 24) | 0xffffff;
        for (let i = 0; i < cells.length; i += 4) {
            const p = cells[i], q = cells[i + 1], r = cells[i + 2], s = cells[i + 3];
            if (p.clip & q.clip & r.clip & s.clip) continue;
            pipeline.batchQuad(src, p.tx, p.ty, q.tx, q.ty, r.tx, r.ty, s.tx, s.ty,
                p.u, p.v, r.u, r.v, tint, tint, tint, tint, 0, src.frame.glTexture, unit);
        }
        renderer.pipelines.postBatch(src);
    }
    return { points, draw };
}
