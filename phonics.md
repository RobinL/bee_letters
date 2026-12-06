# Sound patterns

England’s [English national curriculum](https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study/national-curriculum-in-england-english-programmes-of-study) sets the word-reading goals. This game follows the suggested grapheme order in the Department for Education’s [Letters and Sounds, Phase Three](https://assets.publishing.service.gov.uk/media/5a7aa7b6e5274a34770e630c/Letters_and_Sounds_-_DFES-00281-2007.pdf#page=80) for the first 15 patterns after its single-letter game. That programme finishes its introductory letter sets with `zz` and `qu`. The existing game already has `z` and uses its `q` pictures for words with the `qu` sound, such as *queen*.

Picture words start with their sound pattern when there is a familiar, drawable example. For patterns such as `ng` and `igh`, the target can come later in the word.

The DfE introduces two pronunciations for both `th` and `oo`. This picture set uses `th` as in *thin* and `oo` as in *moon*, so each flower has one pronunciation to learn and one corresponding sound to record. It also uses `ow` as in *owl* and `ear` as in *gear*.

| Pattern | Picture words |
| --- | --- |
| ch | chick, cherries, chips, chimp, chocolate |
| sh | ship, shark, shell, shop, shirt |
| th | thumb, thimble, thorn, throne, three |
| ng | ring, king, wing, swing, gong |
| ai | aim, rain, train, snail, paint |
| ee | eel, bee, tree, feet, seed |
| igh | light, night, knight, lighthouse, nightdress |
| oa | oak, oats, boat, goat, toast |
| oo | ooze, moon, spoon, boot, balloon |
| ar | arm, arch, artist, armchair, armour |
| or | orca, orchid, organ, orchard, orb |
| ur | urchin, urn, turtle, turnip, nurse |
| ow | owl, cow, crown, clown, flower |
| oi | oil, ointment, oink, coin, soil |
| ear | beard, ear, earring, earmuffs, earphones, earwig, fear, gear, tear (as in crying), year |

## Recording paths

Use `public/assets/voice/alphabet/<pattern>.webm` for the 15 standalone sounds and `public/assets/voice/<pattern>/<word>.webm` for the 80 picture words. For example, save the standalone `ch` as `public/assets/voice/alphabet/ch.webm` and *chick* as `public/assets/voice/ch/chick.webm`. The game discovers each clip when Vite starts or builds. Sound patterns can be played with pictures before the recordings are added.

The [local sound studio](./sound_util/README.md) lists all 95 clips and exports takes to those paths. Use **Still to record** to find missing clips. The picture review controls let you flag words for replacement, flag art for a chroma-key redo, or keep the current pictures.

## Picture prompts

The sprites were generated with the built-in image generator. Each master sheet was cut into transparent PNGs. The table above lists the selected words.

### Shared prompt for the ten pattern sheets

The style references were the game’s apple, cat, car and sheep.

```text
Use case: illustration-story. Create a landscape 3-column by 2-row sprite master sheet for the Bee Letters early-reading game. Generate five brand-new illustrations, one per named slot. The four input images are style references only, not characters or subjects to include. Match their warm hand-painted children's picture-book look: softly mottled coloured pencil and dry gouache on a lightly textured paper look inside each silhouette, fine uneven brown outlines, soft restrained earthy reds and greens, gentle dimensional shading, tactile and charming natural proportions. Avoid flat vector, glossy 3D, heavy ink outlines or cut-paper shadows. Genuine clear alpha background throughout: no white paper, no ground shadow, no backdrop or checkerboard. Exactly equal-sized square-like cells of a strict regular 3-across, 2-down grid. Keep each subject centred in its cell fully inside the inner 78% with generous transparent gutters for cropping. No borders, grid lines, letters, labels or watermark. Bottom-right cell is completely empty and transparent.
```

### ch

```text
top-left: a fluffy yellow baby chick with orange feet.
top-centre: a pair of deep-red cherries joined by their stems and a leaf.
top-right: a small pile of thick golden British chips in a plain cream paper tray (chips, not crisps).
bottom-left: a friendly young chimpanzee seated, with dark brown fur and a pale face, no clothes.
bottom-centre: an unwrapped segmented milk chocolate bar with two broken-off pieces.
```

### sh

```text
top-left: a large classic ocean passenger ship in side view, with tall funnels, bold hull and clean silhouette, no water scene.
top-centre: a friendly recognisable grey shark in profile, dorsal fin and pointed snout.
top-right: a single spiral seashell in warm pinks and creams.
bottom-left: a recognisable little corner shop frontage, simple striped awning, glazed door and fruit in the display window, no signage or text.
bottom-centre: one flat paint brush with a wooden handle and broad cream bristles, no paint pot.
```

### th

```text
top-left: a natural friendly closed fist giving a prominent thumbs-up, wrist and hand only.
top-centre: a single silver sewing thimble, slightly tilted to show its little dotted dimples and hollow base, no needle.
top-right: a soft brown moth with rounded spread wings and shaggy antennae, recognisably a moth.
bottom-left: a small white freestanding bathtub side view with two feet and warm brass taps.
bottom-centre: a small thorny branch detail with one prominent sharp rose thorn on a short green brown stem, one leaf.
```

### ng

```text
top-left: one simple gold finger ring with a coloured gemstone.
top-centre: a kind storybook king with a gold crown and a red royal cape, waist up.
top-right: a single outstretched cream bird wing with clearly layered feathers, isolated.
bottom-left: a playground swing, with a simple wooden A-frame and one hanging seat, no child.
bottom-centre: a round brass gong hanging in a small wooden frame, with its short padded mallet beside the frame.
```

### ai

```text
top-left: a soft slate-blue rain cloud shedding clearly visible blue raindrops in a tight compact cluster.
top-centre: a cheerful small vintage steam train with one short attached carriage, side view, no ground.
top-right: a garden snail with a large warm spiral shell, in profile.
bottom-left: one open small tin of red paint with a thick dip of red paint visible on a brush resting against it, no labels.
bottom-centre: the curling fluffy striped tail of an orange cat, cropped to show a small bit of the hindquarters, with the tail clearly the only focal point.
```

### ee

```text
top-left: a honeybee in profile with two powder blue wings and golden brown stripes.
top-centre: a round leafy deciduous green tree with a thick visible trunk, standing alone, no ground.
top-right: a pair of a child's bare feet, toes visible from above, feet and small ankles only, natural anatomy.
bottom-left: a single large brown seed with a tiny emerging cream root, no big leaves, seed is the unmistakable focus.
bottom-centre: a long green-brown freshwater eel in a gentle S-shaped swimming pose, small fins near the head and plain body.
```

### igh

```text
top-left: a single old-fashioned glowing light bulb, yellow glass and metal screw cap, subtle warm surrounding marks.
top-centre: a compact round ink-blue patch showing night, a crescent moon, three stars and the tiny silhouette of one sleeping house with closed dark windows, rest fully transparent.
top-right: a storybook medieval knight in shiny silver armour with a visor and small shield, no sword.
bottom-left: a red-and-cream striped lighthouse tower with a bright small lamp room at the top, no ocean, no scenery.
bottom-centre: a child's long pale violet cotton nightdress with short sleeves, cotton ruffles, tiny cream stars scattered on it, floating empty garment.
```

### oa

```text
top-left: a small open wooden rowing boat seen from slightly above, one oar resting inside, side view no water.
top-centre: a buttoned warm red winter coat with collar and pockets, floating empty garment.
top-right: a white and tan goat in profile with little pointed horns and a short beard.
bottom-left: a gently curving small grey asphalt road in perspective, with a narrow dashed white centre line, isolated road ribbon only.
bottom-centre: one crisp golden browned slice of toast at a tilt, with a little melting square of butter.
```

### oo

```text
top-left: a large warm golden full moon with soft pitted craters, no stars or sky.
top-centre: one simple silver tablespoon with the bowl facing the viewer and handle angled diagonally.
top-right: a single green children's rain boot in side view.
bottom-left: a single old-fashioned straw broom, with a long wooden handle and bound straw bristles on a diagonal.
bottom-centre: a single red inflated balloon with its thin gently curved string, one small shine mark on the balloon.
```

### ar

```text
top-left: one small blue vintage motor car, three-quarter side view, no ground.
top-centre: one simple five-pointed golden star, softly textured.
top-right: one transparent jam jar containing raspberry jam with a red cloth lid tied around the top, no label or text.
bottom-left: a compact little farm vignette, a dark red barn, short split-rail fence and two gold hay bales alone, no sky or enclosing background.
bottom-centre: one bent human arm from shoulder to hand, child-friendly natural anatomy with clearly visible forearm and upper arm, short blue sleeve at the shoulder.
```

### Shared prompt for the replacements

```text
Use case: illustration-story. Create a landscape 3-column by 2-row sprite master sheet for the Bee Letters early-reading game. The four input images are style references only. Match their warm hand-painted children's picture-book look: softly mottled coloured pencil and dry gouache, fine uneven brown outlines, restrained earthy colours, gentle dimensional shading, tactile natural proportions. No flat vector, glossy 3D or heavy outlines. Genuine clear alpha everywhere outside the shapes. No white paper, floor, outline grid, ground shadow, captions or watermark. Exactly equal-sized cells of a strict regular 3-across, 2-down grid. Each illustration completely inside its cell with wide transparent gutters, no overlap.
```

The first replacement sheet also included the instruction to leave its bottom-right cell empty and transparent.

### Initial-sound replacements 1

```text
top-left: A simple short-sleeved teal cotton shirt with a collar and small buttons, empty garment.
top-centre: a magnificent empty royal throne, ornate wooden frame, red upholstered seat and very high back, frontal three-quarter view.
top-right: a wooden number 3 counting toy, shown as one big sturdy yellow number 3, with exactly three small colourful round counting counters grouped underneath the numeral; no written words.
bottom-left: a child in side view lining up their throw of a small bright beanbag towards a low circular target in front of them, holding it before release; make the action of aiming clear in a very compact vignette, no ground or room.
bottom-centre: a slowly spreading glossy blob of thick green slime oozing down over the edge of a small flat stone, the ooze is the focus.
```

### Initial-sound replacements 2

```text
top-left: a distinctive mature oak, short trunk and very broad spreading leafy silhouette, with a pair of little brown acorns visible among the oak leaves in the foreground integrated into the same cutout.
top-centre: a small warm ceramic bowl full of raw rolled oats, a stalk of oats leaning beside it, no liquid, no labels.
top-right: one classical freestanding stone arch with both short piers and a clear opening, no adjoining wall.
bottom-left: a friendly young adult artist dressed in a painter's apron, holding a palette and brush, looking at a little easel in the same compact vignette, no backdrop.
bottom-centre: one cosy mustard-yellow fabric armchair with broad round padded arms and short wood legs.
bottom-right: an empty gleaming medieval steel breastplate with shoulder plates, displayed upright without person, helmet or weapons.
```

### Shared prompt for the next five pattern sheets

The style references were the game’s chick, ship, ring and oak.

```text
Use case: illustration-story. Create a 3-column by 2-row landscape sprite master sheet for an early-reading game. The four input images are style references only. Match the existing sprites: warm hand-painted children's picture-book cutouts, softly mottled coloured pencil and dry gouache, finely irregular warm-brown outlines, restrained earthy colours, gentle dimensional shading and tactile natural proportions. Clear recognisable silhouettes at small size. Genuine fully transparent alpha between and around every object, no checkerboard, cream paper or cast shadows. Strict regular grid, three equal columns and two equal rows, each subject centred fully in its cell with generous empty gutters. No borders, text or watermark. Leave the bottom-right cell entirely empty.
```

### or

```text
top-left: a friendly black-and-white orca in profile, with a tall dorsal fin, white eye patch and simple sweeping silhouette, no water.
top-centre: one beautiful pink moth-orchid plant with arched stems, a few large purple-pink blooms and broad dark green basal leaves, in a plain clay pot.
top-right: a little traditional pipe organ seen from the front, with two rows of piano-style keys at the base and a prominent fan of tall metal pipes above, no bench or church interior.
bottom-left: a compact miniature orchard vignette with three little evenly spaced red-apple trees in neat rows, red apples visibly hanging from each, no sky or big scenic background.
bottom-centre: a single round magical glass orb in pale turquoise and warm gold, with a luminous core and one curved highlight, no base, no stars or props.
```

### ur

```text
top-left: a dark violet sea urchin seen from slightly above, with radiating short tapered spines and a round body, no seabed.
top-centre: a handsome glazed terracotta urn with a lid and two small loop handles, an old-fashioned vessel with a rounded body and little foot, simple muted blue pattern and no lettering.
top-right: a friendly olive-green turtle in side view with four short feet, small tail and high golden-brown shell.
bottom-left: one white turnip root with a purple crown and large short green leaves, single turnip, no dirt.
bottom-centre: a smiling nurse from the waist up with a teal scrub top, stethoscope around the neck and simple blank badge, approachable picture-book character, no lettering, symbols or backdrop.
```

### ow

```text
top-left: a small tawny owl with large gentle eyes and warm mottled feathers, perched with both claws visible on a little twig.
top-centre: a friendly black-and-white dairy cow standing side-on, distinct spotted markings and a pale pink muzzle, no scenery.
top-right: a single golden royal crown with a neatly arched central point and two small red gemstones, no head, no cushion.
bottom-left: a happy friendly circus clown shown waist-up with curly orange side tufts, a round red nose, muted striped shirt, blue bow tie and a small hat, minimal face paint.
bottom-centre: one vivid coral-pink flower with a golden centre, a full green stem and two leaves, in the simple style of the game pictures, no vase.
```

### oi

```text
top-left: a small clear handled glass oil cruet with a glass stopper and golden cooking oil visibly filling the lower half, one green olive beside it, no label or text.
top-centre: a small cream tube with a teal band and partly unscrewed cap, with a little curl of white ointment visible at the nozzle, no text or labels.
top-right: the head and shoulders of a friendly pale-pink pig with ears up and mouth open in a cheerful oink, two simple little curved sound marks beside its mouth, no speech bubble or lettering.
bottom-left: one thick round golden coin at a slight angle, a simple embossed five-pointed star in the middle and fine ridged edge, no lettering or currency sign.
bottom-centre: one compact mound of dark crumbly potting soil with small visible clods and a tiny green-handled garden trowel poking into its side, no plant.
```

### ear

```text
top-left: a single human ear from the side, shown as a simple anatomically normal outer ear, with just a tiny suggestion of the surrounding skin, no head or hair.
top-centre: one little gold earring with a clear curved ear hook and a small teal teardrop gemstone hanging from it, isolated.
top-right: a child's winter earmuffs with a curved padded headband and two prominent fluffy lilac ear pads, textile with no electronics.
bottom-left: a pair of wired white earbuds, both small earbuds clearly visible and connected by one loosely looping pale cord with a simple plug, no headband or headphones.
bottom-centre: a gentle natural-history side and top view of a small reddish-brown earwig, with six short legs, long antennae, an elongated segmented body and its distinctive harmless rear pincers.
```

### Additional ear cards

The style references were the game’s shark, king, organ and chick. I keyed out the magenta backing and checked the cutouts on both light and dark backgrounds.

```text
Use case: illustration-story. Create a single 1536 by 1024 landscape master sheet for five Bee Letters phonics cards, with three equal columns and two equal rows. The four reference sprites establish the medium and style only. Match their warm illustrated children's book look, softly mottled coloured pencil and dry gouache, finely irregular brown outlines, natural proportions with friendly expressions, and gentle shaded details. Carefully centre each full subject in its own cell, within the middle 75% of that cell, with ample space on all sides. Use a perfectly flat, solid pure chroma-key magenta (#FF00FF) background across the entire sheet, including all empty space, with no texture, shadows, glow, gradient, or magenta spill into the artwork. Make it an opaque photo-style chroma-key backing, no checkerboard. No fill inside object holes except flat chroma key. Keep bottom-right completely empty magenta. No words, captions, gridlines or frames. Subjects in reading order:
Top-left, beard: a close picture-book illustration of a friendly adult chin and smile with a large, unmistakable full dark auburn beard and moustache, carefully crop to just below the nose, no ears or hair on head, clean outer beard silhouette.
Top-centre, gear: one chunky steel-grey mechanical cogwheel in slight three-quarter view, with a circle cut out of the centre and clearly defined blocky teeth all around. One object, nothing attached.
Top-right, fear: a friendly simple front view of a young child's face showing recognisable mild fear, with raised worried eyebrows, wide round eyes, a small open oval mouth, both hands held near chin. Simple warm brown hair covering both ears. Keep all shapes coherent and readable even at thumbnail size. No scary object.
Bottom-left, tear: one large blue teardrop clearly falling from a simple gently closed watery eye, crop to the single eye and small surrounding cheek with a soft edge, no other facial features. Tear in the sense of crying, not ripping. Cool blue water contrasted with beige skin.
Bottom-centre, year: a compact year calendar with a neat spiral at the top and a visual calendar grid of twelve squares, with four tiny seasonal pictograms (a sprouting flower, sun, orange leaf and snowflake) marking the seasons. Calico cream pages, warm ochre edges. No words, letters, or numbers.
```
