// Phaser keeps its texture and audio caches across scenes. Release only
// keys owned by the previous selection. Reuse words shared by both rounds.
export function loadRoundAssets(loader, previous, current) {
    function sync(cache, before, next, add) {
        for (const key of before.keys()) {
            if (!next.has(key) && cache.exists(key)) cache.remove(key);
        }
        for (const [key, url] of next) {
            if (!cache.exists(key)) add(key, url);
        }
    }

    sync(loader.textureManager, previous.images, current.images, (key, url) => loader.image(key, url));
    sync(loader.cacheManager.audio, previous.voices, current.voices, (key, url) => loader.audio(key, url));
}
