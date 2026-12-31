# Vegetable patch

## Implementation and verification plan

1. Put both maps on the sound picker. Start a game on each and return to the picker.
2. Fit the new planting beds to the painting. Check that five pictures fit inside the clearing at phone and desktop sizes.
3. Schedule sowing and growth by correct answer. Test the shortest and longest sound combinations, missed answers and repeatable seeds.
4. Paint shoots, true leaves, flowers and edible parts as separate layers. Check the roots below the soil, the climbers against their supports, and the transition from flowers to fruit.
5. Add seed flights, watering, a breeze and visiting insects. Try rapid matches and check reduced motion at the start of a new round.
6. Reveal the trug after the last picture. Pick mature vegetables and leave while the harvest is in flight. Check a fresh round starts empty.
7. Run `node --test` and `npm run build`. Play through a round by dragging the pictures in the browser.

## Playing a round

Select **Vegetable patch**, choose any three sounds and start. Drop a picture onto a flower to sow seeds or water a growing crop. An incorrect drop sends the picture home. After the last answer, a carrot shows how picking works. Tap a plant to collect one vegetable from it, or tap the basket to gather the rest. The original Garden remains available in the picker.

## What changes between rounds

`planPatch(total, seed)` in `layout.js` takes the number of distinct pictures and an unsigned 32-bit seed. It places the supports, chooses neighbouring crops and flowering herbs, and reserves five spaces on the lawn. Harvest dates depend on when each crop was sown and how quickly it matures. The planner gives every answer a new sowing or a crop reaching maturity, plus changes to plants already in the ground.

The crop painters build the stems, leaf angles, flower positions, picking points and ripening times once from each plant’s own seed. They draw only while a plant is changing. The animation moves between stages earned through play. Waiting alone never advances to the next stage. Short rounds compress the timeline, and fast matching continues from the current drawing. Reduced motion paints each earned stage immediately.

## What to look for

- The first pair of seed leaves gives way to true leaves. A cutaway shows fine roots and the swelling carrot, beetroot or radish. Lettuce and cabbage develop layered hearts.
- [Peas](https://www.rhs.org.uk/plants/106216/pisum-sativum/details) grip a net with tendrils. [Scarlet runners](https://hort.extension.wisc.edu/articles/scarlet-runner-bean-phaseolus-coccineus/) twine around bamboo and open red flowers before the long pods develop.
- [Tomato](https://plants.ces.ncsu.edu/plants/solanum-lycopersicum/), [sweet pepper](https://plants.ces.ncsu.edu/plants/capsicum-annuum-grossum-group/) and [aubergine](https://plants.ces.ncsu.edu/plants/solanum-melongena/) carry different leaves and flowers. The same stems then support the fruit.
- [Pumpkins](https://www.rhs.org.uk/problems/courgette-marrow-pumpkin-and-squash) send out long runners. Early male flowers are followed by female flowers with a small green swelling behind each one. Younger fruit can still be green when the first pumpkin turns orange.

This is an illustrated sequence, with sizes, spacing and timing adjusted for a child’s screen. Insects follow the available blossoms and leaves. They are visitors, so a player never needs to wait for a pollinator.

See the [painting prompts](../assets/images/patch/prompts.md) for the original reference and sprite sheets.
