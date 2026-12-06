import { CURRICULUM_LETTER_ORDER, LETTER_ITEMS } from './config.js';

// Additional graphemes in the existing picture words. The spelling must represent the
// sound taught by that flower, so, for example, "bear" is not an "ear" match.
const ADDITIONAL_WORDS = {
    ai: ['nail', 'quail', 'rainbow', 'sailboat'],
    ar: ['aardvark', 'car', 'garden', 'guitar', 'jar', 'milk_carton', 'shark', 'star'],
    ch: ['arch', 'armchair', 'beachball', 'orchard', 'ostrich', 'urchin'],
    ee: ['needle', 'queen', 'sheep', 'three'],
    ng: ['earring', 'orangutan'],
    oa: ['coat', 'sailboat'],
    oo: ['igloo', 'kangaroo', 'mushroom', 'zoo', 'zoom'],
    or: ['accordion', 'acorn', 'fork', 'horse', 'scorpion', 'thorn'],
    sh: ['fish', 'goldfish', 'jellyfish', 'mushroom', 'radishes', 'sheep'],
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
