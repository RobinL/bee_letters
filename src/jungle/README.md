# Amazon jungle

## Implementation and verification plan

1. Offer the Amazon and the garden on the sound picker. Check that both can start a round and that returning to the picker remembers the map.
2. Place the river opposite the three flowers. Check all five draggable pictures against the open water, including on a phone in landscape.
3. Plan the mature banks, perches and lily pads from a round seed. Test short and long rounds, plant spacing, the waterfall opening and the space reserved for pictures.
4. Fly the matched petal to the first plant and unfold the greenery. Check that wrong answers leave the river alone and that quick successive answers earn separate rewards.
5. Grow lianas and branches, then bring the animals to their perches. Check their feet, shadows, movement and sight lines across several seeds.
6. Add the pollinators and river life. Check that swimmers wait for the last picture, and that reduced motion still shows all the rewards.
7. Leave during growth, play a fresh round, and check the original garden. Run `node --test` and `npm run build`.

## How the jungle varies

Run `planJungle(numberOfPictures, seed)` to reproduce the layout. The result holds the opening scene, the skylight between the trees and one reward per picture. Each patch has its own seed. The river, animal visits, pollinators and drifting petals draw from separate random streams. Playing faster changes which plants grow together without changing the mature layout.

The 1344 × 768 river painting and 49 WebP cutouts in `src/assets/images/jungle` were made with the built-in image generator. The painting stays fixed so the falls, the shoreline and the five log positions always line up. The changing frame around it is drawn in the game.

- **Overhead** — The gap between the tree crowns sets the angle and spread of the light in `light.js`. Narrow gaps support a flowering garland. `canopy.js` grows branches from the painted trunks. Bark, lichen, the animal's feet and a procession of leafcutter ants follow the same curve. `lianas.js` trails fruit, tendrils, queen’s wreath, orchids and flame vines from two intertwined stems.
- **On the bank** — The planner reserves space for the first passionflower and animal families, then fills the remaining gaps. The first flower opens the actual petals of the matched letter. `flora.js` and `flowers.js` build fronds one leaflet at a time, spread the stamens of powder puffs and open the overlapping bracts of torch ginger. Two frog landings share a clear stretch of water away from the first flower.
- **In the air** — Four hummingbirds, four butterflies and two damselflies take turns. A moving nectar point links a flower’s individual stem to the tip of a hummingbird’s bill. Flight paths stay around the outside of the picture area.
- **In the river** — The last answer reveals a giant Victoria lily, shoals and a family of dolphins, turtles or manatees, or a solitary caiman. `swimmers.js` follows the same path back in time to draw each wake and places splashes where a dolphin crosses the surface. The lily opens in rings of petals around its stamens.

The shared `Landscape` renderer measures each layer and caches its painting as a Phaser texture. The breeze rotates mature fronds, stems and hanging sprays about their own pivots. Reduced motion draws the complete plants and a still view of the river at each stage.

## Floating pictures and wildlife

Each of the five logs follows a shared current with a smaller individual drift. Its passenger rests on the painted top, measured against the last visible row of the picture. Grabbing either the log or the picture lifts the picture and sends nearby fish darting away. A missed drop aims at the moving log all the way back. A new picture takes the same spot after a match. Once the supply runs out, each empty log sinks to clear the river for the finale.

Each animal has a timed movement cycle with pauses. Painted head and body layers rotate around a species-specific neck joint. Family members share a clock, so a youngster can jump towards a parent as it leans down. Branch hops use the same curve that draws the branch, and frog jumps end with ripples around the landing pad. Reduced motion holds all the logs and animals still.

After the last match, petals from the final letter tumble from the canopy. Tap the canopy for another shower or tap the water to draw the tetras to a ripple. Tap a resting animal to see it respond. These interactions wait until the pictures are gone and are disabled with reduced motion.

To verify, start a jungle round and drag from the log itself. Release over water, an incorrect flower, then the right one. Check the glow and the returning picture stay together. Complete the round, watch the last logs disappear and try the three taps described above. Return to the menu while plants are still growing, then check the original garden. Repeat with reduced motion.

Run `node --test --test-isolation=none` for individual test names and `npm run build` for the production bundle.

## Adding a map

Register its preview art and landscape class in `src/maps.js` and include its artwork folder in the Vite configuration. The menu loads the preview textures first. The preloader reuses them when it loads the rest of the selected map. The game calls `grow(flower)` once per correct answer, `update(delta)` each frame and `destroy()` on shutdown.
