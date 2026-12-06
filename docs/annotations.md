# What the curated names rest on

[`public/annotations.json`](../public/annotations.json) is what the map says about the things the game leaves numbered: a name, the points a pickup scores, whether a thing is a hazard, what a raw field holds, a level's best score where the disc holds more than can be collected, a world's name where the disc cuts its directory short, and a note for whoever is looking at the map.

This file is why each of those is believed, one section per entry under the entry's key, and a unit test fails when an entry has no section here or a section names no entry. The note says what a thing is and does; the reasons stay here. A type the file does not name shows on the map as its number, and `python3 tools/kula_kinds.py` writes the per-type contact sheets the naming started from.

A name rests on what the game draws for its number and on what the thing does in play: a kind wears the texture the loader paints it with ([tgi.md](tgi.md)), a type is the model the mesh file keeps under its number ([ggi.md](ggi.md)) or the paint the loader gives its face, and a section adds what the executable says.

The points rest on play, and so does each level's `score`, the best score play reaches where the disc holds more than can be collected; type 42's points rest on the executable instead, since only the object catalogue holds one, and so do the hourglass's points on the PAL and Japanese discs (type 35).

Syonyx's Roll Away walkthrough (GameFAQs, 2006) states a maximum score for 209 levels, and on 193 of them it is the disc's total, which is what says that everything on those can be collected; of the other 16, play collects everything on LEVEL 128, BONUS 29, BONUS 30, FINAL 12 and FINAL 13, and each of the other 11 curates its `score` ([level-format.md](level-format.md) has the arithmetic).

The regional differences the notes mention were read off the three discs' images, slot by slot, and The Cutting Room Floor's Roll Away page, which the About credits, first named most of them, missing the exit the PAL disc's LEVEL 143 lacks, the crumbling block the Japanese disc's HIDDEN 2 loses, the green its LEVEL 133's moved gem takes, the third coin its BONUS 28 loses and the Lesson the PAL disc has none of.

An entry marked `hazard` is one that can cost the ball its life, and its section says what shows it.

The things that travel share one routine for it: the loader puts every type 50 to 53 and 56 into one table (`0x8003b678`), and once a frame the ball's routine tests the ball against every entry in it (`0x8003d570`, called at `0x8003679c`) and on a hit sets it dying with the cause the game keeps for them (`0x80036814`), the wandering ball's reach being the shorter.

The notes call that capturing the ball, a word taken from the captivators' name, and use it for all of them and for type 42's brown form, since all set the same cause.

No hazard harms the ball while the invincibility pill lasts (type 34).

## Worlds

A world is named by its directory on the disc, which is all the game has for it ([level-format.md](level-format.md)), and an entry here gives the one directory the disc cuts short its full name, in the capitals the ids are shown in, so the sidebar's list keeps one form.

### world ATLANT: ATLANTIS

Every world's finals pack is its directory's name with FI added, `ATLANTFI.PAK`, and the disc's ISO 9660 names run to eight characters, so a directory's name runs to six: the other nine worlds' names fit, and Atlantis, the one name of the ten that does not, is cut to ATLANT.

The world's artwork is blue water and riveted metal with portholes, and the archives of the game's textures and music and the players' guides all name the world Atlantis, where the executable, the box and the manual name no world at all.

## Block kinds

### kind 0: Block

The plain block, style 0 in the lattice and kind 0 in a record: every block that is none of the others ([level-format.md](level-format.md)).

### kind 1: Fire block

The lattice's style 1 and a record's kind 1 are the same thing, the second being a fire block with something standing on it, and the loader paints both with the fire texture ([tgi.md](tgi.md)).

It is a hazard: in play the ball swells and reddens on it and burns on the third fire square in a row.

The code heats the ball on fire, by 40 a frame and by 600 at a time besides, and past 2000 sets it dying with a cause of its own rather than the captivators' cause (`0x8003ab40` to `0x8003ac14`), which is why the notes say it burns.

### kind 2: Ice block

Style 2 in the lattice, kind 2 in a record, painted with the ice texture ([tgi.md](tgi.md)), and in play the ball slides across it.

Most of the game's 668 ice blocks are in Arctic and Hell, 244 and 233.

### kind 3: Invisible block

Style 3 in the lattice, kind 3 in a record.

More than half of the game's 1245 invisible blocks are in Haze, 705 of them.

That rolling over one in a bonus level scores nothing, which the map's totals count on, rests on the executable: the walk that counts a bonus level's blocks takes the plain, fire, ice, acid, crumbling and vanishing kinds and not this one ([level-format.md](level-format.md)).

How one shows rests on the executable: [motion.md](motion.md) has the routine. It is hidden and lights up only within a block of the ball, and on the seven levels whose settings record carries a first field of 1 it is the other way round, seen everywhere and fading out as the ball comes within three and a half blocks, gone within two and a half, which is the note's "only from far away". The sunglasses show them all.

### kind 4: Acid block

One cell in each copy of OBJ LEVEL and nowhere else.

The loader paints it with the green splat, the fifteenth model of the artwork's table, and on OBJ LEVEL in play it is the green block.

The name was what it looks like until play settled it: the ball melts on it with the game calling out ACID!, which makes it a hazard.

### kind 5: Moving platform

A block that travels between two cells named in its own fields, on one axis, and back.

The record's type is the direction from its block to the far end, and its tail keeps a fixed-point copy of where it is; [motion.md](motion.md) has the rest of the record and the pause at each end.

`f2` is the axis, as the direction number of its positive way, 1, 2 or 5, and `f4` to `f6` and `f7` to `f9` are the two ends, the lower along the axis first on all 37 ([level-format.md](level-format.md)).

LEVEL 71 carries the game's first moving platform.

### kind 6: Crumbling block

LEVEL 16 carries the game's first kind 6, fifteen of them, painted with the cracked stone ([tgi.md](tgi.md)), and in play each scores 50.

The record keeps its position in `f2` to `f4`, 512 times its own cell on all 435, which the game does not use ([motion.md](motion.md)).

### kind 7: Vanishing block

LEVEL 76 carries the numbered levels' first kind 7, though BONUS 15, which comes before it in play, carries thirteen.

The record's `f2`, 0 to 3, is its phase, where in the cycle the block starts, which [motion.md](motion.md) decodes.

### kind 8: Laser

A beam between two cells, named in the record's own fields rather than drawn between blocks that happen to line up. It runs on one axis on all 123 in the game, and no block ever stands between its ends.

The record's type is the direction from its own block to the far end, one of the six the game numbers, its `f2` the axis and `f4` to `f9` the two ends, as on a moving platform and the lower first on all 123, and the slot after its own holds its circuit: the colour of the beam, and of the switch and teleporter that share it.

At load the engine's routine at `0x80035a70` writes a plain block into the lattice at both ends and marks every cell between as beam, which is why 64 of the 246 ends are cells the level file leaves empty and the game stands a block on anyway.

That a beam starts switched off is the record's own flag, `f3`, 1 where the beam starts lit and 0 where it starts dark, which agrees with the switches of its colour on every level ([level-format.md](level-format.md)).

In play a beam burns the ball the moment it reaches it, which makes it a hazard.

### kind 9: Level settings

The last record on 160 levels, and the one kind no lattice cell ever names, so the engine's walk over the level does not reach it.

The loader reads its first slot as the level's settings:

- A type of 1 marks a hidden level, which draws its blocks half-transparent and the glass ball, and is 1 on exactly the ten.
- A first field of 1 turns round how invisible blocks show, on LEVEL 106 to 108, 110 and 111, SIMON 9 and HIDDEN 8, which kind 3 has.

The record stands on an empty cell on 114 of the 160. Its other slots hold objects like any block's slots, 55 of them on 43 levels, which the walk does not reach either. So the slots read as a block deleted in the editor with its faces left as they were, and the build ships the record without them.

[level-format.md](level-format.md) has the addresses.

## Object types

### type 1: Fire

The loader paints the face with the fire block's own texture ([tgi.md](tgi.md)).

LEVEL 38 is a start block and four blocks two squares out, each with fire on four faces and fire-free on two.

It is a hazard for the fire block's reasons.

### type 2: Ice

The loader paints the face with the ice block's own texture ([tgi.md](tgi.md)).

LEVEL 47 carries the game's first seventeen ice patches, as well as six ice blocks.

The game reads a patch as ice for the roll as for the chill. The ball's read of the block under it writes one word for what it stands on, 2 for a kind-2 block (`0x800378bc`) and, for a plain block, the type of the slot on the face it stands on (`0x80037944`, `0x8003794c`), so 2 for a patch there, and the roll's predicate (`0x80030e2c` to `0x80030e38`) and the hazards' ice case (`0x8003aab0`) ask that word, not the block's kind ([motion.md](motion.md)).

### type 5: Teleporter

LEVEL 66 carries the game's first two teleporters.

The colour is `f3`, the circuit number the lasers and switches use: LEVEL 68's teleporters are yellow and blue and read 0 and 1, LEVEL 70's yellow, red and green teleporters read 0, 3 and 2.

`f4` says whether it starts on, 1 for on and 2 for off: the draw lights a teleporter while it is 1 ([motion.md](motion.md)), and on every level with lasers of the same colour the field agrees with whether the beams start lit ([level-format.md](level-format.md)).

`f7` is its destination: the teleporter's routine reads it at `0x8003a6e4` as the record and face of the teleporter the ball comes out of, on all 147 one of the same colour, and where three or more share a colour on a level they send the ball round a ring, one way ([level-format.md](level-format.md)).

`f2` is its facing, the way the ball faces as it comes out of this one: once the teleporter's routine has the destination it reads that teleporter's `f2` (`0x8003a724`) and faces the ball by it through the routine that faces the ball at the start (`0x80038178`, called at `0x8003a734` and by the start's routine at `0x80036114`), so it counts in the quarter turns the start and the arrows do, and the loader turns the teleporter itself by the same field, as it turns every object its table knows (`0x800359ec`, into `0x80039ec0`). It is 1 to 4 on all 147, and unlike the start's facing it has not been checked in play.

### type 7: Exit

One on each of 190 levels, and none on the 30 bonus and 10 Simon levels, which have no exit to reach; the disc keeps a second on three of them and a third on one of those, LEVEL 94, on records the game never walks ([level-format.md](level-format.md)).

LEVEL 1's, LEVEL 2's and HIDDEN 10's exits stand on the cells and faces the map draws them on.

On the Japanese disc the exit's two models are a sign reading 出口 in place of the cross, 62 quads over 64 vertices and 364 wide, green and red as the cross is and with no translucent polygon, read off its mesh file ([ggi.md](ggi.md)), and the red and the green are its two variants there as on the US disc, so the sign turns green as the cross does and its note there says what the player sees.

### type 8: Clock

LEVEL 56 carries the game's first seven clocks, painted with the clock's face ([tgi.md](tgi.md)); the clock LEVEL 136 starts you on is the start itself, type 29, which the loader makes a clock of.

### type 9: Switch

LEVEL 84 carries the game's first switch; LEVEL 98's red, green and blue switches read 3, 2 and 1 in `f3`, the same circuit numbers its three lasers carry.

The field after the colour is the circuit's starting state, 1 for on and 2 for off, and agrees with the lasers and teleporters of that colour on every level.

That a switch turns every laser and teleporter of its colour on and off rests on the code: a press walks a list its `f7` starts (`0x8003a388`) and turns over each thing on it, and on every level the list is exactly the switches, teleporters and lasers of the switch's colour ([level-format.md](level-format.md)).

### type 10: Boost button

LEVEL 26 carries the game's first three boost buttons.

### type 11: Moving spikes

LEVEL 40 carries the game's first two moving spikes, and LEVEL 41 six.

`f3` takes four values, which is where in the cycle each one starts, its phase ([motion.md](motion.md)).

They are a hazard while up: the ball's code at `0x8003b0d0` sets it dying on a type 11 whose `f4` is 1, which the cycle sets as the spikes rise and clears as they retract.

### type 12: Spikes

LEVEL 4 carries the game's first four spikes.

They are a hazard: the ball's code at `0x8003b02c` sets it dying on a type 12 under it.

### type 26: Hidden exit

Ten levels carry one, one in each world, and the disc keeps a second on two of them, LEVEL 25 and LEVEL 82, on records the game never walks.

LEVEL 132's hidden exit is the one the NTSC release puts out of reach.

On the Japanese disc the hidden exit is the exit's sign again, the same 62 quads over the same points, seven wound the other way about, in the green exit's colours to within one of green, with no polygon culled where it faces away where the exit's every polygon is, and every one translucent in the blend that adds a quarter, read off its mesh file ([ggi.md](ggi.md)), so it shows as a faint sign seen from both sides where the US disc's hidden exit shows a faint cross, which is what its note there says.

### type 28: Arrow

LEVEL 61 carries the game's first twelve arrows.

`f2` takes 1 to 4, a quarter turn each on the face: on a block's top they point +y, -x, -y and +x, which LEVEL 62's arrows in play fixed, one of each; [level-format.md](level-format.md) has the sides.

### type 29: Start on a clock

Two in the game, on LEVEL 58 and LEVEL 136 (`LEVEL 135` on the disc), and each level's only start.

The routine that places the ball at `0x80036100` takes a type 29 like a type 30, faces the ball by the same field, and then makes the slot a clock, type 8, at `0x8003627c`, so the ball starts on a clock, and both starts were checked in play.

The face is painted with the clock's face, as any clock is.

### type 30: Start

The block and face the ball starts on, checked in play on LEVEL 1, LEVEL 2 and HIDDEN 10.

One on each of 228 levels; the other two start the ball on a clock instead, type 29.

`f2` is the way the ball faces, in the quarter turns the arrows use: LEVEL 1's start reads 3, which is -y, and the first coin is two blocks that way.

The game picks the ball's design by the world's place from the fourteen the disc holds ([ggi.md](ggi.md)).

### type 31: Key

One to six a level on the disc: 61 levels with one, 92 with two, 31 with three, four with four, one with five and one with six. HIDDEN 10's fifth key stands on its settings record and three of FINAL 13's keys on crumbling blocks, records the game never walks, so in play HIDDEN 10 asks for four and FINAL 13 for three.

LEVEL 1's and LEVEL 2's keys are on the cells the map draws them on, and HIDDEN 10's four keys are on the face.

### type 32: Lethargy pill

Named for what it does in play: its mode word makes the play loop wait two blanks a pass, so the ball and everything else run at half pace while the screen rocks ([motion.md](motion.md), [camera.md](camera.md)).

The echo its note gives rests on the sound call, which sends every voice it keys on while the pill's mode word stands to the reverb the loader lays out as libspu's hall ([sound.md](sound.md) "The hall under the lethargy pill").

LEVEL 10 carries the game's first four lethargy pills.

How long it lasts rests on the code: its case sets the word at `0x800ba338` to 360 (`0x800387d4`), and the ball's routine, which the play loop runs once a pass, takes 2 off it a pass (`0x8003b388`) and 4 ticks off the clock with it (`0x8003b390`, through `0x8003b468`), testing the word before it counts it down, so the pill lasts 181 passes, six seconds at two blanks each, and costs 724 ticks beyond the clock's own ticks, 14.5 of its seconds at fifty ticks to the second ([motion.md](motion.md)), which the note gives as about fifteen.

On the PAL disc the pill's case sets the word to 300 (`SCES_010.00`, `0x80039050`) and the ball's routine takes 2 off it and 4 ticks off the clock a pass as the US one does (`0x8003bc04`, `0x8003bc10`), so the pill lasts 151 passes, six seconds at two blanks each of a fiftieth, and costs 604 ticks, about twelve of that disc's seconds at fifty ticks to the second, which its note gives.

On the Japanese disc the pill's model is recoloured at all three levels of detail, every colour record changed over the same points, its red to a light grey and its yellow to a dark grey, read off its mesh file ([ggi.md](ggi.md)), and its case sets the same 360 while the ball's routine takes the same 2 off it and 4 ticks off the clock a pass (`SCPS_100.64`, `0x80038d94`, `0x8003b81c`, `0x8003b828`), so the pill lasts the 181 passes and costs the 724 ticks the US one does, about twelve of that disc's seconds at sixty ticks to the second, which its note gives with the grey named.

Play runs the pill by the PAL executable's reading on the PAL disc and by the US executable's reading on the other two, the Japanese disc's own reading being the same word ([viewer.md](viewer.md)).

### type 33: Bouncy pill

LEVEL 86 carries the game's first bouncy pill, and LEVEL 88 has two.

### type 34: Invincibility pill

Nine in the game, one in each copy of OBJ LEVEL, so it is catalogue stock the levels never use.

The name rests on play: taken on OBJ LEVEL, it sets the ball flashing in colours, and while it does nothing harms it, not the spikes, the moving spikes, the stars, the rolling stone, the corkscrew or fire.

The code says the same. The ball's contact walk at `0x80038548` sends it to its case at `0x80038804`, which scores nothing, sets the word at `0x800ba340` to 840 and takes the pill off its face; the loader sets that word to -1 (`0x80035df8`), and the ball's routine counts it down by one a frame back to -1 (`0x8003b2f8`), so the pill lasts 14 s.

On the PAL disc the pill's case sets the word to 700 (`SCES_010.00`, `0x800390d0`) and the ball's routine counts it down by one a frame back to -1 as the US one does (`0x8003bb7c` to `0x8003bb88`), so the pill lasts the same 14 s, 701 frames at fifty.

Every path that sets the ball dying first tests that the word is -1: the laser's beam (`0x8003a960`), fire (`0x8003ab64`, `0x8003abc8`), the acid block (`0x8003acbc`), the spikes (`0x8003b050`), the moving spikes (`0x8003b108`), the things that travel (`0x80036760`) and type 42's brown form (`0x800386d8`). While the word runs, the same routine also sets the bouncy pill's word at `0x800ba33c` to -1 and the lethargy pill's word at `0x800ba338` to 0 (`0x8003b324` to `0x8003b358`), and in play it cancels both pills.

The colours come from the ball's draw: while the word is not -1 a counter steps by 100 round 8192 and each channel of the ball's light is raised by three times the sine of it over a turn of its own, red first, green a quarter round on and blue a quarter after that ([motion.md](motion.md) "What harms the ball").

### type 35: Hourglass

LEVEL 6 carries the game's first hourglass.

The code turns the clock round and scores by what it leaves: the ball's contact walk at `0x80038548` sends it to its case at `0x80039048`, which writes 5999 less the clock back as the clock and adds 10 for every whole second of the new clock, 50 ticks each ([motion.md](motion.md)), so taken with s whole seconds left it leaves 119 − s seconds and scores 1190 − 10·s, 1190 with less than a second left, which is the most it can score and what the map counts each at.

Play had put the rule at 1200 less twelve a second, rounded to the nearest 10, from a few counts; the code's rule is what the figures the note gives rest on.

On the PAL disc the hourglass's case (`SCES_010.00`, `0x800398cc` to `0x8003994c`) writes 4999 less the clock back and adds the same 10 for every whole second of the new clock, 50 ticks each, so taken with s whole seconds left it leaves 99 − s seconds and scores 990 − 10·s, 990 with less than a second left, which is the most it can score there and what the map counts each at under that release.

On the Japanese disc the hourglass's case (`SCPS_100.64`, `0x80039684` to `0x80039708`) writes 7199 less the clock back and never touches the score, so taken with s whole seconds left, 60 ticks each on that disc, it leaves 119 − s seconds and scores nothing, which is what the map counts each at under that release.

Play turns and scores the hourglass by the rules of the disc shown as the level's clock stands, which the start fills by that disc's rules and play's opening starts where the game's clock stands at its first read of the pad ([motion.md](motion.md)).

A take as soon as the ball can move is on the frame of that first read, the first frame after the opening on which the ball's contact walk runs, as the game's contact walk first runs on its first read after the fly-in ([motion.md](motion.md)).

On a 99-second level the clock then stands at 4880 ticks on the US disc, 4879 on the PAL disc and 7070 on the Japanese disc, whose start fills such a level's clock to 7140, so the take leaves 1119 ticks and scores 220 on the US disc, 120 ticks and 20 on the PAL disc and 129 ticks and nothing on the Japanese disc.

Taken with a tick left it scores 1190 on the US disc, 990 on the PAL disc and nothing on the Japanese.

The notes count a take from the ball's first move, the earliest a take can come, rather than from the timer's reading, since the HUD shows one more than the whole seconds its clock holds and differs by disc, 82 at that move of a 99-second level on the US disc, 98 on the PAL disc and 118 on the Japanese, so a reading names a moment on one disc alone where the first move is one moment on all three.

The notes put that take on a level of the usual length, since 84 of the US disc's 92 levels with an hourglass run 99 seconds and the other 8 run 20 to 35, where a take as soon as the ball can move scores 1010 down to 860 on that disc and 810 down to 660 on the PAL disc.

### type 36: Gem

It scores 2975 in play whatever the colour, the figure the ball's contact walk adds for it, which the hedgehog's section lists (type 42).

The colour is `f3`: LEVEL 5's blue gems read 0, LEVEL 64's one green gem 1, and the red ones of LEVEL 77, 103 and 118 read 2.

### type 37: Coin

Three tiers, told apart by `f3`, which score 250, 500 and 750 in play, the three figures the ball's contact walk adds for a coin, which the hedgehog's section lists (type 42).

LEVEL 1's and LEVEL 2's coins are the 250 kind and read bronze in play; LEVEL 112's thirteen and HIDDEN 10's eight coins, which show gold, are the 750 kind; the middle tier is the blue one, on BONUS 15 and HIDDEN 5 among others. The three colours are the models' own colours ([ggi.md](ggi.md)).

### type 38: Sunglasses

LEVEL 113 carries the numbered levels' first three sunglasses, though HIDDEN 6, which comes before it in play, carries one.

Each scores 500 in play ([motion.md](motion.md) has the timer it starts).

### type 42: Hedgehog

Nine in the game, one in each copy of OBJ LEVEL, so it is catalogue stock the levels never use.

The name rests on its two models, one for each form, a spiny creature with two eyes, brown in the form that captures the ball and green and smaller in the one that is collected ([ggi.md](ggi.md)), and on how it goes, running round its block's centre, a lap in 0.82 s while brown and in 11 s while green ([motion.md](motion.md)).

What it does is in the code. Its `f5` is set as on every pickup ([level-format.md](level-format.md)), and the ball's contact walk at `0x80038548`, which sends a type 27 to 47 through the table at `0x80010238`, gives it a case of its own at `0x800386a4` that reads its form, `f3`, which changes every 2.6 s ([motion.md](motion.md)).

In the green form, 1, it adds 1550 to the score at `0x800a53c8`, the word the same walk adds a key's 1000 points, a gem's 2975 points, a coin's 250, 500 or 750 points and a fruit's 2500 points to, and the walk's tail takes it off its face.

In the brown form, 0, it stays, and sets the ball dying with the cause a captivator's touch sets (`0x80036814`), which makes it a hazard.

### type 43: Fruit

One placement in the game, on LEVEL 83.

Its model is the apple.

### type 44: Fruit

Five in the game, each on a level without the common fruit type, and it scores 2500 in play like the rest.

Its model is the watermelon.

### type 45: Fruit

Three in the game, each on a level without the common fruit type, one of them HIDDEN 9, which the Japanese release removed.

Its model is the pumpkin.

### type 46: Fruit

The common fruit: one on each of 151 levels, and a second on LEVEL 134 on a crumbling block the game never walks.

The fruit of LEVEL 1 and LEVEL 2 stands on the cell the map draws this on.

Its model is the bananas, but in play LEVEL 1 shows an apple and each numbered level after it the next fruit round apple, watermelon, pumpkin, bananas and strawberry, which is how the map draws the numbered levels ([ggi.md](ggi.md)).

Which fruit a level shows in play is progress rather than data. While a run is on, with Play on through the levels, the level holds the first of the five the run has not yet banked instead, as the game places it, so a fruit missed comes round again on the next level.

### type 47: Fruit

One placement in the game, on LEVEL 19, a level without the common fruit type.

Its model is the strawberry.

### type 50: Captivator, slow

LEVEL 132 sends the ball through a gap between twelve of them as they move around, LEVEL 141 past a group of four travelling in a line.

That it is the thinner star with three long points was seen in play beside type 52, and it is the slower of the two, walking a block in 0.66 s where type 52 swings 1.17 blocks either way and back in 1.29 s ([motion.md](motion.md)); `f2` is its direction.

In play, touching it costs the ball its life, and the lost life is what restarts the level. It is a hazard by the routine the things that travel share.

### type 51: Rolling stone

Drawn as the wheel the disc keeps beside the stars.

LEVEL 51 carries the game's first rolling stone, and LEVEL 52 four.

It rolls round a course of its own, turning where it cannot go on ([motion.md](motion.md)), and in play touching it costs the ball its life. It is a hazard by the routine the things that travel share.

### type 52: Captivator, quick

LEVEL 22 carries the game's first seven quick captivators.

That it is the fuller star with four short points was seen in play beside type 50, and it is the quicker of the two ([motion.md](motion.md)); `f2` is its direction.

In play, touching it costs the ball its life, and the lost life is what restarts the level. It is a hazard by the routine the things that travel share.

### type 53: Captivator, wandering

LEVEL 81 carries the game's first seven wandering captivators, and the way one shakes before it moves tells which way it will go ([motion.md](motion.md)). It has no direction field.

Its walk is the same on every play of a level, which play on OBJ LEVEL showed and the game's dice explain, seeded as the level starts and drawn from by nothing else while the ball stands still ([motion.md](motion.md)).

In play, touching it costs the ball its life, as the rolling stone does. It is a hazard by the routine the things that travel share.

### type 56: Captivator, bouncing

LEVEL 45 carries the numbered levels' first six bouncing captivators, though HIDDEN 3, which comes before it in play, carries nine.

LEVEL 122's corkscrews go up in sequence, which is what `f3`, four-valued, reads as: its phase ([motion.md](motion.md)).

In play, touching it costs the ball its life. It is a hazard by the routine the things that travel share.

Its hit test reads the position its bounce writes, so a ball under it is within reach only about each landing and a ball jumping over it only while it is up ([motion.md](motion.md)), which is what the note's advice rests on.

## Levels

### /HIRO/HIRO.PAK#19: LESSON

Aris Efraimidis's GameShark codes found it, and `python3 tools/kula_warp.py --cheat --level /HIRO/HIRO.PAK#19` prints the cheat that reaches it.

On the PAL disc HIRO's slot 19 holds the catalogue, byte for byte the other nine worlds' copy, so that disc has no LESSON, read off its image.

On the Japanese disc the slot holds the LESSON byte for byte as the US disc does, read off the two images.

That the Japanese release's main menu lists it is from The Cutting Room Floor's Roll Away page.

It carries 22 of the game's 32 object types, several of them many times over.

### /HILLS/HILLS.PAK#19, /INCA/INCA.PAK#19, /ARCTIC/ARCTIC.PAK#19, /COWBOY/COWBOY.PAK#19, /FIELD/FIELD.PAK#19, /ATLANT/ATLANT.PAK#19, /HAZE/HAZE.PAK#19, /MARS/MARS.PAK#19, /HELL/HELL.PAK#19: OBJ LEVEL

The name is what it holds: one of nearly every object in the game on a flat floor, identical in the nine worlds that ship it on the US and Japanese discs and in all ten on the PAL disc, read off the three images, and no way to it in play.

Walked once in an emulator, each object names itself; `tools/kula_objlevel.py` writes the floor plan, and `tools/kula_warp.py --cheat` prints the emulator cheat that reaches it.

### /HILLS/HILLS.PAK#15: BONUS 4

The best score in play. The disc holds 3500 more, the twelve coins on the corners of the lowest ring: they and the four gems inside that ring cannot both be had, and the gems score more.

On the Japanese disc the twelve coins are gone, the top faces of the three blocks at each corner of the ring at z=22, read off its image, and its total is the best score here, so everything on it can be collected there and the score is taken away.

### /HILLS/HILLS.PAK#18: HIDDEN 2

The best score in play: it leaves one of the ten crumbling blocks, and takes the coin under the exit block, which the Japanese release removes. The disc holds 50 more.

On the Japanese disc the coin under 17,15,14, the exit block, and the crumbling block at 17,17,15, the lowest of the ten, are gone, read off its image, and play on that disc collects everything on the level, so no score is curated there.

### /HILLS/HILLSFI.PAK#0: FINAL 3

From The Cutting Room Floor's Roll Away page.

On the PAL disc a fruit stands on the top face of 16,17,12, two blocks from the blue teleporter on 16,19,12 and the one fruit in the finals on any disc, read off the three images, and the notes call it a fruit since the map draws its type by its model, the bananas, on a final (type 46).

The teleporter is left with nothing to reach because the ice on 15,18,12 and 17,18,12 slides the ball past the turn onto 16,17,12, the block the fruit stood on, so the teleporter at 16,19,12 is the only way there.

### /INCA/INCA.PAK#9: LEVEL 40

The best score in play. The disc holds 100 more, two crumbling blocks that cannot be reached.

The Japanese executable's table of the score its end screen asks of each level to call it perfect holds the same figure, 8675, at the level's index (`SCPS_100.64`, `0x80075758`, word 39).

### /FIELD/FIELD.PAK#7: LEVEL 83

The best score in play. The disc holds 150 more, three crumbling blocks on the top level that cannot be broken by any means.

The Japanese executable's table of the score its end screen asks of each level to call it perfect holds the same figure, 4650, at the level's index (`SCPS_100.64`, `0x80075758`, word 82).

### /FIELD/FIELD.PAK#15: BONUS 16

The redesign is from The Cutting Room Floor's Roll Away page.

On the Japanese disc the thirteen blocks at z=21 with x 11 to 14 and y 15 to 19, the six moving spikes, the two gems and the four coins on them are gone, read off its image.

### /FIELD/FIELD.PAK#16: BONUS 17

The best score in play. The disc holds 4475 more, the gem and two gold coins on whichever end block is reached last, since touching the last block ends a bonus level before anything on it can be collected.

On the Japanese disc each end block, 3,17,17, 17,3,17, 17,31,17 and 31,17,17, carries one blue gem, on the outward face of 17,3,17, 17,31,17 and 31,17,17 and on the `+y` side of 3,17,17, where the US and PAL discs' carry a coin on top, a coin on the outward face, a lethargy pill on each other side and a gem beneath and no gem on any side, read off the three images, and play on that disc collects everything on the level, so no score is curated there.

### /FIELD/FIELD.PAK#18: HIDDEN 6

From The Cutting Room Floor's Roll Away page.

On the Japanese disc the coin under 8,15,15, the exit block, and the platforms at 6,13,15 and 12,15,19 are gone, read off its image.

What the platforms are for: once the exit is open the boost button lands the ball on the exit, and the platforms are the way to the coin under it.

### /ATLANT/ATLANT.PAK#3: LEVEL 94

The best score in play. The disc holds 50 more, a crumbling block that is out of reach.

The Japanese executable's table of the score its end screen asks of each level to call it perfect holds the same figure, 9975, at the level's index (`SCPS_100.64`, `0x80075758`, word 93).

The hourglass and two gold coins on the crumbling blocks are left out because the game never walks what stands on a crumbling block ([level-format.md](level-format.md)).

### /ATLANT/ATLANT.PAK#11: LEVEL 102

The best score in play. The disc holds 750 more, a gold coin inside one of the rings that cannot be reached.

On the PAL disc it holds 750 more, the same coin, the score moving with the hourglass's points there (type 35).

On the Japanese disc the coin under 23,19,19 is gone, read off its image, so everything on it can be collected there and the score is taken away.

### /HAZE/HAZEFI.PAK#1: FINAL 16

The best score in play. The disc holds 30500 more: ten of the eleven gems on the ring at y=28, which cannot be left once reached, and a gold coin.

On the PAL disc it holds 30500 more, the same gems and coin, the score moving with the hourglass's points there (type 35).

On the Japanese disc it holds 30500 more, the same gems and coin, the score moving with the hourglass's points there (type 35).

### /MARS/MARS.PAK#10: LEVEL 131

The regional difference is from The Cutting Room Floor's Roll Away page, which also calls the coin unreachable; in this release it is not. It is the blue coin on the -x face of the ice block at 7,16,21, and it was collected in play for the level's full 12,290 points, everything the disc holds.

On the Japanese disc 7,16,21 is a plain block with ice on its five other faces and an arrow on its `+x` face, and the coin is gone, read off its image.

### /MARS/MARS.PAK#11: LEVEL 132

That the hidden exit at 14,19,18 cannot be reached once it has appeared rests on the walkthrough, which finds no way to it.

The regional history is from The Cutting Room Floor's Roll Away page.

On the PAL disc the exit is gone and nothing else of the level changes, read off its image, and with LEVEL 143's exit gone too that disc has no way into HIDDEN 9 or HIDDEN 10.

On the Japanese disc the exit is gone the same way and LEVEL 134 has Mars's exit instead, read off its image, so that disc has a hidden exit for each of its ten hidden levels.

### /MARS/MARS.PAK#12: LEVEL 133

From The Cutting Room Floor's Roll Away page.

On the Japanese disc the gem on the top face of the fire block at 15,18,24 is gone and a green one stands on the top face of the plain block at 22,11,24, where the US one is red, read off its image.

### /MARS/MARS.PAK#13: LEVEL 134

The second fruit, on the `+y` face of the crumbling block at 17,16,20, is left out because the game never walks what stands on a crumbling block ([level-format.md](level-format.md)).

On the Japanese disc a hidden exit stands on the underside of 15,16,20, Mars's one there, read off its image.

### /MARS/MARS.PAK#16: BONUS 26

The best score in play. The disc holds 8925 more, three gems on the outward faces of the three-by-three wall of blocks at the level's `+x` edge, which only the bouncy pill reaches and which the pill then keeps you from collecting.

The three stand on the `+x` face of 21,13,20, 21,15,20 and 21,17,20, the middle row of that wall's nine blocks, and face away from the rest of the level, which lies at `-x` of them.

The fourth gem on that wall's `+x` side, on 21,15,23, is one the best score collects.

On the Japanese disc the three gems are gone, read off its image, and its total is the best score here, so everything on it can be collected there and the score is taken away.

### /MARS/MARS.PAK#18: HIDDEN 9

From The Cutting Room Floor's Roll Away page.

On the PAL disc the level is the US one, read off its image, and no level of that disc has the exit that leads here, LEVEL 132's exit being gone.

On the Japanese disc the fruit on the `-x` face of 9,18,15 is gone, read off its image, and LEVEL 134's exit leads here.

### /HELL/HELL.PAK#7: LEVEL 143

The exit is the one type 26 on the level, on the underside of the block at 17,5,17, on the US and Japanese discs, and the PAL disc's LEVEL 143 lacks it, read off the three images.

With LEVEL 132's exit missing on that disc too, the PAL disc's eight hidden exits leave HIDDEN 9 and HIDDEN 10 unreachable there.

On the PAL disc the exit is gone and nothing else of the level changes, read off its image.

### /HELL/HELL.PAK#14: LEVEL 150

The best score in play. The disc holds 50 more, the one crumbling block it leaves standing.

On the PAL disc it holds 50 more, the same crumbling block, the score moving with the hourglass's points there (type 35).

On the Japanese disc it holds 50 more, the same crumbling block, the score moving with the hourglass's points there (type 35).

The Japanese executable's table of the score its end screen asks of each level to call it perfect holds that disc's figure, 21250, at the level's index (`SCPS_100.64`, `0x80075758`, word 149).

### /HELL/HELL.PAK#15: BONUS 28

The best score in play. The disc holds 1000 more, the two coins on top of the first platform, a face that cannot be reached.

On the Japanese disc the coins on the top faces of 18,19,12 and 19,17,12 and the one under 17,17,12 are gone, read off its image, and with the two top coins gone everything on it can be collected there, so the score is taken away.

### /HELL/HELL.PAK#17: BONUS 30

From The Cutting Room Floor's Roll Away page.

Its thirty pickups are the only ones in the game without a pickup number.

On the PAL disc the slot holds another level altogether, read off its image, with an hourglass, sunglasses and a fruit where the US and Japanese level has none, and its file ends at its count with no trailer, so its time is the 99 seconds the game gives it ([level-format.md](level-format.md) has the routine).

The PAL disc's level is the earlier one, the game having been made in Sweden and released in Europe first, which is why the notes call the US and Japanese level the rebuild.

### /HELL/HELL.PAK#18: HIDDEN 10

The 160 blocks of lettering lie flat on z=32, the floor of the lattice and 22 blocks below the playable structure. The other 18 are a frame standing in the xz plane, and everything the level places, the start, the exit, four keys, eight gold coins and four gems, stands on its `-y` face ([level-format.md](level-format.md) has how the lettering fixed the handedness).

On the PAL disc the level is the US one, read off its image, and no level of that disc has the exit that leads here, LEVEL 143's exit being gone.
