import { AVAILABLE_SOUNDS } from './config.js';
import { maps, habitats } from './maps.js';
import { getRoundPictures, quickPictures, takePicture } from './phonicsRound.js';
import { ENDINGS, gardenRandom } from './garden/planting.js';
import { lawnPosition } from './playLayout.js';

// The seed and the child's choices are sufficient to deal the same five
// pictures after a tab reload. Never keep artwork, recordings or input events.
export function pictureTray({ letters, seed, matches, map, quick, previous }) {
    let pool = getRoundPictures(letters);
    const random = gardenRandom(seed ^ 0x7c17ab29);
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    if (quick) pool = quickPictures(pool, previous);
    const total = pool.length;
    const slots = new Map();
    function deal(slot) {
        slots.delete(slot);
        // Older Garden saves used a simple shuffle. Preserve their exact deal.
        const picture = map ? takePicture(pool, slots.values()) : pool.pop();
        if (!picture) return;
        const lawn = lawnPosition(Array.from(slots.values(), it => it.lawn), 146, random);
        const item = { ...picture, slot, lawn, angle: Math.floor(random() * 25) - 12 };
        slots.set(slot, item);
        return item;
    }
    for (let i = 0; i < 5; i++) deal(i);
    for (const { key, slot, letter, style } of matches) {
        const current = slots.get(slot);
        if (!current || current.key !== key || !current.targets.includes(letter) || typeof style !== 'string') {
            return null;
        }
        deal(slot);
    }
    return { slots, deal, total };
}

export function decodeRound(text) {
    try {
        const round = JSON.parse(text);
        const { letters, seed, ending, matches, opening } = round;
        const { map = 'garden', background, quick, previous } = round;
        if (!Object.hasOwn(maps, map) || (map === 'jungle' && !habitats.includes(background)) ||
            (quick !== undefined && typeof quick !== 'boolean') ||
            (previous !== undefined && (!Array.isArray(previous) || previous.length > 9)) ||
            !Array.isArray(letters) || letters.length !== 3 || new Set(letters).size !== 3 ||
            !letters.every(sound => AVAILABLE_SOUNDS.includes(sound)) ||
            seed !== (seed >>> 0) || (map === 'garden' && !ENDINGS.includes(ending)) ||
            !Array.isArray(opening) || opening.length !== 3 || !opening.every(s => typeof s === 'string') ||
            !Array.isArray(matches) || !matches.length) return null;
        // A curriculum update can invalidate an old picture or sound.
        const tray = pictureTray(round);
        return tray?.slots.size ? { round, total: tray.total } : null;
    } catch {
        return null;
    }
}

// Scope this to the current tab and installation. Private browsing can
// deny storage entirely. In that case a round still plays normally.
export function roundMemory(round, decode = decodeRound) {
    try {
        const key = 'bee-letters/round-v1:' + location.pathname;
        if (round === undefined) return decode(sessionStorage.getItem(key));
        if (round === null) sessionStorage.removeItem(key);
        else sessionStorage.setItem(key, JSON.stringify(round));
    } catch {
        return null;
    }
}
