import { getRoundPictures } from '../phonicsRound.js';
import { GARDEN_WIDTH, GARDEN_HEIGHT } from './planting.js';

// Prefer a short word that the child actually matched to this flower.
// Some pictures can be matched to either of two sounds in a mixed round.
export function examples({ letters, matches }) {
    const pictures = getRoundPictures(letters);
    const byKey = new Map(matches.map(({ key, letter }, index) => [key, { letter, index }]));
    const used = new Set();
    return letters.map(sound => {
        const rank = ({ key, name }) => {
            const choice = byKey.get(key);
            return (used.has(key) ? 100 : 0) + (choice?.letter === sound ? 0 : 40)
                + (name.startsWith(sound) ? 0 : 5) + name.length + (choice?.index ?? 0) / pictures.length;
        };
        const word = pictures.filter(p => p.targets.includes(sound)).sort((a, b) => rank(a) - rank(b))[0];
        used.add(word.key);
        return { sound, key: word.key, name: word.name.replaceAll('_', ' ') };
    });
}

function printWord(ctx, word, image, x) {
    const height = 148;
    const scale = height / Math.max(image.width, image.height);
    ctx.drawImage(image, x - 115 - image.width * scale / 2, 936 - image.height * scale / 2,
        image.width * scale, image.height * scale);
    const { name, sound } = word;
    const at = name.indexOf(sound);
    ctx.save();
    ctx.font = '62px Andika, sans-serif';
    ctx.textBaseline = 'middle';
    const width = ctx.measureText(name).width;
    const fit = Math.min(1, 236 / width);
    ctx.translate(x + 78 - width * fit / 2, 933);
    ctx.scale(fit, fit);
    const parts = [name.slice(0, at), sound, name.slice(at + sound.length)];
    parts.forEach((part, i) => {
        ctx.fillStyle = i === 1 ? '#b94222' : '#344525';
        ctx.fillText(part, 0, 0);
        ctx.translate(ctx.measureText(part).width, 0);
    });
    ctx.restore();
}

// Read the actual moment on the screen at the end of a render. This also
// works with WebGL's transient drawing buffer. No second live garden or
// permanent high-resolution framebuffer is needed.
function drawCard(scene, words, canvas) {
    canvas.width = 1440;
    canvas.height = 1152;
    const ctx = canvas.getContext('2d');
    const source = scene.game.canvas;
    const { width, height } = scene.layout;
    const w = source.width * GARDEN_WIDTH / width;
    const h = source.height * GARDEN_HEIGHT / height;
    ctx.fillStyle = '#fffae8';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 0.38;
    ctx.drawImage(scene.textures.get('flower_bg').getSourceImage(), 0, 0, canvas.width, canvas.height);
    ctx.globalAlpha = 1;
    ctx.strokeStyle = '#a79261';
    ctx.lineWidth = 2;
    ctx.strokeRect(17, 17, 1406, 1118);
    ctx.strokeRect(42, 42, GARDEN_WIDTH + 12, GARDEN_HEIGHT + 12);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(source, source.width - w, 0, w, h, 48, 48, GARDEN_WIDTH, GARDEN_HEIGHT);
    if (scene.maths) {
        ctx.fillStyle = '#39582f';
        ctx.textAlign = 'center';
        ctx.font = '60px Georgia, serif';
        ctx.fillText(scene.round.total + ' questions solved · ' + scene.place.name, 720, 950);
    }
    words.forEach((word, i) => printWord(ctx, word, scene.textures.get(word.key).getSourceImage(), 272 + 448 * i));
    scene.garland.print(ctx, 100, 1011);
}

export function attachPostcard(scene, button) {
    const dialog = document.getElementById('postcard');
    const title = 'My ' + scene.place.name.toLowerCase();
    document.getElementById('print-title').textContent = title;
    const image = dialog.querySelector('img');
    const save = dialog.querySelector('a');
    const status = dialog.querySelector('[role=status]');
    save.download = title.toLowerCase().replaceAll(' ', '-') + '.png';
    let current;

    function release() {
        if (!current) return;
        scene.game.events.off('postrender', capture);
        if (current.url) URL.revokeObjectURL(current.url);
        image.hidden = save.hidden = true;
        image.removeAttribute('src');
        save.removeAttribute('href');
        current = null;
        scene.game.loop.wake();
    }

    function capture() {
        const pending = current;
        const canvas = document.createElement('canvas');
        const ready = blob => {
            canvas.width = canvas.height = 1;
            if (pending !== current) return;
            if (!blob) {
                status.textContent = 'Couldn’t make a postcard. Please try again.';
                return;
            }
            current.url = URL.createObjectURL(blob);
            image.src = save.href = current.url;
            status.hidden = true;
            save.hidden = image.hidden = false;
        };
        try {
            const words = scene.maths ? [] : examples(scene.round);
            image.alt = scene.maths ? title : title + ' with ' + words.map(w => w.name).join(', ');
            drawCard(scene, words, canvas);
            canvas.toBlob(ready);
            scene.game.loop.sleep();
        } catch {
            ready(null);
        }
    }

    button.onclick = () => {
        if (current || button.hidden) return;
        scene.explorer.reset();
        scene.garden.guide?.close();
        current = {};
        status.hidden = false;
        status.textContent = 'Making your postcard…';
        dialog.showModal();
        scene.game.events.once('postrender', capture);
    };
    dialog.onclose = release;
    scene.events.once('shutdown', () => {
        button.onclick = dialog.onclose = null;
        if (dialog.open) dialog.close();
        release();
    });
}
