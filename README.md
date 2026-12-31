# Bee Letters

Choose three sounds and a map. Tap each sound to hear it. A small flower marks a selection and tapping it again removes it.

In the garden or the Amazon jungle, drag a picture onto its flower, or tap the picture and then the flower. A picture can belong to more than one sound. Tap a flower with no picture selected to hear its sound. After two misses on the same picture, follow the bee.

- Tap the music note to mute or restore the music. The spoken sounds stay audible.
- Hold the arrow to leave a round early. After the last match, **Back** returns to the picker and **Again** grows a new landscape with the same sounds.
- On a phone, turn the screen sideways for larger pictures. The game follows the device’s reduced motion setting when a round starts.

## Explore a finished jungle

Each match adds its flower to the vine at the edge of the paper. Tap or slide along the finished vine to revisit the pictures in the order you matched them.

Tap a big flower and follow the fireflies over the river. Trace their letters or tap the individual lights. Lift your finger between strokes or to dot an i. The finished sound plays again.

Try the sun or moon, the waterfall, the birds’ nest and the other animals. Draw on open water to attract the fish. With reduced motion on, tap a flower to see the finished lettering immediately.

## Develop

Use a recent Node.js release (tested with Node 24). Install the pinned dependencies with `npm ci`.

| Command | Result |
| --- | --- |
| `npm run dev` | Start Vite at `/bee_letters/` with the picture catalogue at `/bee_letters/catalogue/` |
| `npm test` | Run the Node test suite |
| `npm run build` | Build the website and service worker in `dist/` |
| `npm run preview` | Serve the built site locally |
| `npm run build:offline` | Write `dist/bee-letters.html` with both maps, the font, pictures and audio embedded |

Open the offline file in a browser that permits local HTML games. It makes no network requests. Copy it out of `dist/` before the next website build, which replaces that directory.

Vite rebuilds `src/generated/letterManifest.json` from the pictures in `src/assets/images/items/` and recordings in `public/assets/voice/`. When changing speech, refresh that manifest and run `python3 scripts/build_voice_banks.py` with FFmpeg installed. Commit the updated MP3s and `src/generated/voiceBanks.json` together. Browsers with WebM use individual clips. Other supported devices play the same speech from timed sections of one MP3 per sound group.

See [the jungle implementation notes](src/jungle/README.md) for the procedural layout, wildlife and browser checks.
