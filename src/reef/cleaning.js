// A cleaner advertises from an open strip of sand beside its coral.
// Invite an actual nearby resident. Neither the anemone's clownfish nor
// the anchored seahorse should abandon its host to take a turn.
export function cleaningStation(plan, homes) {
    const mound = plan.answers.flat().find(p => p.cleaner);
    if (!mound) return;
    const side = mound.cleaner;
    const x = mound.x + side * 127, y = mound.y - 63;
    let client, distance = Infinity;
    for (const home of homes.values()) {
        if (home.kind === 'clown' || home.kind === 'seahorse') continue;
        const d = Math.hypot(x - home.x, y - home.y);
        if (d < distance) {
            client = home;
            distance = d;
        }
    }
    if (!client) return;

    const duration = 1.2 + distance / 177;
    const direction = Math.sign(x - client.x) || side;
    const smooth = u => u * u * (3 - 2 * u);
    let wait = 2, travel = 0, working = 0, seconds = 0, stay = 0;
    const visit = { client, x, y, mix: 0, lift: 0, face: direction, sway: 0 };
    // Track swimming and climbing separately. The cleaner only swims up
    // when the client has stopped. A fright ends either phase early.
    visit.step = (dt, ready, startled) => {
        seconds += dt;
        if (!ready || startled) wait = Math.max(wait, startled ? 7 : 2);
        if (wait > 0) {
            wait = Math.max(0, wait - dt);
            working = Math.max(0, working - dt * (startled ? 5 : 2));
            if (working === 0) travel = Math.max(0, travel - dt / duration * (startled ? 2 : 1));
            stay = 0;
        } else if (travel < 1) {
            travel = Math.min(1, travel + dt / duration);
        } else {
            working = Math.min(1, working + dt * 1.6);
            stay += dt;
            if (stay >= 4.8) wait = 13 + plan.seed % 7;
        }
        visit.mix = smooth(travel);
        visit.lift = smooth(working);
        visit.sway = Math.sin(seconds * 4.3) * visit.lift;
        // The fish holds head up, presenting its gills, then turns away.
        const cruising = wait > 0 ? -direction : direction;
        const turn = smooth(Math.max(0, (travel - 0.7) / 0.3));
        const facing = cruising * (1 - turn) - side * turn;
        visit.face += (facing - visit.face) * (1 - Math.exp(-dt * 12));
        return visit;
    };
    return visit;
}

