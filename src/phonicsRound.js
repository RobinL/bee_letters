import { CURRICULUM_LETTER_ORDER, LETTER_ITEMS } from './config.js';

// Additional graphemes in the existing picture words. The spelling must represent the
// sound taught by that flower, so, for example, "bear" is not an "ear" match.
const ADDITIONAL_WORDS = {
    ai: ['nail', 'quail', 'rainbow', 'sailboat'],
    ar: ['aardvark', 'car', 'garden', 'guitar', 'jar', 'milk_carton', 'shark', 'star'],
    ch: ['arch', 'armchair', 'beachball', 'orchard', 'ostrich', 'urchin'],
    ee: ['needle', 'queen', 'three'],
    ng: ['earring', 'orangutan'],
    oa: ['coat', 'sailboat'],
    oo: ['igloo', 'kangaroo', 'mushroom', 'zoo', 'zoom'],
    or: ['accordion', 'acorn', 'fork', 'horse', 'scorpion', 'thorn'],
    sh: ['fish', 'goldfish', 'jellyfish', 'mushroom', 'radishes'],
    th: ['earth', 'sloth']
};

const groupsByWord = new Map();
for (const source of [LETTER_ITEMS, ADDITIONAL_WORDS]) {
    for (const [sound, words] of Object.entries(source)) {
        for (const word of words) {
            if (!groupsByWord.has(word)) groupsByWord.set(word, new Set());
            groupsByWord.get(word).add(sound);
        }
    }
}

const singleLetters = new Set(CURRICULUM_LETTER_ORDER);
const silentInitials = new Set(['knight']);

export function getPictureTargets(word) {
    const targets = new Set(groupsByWord.get(word));
    const initial = word[0];
    const hasStartingGroup = [...targets].some(sound => sound.length > 1 && word.startsWith(sound));
    if (singleLetters.has(initial) && !hasStartingGroup && !silentInitials.has(word)) {
        targets.add(initial);
    }
    return targets;
}

export function getRoundPictures(selectedSounds) {
    const pictures = new Map();
    // Where a word has two pictures, use the sound-pattern artwork for mixed practice.
    const assetOrder = [...selectedSounds].sort((a, b) => b.length - a.length);
    for (const letter of assetOrder) {
        for (const name of LETTER_ITEMS[letter] ?? []) {
            if (pictures.has(name)) continue;
            const targets = getPictureTargets(name);
            pictures.set(name, {
                key: `${letter}_${name}`,
                letter,
                name,
                targets: selectedSounds.filter(sound => targets.has(sound))
            });
        }
    }
    return [...pictures.values()];
}

// Start with a match for every flower. After each answer restore any
// missing sound, then prefer a second example to a third. The pool is
// already shuffled, so equally useful pictures keep their random order.
export function takePicture(pool, visible) {
    const count = new Map();
    for (const { targets } of visible) {
        for (const sound of targets) count.set(sound, (count.get(sound) ?? 0) + 1);
    }
    let fewest = Infinity, index = -1;
    for (let i = pool.length - 1; i >= 0; i--) {
        for (const sound of pool[i].targets) {
            const n = count.get(sound) ?? 0;
            if (n < fewest) {
                index = i;
                fewest = n;
            }
        }
        if (fewest === 0) break;
    }
    return pool.splice(index, 1)[0];
}

// Take a balanced little sample from an already shuffled pack. takePicture
// looks from the end, so use a word from last time only to balance a sound
// that would otherwise get too few turns (e.g. x has only two words).
export function quickPictures(shuffled, previous = []) {
    const seen = new Set(previous);
    const pool = [...shuffled].sort((a, b) => Number(seen.has(b.name)) - Number(seen.has(a.name)));
    const round = [];
    while (round.length < 9 && pool.length) round.push(takePicture(pool, round));
    return round;
}
