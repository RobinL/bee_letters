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

`planJungle(numberOfPictures, seed)` returns the opening scene and an ordered list of rewards. Each round starts with a bird, a frog and a little vegetation. The planner chooses a flower mix, outlines the canopy, reserves family clearings and fits stands of plants in the gaps. It picks the frog's lily raft for the clearest view over the bank. Independent random streams control the river and the flying visitors, so the time between matches can't change a later reward.

The river painting and 49 separate WebP cutouts in `src/assets/images/jungle` were made with the built-in image generator. The game assembles the plants from individual leaves and blooms. The first passionflower borrows the petals of the matched letter. Branches and hanging vines grow along curves, with the animal and its shadow attached to the same perch. The shared `Landscape` renderer paints each layer into a small texture during growth. Once a layer matures the breeze moves that texture around its attachment point.

There are 21 kinds of bank and canopy residents, six flying visitors and nine river animals to discover across rounds. The last answer reveals shoals and a larger swimmer or family. The waterline separates the visible and submerged parts of each swimmer. Reduced motion paints the same rewards at full size and holds the animals still.

## Floating pictures and wildlife

Each of the five logs follows a shared current with a smaller individual drift. Its passenger rests on the painted top, measured against the last visible row of the picture. Grabbing either the log or the picture lifts the picture and sends nearby fish darting away. A missed drop aims at the moving log all the way back. A new picture takes the same spot after a match. Once the supply runs out, each empty log sinks to clear the river for the finale.

Each animal has a timed movement cycle with pauses. Painted head and body layers rotate around a species-specific neck joint. Family members share a clock, so a youngster can jump towards a parent as it leans down. Branch hops use the same curve that draws the branch, and frog jumps end with ripples around the landing pad. Reduced motion holds all the logs and animals still.

To verify, start a jungle round and drag from the log itself. Release over water, an incorrect flower, then the right one. Check the glow and the returning picture stay together. Complete the round, watch the last logs disappear and try the garden to check that pictures still use the original layout.

## Adding a map

Register its preview art and landscape class in `src/maps.js` and include its artwork folder in the Vite configuration. The menu loads the preview textures first. The preloader reuses them when it loads the rest of the selected map. The game calls `grow(flower)` once per correct answer, `update(delta)` each frame and `destroy()` on shutdown.
