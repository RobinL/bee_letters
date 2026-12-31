import { ATLAS, birds, paintBirds } from './birdArt.js';
import { releasePainting } from './painting.js';

// The ridge of the little feeder is painted into cottage.webp. Keep the
// feet fixed here, even as the bird leans over to pick up a seed.
const RIDGE = { x: 788, y: 39 };

// Every species gets a turn before the deck is shuffled again.
export function birdVisits(random) {
    let remaining = [];
    let last;
    return () => {
        if (!remaining.length) remaining = Object.keys(birds);
        const choices = remaining.filter(name => name !== last);
        last = choices[Math.floor(random() * choices.length)];
        remaining.splice(remaining.indexOf(last), 1);
        return last;
    };
}

// -1 is above the fence, 0 is the perch, 1 is above the shed. The
// shorter arc over the shed keeps both wings clear of the volume slider.
export function flightPath(side) {
    const arc = Math.abs(side);
    const distance = side * (0.45 + 0.55 * arc);
    const x = RIDGE.x + distance * (side > 0 ? 191 : 367);
    const y = RIDGE.y + Math.sin(Math.PI * arc) ** 2 * (side > 0 ? 25 : 51)
        - 100 * arc ** 2 - 9 * Math.sin(3 * Math.PI * arc) * (1 - arc) ** 4;
    return { x, y };
}

// A diving approach over the side bed. Both takeoff and landing ease
// into the lip of the bowl, following the very slight movement of its bed.
export function bathPath(flight, direction) {
    const u = Math.abs(flight);
    const arc = Math.sin(Math.PI * u);
    const dx = flight < 0 ? -39 : 62;
    return { x: direction * (-24 + dx * arc * arc),
        y: -89 - 670 * u * u - 11 * Math.sin(4 * Math.PI * u) * (1 - u) ** 5 };
}

export function createBirds(scene, offsetX, random, reducedMotion, path = flightPath) {
    const perch = path(0);
    const next = birdVisits(random);
    paintBirds(scene.textures);
    const piece = (x, y) => scene.add.image(x, y, ATLAS).setScale(0.5);
    const tail = piece(-9, 1);
    const head = piece(7, -8);
    const wing = piece(0, -2);
    const farWing = piece(1, -3).setAlpha(0.86);
    const body = piece(0, 0);
    const torso = scene.add.container(0, -14, [farWing, tail, body, head, wing]);
    const legs = scene.add.graphics().lineStyle(1.1, 0x634735);
    for (const x of [-3, 2]) legs.lineBetween(x + 2, -6, x, 0).lineBetween(x - 1, 0, x + 3, 0);
    const tray = scene.add.graphics().setDepth(-1.6).setVisible(false).setPosition(offsetX + perch.x, perch.y);
    tray.fillStyle(0x9b6640).fillRect(-19, 0, 38, 4);
    tray.fillStyle(0xdca86c).fillRect(-19, 0, 38, 2);
    tray.lineStyle(0.85, 0x674329).strokeRect(-19, 0, 38, 4);
    for (const side of [-1, 1]) {
        for (const x of [10, 14, 16.5]) {
            tray.fillStyle(x === 14 ? 0x9a6638 : 0xe3a630).fillEllipse(x * side, -1, 3, 2.2);
        }
    }
    const bird = scene.add.container(0, 0, [legs, torso]).setDepth(-1.5).setVisible(false);
    let bath, drinking = false, ripples;
    function openBath(group) {
        bath = group;
        if (!reducedMotion) {
            ripples = scene.add.graphics().setVisible(false);
            group.add(ripples);
        }
    }
    let time = reducedMotion ? 0 : -2 - random() * 1.5;
    let stay, direction, scale, arrive, depart, pecks;
    let longBill, longTail, tailAngle;

    function begin() {
        const name = next();
        body.setFrame(name + 'Body');
        tail.setFrame(name + 'Tail');
        head.setFrame(name + 'Head');
        wing.setFrame(name + 'Wing');
        farWing.setFrame(name + 'Wing');
        scale = birds[name].size;
        tail.setScale(0.5 * (birds[name].tail ?? 1), 0.5);
        longBill = name === 'nuthatch' || name === 'greatSpottedWoodpecker';
        longTail = name === 'longTailedTit';
        tailAngle = longTail ? 0.14 : name === 'greatSpottedWoodpecker' ? -0.59 : -0.33;
        drinking = !!ripples && bath.visible && !drinking;
        direction = drinking ? (bath.x - offsetX < 672 ? 1 : -1) : random() < 0.5 ? 1 : -1;
        arrive = drinking ? 1.86 : direction === 1 ? 1.72 : 1.22;
        depart = drinking ? 1.47 : direction === 1 ? 1.04 : 1.54;
        stay = 8 + random() * 5;
        pecks = [1.2 + random(), 3.6 + random(), stay - 2];
        bird.setVisible(true);
    }

    function update(delta) {
        if (reducedMotion && bird.visible) return;
        tray.setVisible(true);
        time += Math.min(delta, 80) / 1000;
        if (time < 0) return;
        if (!bird.visible) begin();
        if (reducedMotion) time = arrive;
        const perched = time - arrive;
        if (perched >= stay + depart || drinking && !bath.visible) {
            ripples?.setVisible(false);
            bird.setVisible(false);
            time = -5 - random() * 5;
            return;
        }
        // Brake and fold both wings just before landing. Smaller birds
        // have quicker wingbeats, with a brief glide on the approach.
        const flight = perched < 0 ? perched / arrive : Math.max(0, (perched - stay) / depart);
        const { x, y } = drinking ? bathPath(flight, direction) : path(direction * flight);
        const open = Math.min(1, 7 * Math.abs(flight));
        const size = scale * (1 - 0.28 * Math.abs(flight));
        const beat = time * 33 / scale;
        const stroke = 1 - 0.84 * Math.max(0, 1 - ((flight + 0.64) / 0.19) ** 2) ** 2;
        // Long bills can reach the same seeds from further back on the tray.
        const originX = drinking ? bath.x : offsetX, originY = drinking ? bath.y : 0;
        bird.setPosition(originX + x - (longBill ? 9 * direction : 0), originY + y)
            .setScale(size * direction, size);
        legs.setVisible(open < 0.6);
        farWing.setVisible(open > 0).setRotation(0.65 + 1.23 * stroke * Math.sin(beat - 0.15)).setScale(0.64 * open);
        wing.setRotation(-0.32 + open * (0.54 + 1.15 * stroke * Math.sin(beat))).setScale(0.5 + 0.2 * open);
        let dip = 0, swallow = 0;
        if (drinking) ripples.clear().setVisible(false);
        for (const at of pecks) {
            const p = (perched - at) / (drinking ? 0.85 : 0.55);
            if (p > 0 && p < 1) dip = Math.sin(p * Math.PI) ** 2;
            if (drinking && p > 0.48 && p < 1.68) {
                const u = (p - 0.48) / 1.2;
                ripples.setVisible(true).lineStyle(1.35, 0xfffbd1, 1 - u)
                    .strokeEllipse(-4 * direction, -87, 4 + 51 * u, 1 + 9 * u);
                if (p > 0.83) swallow = Math.sin(Math.PI * (p - 0.83) / 0.85) ** 2;
            }
        }
        const look = Math.max(0, Math.sin(2.4 * perched / scale)) ** 6 * (1 - dip);
        torso.y = -14 + (longTail ? 5 : 2) * dip;
        torso.rotation = (longBill ? 0.59 : 0.74) * dip + open * (0.4 - 0.52 * flight + 0.18 * Math.sin(2 * Math.PI * flight));
        head.rotation = (longBill ? 0.29 : 0.42) * dip - 0.18 * look + 0.16 * open - 0.64 * swallow;
        tail.rotation = tailAngle + (longTail ? 0.21 : 0.13) * look - (longTail ? 0.58 : 0.23) * dip;
    }

    function destroy() {
        tray.destroy();
        bird.destroy();
        releasePainting(scene.textures, ATLAS);
    }
    function tap(x, y) {
        if (drinking || Math.hypot(x - perch.x, y - perch.y + 12) > 49) return false;
        // Call the next bird, or let a perched visitor fly away. In
        // reduced motion, exchange the visitors directly on the perch.
        if (reducedMotion) {
            bird.setVisible(false);
            time = 0;
            update(0);
        } else if (!bird.visible) time = 0;
        else if (time >= arrive && time < arrive + stay) time = arrive + stay;
        return true;
    }
    return { update, destroy, openBath, tap };
}
