# Growing a garden

The garden belongs to one round. A new round starts bare with a new seed. The planting area uses local coordinates on the 1344 × 768 right-hand side of the existing game canvas.

## Implementation and verification plan

1. Load the empty garden and painted cutouts through the existing preloader. Check that the base fills the right panel at phone and desktop sizes.
2. Generate a planting plan from the seed and number of distinct pictures. Check that every answer earns visible growth, even for short and long rounds, and that the central lawn stays open.
3. Grow the first flowers with the same petals as the letter that just changed. Try a wrong answer followed by a correct one and check that only the correct one plants a patch.
4. Follow the curved edges of the soil and keep the shed door and path clear. Compare several seeds to check the tree silhouettes, colour combinations, flowers in the pots, canopy and overlapping foreground foliage.
5. Bring bees and butterflies to established flowers. Check both normal and reduced-motion settings.
6. Reward the last answer with a pond on the newly vacant lawn. Check that the frog reaches the lily pad. Return to the menu during growth, start again and check for a clean, bare garden.
7. Run `node --test` and `npm run build`. Play a whole round with drag and drop and check that the completed garden stays visible.

## How the garden varies

`planting.js` chooses a mix of plants and a colour range. It lays out beds against the painting and distributes the larger plants and smaller details across the available answers. Every patch gets its own seed. Changing a single plant or the frame rate leaves its neighbours intact.

`botany.js` traces each stem as a quadratic curve. Every point knows when it will appear, so a side shoot can start at the right place and time. The climbers use the same curves. The orchard has separate rules for woody branches, canopies, blossom and fruit. `Garden.js` redraws only the patches still growing, then keeps each finished painting as a Phaser texture for the rest of the round.
