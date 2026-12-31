# Growing a garden

The garden belongs to one round. A new round starts bare with a new seed. The planting area uses local coordinates on the 1344 × 768 right-hand side of the existing game canvas.

## Implementation and verification plan

1. Load the empty garden and painted cutouts through the existing preloader. Check that the base fills the right panel at phone and desktop sizes.
2. Generate a planting plan from the seed and number of distinct pictures. Check that every answer earns visible growth, even for short and long rounds, and that the central lawn stays open.
3. Grow the first flowers with the same petals as the letter that just changed. Try a wrong answer followed by a correct one and check that only the correct one plants a patch.
4. Layer shrubs, flower drifts, fence climbers, trees and a garden landmark by distance. Compare two seeds and check that foreground leaves can overlap the back row without covering pictures.
5. Bring bees and butterflies to established flowers. Check both normal and reduced-motion settings.
6. Reward the last answer with a pond on the newly vacant lawn. Return to the menu during growth, start again and check for a clean, bare garden.
7. Run the planting tests and a production build. Play a whole round with drag and drop and check that the completed garden stays visible.
