const itemImages = import.meta.glob('./images/items/*/*.png', {
    eager: true,
    import: 'default'
});

export function getItemImageUrl(letter, itemName) {
    if (!letter || !itemName) return '';
    return itemImages[`./images/items/${letter.toLowerCase()}/${itemName}.png`] || '';
}
