# Amazon river, Forest creek and Deep canopy

## Implementation and verification plan

1. Offer the Amazon and the garden on the sound picker. Check that both can start a round and that returning to the picker remembers the map.
2. Place the river opposite the three flowers. Check all five draggable pictures against the open water, including on a phone in landscape.
3. Plan the mature banks, perches and lily pads from a round seed. Test short and long rounds, plant spacing, the waterfall opening and the space reserved for pictures.
4. Fly the matched petal to the first plant and unfold the greenery. Check that wrong answers leave the river alone and that quick successive answers earn separate rewards.
5. Grow lianas and branches, then bring the animals to their perches. Check their feet, shadows, movement and sight lines across several seeds.
6. Add the pollinators and river life. Check that swimmers wait for the last picture, and that reduced motion still shows all the rewards.
7. Grow a matching vine along the paper. Finish a short and a long round, then check that the first and last flowers replay the right pictures.
8. Pass a rain shower over the river and let the sun set. Check the first crossing, night lighting and the switch back to day.
9. Write the selected sounds in fireflies. Trace a loop and a dotted i with separate touches and check that the word and sound recordings never overlap.
10. Leave during growth, play a fresh round, and check the original garden. Run `npm test`, `npm run build` and `npm run build:offline`.
11. Open each play link from the [main README](../../README.md) in a fresh tab. Check that the game loads only the chosen background, the three sound packs and the matching voices. Play again and check for nine different starter words.
12. Lift a lily pad’s picture from the rim and a basket’s picture from the weave. Release over a wrong answer. Check that each picture meets its moving support on the return journey.
13. Compare the egg, tadpole and frog stages with the caterpillar, chrysalis and butterfly stages. Check that a tap on the completed creek calls the fish, and a tap in the glade calls the butterflies.
14. Try **Back**, change only the place and start again. Check all three sounds are unchanged, then use **Clear** and try a full round with new sounds. Repeat with reduced motion.

## How the jungle varies

Run `planJungle(numberOfPictures, seed, background)` with `river`, `creek` or `canopy` to reproduce the layout. For the last two, pass the result and seed to `wetlandPlan` or `forestPlan` respectively. The result holds the opening scene, the skylight between the trees and one reward per picture. Each patch has its own seed. The river, animal visits, pollinators and drifting petals draw from separate random streams. Playing faster changes which plants grow together without changing the mature layout.

The three 1344 × 768 paintings and 49 WebP cutouts in `src/assets/images/jungle` were made with the built-in image generator. Each background stays fixed. The game draws and animates the changing vegetation, lighting and wildlife around it.

The season in `seasons.js` connects the width of the canopy opening, the dominant plants, the light and the timing of the rain. Jungle uses the round seed unchanged. On resume, `restoreMatch` rebuilds the completed plants, growth stages and vine in answer order without replaying the petal flights or rain. Macaws, egrets or parakeets cross in a seeded formation. A clearing sky can bring them back after the shower.

### Forest creek

`backwater.js` reflects broken strips of the painted roots in the water. Pockets of frogbit spread on runners along the sides. `wetland.js` plants the banks in drifts of reeds and flowers. The dragonfly follows a live point on a bending stem. The five Victoria leaves in `rafts.js` lean in the current and lift when a picture leaves. `tadpoles.js` scores nursery sites against their full reach and the resting places of the adult frogs.

### Deep canopy

`swings.js` suspends each picture in a woven basket, with the ends of the vines following the moving rim. Two ridges of tree ferns frame the clearing. `forest.js` replaces the water plants with epiphytes and mushrooms. The gills glow when spores rise and at dusk. `butterflies.js` plans flight paths around the earlier arrivals, then finds separate flowers for the adults to sleep on. Reduced motion selects a still frame with space between their wings.

### Shared planting and river life

- **Overhead** — The gap between the tree crowns sets the angle and spread of the light in `light.js`. Narrow gaps support a flowering garland. `canopy.js` grows branches from the painted trunks. Bark, lichen, the animal's feet and a procession of leafcutter ants follow the same curve. `lianas.js` trails fruit, tendrils, queen’s wreath, orchids and flame vines from two intertwined stems.
- **On the bank** — The planner reserves space for the first passionflower and animal families, then fills the remaining gaps. The first flower opens the actual petals of the matched letter. `flora.js` and `flowers.js` build fronds one leaflet at a time, spread the stamens of powder puffs and open the overlapping bracts of torch ginger. Two frog landings share a clear stretch of water away from the first flower.
- **In the air** — Four hummingbirds, four butterflies and two damselflies take turns. A moving nectar point links a flower’s individual stem to the tip of a hummingbird’s bill. Flight paths stay around the outside of the picture area.
- **In the river** — The last answer reveals a giant Victoria lily, shoals and a family of dolphins, turtles or manatees, or a solitary caiman. `swimmers.js` follows the same path back in time to draw each wake and places splashes where a dolphin crosses the surface. The lily opens in rings of petals around its stamens.

## How the river changes

`reflections.js` samples narrow rows of the original pictures. The ripples displace and stretch those rows at different depths. The logs settle under the weight of a picture and rise on release. Each landing sends a wave across the nearby lily pads.

The tanager family lives in a woven nest on a reserved branch. The number of matches determines when each egg hatches. The parent follows a timed flight, feeds the chicks and settles for the night. The viewing angle and the space the birds need are part of the layout tests.

`shower.js` plans the rain backwards from its landing points. It avoids the picture area, leaves beads on the foliage and catches the light in a rainbow. The sky in `sky.js` follows progress through the round. It holds the sunset for the first crossing and then paints a cooler wash over the water and a starry one over the paper.

`garland.js` copies each incoming bloom before the petal animation consumes its drawing instructions. `memories.js` uses the recorded picture key and the flower the child chose, including for words with several valid targets. The vine takes input only after the last answer.

`letters.js` samples the centre line of each letter at regular distances, with separate paths for lifted strokes. The same points guide the lead firefly, the static version and the touch test in `tracing.js`. Only consecutive points within a press can join a stroke. There is no required starting point or penalty for lifting a finger.

## Rendering and movement

The `Landscape` renderer measures each layer during the petal flight and caches its painting as a Phaser texture. The breeze rotates mature fronds, stems and hanging sprays about their own pivots. Reduced motion draws the complete plants and a still view of the river at each stage.

In portrait, the pictures sit on the paper below the scene and the vine runs left to right. Rotate the phone to bring back the same passengers on their logs, lily pads or baskets. At the end of the round, try tapping and sliding along the vine in both orientations. In the close view, drag to pan, or tap an animal or the sky. Return to the full view to trace a letter.

## Floating pictures and wildlife

Each of the five logs follows a shared current with a smaller individual drift. Its passenger rests on the painted top, measured against the last visible row of the picture. Grabbing either the log or the picture lifts the picture and sends nearby fish darting away. A missed drop aims at the moving log all the way back. A new picture takes the same spot after a match. Once the supply runs out, each empty log sinks to clear the river for the finale.

Each animal has a timed movement cycle with pauses. Painted head and body layers rotate around a species-specific neck joint. Family members share a clock, so a youngster can jump towards a parent as it leans down. Branch hops use the same curve that draws the branch, and frog jumps end with ripples around the landing pad. Reduced motion holds all the logs and animals still.

During play, tap a resting animal or an empty patch of water. The picture and flower hit areas take priority. After the last match, petals from the final letter tumble from the canopy. Tap the canopy for another shower or tap the water to draw the tetras to a ripple. With reduced motion the animals stay still, the rainbow is static and you can still switch the lighting, replay pictures and trace the lights.

To verify, start a jungle round and drag from the log itself. Release over water, an incorrect flower, then the right one. Check the glow and the returning picture stay together. Complete the round, watch the last logs disappear and try the three taps described above. Start another round, then hold the exit control while the plants are still growing and check the original garden. Repeat with reduced motion.

Try a second round with `s`, `igh` and `th`. Tap a picture, miss twice and follow the bee. Tap the same picture twice to cancel a selection. At the end, replay the vine and tap each letter flower. Run a finger over the lit paths in `igh`, lifting between letters, and tap the dot separately. Check the pronunciation plays once when the lights turn green. Tap the moon for daylight and use **Again** to check that the selected sounds and music level persist while the jungle changes.

Run `node --test --test-isolation=none` for individual test names and `npm run build` for the production bundle.

## Adding a map

Add the illustrated choice in `index.html`, its lazy loader in `src/maps.js` and its paintings in `scripts/artPacks.mjs`. The picker requests the scene artwork when the player chooses a sound. The game calls `grow(flower, picture)` once per correct answer, `update(delta)` each frame and `destroy()` on shutdown.
