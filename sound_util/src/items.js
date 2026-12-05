import audioPaths from 'virtual:game-audio';
import { PHONICS_PATTERN_ORDER } from '../../src/config.js';

const gameAudio = new Set(audioPaths);
const pictures = import.meta.glob('../../src/assets/images/items/*/*.png', {
    import: 'default'
});

export const groups = [
    { id: 'phonics', label: 'Phonics' },
    { id: 'words', label: 'Picture words' },
    { id: 'letters', label: 'Alphabet' },
    { id: 'legacy', label: 'Legacy alphabet' },
    { id: 'other', label: 'Music & other' }
];

const pictureRoot = '../../src/assets/images/items/';
const groupOrder = new Map(groups.map(({ id }, index) => [id, index]));
const pronunciationExamples = { th: 'thin', oo: 'moon', ow: 'owl', ear: 'earring' };

function sound(path, details) {
    return {
        path,
        fileName: path.split('/').at(-1),
        original: gameAudio.has(path),
        ...details
    };
}

function pictureWord(pattern, name, group, path = `voice/${pattern}/${name}.webm`) {
    const picturePath = `src/assets/images/items/${pattern}/${name}.png`;
    return sound(path, {
        label: name.replaceAll('_', ' '),
        group,
        letter: pattern,
        picturePath,
        loadImage: pictures[`../../${picturePath}`]
    });
}

const phonics = PHONICS_PATTERN_ORDER.flatMap(pattern => {
    const prefix = `${pictureRoot}${pattern}/`;
    const words = Object.keys(pictures)
        .filter(path => path.startsWith(prefix))
        .sort()
        .map(path => pictureWord(pattern, path.slice(prefix.length, -4), 'phonics'));
    return [
        sound(`voice/alphabet/${pattern}.webm`, {
            label: pattern,
            group: 'phonics',
            letter: pattern,
            example: pronunciationExamples[pattern] ?? words[0]?.label
        }),
        ...words
    ];
});

const phonicsPaths = new Set(phonics.map(item => item.path));

const existing = audioPaths.filter(path => !phonicsPaths.has(path)).map(path => {
    const parts = path.split('/');
    const name = parts.at(-1).replace(/\.[^.]+$/, '');
    if (parts[0] !== 'voice') {
        return sound(path, { label: name === 'music' ? 'Background music' : name, group: 'other' });
    }
    if (parts[1] === 'alphabet' || parts.length === 2) {
        return sound(path, {
            label: name.toUpperCase(),
            group: parts[1] === 'alphabet' ? 'letters' : 'legacy',
            letter: name
        });
    }
    return pictureWord(parts[1], name, 'words', path);
}).sort((a, b) => groupOrder.get(a.group) - groupOrder.get(b.group) || a.path.localeCompare(b.path));

export const items = [...phonics, ...existing];
export const reviewItems = phonics.filter(item => item.loadImage);
