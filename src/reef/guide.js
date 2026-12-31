import { afterDark } from './moonlight.js';
import { nearestAnimal } from './wildlife.js';
import { colonyAt } from './specimens.js';

// The name on a card belongs to a real sighting in the painting. Prefer
// things a child can see. A grown-up can read the observation aloud.
export const fieldNotes = {
    flashlight: ['flashlight fish', 'Watch the lights under its eyes. It can turn them off to escape a shark.'],
    shrimp: ['cleaner shrimp', 'Its long feelers beckon fish for a clean.'],
    worm: ['Christmas tree worm', 'Its two spirals catch tiny bits of food.'],
    reefShark: ['reef shark', 'Watch the little fish scatter as the shark swims by.'],
    leopardShark: ['leopard shark', 'Look for spots all the way along its tail.'],
    dolphin: ['dolphin', 'A dolphin swims by moving its tail up and down.'],
    eagleRay: ['eagle ray', 'Find the long thin tail trailing behind its wings.'],
    manta: ['manta ray', 'A manta filters tiny animals from the water.'],
    turtle: ['sea turtle', 'Watch the front flippers. They work like wings.'],
    cuttlefish: ['cuttlefish', 'Look for the W in its eye. Watch the colours race across its skin.'],
    octopus: ['octopus', 'Can you spot the suckers on its eight arms?'],
    whaleShark: ['whale shark', 'The biggest fish in the sea eats tiny plankton.'],
    jelly: ['jellyfish', 'Its bell squeezes water out to push it along.'],
    clown: ['clownfish', 'Can you spot the little clownfish hiding in its anemone?'],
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
    bannerfish: ['bannerfish', 'Find the long fin that waves like a flag.'],
    crab: ['crab', 'Which legs have claws at the end?'],
    star: ['sea star', 'Count its arms. Tiny feet hide underneath.'],
    clam: ['giant clam', 'The wavy lips fold away when its shell shuts.'],
    urchin: ['sea urchin', 'Its spines help keep hungry fish away.'],
    brain: ['brain coral', 'Trace a path between the winding ridges.'],
    porites: ['boulder coral', 'Little worms can live inside this stony dome.'],
    staghorn: ['staghorn coral', 'Fish can hide among the branches.'],
    antler: ['branching coral', 'Find a branch that splits in two.'],
    candelabra: ['sea rod', 'Look for fingers growing up from a flat branch.'],
    harp: ['sea whip', 'Long, thin branches bend with the current.'],
    carnation: ['carnation coral', 'Each little flower is a group of tiny animals.'],
    fan: ['sea fan', 'Water carries food through the lacy branches.'],
    table: ['table coral', 'Its flat top catches sunlight.'],
    plate: ['plate coral', 'Look for shelves growing one above another.'],
    finger: ['finger coral', 'Can you count the rounded tips?'],
    anemone: ['sea anemone', 'Some clownfish live among these tentacles.'],
    sponge: ['sea sponge', 'Water flows through its tiny holes.'],
    kelp: ['seaweed', 'Look for the broad blades waving in the sea.'],
    ribbons: ['green algae', 'These ribbons use sunlight to make food.']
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
        <button type="button" aria-label="Previous discovery"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg></button>
        <button type="button" class="animal"><canvas width="360" height="210"></canvas>
            <span aria-live="polite"><strong></strong><small></small></span>
            <svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/></svg>
        </button>
        <button type="button" aria-label="Next discovery"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg></button>
        <button type="button" aria-label="Close card"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6 6 18"/></svg></button>`;
    board.append(card);
    const book = document.createElement('button');
    book.type = 'button';
    book.id = 'reef-book';
    book.hidden = true;
    book.title = 'Reef guide (G)';
    book.setAttribute('aria-label', 'Reef guide');
    book.setAttribute('aria-keyshortcuts', 'g');
    book.setAttribute('aria-expanded', 'false');
    book.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 9l4 1M5 13l4 1M15 10l4-1M15 14l4-1"/></svg>';
    document.getElementById('magnifier').after(book);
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
    const moon = afterDark(reef, book, () => {
        close();
        if (scene.layout.portrait && !scene.explorer.zoomed) display(featured(all()));
    });
    const flashlight = fish => ({ ...fish, follow: () => fish.alpha ? fish : null });
    const all = () => reef.wildlife.sightings(reef.drift).concat(
        moon.visitors.map(flashlight), residents(), reef.specimens);
    const mask = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    mask.canvas.width = mask.canvas.height = 32;
    function arrange() {
        moon.resize();
        const { layout, explorer } = scene;
        if (!layout) return;
        book.hidden = !scene.gameComplete && !explorer.zoomed;
        const tray = layout.portrait && scene.gameComplete && !explorer.zoomed;
        card.classList.toggle('on-paper', tray);
        // Keep a near-shore discovery visible behind its card. In portrait
        // the paper tray always has its own space outside the water.
        const centre = explorer.view?.y ?? 384;
        card.classList.toggle('above', !tray && current?.y > centre);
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
        if (!current && !starting) return;
        card.hidden = true;
        book.setAttribute('aria-expanded', 'false');
        following = false;
        current = starting = null;
        ring.clear();
    }

    function display(animal) {
        if (!animal) return close();
        current = animal;
        following = false;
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
        book.setAttribute('aria-expanded', 'true');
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
        book.setAttribute('aria-expanded', 'false');
        ring.clear();
        age = 2001;
        scene.game.canvas.parentElement.focus({ preventScroll: true });
    }

    function browse(step) {
        display(neighbours(all(), current.key, step));
        const view = scene.explorer.view;
        if (view && current) scene.explorer.focus(current.x, current.y, view.zoom);
    }
    function dismissCard() {
        close();
        board.focus({ preventScroll: true });
    }
    function featured(live) {
        if (moon.lead) return flashlight(moon.lead);
        return live.find(animal => animal.key === reef.plan.guest) ?? live[0];
    }

    function toggle() {
        if (!card.hidden) return dismissCard();
        const live = all();
        const view = scene.explorer.view;
        const nearest = view && live.length && live.reduce((a, b) => {
            const d = p => Math.hypot(p.x - view.x, p.y - view.y);
            return d(a) < d(b) ? a : b;
        });
        display(nearest || featured(live));
        if (!card.hidden) portrait.focus({ preventScroll: true });
    }
    portrait.onclick = follow;
    prev.onclick = () => browse(-1);
    next.onclick = () => browse(1);
    dismiss.onclick = dismissCard;
    book.onclick = toggle;
    function key(event) {
        if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey ||
            document.querySelector('dialog[open]') || event.target.closest?.('input,textarea,select')) return;
        if (scene.gameComplete && event.key.toLowerCase() === 'n') {
            if (!event.repeat) moon.toggle();
        } else if (!book.hidden && event.key.toLowerCase() === 'g') toggle();
        else if (card.hidden) return;
        else if (event.key === 'Escape') dismissCard();
        else if (event.key === 'ArrowLeft') browse(-1);
        else if (event.key === 'ArrowRight') browse(1);
        else return;
        event.preventDefault();
    }
    window.addEventListener('keydown', key);

    function update(delta) {
        moon.tick(delta);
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
        return small ?? nearestAnimal(moon.visitors, x - offsetX, y, radius)
            ?? reef.wildlife.nearest(x - offsetX, y, radius, reef.drift)
            ?? colonyAt(reef.specimens, x - offsetX, y, mask);
    }
    return {
        update, close, arrange,
        closeUp: () => current?.follow() ?? moon.lead ??
            reef.wildlife.sightings(reef.drift).find(a => a.key === reef.plan.guest),
        stop: close,
        get following() { return following; },
        down(x, y) {
            starting = find(x, y);
            starting?.startle?.();
            reef.clam?.startle(x - offsetX, y);
            if (!starting && !scene.explorer.zoomed) moon.stir(x - offsetX, y);
        },
        sweep: moon.sweep,
        tap(x, y) {
            following = false;
            const subject = starting ?? find(x, y);
            starting = null;
            // A feeding fish in reduced motion stays by the food while
            // we inspect it. The next scatter returns it to its school.
            if (subject) {
                display(subject);
            } else {
                close();
                if (scene.gameComplete && x > offsetX && x < offsetX + 1344 && y >= 0 && y <= 768) {
                    if (scene.explorer.zoomed) moon.stir(x - offsetX, y);
                    reef.food.scatter(x - offsetX, y);
                }
            }
            return true;
        },
        welcome(guest) {
            moon.show();
            arrange();
            if (scene.layout.portrait && !scene.explorer.zoomed && !current) display(all().find(a => a.key === guest));
        },
        destroy() {
            window.removeEventListener('keydown', key);
            moon.destroy();
            book.remove();
            card.remove();
        }
    };
}
