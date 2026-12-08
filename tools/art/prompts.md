# Gemini に渡すプロンプト

`python tools/art/art.py prompts` で sheets.json から作り直す。手で書き換えない。

1 つずつ Gemini に貼って画像を作り、気に入ったものを `art/raw/<保存する名前>` に PNG で保存する。
保存したら `python tools/art/art.py build` を動かす。

## 地形のチップ

保存する名前: `art/raw/terrain.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each tile is a square ground texture seen from directly above that fills its whole cell edge to edge and repeats seamlessly when placed next to itself. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 4 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 16 pictures:
1. short green meadow grass with a few darker tufts
2. the same green meadow grass with three tiny white and yellow flowers
3. packed light brown dirt road with small pebbles
4. pale beige beach sand with tiny specks
5. deep blue sea water with small white wave highlights
6. one round leafy green tree crown seen from above, on the green meadow grass, the crown fills most of the tile
7. gray-brown rocky mountain cliff with jagged ridges, impassable
8. warm gray cobblestone town square paving
9. town wall of stacked tan stone bricks with a darker top edge
10. old mossy green-gray stone floor slabs of an ancient forest shrine
11. ancient shrine wall of dark mossy stone blocks with ivy
12. dark brown mine tunnel floor with gravel
13. rough dark mine rock wall with a few small orange ore glints
14. wet blue-gray sea cave rock floor with small puddles
15. dark teal sea cave rock wall with barnacles
16. dark teal tide pool water inside a cave with faint ripples
```

## 地形のチップの描き直し（坑道の床と壁・町の壁・潮だまり）

保存する名前: `art/raw/terrain_fix.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each tile is a square ground texture seen from directly above that fills its whole cell edge to edge and repeats seamlessly when placed next to itself. These tiles are placed many times side by side on a map, so the texture must be uniform across the whole tile with no frame, no edge band, no perspective and no single central object. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 2 columns and 2 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 4 pictures:
1. light warm brown packed earth floor of a mine tunnel with small pebbles, clearly brighter than the wall
2. nearly black dark gray solid rock wall seen from above with a few faint orange ore specks, much darker than the floor
3. flat pattern of stacked tan stone bricks seen straight on, the same brick pattern all over with no top edge band
4. dark teal water surface filling the whole tile with faint ripples, no rim and no shore
```

## 地形のチップの描き直し 2（町の壁・潮騒の洞窟の床と壁）

保存する名前: `art/raw/terrain_fix2.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each tile is a square ground texture seen from directly above that fills its whole cell edge to edge and repeats seamlessly when placed next to itself. These tiles are placed many times side by side on a map, so the texture must be uniform across the whole tile with no frame, no edge band, no perspective and no single central object. Keep the details large: the picture will be shown at only 32x32 pixels, so big simple shapes read better than many small ones. Leave the last cell (bottom right) completely empty magenta. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 2 columns and 2 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 3 pictures:
1. a wall of large tan stone bricks with only 4 rows of bricks in the whole tile, thick dark mortar lines, clearly darker and more orange than a gray cobblestone floor
2. light blue-gray smooth wet stone floor of a sea cave, flat and even, with only a few small darker spots, clearly brighter than the wall
3. very dark navy-teal solid rock wall seen from above with a few large rough rock shapes, much darker than the floor
```

## 地図の人と魔物の印

保存する名前: `art/raw/people.png`

```text
Create one image with aspect ratio 4:3. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 12 pictures:
1. a swordswoman heroine with short brown hair, main color bright blue tunic, holding a sword
2. a strong woman warrior with a red braid, main color forest green cloak, holding a big axe
3. a mage girl with long silver hair, main color white robe with a little green, holding a wooden staff
4. a scout girl in a hood, main color black, holding a short dagger
5. a villager woman, main color plain beige dress
6. an innkeeper woman, main color lavender dress with a white apron, holding a big key
7. a blacksmith woman, main color brown leather apron, holding a big hammer
8. a merchant, main color orange coat with a big backpack and a hat
9. a round purple shadow blob monster with two glowing yellow eyes
10. a dark red shadow monster with two big horns and glowing yellow eyes
11. a black shadow monster with a big golden crown and glowing red eyes
12. a closed wooden treasure chest with gold bands
```

## 地図の入口・門などの印

保存する名前: `art/raw/places.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 3 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 9 pictures:
1. a small campfire with crossed logs and bright flames
2. a small town entrance gate with a wooden arch and a little roof
3. a dark cave entrance in a rocky hillside
4. an ancient stone shrine doorway with two pillars
5. stone stairs going down into darkness
6. stone stairs going up toward light
7. a wooden signpost with an arrow board
8. a heavy closed stone gate with a carved seal
9. a pile of large fallen boulders blocking the way
```

## 武器のアイコン 1

保存する名前: `art/raw/weapons1.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. Draw each weapon as an inventory icon, diagonal from lower left to upper right. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 4 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 16 pictures:
1. a rusty old travel sword with a brown-orange rusted blade
2. a plain iron longsword with a silver blade
3. a sword with a small round shield built into the guard
4. a large woodcutter's axe with a wooden handle
5. a rough jagged battle axe with a red-wrapped handle
6. a hunter's long spear with a simple iron tip
7. an old knight's lance with a faded blue pennant
8. a plain oak walking staff with a knotted top
9. a staff with a glowing warm yellow leaf crystal on top
10. a short magic rod with a glowing orange ember on top
11. a dark shadowy dagger with a black blade
12. a dagger with a clear pale blue glass blade
13. a simple wooden hunting bow made of yew
14. an old blacksmith's heavy hammer
15. a miner's pickaxe
16. a sword with a heavy black iron blade
```

## 武器と道具のアイコン 2

保存する名前: `art/raw/weapons2.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. Draw each weapon as an inventory icon, diagonal from lower left to upper right. Draw the last four as small item icons standing upright. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 4 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 16 pictures:
1. a spear with a sparkling pale silver star-metal tip
2. a staff with a small glowing lantern hanging from the top
3. a priest's ringed staff with metal rings on top
4. an elegant bow of shining silver-blue magic metal
5. a dagger made from a huge curved black serpent fang
6. a sailor's curved cutlass with a brass guard
7. a harpoon spear with a red-orange coral tip
8. a big axe shaped like a ship's iron anchor
9. a staff with a large white pearl on top
10. a sturdy bow with a harpoon-like arrow and rope
11. a dagger with a blade made of a sharp spiral seashell
12. a huge red crab claw used as a weapon
13. a small round glass bottle of green herbal potion with a cork
14. a bigger fancy glass bottle of bright green potion with a golden cap
15. a tiny vial of glowing light blue starlight liquid
16. a fresh glowing green leaf with a tiny sparkle
```

## 敵の絵 1

保存する名前: `art/raw/enemies1.png`

```text
Create one image with aspect ratio 1:1. Fantasy creature illustrations for a JRPG battle screen. Painterly cel-shaded style with clean bold dark outlines, soft lighting from the upper left, full body visible, facing slightly to the left, centered in its cell with some empty space around it. No ground, no shadow on the floor, no scenery, no text, no frames. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 3 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 9 pictures:
1. a cute round blue slime with big eyes
2. a scrawny green goblin with pointy ears and a crude club
3. a gray wolf of a misty forest, crouching and snarling
4. a floating pale blue will-o'-wisp flame spirit with a face, from an old shrine
5. a heavily armored big goblin with an iron helmet and a shield
6. a huge rusted ancient stone-and-iron colossus golem with moss and glowing eyes
7. a brown cave bat with spread wings
8. a small dog-headed kobold miner with a helmet lamp and a pickaxe
9. a stocky lizard with gray rocky scales on its back
```

## 敵の絵 2

保存する名前: `art/raw/enemies2.png`

```text
Create one image with aspect ratio 1:1. Fantasy creature illustrations for a JRPG battle screen. Painterly cel-shaded style with clean bold dark outlines, soft lighting from the upper left, full body visible, facing slightly to the left, centered in its cell with some empty space around it. No ground, no shadow on the floor, no scenery, no text, no frames. Leave the last cell (bottom right) completely empty magenta. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 3 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 8 pictures:
1. a golem made of dark rock with glowing orange ore crystals
2. a gigantic black-iron serpent with metallic scales and yellow eyes, coiled and menacing
3. a floating translucent pale blue jellyfish with long tentacles
4. a fishman of the rocky shore holding a trident, green-blue scales and fins
5. a pale ghost of a drowned sailor with a tattered coat and a lantern
6. a knight-like crab in a thick spiked shell armor
7. a huge dark green moray eel from the deep with an open mouth
8. a giant ancient red-orange crab king with enormous claws and barnacles
```

## 地形のチップ（雪原・荒野・氷穴・魔王城）

保存する名前: `art/raw/terrain_north.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each tile is a square ground texture seen from directly above that fills its whole cell edge to edge and repeats seamlessly when placed next to itself. These tiles are placed many times side by side on a map, so the texture must be uniform across the whole tile with no frame, no edge band, no perspective and no single central object, except the tree tiles which show one tree crown. Keep the details large: the picture will be shown at only 32x32 pixels, so big simple shapes read better than many small ones. Leave the last cell (bottom right) completely empty magenta. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 4 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 15 pictures:
1. flat white snowfield ground with a few faint pale blue shadows, bright
2. a trodden path in snow, light gray-brown packed snow with footprints
3. one dark green pine tree crown with white snow on it seen from above, on white snow, the crown fills most of the tile
4. gray rocky crag with white snow on the top edges, impassable, darker than the snow
5. icy pale blue water with thin floating ice plates
6. smooth pale blue ice floor of a frozen cave with a few white cracks, bright
7. dark navy-blue solid ice cave wall with a few large pale crystal shapes, much darker than the ice floor
8. dull purple-gray ashen wasteland ground with small dark pebbles
9. a dark brown dirt road through an ashen wasteland
10. one bare dead black tree with twisted branches seen from above, on purple-gray ash ground
11. nearly black jagged rock with faint purple edges, impassable
12. dark violet swamp water with faint purple ripples
13. dark gray-purple stone floor tiles of a demon lord's castle, large square slabs
14. nearly black castle wall of large dark stone blocks, much darker than the floor
15. a deep red royal carpet with a thin gold edge running vertically through the tile
```

## 地図の門の印（雪原・荒野・魔王城）

保存する名前: `art/raw/places2.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 2 columns and 2 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 4 pictures:
1. a mountain pass blocked by a big pile of snow and blowing snowflakes
2. a dark stone gate covered with black thorny vines
3. the dark gate of a demon lord's castle with two pointed towers
4. a jet-black demonic sword with a red gem in the hilt, drawn as an inventory icon diagonal from lower left to upper right
```

## 武器と道具のアイコン 3

保存する名前: `art/raw/weapons3.png`

```text
Create one image with aspect ratio 1:1. Top-down 16-bit JRPG pixel art. Every picture is drawn on an exact 32x32 pixel grid and scaled up so each pixel is a crisp square block of the same size. Small limited palette, no anti-aliasing, no gradients, no blur, no text, no letters, no numbers, no labels, no borders around the cells. Each object is centered in its cell and fills most of its 32x32 grid. Keep every design very simple and bold so it is readable at a tiny size: a thick dark outline, flat colors with only one shadow tone, big clear shapes, no fine details such as fingers, belts, buttons, patterns or small accessories. Characters are cute chibi figures facing forward, with a big head about half of the body height, and every character uses exactly the same proportions, size, pose and drawing style. Give each character one strong main color that is clearly different from the others. Draw each weapon as an inventory icon, diagonal from lower left to upper right. Draw the last two as small item icons standing upright. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 4 columns and 4 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 16 pictures:
1. a sword with a pale blue blade with frost patterns
2. a halberd spear with a clear icicle-shaped blade
3. a huge axe with a translucent blue glacier ice blade
4. a staff topped with a crystal glowing in green and violet aurora colors
5. a white bow with snowy owl feathers
6. a short dagger made of a sharp ice crystal
7. a wooden staff with a small warm orange fire burning at the top
8. a curved white dragon fang used as a dagger, with a frosty blue glow
9. a sword with an orange-to-purple sunset colored blade
10. a long spear with a pitch-black spearhead
11. a massive cracked black battle axe with a broken edge
12. a dark blue staff topped with a glowing gold star
13. a black bow wrapped in dark purple shadow
14. a thin dagger with a dark red glowing blade
15. a small glass bottle of bright green sap with a leaf on the cork
16. a large round glass bottle of pale silver-blue liquid with a crescent moon mark
```

## 敵の絵 3（雪原・氷穴・荒野）

保存する名前: `art/raw/enemies3.png`

```text
Create one image with aspect ratio 1:1. Fantasy creature illustrations for a JRPG battle screen. Painterly cel-shaded style with clean bold dark outlines, soft lighting from the upper left, full body visible, facing slightly to the left, centered in its cell with some empty space around it. No ground, no shadow on the floor, no scenery, no text, no frames. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 3 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 9 pictures:
1. a large white wolf of a snowfield with icy blue eyes, snarling
2. a floating ice spirit made of pale blue crystals with a small calm face
3. a big shaggy white yeti with long arms, roaring
4. a tall knight statue made of clear blue ice holding a spear, guarding
5. a young ice dragon with white-blue scales and small wings
6. a huge pale blue frost giant with a beard of icicles and a stone club
7. a great ice dragon with huge fangs, wide frost wings and a crown of ice spikes, menacing
8. a small mischievous dusk imp with bat wings and an orange-purple body
9. a tattered purple hooded wraith ghost of a wasteland with glowing eyes
```

## 敵の絵 4（魔王城）

保存する名前: `art/raw/enemies4.png`

```text
Create one image with aspect ratio 1:1. Fantasy creature illustrations for a JRPG battle screen. Painterly cel-shaded style with clean bold dark outlines, soft lighting from the upper left, full body visible, facing slightly to the left, centered in its cell with some empty space around it. No ground, no shadow on the floor, no scenery, no text, no frames. Leave the last four cells (the sixth to ninth, counted left to right and top to bottom) completely empty magenta. The background of the whole image is one flat pure magenta color (#FF00FF) with no texture and no shading. Do not use magenta or pink anywhere in the pictures themselves. Arrange the pictures in a grid of 3 columns and 3 rows with equal-sized cells separated only by wide magenta gaps. Do not draw any grid lines or frames. Order: left to right, then top to bottom.

Draw these 5 pictures:
1. a knight in black armor made of shadow with a long sword and glowing purple eyes
2. a winged stone gargoyle statue from a castle wall, crouching
3. a tall commander knight in heavy black and dark red armor with a cape and a great lance
4. a skeletal undead dragon with tattered wings and violet ghost fire
5. the demon lord: a tall regal demon with long horns, a dark cloak, a black sword and a twilight purple aura, majestic and menacing
```
