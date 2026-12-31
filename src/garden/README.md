# Growing a garden

The garden belongs to one round. A new round starts bare with a new seed. The planting area uses local coordinates on the 1344 × 768 right-hand side of the existing game canvas.

## Implementation and verification plan

1. Load the empty garden and painted cutouts through the existing preloader. Check that the base fills the right panel at phone and desktop sizes.
2. Generate a planting plan from the seed and number of distinct pictures. Check that every answer earns visible growth, even for short and long rounds, and that the central lawn stays open.
3. Grow the first flowers with the same petals as the letter that just changed. Try a wrong answer followed by a correct one and check that only the correct one plants a patch.
4. Reserve space along the fence for mature trees, vines and arches. Check that the shed and both stretches of path remain visible.
5. Build the flower groups from timed stems, leaves and petals. Compare several seeds in mid-growth and at maturity, looking for clipped tips, repeated shapes and hidden flowers.
6. Watch the first flower grow a side shoot on the third correct match. Look for insects feeding on both the original flowers and the new ones. Check both normal and reduced-motion settings.
7. Reward the last answer with a pond on the newly vacant lawn. Check each bank design, including the frog's route from its rock to the lily pad. Leave during growth and check that the next round starts bare.
8. Separate stems and hanging flower clusters at their attachment points. Watch a gust pass across the beds and check that roots stay planted and clusters swing from their branches.
9. Move the pointer from one side to the other and brush the flowers. Check that the foreground shifts more than the pond, the letters stay fixed and the view settles after touch release.
10. Wait after the first answer. Watch the stem extend, the leaves unfurl and the individual petals open. Make a few quick matches and check that growth overlaps without holding up the next picture.
11. Watch for the first bird landing on the feeder and its replacement after a pause. Check that the seed flights leave gaps and the dragonfly arrives only when there is water.
12. Start a round with reduced motion enabled. Check that the finished garden stays still when the pointer moves.
13. Run `node --test` and `npm run build`. Play a whole round with drag and drop and check that the completed garden stays visible.

## How the garden varies

`planting.js` chooses one of eight plant mixes and independently plans the skyline and foreground. One to three crests set the height of the border. The leading flowers repeat in smaller sprays on either side, with a gap for the matched flower. Shade under the trees favours ferns, bluebells and fritillaries. The last reward places a meadow, orchard, arbour or flower bank beside the water. Only that reward uses the picture area.

The first match starts a vine alongside the matched flower. Over the first fifth of a round, three or four morning glory, jasmine and nasturtium plants climb the posts on both sides of the shed. The planner scores posts by the space between mature crowns and limits each pair of runners to its share of the fence. In `creepers.js` the leader twists up the post, forks along the boards and sends down trailing shoots. Only the loose ends move in the breeze.

`cottageFlowers.js` grows hollyhock spires from the bottom up and folds chequered petals into fritillary bells. At completion, `lawn.js` fits a trail of stepping stones to the available space around the pond and scatters small colonies of wildflowers along the edges. `waterLilies.js` opens two clusters in the shallows clear of the ducks and the frog.

Each patch has a separate seed. `botany.js` traces stems as quadratic curves. Every point has an arrival time so shoots, leaves and blooms can unfold in sequence. `rayFlowers.js` projects individual painted petals at different angles. `wildflowers.js` builds spires, hearts and lace from small florets. `climber.js` trains vines over branches and arches, and `trees.js` grows wood, foliage, blossom and fruit. `meadow.js` adds grass and distant greenery.

`rosettes.js` opens individual rays on daisies, sunflowers and copies of the matched flower. The copy keeps the letter flower's petal order and colours. `pendants.js` grows columbines and fuchsias on hooked stems. The planner considers the height of nearby flowers when it fits fern fronds and a dandelion clock into the foreground.

`planRevisits` records later answer numbers on selected plants. The first return adds a flower that matches the first letter bloom. Every two or three matches after that, another plant can put out a shoot, open a bud or extend a runner. The dog roses and cornflowers in `repeatFlowers.js` can grow two more sprays each. Each new branch has its own growth clock and shares its parent's pivot. Even rapid answers leave time for the parent stem to reach the fork.

To reproduce a layout in tests, call `planGarden(numberOfPictures, gardenRandom(seed))`. The matched letter flowers, feeder visits and insect flights have their own variation.

## How the garden moves

`Garden.js` measures each stem or cluster once, then paints it into a cropped Phaser texture. Only growing plants need repainting. Once a plant matures, `breeze.js` rotates its layers around their roots or branches. Nearby plants share gusts, with a spring at each pivot to vary the response by species and length.

The pond and its banks share the same parallax distance. The nearest plants move up to 3.2 pixels from centre, while the shed, fence, pictures and letters stay fixed. The game reads the reduced motion preference at the start of each round and paints whole patches immediately when enabled.

Individual fern fronds, dandelion stems and flowers catch short ripples of wind. The longer stems respond more slowly. The undergrowth beneath them stays anchored to the soil.

The first correct answer opens the feeder. One bird visits at a time. Each of the 13 British garden birds gets a turn before the order is shuffled again. `birdArt.js` paints the feathers, bills and markings once per round. `birds.js` animates the parts and adjusts each feeding pose to reach the tray.

One seed drifts above the fence at a time. The ladybird walks across a bloom and the dragonfly patrols the pond. Bees, bumblebees, hoverflies, hummingbird hawk-moths and two types of butterfly forage in the borders. `insectArt.js` paints the bodies, wings and feeding parts. `insects.js` animates them separately so a moth can hover at a flower while a butterfly rests and slowly opens its wings.

Each plant records the centres of its flowers in local coordinates. As each patch or branch finishes growing, `wildlife.js` adds those flowers to the list of landing sites. `foraging.js` favours fresh blooms, keeps flights within a border and follows the moving stem and its parent clump while an insect feeds.

## Preview deployment

Run `npm run build:next` to build for `/bee_letters/next/`. Run `npm run deploy:next` to build and publish just the `next` directory on the GitHub Pages branch. The regular root deployment can replace that directory. If an older production service worker opens the original game at the preview address, try the link in a private window.
