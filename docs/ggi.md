# The .GGI file: the objects' geometry

`/HIRO/HIRO.GGI` is the one file of its kind on the disc, 310,376 bytes, and it holds the meshes of everything the game draws in 3D that is not a block:
the ball, every object a level places, and the things that move, each in its own colours, and after them the sprites and the lettering the game draws flat.

The PAL disc's file is 309,592 bytes and the Japanese disc's file 317,364, each laid out as the US file is, its thirteen header words in the same places, the same seven sections, both model tables at the same bytes and 105 models, and what each changes is read off it below:
the PAL file one model, the jump's arc, the HUD's icons, the title and the copyright notice, the Japanese file six models and the lettering of the menus and the HUD.

It is loaded once at startup rather than per world, which is why the objects look the same in every world while the blocks change.

The game reads it into the buffer at `0x80106000` that the `.SFX` has just been consumed from (`0x80040144`), and hands that address to its parser at `0x80022de0` (`0x80040154`).

`tools/kula_ggi.py` reads the models, the jump's arc and the sprites.

## Settled

**A 13-word header, then seven sections laid end to end from byte 52.**
Words 6 to 12 are the sizes in `u16` of sections 0 to 6, and the seventh boundary lands on the file's end exactly.

Sections 1 to 4 are the same bytes on all three discs.

Words 13 and 14 (8 and 408) place two tables inside section 0, at bytes 60 and 460.

Words 0 to 5 count sprites, by group (below).

**Two model tables, each of `u32` offsets from its own start**, `-1` for absent.
The first has 25 entries of four words; the second 50 models of four rows of four words, `[model][row][slot]`.
That the offsets are relative to the table they sit in, not to the section, is what made the first table's models readable: relative to the section they landed in the middle of the ball.

**In the second table the model index is the object type.**

A row is a level of detail, three of them where the model has any and the fourth row unused, and a slot is the variant the type's varying field picks.

Types with no model of their own, 1, 2, 8, 29 and 30, are the ones drawn on the block's face or not at all:
fire, ice, the clock, the start on a clock and the start, the last two where the ball is, for which the viewer draws the world's ball.

Types 39 to 41 and 48 to 49 all point at the arrow, which reads as a placeholder.

On the PAL disc the arrow, the one model that file changes, is the same fourteen points moved 40 units along the way it points, its top cut into another quad and triangle over the same colours.

The draw of a thing on a block reaches its model through the table as it stands (`0x8002d878`):
word `type × 16 + row × 4 + f3`, the row 2 where the thing's depth passes the farther of the two distances at 292 and 296 of the struct `0x800a5764` points at, 1 where it passes the nearer and 0 otherwise, so a far thing draws a coarser model.

The fruit a level shows is not the one its type names:
the loader rewrites it to the first of the five not yet collected ([motion.md](motion.md)), so LEVEL 1's fruit is type 46, the bananas, where play shows an apple, and on the arcade levels each numbered level shows the next of the five round, which is how the map draws them.

**The first table holds fourteen balls and the things that move.**
Entries 0 to 13 are spheres of radius 100, but for entry 9 at 104, each entry naming the same model three times over.

The game picks among them at `0x80035ff4`:
the world's place for an arcade level, so the ball is thematic, world 0, Hiro, white with coloured panels and world 3, Arctic, white and red;
for a bonus level one of entries 10 to 12, by a counter the start routine steps at every level start since the game was switched on (`0x8003601c`), restarts included, so which one a player meets depends on the path they took;
for a hidden level, which the code numbers mode 2, entry 13, a glass shell of 180 translucent polygons with three shards inside, green, yellow and red, drawn from the same mesh;
and in the Japanese release whichever of the fourteen the player picked.

The Japanese file holds the same fourteen balls byte for byte, its first table's entries 3 to 12 naming the US file's entries 4, 5, 7, 8, 10, 11, 12, 3, 6 and 9;
which of them a world shows there is not settled (below).

The viewer takes the world's ball, the glass one for a level the hidden flag marks, and for a level with no key, the Simon rooms apart, one of the three, in the order of the bonus slots where the level stands in one and the first elsewhere.

Entries 20 to 24 are a three-pointed star, the wheel, a four-pointed star, the hexagonal ball, which wanders, and the corkscrew, types 50, 51, 52, 53 and 56, the wheel and the corkscrew alone at three levels of detail.

The ball's draw and the captivators' draws reach their models through the first table by the same two distances as a thing on a block (`0x8002cd78`, `0x8002c7d8`).

**A model** is a header and three or four blocks:

- `i16 x, z, y` of the model's centre, `u16` bounding radius, an `i16` whose two low bits are the blend its translucent polygons take (-1, 0 or 3), `u16` flags that say how its polygons are drawn (0, 1 or 2, below), then `u32` block offsets, the first of which is 24 or 28 and so says how many there are.
- Polygons: four `u8` vertex indices each, as many as the colour block has records.
- Vertices: `u32 frames, u32 bytes per frame`, then per frame three vertices to a 20-byte group, `x1 z1 x2 z2 x3 z3 y1 y2 y3 pad` as `i16`, unused slots holding `-1`.
  Y is up.
  Every model has one frame except the moving spikes, which have 32.
- Colours:
  `u32 1, u32 bytes`, then 16 bytes per polygon, four corners of `r, g, b, flags`, the flags on the first corner only:
  `0x20` always, `0x10` for a Gouraud polygon, `0x08` for a quad, `0x02` for a translucent one.
  The byte is the command the GPU draws the polygon by, which the renderer hands on as it stands, and its bit 0, which would take a texture raw, is set on no polygon;
  the lowest bit of the first corner's red says whether the polygon is culled where it faces away (below).
- The quad flag alone tells a triangle, whose fourth index says nothing: it is 0 on the spikes and 116 to 120 on the ball's pole.
- Normals, where there is a fourth block and bit 1 of the flags is set: packed like the vertices, unit length 4096.
  Only the balls have them.

**How the game draws a model.**
Each model goes to the GPU as a draw mode whose blend is the `i16`'s two low bits, with dithering off (`0x800533d8`), the polygons linked one after another behind it, and a draw mode that sets blend 0 with dithering on (`0x80053acc`, `0x80053b28`), so a model's own polygons are drawn undithered.

The flags say in what order the polygons go (`0x8005343c`):
at 0 in the order the model holds them, at 1 each by the mean depth of its corners into a table of 64 steps of 16 units about the model's own depth, which the chain runs through from the furthest step to the nearest and, within a step, from the polygon linked last to the one linked first (`0x80053b04`, `avsz3` and `avsz4`, `0x80053da8`), and at 2 in the model's order again with each corner lit by its vertex's normal.

A polygon whose first corner's red is odd is dropped where its first three corners do not run clockwise on the screen (`0x80053530`), which on every model is where it faces away.
All but a few of the opaque polygons are culled so, and of the translucent ones only the glass ball's polygons, so every other translucent polygon is seen from both sides.

A flat polygon is drawn in its first corner's colour and a Gouraud one in each corner's colour, every colour scaled by the light of the face its thing stands on and faded with its depth (`dcpl`).

A translucent polygon meets what is behind it in its model's blend:
half of each, 0, on the gem, the hourglass's glass and the glass ball's shell, and what is behind with a quarter of the polygon added, 3, on the exit's cross and on the hidden exit, which is translucent all over and so shows as a faint green glow.

On the Japanese disc the exit is a sign reading 出口 in place of the cross, 62 quads over 64 vertices, 364 wide and 196 tall, green and red as the cross is, with no translucent polygon and every polygon culled where it faces away.

The hidden exit there is the same quads over the same points, seven of them wound the other way about, in the green exit's colours but for thirteen corners one lower in green, with the first corner's red even on every polygon where the exit's red is odd and every one translucent in blend 3, so no polygon is culled where it faces away and it shows there as a faint green sign seen from both sides.

On the Japanese disc the lethargy pill is grey at all three levels of detail, every colour record changed over the same points, its red a light grey and its yellow a dark grey;
the bouncy pill and the invincibility pill are as the US file has them.

The viewer draws a model as the game does, but at full detail whatever its depth;
it fills a Gouraud polygon with the mean of its corners' colours, sorts by the mean depth itself rather than in the game's 64 steps, and leaves out the fade with depth.

**How the game lays a model out and turns it.**
The renderer takes a vertex's two words as the coprocessor's `x` and `y` and its third as `z`, so what the build ships as `y`, up off the face, is the game's `z`, and the build's `z`, the way a thing points, is the game's `y`.

A thing on a block is drawn by the camera's matrix times its own times a spin:
its own, built as the level loads, lays the model's `z` along the outward normal of its face, its `y` along the face's first tangent turned by its `f2` as a `facing` turns a thing ([level-format.md](level-format.md)), whatever its type (`0x800359ec`), and its `x` along `y × z`, a turn with no mirror in it.

The spin is built from three angles in 4096ths, right-handed turns about the model's own `x`, `y` and `z`, about `z` first and `x` last for the teleporter, the exits and the gem, or about `x` first and `z` last for the coins, the key, the sunglasses, the fruit, the pills, the hourglass and the hedgehog;
the teleporter, the exits and the gem turn about `z` alone, so the first order tells only on the stars and the wandering ball.

The wheel and the corkscrew are laid out as a thing on a block is and spun in the second order, and their draws multiply in, innermost, a second matrix the loader builds for every captivator, a quarter turn about `z`, so that they are turned a quarter before the spin;
the stars and the wandering ball are turned by a spin in the first order alone, in the world's axes, with no face in it.

The ball is laid out from its face and `facing` turned a half about its `x`, so that its own `z` points into the face, and squashed in its own axes before it is turned.
So on the screen, whose `y` runs down, a polygon a thing turns toward the view has its first three corners running clockwise.

**How the game lights a model.**
The draw puts three words of light in each command, and the renderer multiplies every colour by them, 4096 a whole channel and 255 where a channel passes it (`dcpl`).

A thing on a block takes the .TGI header's triple for the shade of its face, the same table and the same three triples its world's textures are shaded with ([tgi.md](tgi.md)), or, on a level the game plays as a bonus level, the triple of the header's second set, at byte 156, 4096 throughout;
so in Hiro a thing on a top shows 0.9, 0.8 and 0.8 of its colours, on the face the world lights most 1.2, 1.1 and 1.1, and on the one it lights least 0.7, 0.6 and 0.6.

While a teleporter's light is lit, its light is taken again times its circuit's triple at `0x800a3308`, 1.5 in the channels its colour lights and 1.25 in the others, and a switch's or an open exit's light twice over, so a lit device's model flashes with its light.

The captivators take 4096 (`0x8003dd0c`), and the ball three words of its own, 4096 in each channel until something it touches tints it.

The ball, drawn by its normals, lights each corner from a light fixed to the camera, to the left, above and in front of it in the measures 1, 4 and 2.

A corner is drawn at between 89 and 255 of 256 of its colour, 89 where it faces away from the light and all of it from where it faces the light nearly squarely.

The viewer lights the ball by that light from its own view, a polygon in the mean of its corners as lit, and in play tints it as the game does.

**No mesh is textured.**
Every polygon is coloured, flat or Gouraud, and nothing in a model names a texture.

**The last section is the sprites and the lettering**, 148 uploads walked by `0x80022fd8` into the US executable's table of 180 twelve-byte descriptors (bpp, whether the upload named a blend, which the HUD's primitives take for their semi-transparency, the GPU's clut and tpage words, the offset within the page, width, height) that the HUD code indexes.

The section opens with a `u32` count of them, 181 on the Japanese file, and each is `i16 bpp, i16 abr`, then `u16 x, y` of its palette in VRAM and `i16 inline, u16 late`, which the one 16-bit upload carries too though it names no palette, the palette's words where a paletted upload's `inline` is 0, then `u16 x, y, w, h` of the image and its pixels where `late` is 0, `w` in pixels and the data padded to four bytes;
every one is a VRAM upload like the artwork's uploads, to the right of the world's textures at `x` 496 and up, but for 22 of the Japanese disc's words, which lie left of that, from `y` 240 down.

Entries 0 to 9 are the five fruit icons grey and lit, in the same order as types 43 to 47;
10 to 16 are seven 64x64 pictures (a purple glow, the ball's stripes, a red disc, an electric blue ball, a shell, two rings of sparks), the sprites of the bursts a pickup and a teleport start ([motion.md](motion.md));
23 to 26 and 126 are the controller's four symbols;
27 to 70 the menus' words, and 132 to 147 the title, the copyright notice, a dot, a red barred circle, the HUD's SCORE and LEVELS and the five letters of BONUS, each grey and lit;
71 to 102 thirty-two 4x3 swatches;
119 and 125 the digits;
122 a single white texel, two pixels by one, that the lethargy pill's flash and fade stretch over the screen ([camera.md](camera.md));
123 and 124 the key icon grey and gold;
and 130 and 131 the two shadows the game draws under the ball and the captivators, a round one and a square one, both taken away from what is behind them ([motion.md](motion.md)).

The header's first six words count the sprites of the first six of these groups, and their running sums, its six bounds (10, 17, 27, 71, 103, 116), are where the groups after the first begin.

On the PAL disc seventeen of the 148 differ:
fifteen are redrawn one to three rows taller at the same width, the ten fruit icons, the two key icons and three more (116 to 118), and the title (132) and the copyright notice (133) are the PAL game's own pictures.

On the Japanese disc the file holds 181 uploads:
the menus' 44 words are 63 at 27 to 89, most of them Japanese lettering, 29 and 30 the US file's 29 and 30 and 77 and 78 its 67 and 68 ten places on, the title, the copyright notice and two of the HUD's words (132, 133, 136 and 137 on the US file) are the Japanese game's own pictures at 151, 152, 155 and 156, fourteen more stand at its end, 167 to 180, and every other sprite is the US picture, at its US place up to 26 and nineteen places on past the words, the shadows at 149 and 150.

Its header's fourth word is 63 for the 63 words, so its bounds are 10, 17, 27, 90, 122 and 135 and the sixth puts its shadows where they stand.

**Section 5, counting from 0, is the jump's arc.**
It opens with a count of 33 and three halfwords of nothing, and holds 32 rows of `i16` height, right and back, where the ball's centre stands on each frame of a jump against where the jump began, in the game's units:
right is 0 throughout, back runs from −47 to −1023, a block and all but one unit of a second, and the height rises from 0 to 458 at the 15th and 16th rows and comes down to −24, with four bytes left at the section's end.

On the PAL disc the section is 172 bytes and holds a count of 28 and 27 rows, back running from −48 to −1024 and the height rising to 411 at the 14th and 15th rows and coming down to 56, with two bytes left;
the Japanese disc's arc is the US one.

The US count falls by one a frame and from 3 straight to nothing, so the jump runs through 30 of the rows and the hop, which takes a row and the next, through 31 ([motion.md](motion.md)).
The PAL count falls by one to nothing, so the PAL hop's last frame reads the row past the section's rows, the two bytes left and the next section's first four, a height of 0, and a PAL hop ends at the face's level where the US hop's 31st row ends it 14 below.

**The scale.**
A block is 512 units: a crumbling block's record keeps its cell times 512, and the spikes and the teleporter, which cover a block's face, are 462 and 486 across.
The ball is radius 100, the exit 266 wide, a coin 186.

## Not settled

**Sections 1 to 3**, 1,920, 8,192 and 8,192 bytes; the two of 8 KB are the size of sixteen 256-colour palettes and are not needed to draw anything above.

Section 4 is twelve bytes of text, `dummy!!!` and two line breaks.

**Which ball a Japanese world shows.**
The Japanese file's first table names the same fourteen balls with entries 3 to 12 in another order, and the word its pick routine reads for the world's place is not traced on that disc, so whether a world there shows the ball the US entry names or the one its own entry names is not read, and the map draws the US order on every disc until it is.
