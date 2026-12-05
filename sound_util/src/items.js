import audioPaths from 'virtual:game-audio';

const pictures = import.meta.glob('../../src/assets/images/items/*/*.png', {
    import: 'default'
});

export const groups = [
    { id: 'words', label: 'Picture words' },
    { id: 'letters', label: 'Alphabet' },
    { id: 'legacy', label: 'Legacy alphabet' },
    { id: 'other', label: 'Music & other' }
];
const groupOrder = new Map(groups.map(({ id }, index) => [id, index]));

export const items = audioPaths.map(path => {
    const parts = path.split('/');
    const fileName = parts.at(-1);
    const name = fileName.slice(0, fileName.lastIndexOf('.'));
    if (parts[0] !== 'voice') {
        return { path, fileName, label: name === 'music' ? 'Background music' : name, group: 'other' };
    }
    if (parts[1] === 'alphabet' || parts.length === 2) {
        const group = parts[1] === 'alphabet' ? 'letters' : 'legacy';
        return { path, fileName, label: name.toUpperCase(), group, letter: name };
    }
    return {
        path, fileName,
        label: name.replaceAll('_', ' '),
        group: 'words',
        letter: parts[1],
        loadImage: pictures[`../../src/assets/images/items/${parts[1]}/${name}.png`]
    };
}).sort((a, b) => groupOrder.get(a.group) - groupOrder.get(b.group) || a.path.localeCompare(b.path));
