export const ATLAS = 'jungle-pollinators';
const INK = '#272933';

export const butterflies = ['morpho', 'postman', 'malachite', 'cattleheart'];
export const damselflies = ['helicopter', 'rubyspot'];
const plumage = {
    woodnymph: {
        breast: ['#25c498', '#02735f', '#543799'], bib: ['#be7ae7', '#34249c', '#3185eb'],
        wing: ['#633961', '#386baa', '#29cfa8']
    },
    topaz: {
        breast: ['#ffca47', '#ce4d20', '#9c1743'], bib: ['#fff083', '#ff970a', '#d32424'],
        wing: ['#392343', '#98485a', '#e58732']
    },
    jacobin: {
        breast: ['#007b7a', '#2756ab', '#fcffed'], bib: ['#25bdf7', '#2663d7', '#201c7e'],
        wing: ['#183763', '#265f6c', '#7ec57b']
    },
    coquette: {
        breast: ['#f7983c', '#408a37', '#fff3b3'], bib: ['#d6f878', '#35ca83', '#034640'],
        wing: ['#4d3433', '#943f22', '#edbd55']
    }
};
export const hummingbirds = Object.keys(plumage);

// A pair of wings share a frame, with the joint at its centre. Paint once at
// twice the drawing resolution and let Phaser articulate the parts in flight.
export function paintAtlas(textures) {
    const size = 160;
    const frames = 1 + butterflies.length + 2 * (damselflies.length + hummingbirds.length);
    const columns = Math.ceil(frames / 2);
    const atlas = textures.createCanvas(ATLAS, size * columns, size * 2);
    const ctx = atlas.context;
    let slot = 0;
    function frame(name) {
        const x = size * (slot % columns);
        const y = size * Math.floor(slot++ / columns);
        atlas.add(name, 0, x, y, size, size);
        ctx.setTransform(2, 0, 0, 2, x + size / 2, y + size / 2);
        ctx.lineJoin = ctx.lineCap = 'round';
    }
    function wash(colours, x0, y0, x1, y1) {
        const colour = ctx.createLinearGradient(x0, y0, x1, y1);
        colours.forEach((c, i) => colour.addColorStop(i / (colours.length - 1), c));
        return colour;
    }
    function pen(path, fill, stroke = INK, width = 0.9) {
        const shape = new Path2D(path);
        if (fill) {
            ctx.fillStyle = fill;
            ctx.fill(shape);
        }
        if (stroke) {
            ctx.lineWidth = width;
            ctx.strokeStyle = stroke;
            ctx.stroke(shape);
        }
    }
    function dot(x, y, radius, colour) {
        ctx.fillStyle = colour;
        ctx.beginPath();
        ctx.arc(x, y, radius, 0, 2 * Math.PI);
        ctx.fill();
    }

    frame('butterfly');
    pen('M0-6Q-3-17-10-22M0-6Q3-17 10-22', null, INK, 1.2);
    for (const x of [-10, 10]) dot(x, -22, 1.6, INK);
    dot(0, -6, 3.3, INK);
    pen('M0-5C-6-3-2 12 0 16C2 12 6-3 0-5Z', INK);
    pen('M-1-3L-1 3M-2 6H2M-1 9H1', null, '#c69b61');

    for (const name of butterflies) {
        frame(name);
        const edge = name === 'postman' ? '#311f30' : '#202334';
        const blue = wash(['#5835b2', '#1f91ea', '#82f7ff', '#0856ab'], 1, 1, 32, -7);
        const green = wash(['#29ae85', '#e4f882', '#57d4ab'], 0, 0, 31, 4);
        pen('M0 1Q20-8 25 6Q26 12 21 17Q18 23 13 22Q8 26 5 20Q1 17 0 1Z', edge);
        if (name === 'morpho') {
            pen('M1 2Q19-3 21 6Q22 15 13 19Q3 23 1 2Z', blue);
            pen('M0 2C1-9 21-26 34-21Q39-19 33-8Q29 7 17 6Q6 5 0 2Z', edge);
            pen('M1 1C4-10 19-19 27-19Q29-12 24-4L18 3Z', blue);
            pen('M2 1L25-17M11-7L26-10M4 1L23-3M1 3L20 8M1 3L15 18M2 4L8 19', null, '#193276a8');
            for (const [x, y] of [[32,-18],[31,-13],[29,-8],[26,-4],[21,13],[17,18]]) {
                dot(x, y, 1.2, '#fff5d0');
            }
        } else if (name === 'postman') {
            pen('M1 1Q16 1 21 10Q16 8 2 6Z', '#f9da62');
            pen('M0 1Q16-27 34-20C40-16 24 10 12 5Z', edge);
            pen('M4-2Q7-8 15-12L22 0Q15 5 4-2Z', '#ff432e');
            pen('M18-15L24-9L22-5L16-13Z', '#ff9654');
            for (const [x, y] of [[28,-16],[29,-12],[26,-9],[24,-5]]) dot(x, y, 1.8, '#ffedb1');
        } else if (name === 'cattleheart') {
            pen('M0 1Q5-16 31-24C38-24 28-1 22 4Q19 7 0 1Z', '#241f2c');
            pen('M5-4Q12-13 23-15L15-9L22-10L15-4L19-4L13 0L4 0Z',
                wash(['#075e54', '#35db8d', '#fcffc9'], 4, 0, 19, -14));
            pen('M10 5L19 6L21 10L16 12L10 10L6 11Z M10 11L16 13L12 16L8 14Z', '#ff344d');
            pen('M3 0L21-13M7 0L24-6M8 7L19 11', null, '#30243f96');
            for (const [x, y] of [[30,-16],[28,-11],[25,-5],[21,0],[19,16],[14,20],[7,21]]) {
                dot(x, y, 1.1, '#fff4cb');
            }
        } else {
            pen('M0 1Q14-30 32-23Q34-17 29-12Q35-2 24 1Q23 7 14 5Z', edge);
            pen('M2 0Q9-15 27-21L19-10Z M6 0L19-7L21-2L15 2Z M23-8L28-10L26-4L24-3Z', green);
            pen('M2 4L21 8L17 13L8 11Z M4 8L14 18L8 20Z M19 4L24 4L23 7Z', green);
            for (const [x, y] of [[22,11],[18,16],[13,20],[26,-15]]) dot(x, y, 1.6, '#e4f882');
        }
    }

    for (const name of damselflies) {
        const ruby = name === 'rubyspot';
        frame(name);
        pen('M0-9Q3-5 1 30Q0 34-1 30Q-3-5 0-9', ruby ? '#ee572a' : '#16bada');
        for (let y = 3; y < 29; y += 5) pen(`M-1.4 ${y}h2.8`, null, INK, 2);
        pen('M-2-5L-6-9M2-5L6-9M-2-2L-6 1M2-2L6 1', null);
        pen('M0-10Q7-7 2 1L-2 1Q-7-7 0-10', ruby ? '#ffb536' : '#42ead9');
        for (const x of [-2.6, 2.6]) {
            dot(x, -11, 3.1, INK);
            dot(x - 0.8, -12, 1.1, '#edffd8');
        }
        frame(name + 'Wing');
        pen('M0 0C9-6 30-13 32-7C34 0 14 0 0 0Z',
            wash(['#e2fffe80', '#f4ffced9', ruby ? '#e4bb65' : '#3178a8'], 6, 0, 29, -6), '#315462');
        if (ruby) pen('M0 0L14-6L17-2L10 0Z', '#e42c28', '#8d1837');
        else pen('M21-8Q29-11 31-7Q30-4 22-2Z', '#1a3953');
        pen('M3-1L28-7M12-3L18-8M17-4L24-2', null, '#398982aa', 0.65);
        dot(28, -8, 1.6, '#ffffff');
    }

    for (const name of hummingbirds) {
        frame(name);
        const { breast, bib, wing } = plumage[name];
        // The male topaz has crossed streamers. The jacobin fans a white tail.
        if (name === 'topaz') {
            pen('M-8 8Q-10 25-35 28M-8 8Q-30 19-22 36', null, '#2d263c', 2.4);
            pen('M-5 6Q-12 16-26 12L-20 16L-24 20Q-12 21-4 9Z', '#c54229');
        } else if (name === 'jacobin') {
            pen('M-5 6L-30 15Q-26 29-16 30L-4 10Z', '#fffeee', INK, 1.7);
            pen('M-8 10L-25 21M-10 14L-19 26', null, '#95adcb', 1.2);
        } else {
            pen('M-6 5Q-14 14-31 19Q-27 22-20 21L-25 28Q-10 25-2 10Z', '#1a4856');
            pen('M-8 10L-24 20M-10 14L-20 24', null, '#70bda7', 1.2);
        }
        pen('M-15 12Q-12 1 0-8C4-20 19-19 18-7Q16-3 13-1C12 13-2 15-15 12Z',
            wash(breast, 1, -13, 8, 12));
        if (name === 'coquette') {
            pen('M4-11Q-2-15-4-25L4-20L1-27Q13-21 14-14Z', '#f57720');
            pen('M7-7L-9-2L-4 0L-6 4L2 3L2 8L11-2Z', '#ee7730');
            for (const [x, y] of [[-6,-2],[-3,2],[3,5]]) dot(x, y, 1.4, '#063f30');
        }
        if (name === 'jacobin') pen('M0-9L4-13L5-6L1-2Z', '#fff9ef', null);
        pen('M4 10Q8 5 9 0L13-1Q12 8 4 10Z', '#fff5cf', null);
        pen('M3-4Q13-5 17-9Q15 0 6 5Z', wash(bib, 9, -6, 12, 3), '#244863');
        pen('M17-11Q28-9 37-4Q26-7 17-8Z', '#603933');
        pen('M5-13Q8-16 13-14M4-7L9-8M-2 8L-5 10M2 6L0 9', null, '#d6ff9d', 1.3);
        dot(12, -10, 3.1, '#fffcd3');
        dot(12.5, -10, 2.6, INK);
        dot(13, -11, 0.95, '#fff');
        frame(name + 'Wing');
        pen('M-1 5Q-14 2-21-10L-17-9Q-25-15-30-25C-18-21-5-17 2-4Q4 1-1 5Z',
            wash(wing, -25, -21, -2, 3));
        pen('M-2-1L-26-22M-4 0L-18-12M-7 0L-17-7M-5-6L-16-16', null, '#acdeddac');
    }

    ctx.resetTransform();
    ctx.globalCompositeOperation = 'source-atop';
    for (let i = 0; i < 11200; i++) {
        dot((i * 491.17) % atlas.width, (i * 39.71) % atlas.height, i % 3 + 0.6,
            i % 2 ? '#fff3ae21' : '#47272c1c');
    }
    atlas.refresh();
}
