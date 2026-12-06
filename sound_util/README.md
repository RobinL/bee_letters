# Bee Letters sound studio

The studio runs locally with Node.js 20.12 or newer and FFmpeg on your PATH. From the repository root:

```sh
npm --prefix sound_util ci
npm run sound:studio
```

Open [the studio](http://localhost:3001/) and allow microphone access when you first record. The **Phonics** collection follows the game’s teaching order and includes 15 standalone sounds and 80 picture words. **Still to record** skips phonics sounds already saved in the browser or imported into the game. The other collections contain the earlier game recordings.

- **Space** starts or stops recording. **1** plays the original when available, **2** plays the latest take, and **C** plays them in order. **N** opens the next unrecorded sound in the current collection.
- Playback previews skip silence and very quiet sound at the start and end of both takes. The waveforms and durations show what will play.
- **Import audio** runs an existing file through the same normalisation as a microphone take. The studio outputs mono Opus WebM for voices and MP3 for music.
- **Export takes** saves the current collection’s takes as a ZIP that mirrors the game’s `assets/` paths. Takes are saved to the current browser profile.
- To install reviewed takes in the game, extract the ZIP and merge its `assets/` folder into the repository's `public/` folder.

FFmpeg runs through the local Vite server. The game builds and deploys as a static site as usual.

## Review the phonics pictures

For each picture word, choose **Replace** to pick a different word, **Redo** to improve the picture for the same word, or **Keep** to approve the current art. **Redo** calls for a solid chroma-key generation background, followed by background removal to produce a clean transparent PNG. Enlarge the picture and change the preview background to inspect the edges. You can add optional notes and jump to the next unreviewed picture.

Choices and notes are saved in the current browser. **Export picture review** downloads a JSON file with the selected actions, word and picture paths, notes, and the chroma-key instruction for redos.
