// The name on a card belongs to a real animal in the painting. Prefer
// things a child can see. A grown-up can read the observation aloud.
export const fieldNotes = {
    shrimp: ['cleaner shrimp', 'Its long feelers beckon fish for a clean.'],
    worm: ['Christmas tree worm', 'Its two spirals catch tiny bits of food.'],
    reefShark: ['reef shark', 'Watch the little fish scatter as the shark swims by.'],
    leopardShark: ['leopard shark', 'Look for spots all the way along its tail.'],
    dolphin: ['dolphin', 'A dolphin swims by moving its tail up and down.'],
    eagleRay: ['eagle ray', 'Find the long thin tail trailing behind its wings.'],
    manta: ['manta ray', 'A manta filters tiny animals from the water.'],
    turtle: ['sea turtle', 'Watch the front flippers. They work like wings.'],
    octopus: ['octopus', 'Can you spot the suckers on its eight arms?'],
    whaleShark: ['whale shark', 'The biggest fish in the sea eats tiny plankton.'],
    jelly: ['jellyfish', 'Its bell squeezes water out to push it along.'],
    clown: ['clownfish', 'Count the pale bands on the clownfish.'],
    butterfly: ['butterflyfish', 'Can you find the eye hiding in a stripe?'],
    tang: ['blue tang', 'Find the bright yellow tail.'],
    parrot: ['parrotfish', 'Its beak scrapes algae from the reef.'],
    longnose: ['longnose butterflyfish', 'Its long snout reaches into tiny cracks.'],
    seahorse: ['seahorse', 'A seahorse can hold on with its curly tail.'],
    fusilier: ['fusilier', 'Watch the whole school turn together.'],
    snapper: ['snapper', 'A snapper opens its mouth wide to catch prey.'],
    wrasse: ['wrasse', 'It steers with the little fins behind its head.'],
    anthias: ['anthias', 'These little fish stay close to the safety of the reef.'],
    chromis: ['chromis', 'Look for a flash of colour as they turn.'],
    cardinal: ['cardinalfish', 'Big eyes help this fish see at dusk.'],
    sergeant: ['sergeant major', 'Can you count the dark stripes?'],
    sweetlips: ['sweetlips', 'Look for the big lips at the end of its snout.'],
    bannerfish: ['bannerfish', 'Find the long fin that waves like a flag.']
};

// One representative per species. Keep the order stable as individuals
// pass one another or disappear behind a coral.
export function neighbours(animals, current, step) {
    const kinds = new Map();
    for (const animal of animals) {
        if (!fieldNotes[animal.key] || kinds.get(animal.key)?.width >= animal.width) continue;
        kinds.set(animal.key, animal);
    }
    const keys = Object.keys(fieldNotes);
    for (let i = 1; i <= keys.length; i++) {
        const key = keys[(keys.indexOf(current) + i * step + keys.length) % keys.length];
        if (kinds.has(key)) return kinds.get(key);
    }
}

export function fieldGuide(reef) {
    const { scene, offsetX } = reef;
    const board = scene.game.canvas.parentElement;
    const card = document.createElement('aside');
    card.className = 'reef-guide';
    card.hidden = true;
    card.setAttribute('aria-label', 'Reef life');
    card.innerHTML = `
        <button type="button" aria-label="Previous animal"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="animal"><canvas width="360" height="210"></canvas>
            <span aria-live="polite"><strong></strong><small></small></span>
            <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>
        </button>
        <button type="button" aria-label="Next animal"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        <button type="button" aria-label="Close animal card"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    board.append(card);
    const [prev, portrait, next, dismiss] = card.querySelectorAll('button');
    const pen = card.querySelector('canvas').getContext('2d');
    const ring = scene.add.graphics().setDepth(-1.2);
    let current, following = false, age = 0, starting;
    function residents() {
        return (reef.worms.residents ?? []).filter(a => a.visible).map(a => {
            const size = a.species === 'worm' ? 36 : 52;
            const location = () => ({ x: a.x, y: a.y, width: size, height: size * 0.8 });
            return { ...location(), key: a.species, portrait: a.portrait,
                follow: () => a.visible || a.species === 'worm' ? location() : null };
        });
    }
    const all = () => reef.wildlife.sightings(reef.drift).concat(residents());
    function arrange() {
        const { layout, explorer } = scene;
        if (!layout) return;
        const tray = layout.portrait && scene.gameComplete && !explorer.zoomed;
        card.classList.toggle('on-paper', tray);
        if (tray) {
            const canvas = scene.game.canvas.getBoundingClientRect();
            const room = (layout.garlandY - 768) * canvas.height / layout.height;
            const y = (768 + (layout.garlandY - 768) * 0.695) / layout.height;
            card.classList.toggle('short', room < 316);
            card.classList.toggle('tiny', room < 180);
            card.style.top = canvas.top - board.getBoundingClientRect().top + canvas.height * y + 'px';
            card.style.setProperty('--room', room + 'px');
        } else card.style.removeProperty('top');
    }

    function close() {
        card.hidden = true;
        following = false;
        current = starting = null;
        ring.clear();
    }

    function display(animal) {
        if (!animal) return close();
        current = animal;
        const [name, note] = fieldNotes[animal.key];
        pen.clearRect(0, 0, 360, 210);
        pen.save();
        pen.imageSmoothingQuality = 'high';
        if (animal.portrait) animal.portrait(pen);
        else {
            const image = reef.art(animal.key);
            const size = Math.min(352 / image.width, 202 / image.height);
            const w = image.width * size, h = image.height * size;
            pen.drawImage(image, 180 - w / 2, 105 - h / 2, w, h);
        }
        pen.restore();
        card.querySelector('strong').textContent = name;
        card.querySelector('small').textContent = note;
        portrait.title = 'Look closer at the ' + name;
        age = 0;
        card.hidden = false;
        arrange();
        update(0);
    }

    function follow() {
        const subject = current.follow() ?? all().find(a => a.key === current.key);
        if (!subject) return close();
        // Prefer a moderate field of view for big visitors and allow enough
        // space to see the rest of a small fish's school.
        const available = Math.min(1344, 768 * board.clientWidth / board.clientHeight);
        const zoom = Math.min(3.1, Math.max(1, available * 0.54 / subject.width));
        scene.explorer.focus(subject.x, subject.y, zoom);
        following = !reef.reducedMotion;
        card.hidden = true;
        ring.clear();
        age = 2001;
        scene.game.canvas.parentElement.focus({ preventScroll: true });
    }

    portrait.onclick = follow;
    prev.onclick = () => display(neighbours(all(), current.key, -1));
    next.onclick = () => display(neighbours(all(), current.key, 1));
    dismiss.onclick = close;

    function update(delta) {
        if (!current) return;
        age += delta;
        const subject = current.follow();
        const { explorer } = scene;
        if (following) {
            if (!subject || !explorer.zoomed || explorer.panning || age > 10500) return close();
            const { x, y, zoom } = explorer.view;
            const blend = 1 - Math.exp(-delta / 185);
            explorer.focus(x + (subject.x - x) * blend, y + (subject.y - y) * blend, zoom);
        }
        if (age > 2000) {
            if (ring.visible) ring.setVisible(false);
            return;
        }
        ring.clear();
        if (!subject) return;
        const radius = Math.max(24, Math.max(subject.width, subject.height) * 0.6);
        const u = reef.reducedMotion ? 0 : age / 2000;
        const r = radius + 10 * u;
        ring.setVisible(true).lineStyle(5, 0x407e79, 0.45 * (1 - u)).strokeCircle(offsetX + subject.x, subject.y, r);
        ring.lineStyle(2.5, 0xfffadc, 1 - u).strokeCircle(offsetX + subject.x, subject.y, r);
    }

    function find(x, y) {
        const radius = Math.min(55, 17 / (scene.cameras.main.zoomX * scene.game.canvas.clientWidth / scene.game.canvas.width));
        const small = residents().find(a => Math.hypot(x - offsetX - a.x, y - a.y) < a.width / 2 + radius * 0.6);
        return small ?? reef.wildlife.nearest(x - offsetX, y, radius, reef.drift);
    }
    return {
        update, close, arrange,
        stop() { if (following) close(); },
        get following() { return following; },
        down(x, y) { starting = find(x, y); },
        tap(x, y) {
            following = false;
            const subject = starting ?? find(x, y);
            starting = null;
            if (subject) {
                if (reef.reducedMotion) reef.food.clear();
                display(subject);
            } else {
                close();
                if (scene.gameComplete && x > offsetX && x < offsetX + 1344 && y >= 0 && y <= 768) {
                    reef.food.scatter(x - offsetX, y);
                }
            }
            return true;
        },
        welcome(guest) {
            if (scene.layout.portrait && !scene.explorer.zoomed && !current) display(all().find(a => a.key === guest));
        },
        destroy() { card.remove(); }
    };
}
