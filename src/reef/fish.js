import { artKey } from './art.js';

// Pivots on the painted animals. Each clipping path follows where the
// near limb meets the body. The far limbs stay behind the shell or spine.
const joints = {
    turtle: [
        [242, 128, 'M192 153 Q235 76 282 119 L282 239 H149 L151 178Z'],
        [306, 111, 'M280 120 L307 94 L365 136 L365 199 H315Z']
    ],
    manta: [
        [164, 155, 'M75 193 L18 0 H223 L210 130 Q158 144 75 193Z'],
        [321, 116, 'M280 116 Q335 111 366 143 L390 58 L344 0 H271Z']
    ]
};

// Narrowest point of the tail in each profile, as a fraction of image width.
const peduncle = {
    clown: 0.26, butterfly: 0.14, tang: 0.17, sergeant: 0.27, parrot: 0.24, longnose: 0.15,
    chromis: 0.31, anthias: 0.31, fusilier: 0.24, whaleShark: 0.2
};

// Separate fins from the watercolour once, not for each individual. The
// overlap at the hinge hides the join even at the outside of a stroke.
export function makeRig(scene, species) {
    const source = scene.textures.get(artKey(species)).getSourceImage();
    const w = source.width, h = source.height;
    const tail = w * (peduncle[species] ?? 0);
    const limbs = joints[species] ?? [[tail, h * 0.5, 'M0 0 H' + tail + ' V' + h + ' H0Z']];
    const key = 'reef-rig-' + species;
    const large = joints[species] || species === 'whaleShark';
    const width = large ? w : Math.min(w, 110);
    const height = Math.round(h * width / w);
    const texture = scene.textures.createCanvas(key, width, height * (1 + limbs.length));
    const ctx = texture.context;
    ctx.imageSmoothingQuality = 'high';
    const body = new Path2D();
    body.rect(0, 0, w, h);
    function layer(index, outline) {
        const top = index * height;
        texture.add('part' + index, 0, 0, top, width, height);
        ctx.save();
        ctx.translate(0, top);
        ctx.scale(width / w, height / h);
        ctx.clip(outline, 'evenodd');
        ctx.drawImage(source, 0, 0);
        ctx.restore();
    }
    limbs.forEach(([, , path], i) => {
        const mask = new Path2D(path);
        body.addPath(mask);
        // Extend the mask a little into the joint for the moving part.
        ctx.save();
        layer(i + 1, mask);
        ctx.translate(0, (i + 1) * height);
        ctx.scale(width / w, height / h);
        ctx.globalCompositeOperation = 'destination-over';
        ctx.clip(new Path2D(`M0 0 H${w} V${h} H0Z`));
        ctx.strokeStyle = ctx.createPattern(source, 'no-repeat');
        ctx.lineWidth = 10;
        ctx.stroke(mask);
        ctx.restore();
    });
    layer(0, body);
    texture.refresh();
    return { key, width, height, pivots: limbs.map(([x, y]) => [x / w, y / h]), species };
}

export function swimmer(scene, rig, offset, z) {
    const { width, height, key, pivots, species } = rig;
    const fins = pivots.map(([x, y], i) =>
        scene.add.image((x - 0.5) * width, (y - 0.5) * height, key, 'part' + (i + 1)).setOrigin(x, y));
    const body = scene.add.image(0, 0, key, 'part0');
    const group = scene.add.container(offset, 0, [body, ...fins]).setDepth(z);

    return function pose(x, y, size, turn, pitch, beat, alpha) {
        const side = Math.sign(turn || 1);
        const scale = size / width;
        // Bank as the fish turns into the distance. A narrow frontal
        // profile separates the two passes through the same shoal.
        const foreshorten = 0.32 + 0.68 * Math.abs(turn);
        group.setPosition(offset + x, y).setRotation(pitch).setAlpha(alpha)
            .setScale(scale * side * foreshorten, scale);
        const stroke = Math.sin(beat);
        if (species === 'turtle') {
            fins[0].rotation = 0.26 * stroke;
            fins[1].rotation = 0.18 * Math.sin(beat - 0.46);
            fins[0].scaleY = 0.91 + 0.09 * Math.cos(beat);
        } else if (species === 'manta') {
            fins[0].scaleY = 0.82 + 0.19 * stroke;
            fins[0].rotation = -0.095 * stroke;
            fins[1].scaleY = 0.83 + 0.18 * Math.sin(beat - 0.38);
        } else {
            fins[0].rotation = 0.09 * stroke;
            fins[0].scaleX = 0.88 + 0.12 * Math.cos(beat * 2);
        }
    };
}
