# Growing a garden

The garden belongs to one round. A new round starts bare with a new seed. The planting area uses local coordinates on the 1344 × 768 right-hand side of the existing game canvas.

## Implementation and verification plan

1. Load the empty garden and painted cutouts through the existing preloader. Check that the base fills the right panel at phone and desktop sizes.
2. Generate a planting plan from the seed and number of distinct pictures. Check that every answer earns visible growth, even for short and long rounds, and that the central lawn stays open.
3. Grow the first flowers with the same petals as the letter that just changed. Try a wrong answer followed by a correct one and check that only the correct one plants a patch.
4. Reserve space along the fence for mature trees, vines and arches. Check that the shed and both stretches of path remain visible.
5. Build the flower groups from timed stems, leaves and petals. Compare several seeds in mid-growth and at maturity, looking for clipped tips, repeated shapes and hidden flowers.
6. Watch the first flower grow a side shoot on the third correct match. Look for insects feeding on both the original flowers and the new ones. Check both normal and reduced-motion settings.
7. Reserve the lawn for the last answer. Verify the four endings in turn, including each pond bank design and the frog's route to the lily pad. Leave during growth and check that the next round starts bare.
8. Separate stems and hanging flower clusters at their attachment points. Watch a gust pass across the beds and check that roots stay planted and clusters swing from their branches.
9. Move the pointer from one side to the other and brush the flowers. Check that the foreground shifts more than the pond, the letters stay fixed and the view settles after touch release.
10. Wait after the first answer. Watch the stem extend, the leaves unfurl and the individual petals open. Make a few quick matches and check that growth overlaps without holding up the next picture.
11. Watch for the first bird landing on the feeder and its replacement after a pause. Check that the seed flights leave gaps and the dragonfly arrives only when there is water.
12. Start a round with reduced motion enabled. Check that the finished garden stays still when the pointer moves.
13. Run `node --test` and `npm run build`. Play a whole round with drag and drop and check that the completed garden stays visible.
14. Turn a phone upright mid-round. The five pictures move to the paper tray and the letter flowers to the bottom row. Try tapping a picture and then its flower. Turn sideways during a drag and check that the picture returns to the board.
15. Reload after several matches and choose **Continue**. Check the picture order, flower chain, score and plants. A completed round or an explicit change of sounds clears the save. Browsers that block tab storage can play without it.
16. Try the magnifier after the last match. Pan across the fence and interact with the final feature. Start another round and confirm that the full board and normal touch targets return.
17. When the garden has finished growing, select the picture icon. Check that the postcard includes all three sounds, their pictures, and the chain of earned flowers. Save the picture, close the card, and check that the garden moves again.

## Finale and tour plan

1. Pick one ending per completed round and test the rotation. Confirm that all four produce the same borders for a given seed.
2. Grow the cherry, orchard and mill on the vacant lawn. Check the branch joints, fruit, sails, ground shadows and silhouettes during growth, then check the spacing of the mature plants across several seeds.
3. Give the new blooms to the pollinators and keep the dragonfly at the pond. Test the motion settings and check the textures after a restart.
4. Run the same planting sequence at speed in the garden tour. Switch endings with a fixed seed, replay from scratch and try a new garden.
5. Build the static site, play a complete round and check both preview paths on desktop and phone layouts.

## Phone implementation and verification plan

1. Measure a complete tour on a phone-sized screen. Record image dimensions, texture counts, startup and pauses at each switch with a fixed seed.
2. Reuse the planted beds across endings. Check that a switch during growth removes only the previous ending, including its visitors, timers and moving parts.
3. Match the drawing resolution to the display. Verify that the last frame still has the full painting, including in reduced motion. Check actively growing and resting gardens.
4. Lay out the pictures and letter flowers for portrait and landscape. Test tap, drag, cancellation and rotation in the middle of a round. The seed, points earned and items must survive.
5. Check startup with a cold cache and an interrupted connection. Compare decoded image sizes and look for audio or textures left behind by repeated rounds.
6. Play through all four endings and try their touch interactions. Build both routes, run the tests and repeat the original measurements.

Run `npm test` for the deterministic checks. To exercise touch input in a browser, install Chromium once with `npx playwright install chromium` or set `CHROMIUM_PATH` to an installed executable. Run `npm run build:next`, then `npm run test:phone`. The test starts a local preview, deals the last two pictures of a round, checks the postcard and replay, and turns the paused tour upright.

## Plan for the six landscapes

1. Draw a seeded view beyond the painted fence, then check the unplanted garden. The shed, feeder and fence posts must keep their exact positions.
2. Vary the borders with the setting. Check every place with multiple seeds and with short and long rounds. Confirm that opening a different ending leaves the earlier planting alone.
3. Check the silhouettes of the new flowers as they open. Return to a mature plant and make sure a second flower stays attached to its own moving stem.
4. Vary the pond habitats and mill architecture. Try their touch targets at normal scale and in the close view.
5. Let the tour revisit any setting. Check the seed in the address, change chapters, pause and rotate the screen.
6. Run the phone check, both builds and the seeded tests. Compare the release at phone resolution with the previous version.

## How the garden varies

`places.js` deals six settings in a shuffled order, independent of the ending. Rolling hills, Lighthouse bay, Alpine lake, Woodland glade, Lavender valley and Firefly meadow each have their own light, planting preferences, wildlife and ornaments. The seed identifies the setting, so a saved game needs no additional fields.

`planting.js` chooses a compatible plant mix and reserves a view through the mature crowns for a distant landmark. One to four crests set the height of the border. The leading flowers repeat in smaller sprays on either side, with a gap for the matched flower. Shade under the trees favours ferns, bluebells and fritillaries. Only the last reward uses the picture area.

The scenery modules paint the skyline, reflections in the distance, shed and fence on one canvas per round. The upper edge follows the posts and roof of the original picture. A separate clock moves the balloon, gulls or fireflies. In the meadow at dusk, a tap gathers nearby fireflies in a brief spiral.

The first match starts a vine alongside the matched flower. Over the first fifth of a round, three or four morning glory, jasmine and nasturtium plants climb the posts on both sides of the shed. The planner scores posts by the space between mature crowns and limits each pair of runners to its share of the fence. In `creepers.js` the leader twists up the post, forks along the boards and sends down trailing shoots. Only the loose ends move in the breeze.

`cottageFlowers.js` grows hollyhock spires from the bottom up and folds chequered petals into fritillary bells. At completion, `lawn.js` fits a trail of stepping stones to the available space around the pond and scatters small colonies of wildflowers along the edges. `waterLilies.js` opens two clusters in the shallows clear of the ducks and the frog.

Each patch has a separate seed. `botany.js` traces stems as quadratic curves. Every point has an arrival time so shoots, leaves and blooms can unfold in sequence. `rayFlowers.js` projects individual painted petals at different angles. `wildflowers.js` builds spires, hearts and lace from small florets. `climber.js` trains vines over branches and arches, and `trees.js` grows wood, foliage, blossom and fruit. `meadow.js` adds grass and distant greenery.

`rosettes.js` opens individual rays on daisies, sunflowers and copies of the matched flower. The copy keeps the letter flower's petal order and colours. `pendants.js` grows columbines and fuchsias on hooked stems. The planner considers the height of nearby flowers when it fits fern fronds and a dandelion clock into the foreground.

`planRevisits` records later answer numbers on selected plants. The first return adds a flower that matches the first letter bloom. Later matches can extend a vine, open new tiger lilies and passionflowers or bring a second crop to a tree. Each new branch has its own growth clock and shares its parent's pivot. Even rapid answers leave time for the parent stem to reach the fork.

To reproduce a layout in tests, call `planGarden(numberOfPictures, seed, ending)`. The matched letter flowers, feeder visits and insect flights have their own variation.

## The last match

The game deals a shuffled set of four endings. A new shuffle starts with a different ending from the last one played. Abandoning an unfinished round keeps its ending available. The set resets on page reload.

* **Cherry tree** (`blossom`) grows a spreading pink crown, an upright ivory crown or weeping branches. The wood thickens as the tips reach out. Tap the nest to hatch three chicks or brush the canopy to release petals.
* **Orchard** (`orchard`) grows three trees in one of four fruit combinations. Some grow along horizontal wires. Tap fruit to fill the basket. A new flower opens where the fruit was picked and slowly ripens.
* **Duck pond** (`pond`) combines the bank layouts with a spring, footbridge, duck house, willow or reed beds. A kingfisher or terrapin sometimes visits. Look for a fish under the water and watch the frog jump to a lily pad.
* **Windmill** (`windmill`) has four designs. Look for the gallery mill's tulips, the post mill, the stone tower and the island mill with lavender and cypresses. Tap the sails to stir the breeze.

The three dry-land paintings use a separate random stream and a single canvas each. Once they have grown, only the small moving parts need updates. Each painting also provides flower positions for visiting insects.

## How the garden moves

`Garden.js` measures each stem or cluster once, using the delay before growth to prepare layers across frames. Each part gets a cropped texture. Only growing plants need repainting. Once a plant matures, `breeze.js` rotates its layers around their roots or branches. Nearby plants share gusts, with a spring at each pivot to vary the response by species and length.

The pond and its banks share the same parallax distance. The nearest plants move up to 3.2 pixels from centre, while the shed, fence, pictures and letters stay fixed. The game reads the reduced motion preference at the start of each round and paints whole patches immediately when enabled.

Individual fern fronds, dandelion stems and flowers catch short ripples of wind. The longer stems respond more slowly. The undergrowth beneath them stays anchored to the soil.

The first correct answer opens the feeder. One bird visits at a time. Each of the 13 British garden birds gets a turn before the order is shuffled again. `birdArt.js` paints the feathers, bills and markings once per round. `birds.js` animates the parts and adjusts each feeding pose to reach the tray.

Birds sometimes stop at a birdbath for a drink. A cat joins the window box and pots at the shed. Its coat, eyes and collar come from the planting seed. Tap it to see it bat a dandelion seed into the air.

The ladybird walks across a bloom and the dragonfly patrols the pond. Swallowtails and marbled whites join the daytime pollinators. At dusk look for garden tiger, silver Y and elephant hawk-moths. `insectArt.js` paints the bodies, wings and feeding parts. `insects.js` animates them separately so a moth can hover at a flower while a butterfly rests and slowly opens its wings.

Each plant records the centres of its flowers in local coordinates. As each branch finishes growing, `wildlife.js` adds those flowers to the list of landing sites. `foraging.js` favours fresh blooms and follows the moving stem and its parent clump while an insect feeds. Tap a flower in the tour or a finished game to call a pollinator to that spot.

## Garden tour

The five chapter illustrations are small WebP renders in `src/assets/images/garden/plates/`. The tree, orchard and mill use seed 42. Keeping these pictures separate lets the first plants start growing without constructing a second copy of every procedural ending for the buttons.

Open `/bee_letters/demo/` on the development server or `/bee_letters/next/demo/` in a next build. The tour grows thirty matches at speed and plays each ending on the same garden. Select any illustration to replay just that stage. **Ending only** hides the surrounding beds and their insects without resetting the animation. **Play all** starts again with the same seed and **New garden** rolls a fresh seed.

Select the landscape name to visit a particular place. Tap an ending again to cycle through its designs while keeping the beds in place. The address records the garden, selected chapter and any explicit design. For example, try `demo/?seed=753365&ending=pond&variant=bridge`. The optional `ending` parameter also accepts `borders` to leave the lawn clear. The tour shares the garden assets with the game and skips the music, recordings and letter pictures. With reduced motion enabled, it opens a still garden and each stage appears fully grown.

## Preview deployment

Run `npm run build:next` to build for `/bee_letters/next/`. Run `npm run deploy:next` to build and publish just the `next` directory on the GitHub Pages branch. The regular root deployment can replace that directory. If an older production service worker opens the original game at the preview address, try the link in a private window.
