# Vegetable patch

![A harvest of apples, peas, sweetcorn, grapes and summer vegetables](../assets/images/patch/preview.webp)

## Implementation and verification plan

1. Cut out the watercolours, matching the original Garden. Check each painted stem meets its attachment point.
2. Fit five pictures, the pots and the planting beds to the greenhouse scene. Check screen sizes in both orientations.
3. Design a repeatable growth sequence for each crop. Inspect the seedling, blossom, developing fruit and plant left after picking.
4. Group plants by habit and spacing. Check crop diversity, accessible fruit, separation of pictures and a clear greenhouse door over many seeds.
5. Schedule planting, watering and ripening on correct matches. Check short and full rounds, missed answers, rapid play and saved games.
6. Follow individual picks from the plant to the basket. Gather the rest, browse the harvest and try leaving mid-flight.
7. Match the rabbit's pictures to ripe crops. Check that tapping the rabbit reveals a pickable example and the basket still works at any time.
8. Show the growth of the selected plant inside the glass. Compare the mature drawing with the bed and try stepping through it in reduced motion.
9. Water the beds for another harvest. Verify the watering order, the new picking points, the number of textures after repeated sowings and the completed letter count.
10. Run `npm test`, `npm run build` and `npm run test:phone`. Check the offline build, reduced motion and real pointer input.

## Playing a round

Select **Veg patch**, choose three sounds and start. Drag a picture to a flower or tap the picture and its flower to sow or water a crop. An incorrect match sends the picture home.

After the last answer, a root vegetable lifts out of the ground and lands in the basket. Tap individual fruits, pods or vegetables to pick them. At normal size, sweep a finger across the beds to gather several at once. When zoomed in, drag to look around instead. A packet shows the name and picture of each variety. Tap the basket to gather the rest, then tap it again to browse the harvest. On a tall phone, three packets fit in the empty picture tray. Tap either neighbour to bring it to the centre.

### After the last letter

- The rabbit shows up to five different foods. Tap the rabbit or the picture above its head for a gold ring around one example. Picking any ripe example of that variety counts. Children can ignore the clues and pick freely.
- Tap the little seed tray on the window after the last letter to send a perched bird off or call another visitor. Thirteen garden birds take turns.
- With the basket full, tap it, a packet or a harvested plant. The magnifying glass shows that plant's own growth, including the roots in the front bed. Slide left or right across the glass to rewind or advance the plant and leave it at any stage. Tap the glass to replay it. With reduced motion, successive taps show four still stages.
- Tap the blue watering can beside the full basket to sow the same beds again. It follows the planted rows, reversing direction next time. The water lands where each drop left the can. The plants grow in that order. Annuals get fresh branching and leaf arrangements and some varieties change. The permanent trees and berry bushes retain their shape.
- The extra harvests are free play. They keep the completed letter count and do not create a new saved game. **Play again** starts a fresh letter round.

## What changes between rounds

`patchDeck` in `layout.js` shuffles the four planting plans and the three settings. Over twelve consecutive rounds each plan visits each setting once. On replay, it compares twenty possible gardens, favouring missing varieties and crops that have not grown recently. The sequence starts over after twelve rounds or on reload. A resumed round keeps its original seed.

The original greenhouse, the rose-covered potting shed and the seaside boathouse each appear once in three successive games. The setting selects the windowsill and the companion flower mix. The taller flowers use the same stem and petal painters as Garden. There are 48 named foods across all plantings and colour varieties.

| Plan | Where to look |
| --- | --- |
| Orchard | Look on both sides of the building for trained trees or a grapevine. Raspberries and blueberries fill the gaps. |
| Salad | Find peas and cucumbers on the nets, then look for tomatoes, peppers and courgettes. |
| Summer | Tall sweetcorn and climbing plants rise above pumpkins and watermelons. |
| Allotment | Look for purple carrots if carrots were planted. Two different squash or melon vines share the front corners. |

`planPatch(total, seed, frontTarget)` takes the number of distinct pictures, an unsigned 32-bit seed and an optional target for the number of foreground plants. The same seed gives the same five to seven front varieties, setting and picture positions on every screen. The two round lengths use the same beds.

### Foreground spacing

1. At the start of a round, measure the fitted garden in CSS pixels, excluding the letter column and any unused space. Use the saved target when resuming. Rotation, zoom and a second sowing keep the current beds in place. **Play again** measures the garden afresh.
2. Give each variety one space and plant a second copy of the root used for the picking demonstration. Fill the shortest groups first, as far as the mature plants will fit. A typical portrait phone gets 7–8 plants, a tablet about 10 and a wide desktop 11–12.
3. Divide the remaining soil between the plants. In `rows.js`, `pitch` is the distance between planting centres within a group. The separate `width` limits the size of the painting. A tap slightly beside a narrow carrot can use the extra soil, while a direct hit on another ripe vegetable still takes priority.

`calendar.js` keeps neighbours together where possible. Early answers start crops and later ones bring at least one to maturity. Each plant's timeline takes account of when it went in and how quickly its crop develops. Perennial fruit trees start with dormant branches. Potatoes start from a seed tuber, and berries arrive as young plants.

The crop painters build the stems, leaf angles, flower positions, picking points and ripening times once from each plant’s own seed. They draw only while a plant is changing. The animation moves between stages earned through play. Waiting alone never advances to the next stage. Short rounds compress the timeline, and fast matching continues from the current drawing. Reduced motion paints each earned stage immediately.

## What to look for

- Follow the fine roots in the cutaway. Carrots, parsnips, turnips, beetroot and radishes thicken around the primary root. Potatoes form at the tips of underground stems. Onions swell above a fan of roots. Hardneck garlic starts as a clove. Look for the flower stalk curling above its flat leaves.
- Lettuce and cabbage hearts sit among wrapper leaves. The edible heads of broccoli, cauliflower and Romanesco are at different heights. Look for young leaves inside the coloured stalks of rainbow chard.
- Apples grow on horizontal arms, pears on upright arms and plums on a fan. Look for paired cherries sharing a spur. Watch for the first blossom to open in each cluster. Grapes hang in bunches from new shoots.
- Strawberries send out runners, raspberries grow on canes and blueberries ripen in clusters. Redcurrants hang in strings, with fewer berries on short canes. On a single branch you can see a flower, a blushing berry and ripe fruit at the same time.
- Sweetcorn tassels appear above the leaves, with silk at the tips of the ears lower down. One or two ears open to show the kernels for picking.
- [Peas](https://www.rhs.org.uk/plants/106216/pisum-sativum/details) grip a net with tendrils. [Scarlet runners](https://hort.extension.wisc.edu/articles/scarlet-runner-bean-phaseolus-coccineus/) twine around bamboo and open red flowers before the long pods develop.
- [Tomato](https://plants.ces.ncsu.edu/plants/solanum-lycopersicum/), [sweet pepper](https://plants.ces.ncsu.edu/plants/capsicum-annuum-grossum-group/) and [aubergine](https://plants.ces.ncsu.edu/plants/solanum-melongena/) carry different leaves and flowers. The same stems then support the fruit.
- [Pumpkins](https://www.rhs.org.uk/problems/courgette-marrow-pumpkin-and-squash) send out long runners. Early male flowers are followed by female flowers with a small green swelling behind each one. Younger fruit can still be green when the first pumpkin turns orange. Butternut squash lean out from their stems. Pattypans grow near the crown like courgettes.

This is an illustrated sequence, with sizes, spacing and timing adjusted for a child’s screen. Insects follow the available blossoms and leaves. They are visitors, so a player never needs to wait for a pollinator.

## Checking a change

Run `node --test src/patch/*.test.js` for the patch alone. The tests follow the canvas transforms to compare each ripe fruit with the location used for tapping and lifting. They also check growth, spacing, pruning and harvest across different seeds. After a production build, `npm run test:phone` resumes an almost finished patch, makes the final match, gathers the crop, opens the packets from the close view, steps the magnifier and starts another harvest.

See the [painting prompts](../assets/images/patch/prompts.md) for the original reference and sprite sheets.
