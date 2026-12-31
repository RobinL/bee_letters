// The layout, each colony and the animals have independent streams. In
// particular, the time taken to answer can't change what will grow next.
export function randomStream(seed) {
    let state = seed;
    return () => {
        state = (state + 0x6d2b79f5) | 0;
        let n = Math.imul(state ^ (state >>> 15), 1 | state);
        n ^= n + Math.imul(n ^ (n >>> 7), 61 | n);
        return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
    };
}
