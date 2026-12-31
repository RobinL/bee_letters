# Growing a coral reef

## Implementation and verification plan

1. Select three sounds and check that the reef uses the same picture pool as the other maps.
2. Plan the reef from a round seed. Check the clear water around the five picture slots, the controls, and the number of rewards for every possible round length.
3. Paint the water, distant reefs and rocky shelves from the same plan. Check the open channel on several seeds before any matches.
4. Put the letters in shells. Try a wrong match and then a correct one. Only the correct match should recolour the shell, send a pearl to the reef and start a colony.
5. Grow the reef in layers. Compare seedlings and mature corals, checking the tallest branches and the smaller animals at their feet.
6. Add the schools of fish, gentle currents and the last visitor. Finish a round, leave during growth, start another and check reduced motion.
7. Use the same seed for long, short and resumed games. Verify the formation, visiting animal and cleaner shrimp's station.
8. Check the reaction to a shark, a passing ray and a finger. Track the school until it gathers again. Check that a drifting meal loses individual particles to bites.
9. Touch a coral, then a swimmer. Check guide navigation, follow, pan and return. Rotate the phone during a pinch with a single match left and finish the round.
10. Use the moon button or press **N**. Stir the open water and follow a flashlight fish from its card. Change back to daylight and try a fresh round. The moon should be hidden until the next reef is complete.
11. Run `npm test`, build with `npm run build` and run `npm run test:phone` against the result.

## How a round works

Choose **Coral reef** and select three sounds. Drag a picture bubble to a matching shell or tap the bubble and then the shell. In portrait orientation the bubbles and shells move below the reef. Turning the screen back restores each bubble to its original place in the water.

To reproduce a layout, call `planReef(numberOfDistinctPictures, seed)` in `layout.js`. The planner chooses one of eight combinations of corals and colours. It builds the wall and the foreground ridge before allocating the rewards. The same plan positions the rocks under the growing colonies. A separate random stream for each colony keeps its shape independent of animation speed. Five loosely spaced slots reserve room for the pulsing picture bubbles.

The watercolour lagoon and original individual paintings in `src/assets/images/reef` were generated using the original garden illustration as the style reference. Two more watercolours add mangrove roots and a deep blue passage. The scene assembles the water, sand and rock shelves once per round. The separate brush images stay out of the GPU texture list. `waters.js` rotates the three paintings, scoring candidate seeds against recent silhouettes and guests. A saved seed recovers the same water. The painters in `coral.js` and `tidepool.js` build a small drawing function for each reward. Passing it a growth fraction between zero and one reveals the colony in stages. Once it reaches full size, the game reuses the cached texture.

## Water movement

`sunlight.js` separates the warm brushstrokes of the eight light shafts from the blue wash at the start of the round. The shafts share one texture sized for the display. Two travelling surface waves change each shaft's position, angle, width and brightness. The game only updates the transforms and opacity during play. If the lagoon painting changes, update the beam positions and slopes to follow the new brushstrokes.

Nearby sea fans, anemones and seaweed share a current. Their tips move more than their bases, and a passing finger stirs the water. Hard corals and rocks stay still. Reduced motion keeps the original painting and skips both effects.

`wildlife.js` keeps territorial fish close to the colonies that attracted them. In some rounds a group of jellyfish joins them. The final match adds an arch, a pinnacle, twin coral outcrops or a low crescent and brings a turtle, manta ray, whale shark, cuttlefish or octopus into the foreground. The cuttlefish ripples its fins and responds to a touch with a moving band of colour. The octopus integrates each of its eight arms in fixed lengths, pulses its mantle and changes colour with depth. Reduced motion shows the rewards immediately as still paintings.

## Shoals

Each round starts with six fish. The round seed determines which five of nine species will arrive and in what order. Every correct match adds fish, up to 54 at the end of the round. New species arrive together at 14%, 34%, 56% and 76% of the picture set. Each shoal keeps its own depth and rhythm. Fusiliers, wrasse and snapper travel in long ribbons. Anthias, chromis and cardinalfish wheel in tight groups as the current slows. Individual bannerfish, sweetlips and sergeants dip out of formation to forage.

`shoals.js` runs at 60 simulation steps per second. Each fish anticipates collisions, follows the heading of its neighbours and closes gaps. Fish in front have more influence. Schools turn, split along their current shape and gather again. They steer around other schools and passing animals. Once the pool of new pictures runs out they explore the gaps, leaving space for each remaining picture to return to its original spot.

Sweep a finger or the mouse through the shoal. Each fish checks the whole path since the last frame. The nearest fish dart first, spreading alarm to their neighbours before settling down.

`migrations.js` brings a reef shark through the background at 20% and a spotted eagle ray from 36%. Later visitors include a leopard shark, manta and dolphin in a different order each round. Newly unlocked visitors take priority over repeats. The background animals fade away briefly for the final guest, then resume their passes.

`fish.js` uses the same watercolour painting for all fish of one species. Each species shares its turning poses. In profile, a grid of triangles bends the skin in WebGL and adjoining strips flex the original artwork in Canvas. WebGL uses the full source in close views and on high-density screens. Smaller screens use filtered miniatures at a distance. Fish outside the camera keep swimming without submitting the grid for drawing. Each animal has its own swimming rhythm, from the fast tail beat of a startled fish to the long wing strokes of an eagle ray.

## Encounters and discoveries

A reef shark or dolphin projects the path of the school ahead and commits to a short burst. Fish near its snout decide which way to flee. Fast runners accelerate down the channel while smaller fish can escape towards a branching colony that has already grown. A passing ray displaces water gently. When the alarm subsides, the group reforms.

Each reef has a cleaner shrimp on a sandy strip near a boulder coral. A neighbouring fish leaves its patrol and waits while the shrimp swims up to its gills. Startling either interrupts the visit. Two Christmas tree worms retract into their tubes on contact and slowly come back out.

Clownfish shelter among the tentacles of an anemone. The silhouette of the grown colony determines where the fish can disappear and where a juvenile can peek out. A giant clam folds its mantle and closes when startled, then slowly opens again.

Some sea fans use the watercolour brush and others grow a network of branches in `seaFan.js`. The seeded forks share out the crown and adjacent twigs join to form loops. The game prepares one detailed painting in stages while the pearl travels, then reuses it for growth, close views and the guide.

The guide only offers visitors and mature colonies present in this round. The first touch remembers the individual before it can swim away. To find a colony under a finger, the guide samples a small opacity mask from the painted layer, in depth order. Its portrait uses the same brush strokes as the original. Moving animals can be followed for a few seconds. Dragging immediately hands control back to the player.

A tap on open water after the last match releases 26 specks of plankton. Four nearby fish can peel off to feed, with priority for plankton feeders. Each bite has to reach a real speck. In reduced motion the game places the fish around the cloud immediately and shows a still close-up instead of tracking a moving subject.

## After dark

The last match unlocks the moon button. The first visit to the night reef reuses the daylight painting under a blue wash, with a new reflection and light shafts. Little patches of fluorescence follow the upper edges of the corals that actually grew. Dragging through open water lights up a fixed pool of plankton. With reduced motion a tap places a still cluster.

Seven flashlight fish swim above the reef. They follow recent disturbances, blink in sequence and go dark just before darting out of a predator's way. They use the same passing animals and approach directions as the day schools. Returning to daylight keeps the reef, the final visitor and the score intact.

## Display and zoom

The game keeps positions in world coordinates. On capable high-density displays the ordinary board and the close view use up to two physical pixels per CSS pixel, within a 4096-pixel edge and a roughly 9.4-megapixel surface. Phones and computers with less memory use smaller budgets. A change of screen updates the camera, letter textures and input transform without restarting the round.

The normal paintings remain available for immediate pans. The close-up cache prioritises visible details near the centre, keeps a sharper painting if the wider view has room and releases the extra layers on exit. Small procedural details can reach five pixels per world unit on high-density displays. Separate limits apply to large layers and source paintings.
