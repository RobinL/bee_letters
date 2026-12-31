import { seedDrift } from './seeds.js';
import { ATLAS, paintAtlas } from './insectArt.js';
import { border, chooseFlower, contact, distance, flight, flowerAt, pollinatorDeck, pollinators, smooth } from './foraging.js';
import { createInsect } from './insects.js';
import { releasePainting } from './painting.js';

export function createWildlife(scene, offsetX, width, height, random, reducedMotion, breeze, light) {
    const visitors = [], sites = [];
    const choose = list => list[Math.floor(random() * list.length)];
    const species = pollinators(light);
    const nextKind = pollinatorDeck(random, species);
    let nextFlight = 0, time = 0, progress = 0, pollen, invitation;
    paintAtlas(scene.textures, species);
    const seed = reducedMotion ? null : scene.add.image(0, 0, ATLAS, 'dandelion').setDepth(-2).setAlpha(0);
    const driftSeeds = seed && seedDrift(seed, offsetX, breeze, random);

    // A brief shower as the bough reaches full flower. Keep the drift over
    // the fence, well above the pictures even on a small screen.
    function shedBlossom(patch, group) {
        const cherry = patch.species === 'cherry';
        const family = cherry || patch.species === 'rose' ? 'cosmos'
            : patch.species === 'wisteria' ? 'flax' : 'daisy';
        const pieces = Array.from({ length: 5 }, () => {
            const x = cherry ? patch.x + (random() - 0.5) * patch.height * 0.58 : 35 + random() * (patch.width - 35);
            const y = cherry ? patch.y - patch.height * (0.6 + random() * 0.26) : 21 + random() * 37;
            const sprite = scene.add.image(offsetX + x, y, 'bloom-' + family + '-petal-' + choose([1, 2, 3]));
            sprite.setScale((9 + random() * 6) / sprite.height).setDepth(-2).setAlpha(0);
            return { sprite, x, y, delay: random() * 0.38, phase: random() * 6.28 };
        });
        function release() {
            group.off('destroy', cancel);
            for (const { sprite } of pieces) sprite.destroy();
        }
        function cancel() {
            shower.stop();
            release();
        }
        const shower = scene.tweens.addCounter({
            from: 0, to: 1, duration: 4800,
            onUpdate(tween) {
                for (const { sprite, x, y, delay, phase } of pieces) {
                    const t = Math.max(0, Math.min(1, (tween.getValue() - delay) / 0.62));
                    const wave = Math.sin(phase + t * 8);
                    const drift = 41 + 26 * breeze.wind(x, y);
                    sprite.setPosition(offsetX + x + drift * t + 16 * wave, y + 128 * t);
                    sprite.setVisible(group.visible).setRotation(phase + t * 5 + wave).setAlpha(0.85 * Math.sin(t * Math.PI));
                }
            },
            onComplete: release
        });
        group.once('destroy', cancel);
    }

    function visit(flowers, earned, patch, group, stalks, newBranch, instant) {
        progress = Math.max(progress, earned);
        if (!instant && !reducedMotion && (patch.kind === 'bough' || patch.species === 'cherry')) shedBlossom(patch, group);
        for (const { x, y, stem } of flowers) {
            const side = border(patch.x + x, patch.y + y, width, height, patch.bed);
            if (!side) continue;
            sites.push({ x: patch.x + x, y: patch.y + y, side, visits: 0, fresh: !!newBranch || side === 'finale',
                anchor: { x, y, group, stalk: newBranch ?? stalks[stem] } });
        }
        if (reducedMotion || patch.bed === 'finale') welcome();
    }

    function liftOff(v, to, entering = false) {
        v.interrupted = null;
        v.from = v.to;
        v.to = to;
        v.group.setVisible(to.anchor.group.visible);
        v.elapsed = 0;
        v.entering = entering;
        v.previous = v.direction;
        if (entering) v.duration = 1550;
        else {
            const speed = v.kind === 'hoverfly' || v.kind === 'dragonfly' ? 5 : v.butterfly ? 11 : 8;
            v.duration = 730 + distance(v.from, to) * speed;
            v.direction = Math.sign(to.x - v.from.x) || v.previous;
        }
        v.pause = (v.kind === 'hoverfly' ? 1700 : 3050) + random() * 2750;
        to.fresh = false;
        to.visits++;
        v.stops++;
        nextFlight = time + v.duration + 370;
    }

    function arrive(kind, site) {
        const insect = createInsect(scene, kind, site.side, random);
        const direction = site.x < width / 2 ? 1 : -1;
        const v = { ...insect, kind, to: site, stops: 0, direction, phase: random() * Math.PI * 2 };
        visitors.push(v);
        liftOff(v, site, true);
        if (reducedMotion || kind === 'ladybird') {
            v.entering = false;
            v.elapsed = v.duration;
            v.pose(contact(site.anchor), 0, v.phase, direction);
            nextFlight = time;
        }
    }

    function welcome() {
        const seen = kind => visitors.some(v => v.kind === kind);
        if (progress >= 0.52 && !seen('ladybird')) {
            const place = chooseFlower(sites, visitors, random);
            if (place) arrive('ladybird', place);
        }
        if (!seen('dragonfly') && progress === 1) {
            const bank = chooseFlower(sites, visitors, random, null, true);
            if (bank) return arrive('dragonfly', bank);
        }
        // The pond has a dragonfly. The other endings have a visitor of
        // their own, free to explore the newly vacated middle of the lawn.
        const centre = sites.filter(p => p.side === 'finale');
        const limit = progress < 0.24 ? 1 : progress < 0.6 ? 2 : centre.length ? 4 : 3;
        const fliers = visitors.filter(v => v.kind !== 'ladybird' && v.kind !== 'dragonfly');
        if (fliers.length >= limit) return;
        const useCentre = centre.length && !fliers.some(v => v.to.side === 'finale');
        const place = chooseFlower(useCentre ? centre : sites, visitors, random);
        if (place) arrive(nextKind(visitors), place);
    }

    // A tap redirects an existing flier from its exact place in the air.
    // Keep the foreground and any temporary ending independent, so changing
    // chapters never removes a visitor on the way to a border flower.
    function tap(x, y) {
        if (reducedMotion || x < offsetX || x > offsetX + width) return false;
        const target = flowerAt(sites, x, y, 59);
        if (!target) return false;
        const end = contact(target.anchor);
        let closest, best = Infinity;
        for (const v of visitors) {
            if (!v.point || !v.group.visible || v.kind === 'ladybird' || v.kind === 'dragonfly') continue;
            if (v.to.side === 'finale') continue;
            const cost = distance(v.point, end) + (v.leaving ? 220 : 0);
            if (cost < best) {
                best = cost;
                closest = v;
            }
        }
        if (!closest) {
            // A sole visitor on the central tree stays with that ending.
            // Allow a new arrival on the border, but never duplicate one
            // that has just been invited and is waiting for its first pose.
            const fliers = visitors.filter(v => species.includes(v.kind));
            if (fliers.length >= Math.min(4, species.length) || fliers.some(v => v.to.side !== 'finale')) return false;
            arrive(nextKind(visitors), target);
        } else {
            const v = closest;
            const from = v.point;
            liftOff(v, target);
            v.interrupted = from;
            v.direction = Math.sign(end.x - from.x) || v.previous;
            v.duration = 630 + Math.min(1280, distance(from, end) * 2.1);
            v.leaving = null;
            v.group.setAlpha(1);
            nextFlight = time + v.duration;
        }
        invitation = { target, at: time };
        pollen ??= scene.add.graphics().setDepth(-0.95);
        return true;
    }

    function scatterPollen() {
        pollen.clear();
        const t = Math.min(1, (time - invitation.at) / 1050);
        if (t === 1 || !invitation.target.anchor.group.visible) {
            invitation = null;
            return;
        }
        const { x, y } = contact(invitation.target.anchor);
        for (let i = 0; i < 9; i++) {
            const a = i * Math.PI * 2 / 9 + 0.58 * t;
            const r = 10 + (1 - (1 - t) ** 3) * (18 + i % 4 * 6);
            const px = x + r * Math.cos(a), py = y + r * Math.sin(a) - t * 32;
            pollen.fillStyle(0xc07719, 1 - t).fillCircle(px, py, 3.7 * (1 - t * 0.5));
            pollen.fillStyle(i % 2 ? 0xffe65a : 0xfffddb, 1 - t).fillCircle(px, py, 2.7 * (1 - t * 0.5));
        }
    }

    function update(delta) {
        if (reducedMotion) return;
        driftSeeds();
        const dt = Math.min(delta, 80);
        time += dt;
        if (invitation) scatterPollen();
        if (sites.length && time >= nextFlight) {
            nextFlight = time + 250;
            // Give a resting insect a turn before bringing another one in.
            const ready = visitors.find(v => v.kind !== 'ladybird' && !v.leaving && v.elapsed > v.duration + v.pause);
            if (ready) {
                const pond = ready.kind === 'dragonfly';
                const next = chooseFlower(sites, visitors, random, ready.to, pond);
                if (!pond && (!next || ready.stops >= 3)) {
                    ready.leaving = time;
                    nextFlight = time + 1140;
                } else if (next) liftOff(ready, next);
                else ready.elapsed = ready.duration;
                // Move this visitor to the back of the queue.
                visitors.push(visitors.splice(visitors.indexOf(ready), 1)[0]);
            } else welcome();
        }
        for (let i = visitors.length - 1; i >= 0; i--) {
            const v = visitors[i];
            v.elapsed += dt;
            const target = contact(v.to.anchor);
            const t = Math.min(1, v.elapsed / v.duration);
            const start = v.interrupted ?? (v.entering
                ? { x: target.x - v.direction * 83, y: target.y - 17 } : contact(v.from.anchor));
            const point = flight(v.kind, start, target, t, v.phase, v.to.side);
            let facing = v.direction;
            if (v.direction !== v.previous && t < 0.2) facing *= 2 * smooth(t / 0.2) - 1;
            if (v.leaving) {
                const u = Math.min(1, (time - v.leaving) / 1040);
                if (u >= 1) {
                    v.group.destroy();
                    visitors.splice(i, 1);
                    continue;
                }
                point.air = smooth(Math.min(1, u * 4));
                const exit = v.to.side === 'left' ? -1 : v.to.side === 'right' ? 1 : v.direction;
                if (v.direction !== exit) facing *= 1 - 2 * smooth(Math.min(1, u * 4));
                point.x += exit * 88 * u * u;
                point.y -= 37 * Math.sin(u * 2);
                v.group.setAlpha(1 - smooth(u));
            } else if (v.entering) v.group.setAlpha(smooth(Math.min(1, t * 2.3)));
            // Keep the flight below the volume control and above the toys.
            const ceiling = Math.max(36, Math.min(102, 102 + (point.x - offsetX - width + 342) * 0.8));
            point.y = Math.max(ceiling, point.y);
            v.point = point;
            v.pose(point, point.air, time / 1000 + v.phase, facing);
        }
    }

    function destroy() {
        pollen?.destroy();
        for (const v of visitors) v.group.destroy();
        seed?.destroy();
        releasePainting(scene.textures, ATLAS);
        visitors.length = sites.length = 0;
    }
    function showVisitors() {
        if (invitation) scatterPollen();
        for (const v of visitors) v.group.setVisible(v.to.anchor.group.visible);
    }
    // Flights stay on the same side of the garden for their entire journey.
    // An ending can leave without disturbing any insects in the borders.
    function leaveEnding() {
        const inCentre = site => site.side === 'bank' || site.side === 'finale';
        for (let i = visitors.length - 1; i >= 0; i--) {
            if (inCentre(visitors[i].to)) visitors.splice(i, 1)[0].group.destroy();
        }
        for (let i = sites.length - 1; i >= 0; i--) {
            if (inCentre(sites[i])) sites.splice(i, 1);
        }
    }
    return { visit, update, tap, destroy, showVisitors, leaveEnding };
}
