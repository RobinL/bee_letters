# Bee Letters sound studio

The studio runs locally with Node.js 20.12 or newer and FFmpeg on your PATH. From the repository root:

```sh
npm --prefix sound_util ci
npm run sound:studio
```

Open [the studio](http://localhost:3001/) and allow microphone access when you first record. The library is built from the game's WebM and MP3 files. The two alphabet collections follow their respective paths in the game assets.

- **Space** starts or stops recording. **1** plays the original, **2** plays the latest take, and **C** plays them in order. **N** opens the next sound without a saved take.
- Playback previews skip silence and very quiet sound at the start and end of both takes. The waveforms and durations show what will play.
- **Import audio** runs an existing file through the same normalisation as a microphone take. The studio outputs mono Opus WebM for voices and MP3 for music.
- **Export takes** saves a ZIP that mirrors the game's `assets/` paths. Takes are saved to the current browser profile. Export periodically if you want a backup.
- To install reviewed takes in the game, extract the ZIP and merge its `assets/` folder into the repository's `public/` folder.

FFmpeg runs through the local Vite server. The game builds and deploys as a static site as usual.
