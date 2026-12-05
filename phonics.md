# Sound patterns

England’s [English national curriculum](https://www.gov.uk/government/publications/national-curriculum-in-england-english-programmes-of-study/national-curriculum-in-england-english-programmes-of-study) sets the word-reading goals. This game follows the suggested grapheme order in the Department for Education’s [Letters and Sounds, Phase Three](https://assets.publishing.service.gov.uk/media/5a7aa7b6e5274a34770e630c/Letters_and_Sounds_-_DFES-00281-2007.pdf#page=80) for the first ten patterns after its single-letter game. That programme finishes its introductory letter sets with `zz` and `qu`. The existing game already has `z` and uses its `q` pictures for words with the `qu` sound, such as *queen*.

Picture words start with their sound pattern when there is a familiar, drawable example. For patterns such as `ng` and `igh`, the target can come later in the word.

The DfE introduces two pronunciations for both `th` and `oo`. This first picture set uses `th` as in *thin* and `oo` as in *moon*, so each flower has one pronunciation to learn and one corresponding sound to record.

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

## Recording paths

Use `public/assets/voice/alphabet/<pattern>.webm` for the ten standalone sounds and `public/assets/voice/<pattern>/<word>.webm` for the 50 picture words. For example, save the standalone `ch` as `public/assets/voice/alphabet/ch.webm` and *chick* as `public/assets/voice/ch/chick.webm`. The game discovers each clip when Vite starts or builds. Sound patterns can be played with pictures before the recordings are added.

## Picture prompts

The sprites were generated with the built-in image generator using the game’s apple, cat, car and sheep as style references. Each master sheet was cut into transparent PNGs. The table above lists the selected words.

### Shared prompt for the ten pattern sheets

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
