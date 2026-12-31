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

The watercolour lagoon and individual paintings in `src/assets/images/reef` were generated using the original garden illustration as the style reference. The scene assembles the lagoon and rock shelves once per round. The painters in `coral.js` and `tidepool.js` build a small drawing function for each reward. Passing it a growth fraction between zero and one reveals the colony in stages. Once it reaches full size, the game reuses the cached texture.

## Water movement

`sunlight.js` separates the warm brushstrokes of the eight light shafts from the blue wash at the start of the round. The shafts share one half-resolution texture. Two travelling surface waves change each shaft's position, angle, width and brightness. The game only updates the transforms and opacity during play. If the lagoon painting changes, update the beam positions and slopes to follow the new brushstrokes.

Nearby sea fans, anemones and seaweed share a current. Their tips move more than their bases, and a passing finger stirs the water. Hard corals and rocks stay still. Reduced motion keeps the original painting and skips both effects.

`wildlife.js` keeps territorial fish close to the colonies that attracted them. In some rounds a group of jellyfish joins them. The final match adds an arch, a pinnacle, twin coral outcrops or a low crescent and brings a turtle, manta ray or whale shark into the foreground. Reduced motion shows the rewards immediately as still paintings.

## Shoals

Each round starts with six fish. The round seed determines which five of nine species will arrive and in what order. Every correct match adds fish, up to 54 at the end of the round. New species arrive together at 14%, 34%, 56% and 76% of the picture set. Each shoal keeps its own depth and rhythm. Fusiliers, wrasse and snapper travel in long ribbons. Anthias, chromis and cardinalfish wheel in tight groups as the current slows. Individual bannerfish, sweetlips and sergeants dip out of formation to forage.

`shoals.js` runs at 60 simulation steps per second. Each fish anticipates collisions, follows the heading of its neighbours and closes gaps. Fish in front have more influence. Schools turn, split along their current shape and gather again. They steer around other schools and passing animals. Once the pool of new pictures runs out they explore the gaps, leaving space for each remaining picture to return to its original spot.

Sweep a finger or the mouse through the shoal. Each fish checks the whole path since the last frame. The nearest fish dart first, spreading alarm to their neighbours before settling down.

`migrations.js` brings a reef shark through the background at 20% and a spotted eagle ray from 36%. Later visitors include a leopard shark, manta and dolphin in a different order each round. Newly unlocked visitors take priority over repeats. The background animals fade away briefly for the final guest, then resume their passes.

`fish.js` uses the same watercolour painting for all fish of one species. The small fish share a set of swimming and turning poses generated from that image. Large animals use a flexible mesh in WebGL and shared poses in Canvas. Each animal has its own swimming rhythm, from the fast tail beat of a startled fish to the long wing strokes of an eagle ray.
