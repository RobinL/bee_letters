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

The river painting and 45 separate WebP cutouts in `src/assets/images/jungle` were made with the built-in image generator. The game assembles the plants from individual leaves and blooms. The first passionflower borrows the petals of the matched letter. Branches and hanging vines grow along curves, with the animal and its shadow attached to the same perch. The shared `Landscape` renderer paints each layer into a small texture during growth. Once a layer matures the breeze moves that texture around its attachment point.

There are 21 kinds of bank and canopy residents, six flying visitors and nine river animals to discover across rounds. The last answer reveals shoals and a larger swimmer or family. The waterline separates the visible and submerged parts of each swimmer. Reduced motion paints the same rewards at full size and holds the animals still.

## Adding a map

Register its preview art and landscape class in `src/maps.js` and include its artwork folder in the Vite configuration. The menu loads the preview textures first. The preloader reuses them when it loads the rest of the selected map. The game calls `grow(flower)` once per correct answer, `update(delta)` each frame and `destroy()` on shutdown.
