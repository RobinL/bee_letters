// Stamp the same watercolours the child will grow in the two maps. Only the
// moving bee and the selection states need to be redrawn while choosing.
export const cardWidth = 438;
export const cardHeight = 176;
export const cardY = index => 237 + index * 210;

function plate(scene, key, width, height, draw) {
    const texture = scene.textures.createCanvas(key, width, height);
    const ctx = texture.getContext();
    ctx.imageSmoothingQuality = 'high';
    draw(ctx);
    texture.refresh();
    scene.events.once('shutdown', () => scene.textures.remove(key));
}

function token(ctx, selected) {
    ctx.translate(56, 56);
    // A small shadow behind the paper, honey-coloured petals on selection.
    ctx.fillStyle = '#79512433';
    ctx.beginPath();
    ctx.arc(0, 4, 45, 0, 2 * Math.PI);
    ctx.fill();
    if (selected) {
        for (let i = 0; i < 10; i++) {
            ctx.rotate(Math.PI / 5);
            ctx.beginPath();
            ctx.ellipse(0, -33, 16, 21, 0, 0, 2 * Math.PI);
            ctx.fillStyle = i % 2 ? '#f8bc39' : '#ffd258';
            ctx.fill();
            ctx.lineWidth = 1.7;
            ctx.strokeStyle = '#bd7224';
            ctx.stroke();
        }
    }
    const wash = ctx.createLinearGradient(-8, -42, 8, 44);
    wash.addColorStop(0, selected ? '#fff5ae' : '#fffffb');
    wash.addColorStop(1, selected ? '#ffda75' : '#fff9e9');
    ctx.fillStyle = wash;
    ctx.strokeStyle = selected ? '#af641c' : '#729773';
    ctx.lineWidth = selected ? 2 : 2.6;
    ctx.beginPath();
    ctx.arc(0, 0, selected ? 40 : 45, 0, 2 * Math.PI);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -1, selected ? 37 : 42, 0.25, 2.8);
    ctx.strokeStyle = selected ? '#e2a03b' : '#e6e3bf';
    ctx.stroke();
}

export function drawPicker(scene, maps, center) {
    plate(scene, 'picker-paper', scene.scale.width, scene.scale.height, ctx => {
        const { width, height } = ctx.canvas;
        const paper = ctx.createRadialGradient(810, 310, 298, 865, 348, 990);
        paper.addColorStop(0, '#fffaf0');
        paper.addColorStop(0.82, '#faf1d9');
        paper.addColorStop(1, '#dae4b9');
        ctx.fillStyle = paper;
        ctx.fillRect(0, 0, width, height);

        function stamp(key, x, y, w, tilt = 0, flip = false) {
            const art = scene.textures.get(key).getSourceImage();
            const h = art.height * w / art.width;
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate(tilt);
            if (flip) ctx.scale(-1, 1);
            ctx.drawImage(art, -w / 2, -h / 2, w, h);
            ctx.restore();
        }

        // Garden at the left margin, tropical leaves curling over the right.
        stamp('garden-fern', 25, 38, 240, 2.52);
        stamp('garden-leaf-sprig', 40, 188, 112, -2.93);
        stamp('garden-head-daisy', 86, 72, 87, 0.45);
        stamp('garden-head-daisy', 22, 129, 56, -0.4);
        stamp('garden-leaf-sprig', 10, 494, 152, 0.2);
        stamp('garden-fern', 40, 619, 222, -0.18);
        stamp('garden-bluebell', 88, 704, 231);
        stamp('garden-daisy', 229, 734, 229, 0.36);
        stamp('garden-fern', 42, 802, 225, 0.84);
        stamp('garden-head-poppy', 107, 729, 94, -0.12);
        stamp('garden-head-poppy', 37, 677, 73, 0.53);
        stamp('jungle-monstera', 1644, 4, 224, 2.28);
        stamp('jungle-heart', 1724, 95, 154, 0.51);
        stamp('jungle-monstera', 1793, 235, 230, -2.85);
        stamp('jungle-orchid', 1718, 136, 115, 0.22);
        stamp('jungle-monstera', 1760, 538, 235, -0.41);
        stamp('jungle-heliconia', 1691, 637, 173, -0.46);
        stamp('jungle-monstera', 1574, 785, 235, -1.35);
        stamp('jungle-heart', 1753, 720, 234, 1.19);
        stamp('jungle-orchid', 1669, 743, 119, 0.35);

        ctx.save();
        ctx.strokeStyle = '#996321aa';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        ctx.setLineDash([5, 9]);
        ctx.beginPath();
        ctx.moveTo(112, 100);
        ctx.bezierCurveTo(155, 122, 202, 45, 162, 45);
        ctx.bezierCurveTo(124, 45, 154, 104, 211, 76);
        ctx.stroke();
        ctx.restore();

        for (const [index, map] of maps.entries()) {
            ctx.save();
            ctx.translate(center - cardWidth / 2, cardY(index) - cardHeight / 2);
            ctx.beginPath();
            ctx.roundRect(0, 0, cardWidth, cardHeight, 22);
            ctx.fillStyle = '#e5d8b4';
            ctx.shadowColor = '#61391540';
            ctx.shadowBlur = 10;
            ctx.shadowOffsetY = 6;
            ctx.fill();
            ctx.shadowColor = 'transparent';
            ctx.clip();
            if (map.id === 'jungle') {
                stamp('jungle-river', 177, 123, 628);
                stamp('jungle-log-0', 355, 159, 289, -0.12);
                stamp('jungle-toucan', 330, 88, 179, 0, true);
                stamp('jungle-monstera', 418, 138, 103, -0.72);
                stamp('jungle-heliconia', 410, 118, 82, -0.26);
                stamp('jungle-heart', 418, 178, 97, 1.31);
                stamp('jungle-monstera', 45, -7, 140, 2.16);
            } else {
                stamp('garden-cottage', 151, 139, 597);
                stamp('garden-fern', 406, 88, 165, -0.05);
                stamp('garden-bluebell', 260, 125, 124);
                stamp('garden-fox', 327, 116, 169, 0, true);
                stamp('garden-daisy', 424, 161, 134);
                stamp('garden-fern', 230, 190, 118, 0.6);
                stamp('garden-bluebell', 16, 116, 148);
            }
            ctx.restore();
        }
    });
    plate(scene, 'picker-blank', 112, 112, ctx => token(ctx, false));
    plate(scene, 'picker-flower', 112, 112, ctx => token(ctx, true));
    scene.add.image(0, 0, 'picker-paper').setOrigin(0);
}
