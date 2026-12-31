# Growing a garden

The garden belongs to one round. A new round starts bare with a new seed. The planting area uses local coordinates on the 1344 × 768 right-hand side of the existing game canvas.

## Implementation and verification plan

1. Load the empty garden and painted cutouts through the existing preloader. Check that the base fills the right panel at phone and desktop sizes.
2. Generate a planting plan from the seed and number of distinct pictures. Check that every answer earns visible growth, even for short and long rounds, and that the central lawn stays open.
3. Grow the first flowers with the same petals as the letter that just changed. Try a wrong answer followed by a correct one and check that only the correct one plants a patch.
4. Reserve space along the fence for mature trees, vines and arches. Check that the shed and both stretches of path remain visible.
5. Build the flower groups from timed stems, leaves and petals. Compare several seeds in mid-growth and at maturity, looking for clipped tips, repeated shapes and hidden flowers.
6. Bring bees and butterflies to established flowers. Check both normal and reduced-motion settings.
7. Reward the last answer with a pond on the newly vacant lawn. Check each bank design, including the frog's route from its rock to the lily pad. Leave during growth and check that the next round starts bare.
8. Run `node --test` and `npm run build`. Play a whole round with drag and drop and check that the completed garden stays visible.

## How the garden varies

`planting.js` chooses one of eight plant mixes and independently plans the skyline and foreground. Heights follow the painted soil and a randomly positioned crest. Tall plants get their own spaces. Low drifts fill gaps, and the planner spreads successive rewards across the garden. The last reward places a meadow, orchard, arbour or flower bank beside the water. Only that reward uses the picture area.

Each patch has a separate seed. `botany.js` traces stems as quadratic curves. Every point has an arrival time so shoots, leaves and blooms can unfold in sequence. `rayFlowers.js` projects individual painted petals at different angles. `wildflowers.js` builds spires, hearts and lace from small florets. `climber.js` trains vines over branches and arches, and `trees.js` grows wood, foliage, blossom and fruit. `meadow.js` adds grass and distant greenery.

`Garden.js` redraws only the patches still growing, then keeps each finished painting as a Phaser texture for the rest of the round. To reproduce a layout in tests, call `planGarden(numberOfPictures, gardenRandom(seed))`. The matched letter flowers and the flight paths of the insects have their own variation.
