# Bee Letters

Choose **Garden** (the default), **Coral reef**, **Veg patch** or **Jungle**, then pick three sounds. Each sound plays as you select it. Tap a selected sound again to remove it or press × to clear the selection. You can switch places without losing the sounds you picked.

Drag a picture onto a matching flower or shell. You can also tap a picture and then its matching sound. Some pictures match more than one sound. Tap an empty target to hear its sound. After two misses, follow the bee.

| Place | Where to find the pictures | What to watch for |
| --- | --- | --- |
| Garden | On the lawn | Creepers and flowers followed by a pond, a blossom tree, an orchard or a windmill |
| Coral reef | Inside bubbles | Watch clownfish duck into an anemone, meet a visiting cuttlefish or light up the reef at night |
| Veg patch | Between the beds | Pick fruit and vegetables, gather the rest in the basket and browse the illustrated packets |
| Jungle · Amazon river | Drifting logs | Eggs hatch in a woven nest above the water |
| Jungle · Forest creek | Flowering lily pads | Tadpoles grow legs and hop between leaves |
| Jungle · Deep canopy | Hanging baskets | A caterpillar pupates and butterflies emerge |

**All pictures** plays the complete set for your three sounds. **9 pictures** gives each sound a turn and favours new words on replay. Append `?play=garden`, `?play=reef`, `?play=patch`, `?play=jungle`, `?play=creek` or `?play=canopy` to the game URL to start a short round with s, a and t. For a shared link to the latest release, use `play.html?play=reef` or substitute another place. The game can update in the background without interrupting a direct round. **Garden tour** opens the four Garden endings and their variations.

- Use the speaker to mute the music. The spoken sounds stay audible.
- The arrow returns to the picker. If you reload a tab during play, choose **Continue** to resume your last match.
- After the last match, save a postcard or press **Play again** to grow a new landscape.
- On a phone, play upright with a picture tray or turn sideways to find pictures within the scene. The game follows the device’s reduced motion setting when a round starts.

## Bee Maths

Open [Bee Maths](https://robinl.github.io/bee_letters/maths/) or use `/bee_letters/maths/` in Vite. Pick a place, a difficulty from Reception to Year 6 and 9, 18 or 27 questions. Type an answer and press Enter, or use the touch keypad and **Check answer**. A correct answer grows the landscape. A miss lets you try the same question again. Reloading the tab offers **Continue** with your next question and progress intact.

Questions come from `maths-game-problem-generator`. This game selects questions with non-negative numeric answers, including decimals. Run `npm run build` followed by `node scripts/check_maths.mjs` to exercise the built game with Playwright.

## Explore between matches

Tap the magnifier to see what just grew. Pinch on the screen or trackpad, or scroll the wheel over a particular spot to zoom there. Drag to explore and use the minus and plus buttons to change the scale. **Done** restores the picture tray and score. The same controls work after the final match and in the Garden tour.

When the round is over, the magnifier finds the reef visitor or an unpicked crop. In the jungle, use it to find the nest, a butterfly or the little frogs on the creek. The zoom buttons keep that spot in view until you move away.

With the board focused, use **←** and **→** to choose a picture. Use **↑** and **↓** to hear sounds, then **Enter** to try the match. You can also choose the first, second or third sound directly with **1**, **2** or **3**. Use **Escape** to cancel. In a close-up, **+** and **−** change the scale, the arrows pan and **0** or **Escape** returns to the whole scene.

## Discover the reef

Play again to visit the lagoon, mangroves and blue passage. Watch a school part around a shark and gather again. Look for two tiny spirals on a mound, or a shrimp waving long white feelers. Tap a swimmer or a coral in a close-up or on the finished reef to open its illustrated card. Tap the portrait for a closer look. On the finished reef, tap open water to feed the fish.

After the last match, tap the **moon** or press **N** to visit at night. Draw a trail through the open water and see which fish follow. The flashlight fish have a glowing patch under each eye. Watch what happens when a shark approaches. Tap the sun to bring back daylight.

Try touching the giant clam or moving a finger close to the clownfish. The smallest one may be the first to peek back out. If a cuttlefish visits, tap it to see a wave of colour cross its skin.

The book button on wider screens opens the reef guide. **G** opens or closes it from the keyboard. While the guide is open, the left and right arrows browse discoveries and **Escape** closes the card.

## Harvest a vegetable patch

After the final match, watch a root vegetable lift out of the soil. Tap a ripe fruit, a pod or a vegetable to see its name. Tap the basket to gather everything, then tap again to see what grew. **Play again** rotates through four [planting plans](src/patch/README.md) with different crops, fruit trees and climbing plants.

## Explore a finished jungle

Each match adds its flower to the vine at the edge of the paper. Tap or slide along the finished vine to revisit the pictures in the order you matched them.

Tap a big flower and follow the fireflies. Trace their letters or tap the individual lights. Lift your finger between strokes or to dot an i. The finished sound plays again.

Try the sun or moon, the birds’ nest and the other animals. Tap below the sun for another shower. Draw on open water to attract the fish, or in the canopy clearing to call the butterflies. With reduced motion on, tap a flower to see the finished lettering immediately.

## Develop

Use a recent Node.js release (tested with Node 24). Install the pinned dependencies with `npm ci`.

| Command | Result |
| --- | --- |
| `npm run dev` | Start Vite at `/bee_letters/` with the picture catalogue at `/bee_letters/catalogue/` |
| `npm test` | Run the Node test suite |
| `npm run build` | Build the website and service worker in `dist/` |
| `npm run test:display` | Check native 2× resolution, wheel zoom, resizing and changes of display in Chromium |
| `npm run test:phone` | Check the built picker, four places, replay and tour with Playwright Chromium. Set `CHROMIUM_PATH` for a system browser |
| `npm run preview` | Serve the built site locally |
| `npm run build:offline` | Write `dist/bee-letters.html` with all four places, the font, pictures and audio embedded |

Open the offline file in a browser that permits local HTML games. It makes no network requests. Copy it out of `dist/` before the next website build, which replaces that directory.

Vite rebuilds `src/generated/letterManifest.json` from the pictures in `src/assets/images/items/` and recordings in `public/assets/voice/`. When changing speech, refresh that manifest and run `python3 scripts/build_voice_banks.py` with FFmpeg installed. Commit the updated MP3s and `src/generated/voiceBanks.json` together. Web Audio plays words from one MP3 per sound group with individual MP3 and WebM fallbacks.

Vite uses `scripts/artPacks.mjs` to group WebP images by map, jungle habitat and sound. The native picker uses four small previews. Phaser loads separately and prepares the selected paintings and words while you choose the sounds. Speech loads independently of the first frame. The catalogue reuses the same word packs as you scroll. Generated packs live under `src/generated/packs/` and are excluded from Git.

The game keeps one display surface. While you explore, `src/detail.js` repaints visible layers in batches, up to three drawing pixels per world unit. The extra textures share a budget of 4.2 million pixels on compact layouts or 7.5 million elsewhere. During a pinch the previous drawings stay on screen until the scale settles. Done releases those extra canvases. Large static Garden finales use a single finished painting at 1.5×. Original watercolours retain the limits of their source images.

See [the reef implementation notes](src/reef/README.md) and [the jungle implementation notes](src/jungle/README.md) for the procedural layout, wildlife and browser checks.
