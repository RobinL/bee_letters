# Growing a coral reef

## Implementation and verification plan

1. Give the menu two illustrated map choices. Select three sounds and check that either map starts with the same set of pictures.
2. Plan the reef from a round seed. Check the clear water around the five picture slots, the controls, and the number of rewards for every possible round length.
3. Paint the water, distant reefs and rocky shelves from the same plan. Check the open channel on several seeds before any matches.
4. Put the letters in shells. Try a wrong match and then a correct one. Only the correct match should recolour the shell, send a pearl to the reef and start a colony.
5. Grow the reef in layers. Compare seedlings and mature corals, checking the tallest branches and the smaller animals at their feet.
6. Add the schools of fish, gentle currents and the last visitor. Finish a round, leave during growth, start another and check reduced motion.
7. Run `node --test`, build with `npm run build` and play the production build in a browser.

## How a round works

Choose **Coral reef** or **Garden** on the sound picker. The first visit selects the reef. The Phaser registry remembers the choice between rounds until the page reloads. Both maps use the same picture pool, phonics matches, recordings and music.

To reproduce a layout, call `planReef(numberOfDistinctPictures, seed)` in `layout.js`. The planner chooses one of eight combinations of corals and colours. It builds the wall and the foreground ridge before allocating the rewards. The same plan positions the rocks under the growing colonies. A separate random stream for each colony keeps its shape independent of animation speed. Five loosely spaced slots reserve room for the pulsing picture bubbles.

The watercolour lagoon and individual paintings in `src/assets/images/reef` were generated using the original garden illustration as the style reference. The scene assembles the lagoon and rock shelves once per round. The painters in `coral.js` and `tidepool.js` build a small drawing function for each reward. Passing it a growth fraction between zero and one reveals the colony in stages. Once it reaches full size, the game only moves the cached texture. Nearby fronds bend in the same current and react to the player's finger.

`fish.js` separates the tails, wings and flippers from the watercolours at the joints. Each fish has its own tail beat, which speeds up when the fish darts. `wildlife.js` keeps the territorial fish close to the colonies that attracted them. In some rounds a group of jellyfish joins them. Only the last match opens the channel to a turtle, manta ray or whale shark. It also adds an arch, a pinnacle, twin coral outcrops or a low crescent. Reduced motion shows the finished rewards immediately.

## Shoals

`shoals.js` runs at a fixed 60 simulation steps per second. Each fish looks ahead for collisions, follows the heading of nearby fish, and closes gaps between neighbours. Fish in front have more influence. Schools divide along their current shape and then come back together. The leader on one turn may be at the back on the next.

Move a finger or the mouse through the shoal. Each fish checks the whole path since the last frame. The nearest fish dart first, spreading the alarm to their neighbours before settling down. When the channel opens, the fish use the approaching visitor's size and position to choose how to swim around it.
