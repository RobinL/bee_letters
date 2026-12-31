import { designEnding } from '../garden/endings.js';

// Miniature plates made from the actual paintings. Draw each once, after
// the first garden frame. No extra downloads or duplicate thumbnail assets.
export function illustrate(button, textures) {
    const canvas = button.querySelector('canvas');
    canvas.width = 300;
    canvas.height = 204;
    const ctx = canvas.getContext('2d');
    const name = button.dataset.chapter;
    const art = (key, ...args) => ctx.drawImage(textures.get('garden-' + key).getSourceImage(), ...args);
    ctx.imageSmoothingQuality = 'high';
    if (name === 'borders') {
        art('sage', 25, 58, 169, 129);
        art('poppy', 94, 10, 179, 172);
        art('daisy', 35, 56, 146, 134);
    } else if (name === 'pond') {
        art('pond', 6, 54, 286, 125);
        art('iris', 159, 24, 122, 114);
        art('duck', 46, 35, 140, 105);
        art('duckling', 179, 108, 61, 45);
    } else {
        const picture = designEnding(textures, name, 42);
        const scale = name === 'orchard' ? 0.31 : 0.342;
        ctx.translate(150, name === 'orchard' ? 0 : -3);
        ctx.scale(scale, scale);
        ctx.translate(-634, 0);
        picture.paint(ctx, 1);
        if (picture.sails) {
            ctx.translate(picture.sails.x, picture.sails.y);
            ctx.rotate(0.62);
            ctx.drawImage(picture.sails.beam, -picture.sails.radius, -picture.sails.radius);
        }
    }
}
