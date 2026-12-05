export const reviewActions = {
    replace: 'Pick a different word for this sound.',
    redo: 'Make a better picture for the same word. Generate it against a solid chroma-key background, then key it out to a clean transparent PNG.',
    keep: 'Keep the current picture.'
};

function reviewKey(item) {
    return `bee-letters:picture-review:${item.picturePath}`;
}

export function readReview(item) {
    const data = localStorage.getItem(reviewKey(item));
    if (!data) return undefined;
    try {
        const review = JSON.parse(data);
        if (Object.hasOwn(reviewActions, review?.action)) return review;
    } catch {
        // A corrupt entry should not hide the other saved reviews.
    }
}

export function saveReview(item, review) {
    if (review) localStorage.setItem(reviewKey(item), JSON.stringify(review));
    else localStorage.removeItem(reviewKey(item));
}

export function reviewExport(items, reviews) {
    return new Blob([JSON.stringify({
        formatVersion: 1,
        instructions: reviewActions,
        pictures: items.flatMap(item => {
            const review = reviews.get(item.picturePath);
            return review ? [{
                picture: item.picturePath,
                sound: item.letter,
                word: item.label,
                action: review.action,
                notes: review.notes
            }] : [];
        })
    }, null, 2) + '\n'], { type: 'application/json' });
}
