# The level format

What a level file holds, reading by reading, with what each reading rests on.
Every figure here is computed from `public/map_data.json` or from the disc.
[tgi.md](tgi.md) is the same document for the artwork.

## The lattice

Every level is one zlib record inside its world's `.PAK`, and inflates to the lattice of `u16` cells, a six-byte header, and a table of 256-byte records.
A cell holds `0xFFFF` for empty, one of five block styles below 5, or `5 + i` for a block carrying record `i`.

The lattice is **fixed at 34 x 34 x 34**, and the index is `x*1156 + y*34 + z`.
This was not guessed:
the executable's own level walk at `0x80033f6c`-`0x80034054` is three nested loops each bounded by `slti ..., 34`, stepping the inner pointer by 1, the middle by 34 and the outer by 1156, and reading `lh` against `-1`.
`tools/mips.py` will show it.

`z` is the vertical axis, which the extents confirm: it is the thinnest of the three on 160 of the 230 levels.

**It counts downward**, so the smallest `z` in a level is its highest block and the viewer projects screen up against it.
That came from play: `OBJ LEVEL` puts one block at `z=14` against a floor of 114 at `z=17`, and in the game that block floats above the floor.

**Seen from above with `x` to the right, `y` counts down the page.**
That is the handedness, and no cross-check on the disc can fix it, because a mirror image reads as cleanly as the original; what fixes it is lettering.
`HIDDEN 10`, the last hidden level of the last world, carries 178 blocks of which only 18 are the level;
the other 160 lie flat on `z=32`, the floor of the lattice, 22 blocks below anything the ball can stand on, and spell VERY WELL DONE in block capitals six blocks tall.
It reads that way round and no other, which is also the way LEVEL 1 and LEVEL 2 come out when drawn from play.

The game builds faces for the lattice's inner cells alone:
the face builder at `0x800271d8` walks `x`, `y` and `z` from 1 to 32, so a block at 0 or 33 on any axis is never drawn, counted or stood on, and no level on the disc puts one there.

Level records vary in length only because the record table does, and several plausible-looking size relations fit a handful of levels and then fall apart; the lattice was not read off them.

The check that holds is the one `tools/kula_build.py` asserts on every build, refusing to write if it fails:
a record repeats the coordinates of the cell that points at it, which is what pins the two representations together, and all 5540 pairs in the game agree.
It cannot hold the two readings below, how a record is framed and which face a slot is: the framing leaves the cells in the same order either way, and the check never looks inside a record.

## A record ends with its cell

The six bytes after the lattice are the level header:
a signed 32-bit word that equals the placed-cell count on 79 of the 230 levels, is negative on 16, down to -51, and is unexplained on the rest, and then a `u16` record count.
Its high half is `-1` on exactly the 16 levels where the word is negative and `0` on the other 214, which is what a sign extension looks like and not what a separate flag would, and no level's count reaches the high half.

The game never reads the word.
The level lies at `0x8015e000`, lattice first, which puts the word at `0x80171310`, the record count at `0x80171314` and the first record at `0x80171316`;
the game keeps a pointer to the first record and copies the count into `0x800a562c` (`0x80025bf8`), and no instruction names `0x80171310` or `0x80171312` or reads behind that record through the pointer.
What it counted belongs to the developers' tool and nothing in play depends on it, so the map ships it unnamed and the level writer puts the placed-cell count there ([editor.md](editor.md)).

Then come `count + 1` stretches of 256 bytes, or `count` on the one level of the PAL disc whose file ends at its count.
Read each as *a kind word, six 32-byte slots, 32 bytes never set, 26 of extras, and then the three words of the cell the record stands on*: **the cell closes a record, it does not open the next one.**
The first stretch's cell words are where the header sits, so the first record's slots are not padding.

The last is kind 666 and where its cell would be the disc writes three `0xFFFF`, on all 230 levels of the NTSC-U disc: it stands on no cell.
Its first slot's type and `f2` and `f3` hold a cell, its `f4` and `f5` two numbers, and its `f6` the level's time, which is 99 on 218 of the 230 levels and lower on the other twelve, and the game reads the time alone.

The level's start at `0x80035f5c` takes the record the count points past, and where its kind is 666 multiplies `f6` by 50 into the level's clock at `0x800a573c`, which it sets to 4950, 99 seconds, where the kind is anything else.
Every other walk of the record table stops short of the count, and no other code reaches the record: the other places the executable holds 666 are a menu's states and a sound table.
So the cell and the two numbers are never read.

The two numbers are multiples of 5 on every level, 0 and 0 on 157, and run as far as -1620, and the cell stands on a block on 213 levels, on a block that carries a record on 192.
They do not lay the level's camera, which is the game's rule, not something the level holds ([camera.md](camera.md)).

The PAL disc's BONUS 30 is the one level whose file ends at its count, 30 records and no trailer, so the record the count points past lies beyond the file;
the PAL start routine reads that record all the same, so the level plays with whatever the record beyond its file holds, 99 seconds unless a 666 record is left there.

Framing the stretches the other way round, cell first, passes the check of each record's coordinates, pairs every record with the cell one slot behind it and leaves the 666 record among the level's records, where the reader refuses it.

What settled the framing was play:
under the wrong one LEVEL 2's key read as its first coin, LEVEL 1's two coins sat on the same rail when the game has them on opposite rails, and LEVEL 109's first laser read as its second.
Under the right one every cell of both levels matches what the game shows.

## A record is a block with six faces

The six slots are the six faces of the block, in the order the game numbers directions: **0 is the top (`-z`), then `+x`, `+y`, `-y`, `-x`, and 5 the underside (`+z`).**

A slot is a kind word, a type, eleven fields, a pad, a value and a pad, and a slot whose type is not zero is an object standing on that face.
So a block carries up to six objects, 688 carry two, and since the ball sticks to whichever face it rolls onto a level's objects are on all six, 3485 on tops, 931 on undersides and 1469 on sides;
a block whose top slot is bare is not empty.

The kind word belongs to the block and is set in the first slot only, which is why a face's own kind word reads `-1` and why the same coin turns up under kinds 0, 1, 2 and 3:
those are kinds of block, not of object, and the type is what names the thing.

Three things fix the face order, none of them a guess:

- LEVEL 1 and LEVEL 2 put everything in slot 0 and everything on top.
- `HIDDEN 10` puts all eighteen of its objects in slot 3, and in play the ball rolls on the `-y` face of its frame:
  the lettering below is a wall ahead, VERY is up and it reads left to right, which no other face gives.
- A laser's `type` is the direction from its own block to the far end of the beam, on all 123 and on the 37 kind-5 records with the same layout, which is where the numbering of the six comes from.

A fourth check runs on the disc alone:
an object on a face cannot sit inside the neighbouring block, and under this order 8 of the 5885 objects on blocks of kinds 0 to 3 do, against 94 for the best of the other 719 permutations.

Four kinds keep words of their own in their first slots in place of what stands on a face, a laser (8) and a moving platform (5) in the first two and a crumbling block (6) and a vanishing block (7) in the first alone.
A laser names its two ends in the first and keeps its circuit in the second, a moving platform names the two ends of its run in the first and keeps which end it is at, its length and its speed in the second, kind 6 keeps a fixed-point copy of its own cell in the first, three words that are 512 times its coordinates on all 435, though the game writes 512 over its first word at load and counts that down once the block breaks, and kind 7 keeps where in its cycle it starts in its first field ([motion.md](motion.md)).

**What stands on their other slots is never taken in play, and neither is anything on kind 9**:
every walk the game makes over the records for the things on them, the loader's numbering, the start's walk at `0x800360cc`, the ball's contact and the draw at `0x80039254`, takes a record of a kind below 5 and no other, so an object on a platform, a crumbling, vanishing or laser block or the settings record is never numbered, drawn or collected.

The game reads the types in a vanishing block's other slots all the same, for a captivator that walks:
whether one may walk over a block is asked of the type in the block's slot for the face it walks on, so the file's type there decides it on any face of a vanishing block but its top, as on any face of a plain block, though no level on the disc brings a captivator to such a face ([motion.md](motion.md)).

`tools/kula_faces.py` reports what every slot in the game holds.

The disc keeps 112 objects on the other slots of those four kinds, on 33 levels, and they read as what an editor leaves behind:
80 are a fire or a type 4 alone in the second slot of a crumbling or vanishing block, every other word of the slot -1;
every exit, hidden exit, start and boost button among the rest has a twin on a plain block near it, LEVEL 80's exit two blocks along from the one on the vanishing block, LEVEL 130's start three blocks from the one on its vanishing block, FINAL 18's button on the block next to its crumbling one;
and the pickups among them, a coin on BONUS 16, a gem on FINAL 11, three keys on FINAL 13, an hourglass and two coins on LEVEL 94 and a fruit on LEVEL 134, all stand on crumbling blocks.

Kind 9 is the last record on 160 levels and the one kind no lattice cell ever names, so the engine's walk does not reach it either; its slots hold objects too, 55 of them on 43 levels.

Its first slot the loader reads as the level's settings (`0x80027b2c`):
a type of 1 marks a hidden level, which the code numbers mode 2 and draws with the glass ball and every block face half-transparent, and it is 1 on exactly the ten;
a first field of 1 turns round how invisible blocks show ([motion.md](motion.md) has what it turns), on LEVEL 106 to 108, 110 and 111, SIMON 9 and HIDDEN 8.

A slot has no position of its own; it is a face of the block the record stands on.
51 records are zeroed past the first slot, which puts a lattice-shaped `(0, 0, 0)` in every slot of them, and a rule that takes any position in `0..33` for a placed entity reads 255 phantom objects out of exactly that, 51 in each of five slots, an even spread that passes for a symmetry confirming the rule.

## Blocks and the things on them

**A lattice value below `firstRecord` and a record's kind word are the same enumeration**:
0 is a plain block, 1 fire, 2 ice, 3 invisible, 4 the acid block, and a block with something standing on it keeps its kind in the record instead of the cell.

The loader reads a cell's style as its kind (`0x8002df84`) and paints the block by the kind, so a style is not a texture ([tgi.md](tgi.md)).

The game has **30 distinct object types** in its levels and two more in the developers' object catalogue, `OBJ LEVEL`, alone, and names none of them.
What stands on a face is named by the model the game draws for it ([ggi.md](ggi.md)) and what it does in play, and play gives the points:
coins at 250, 500 and 750 by the value of their one varying field, gems 2975, keys 1000, fruit 2500, an hourglass 1190, sunglasses 500 and a crumbling block 50.

The hourglass scores differently on the other two discs, read off their executables:
the PAL disc's hourglass turns the clock round from 4999 ticks rather than 5999 and scores 990 at most, and the Japanese disc's hourglass turns it round from 7199 and scores nothing.

Syonyx's Roll Away walkthrough (GameFAQs, 2006) states a maximum score for 209 levels, and by those points the disc's total is that maximum on 193 of them, which is what says that everything on those can be collected;
it never scores higher than the disc holds.
On the other 16 the disc holds more: play collects everything on five of them, and on the other 11 something cannot be collected.

A level with no key, the Simon rooms apart, scores 50 for every block the ball rolls onto, the first time, and the game counts the blocks it builds as it builds them:
a block of the plain, fire, ice, acid, crumbling or vanishing kinds, or a laser's own block, which the loader has made a plain one of by then, at the lattice's inner coordinates 1 to 32, with at least one face built.
So an invisible block is not one of them, nor a block sealed on every side or a platform, and the map counts the same way.

The points live in `annotations.json`, because the levels do not hold them, and so does the best score on each of the 11, as the level's `score` with a note naming what is out of reach.

`python3 tools/kula_score.py` prints each level's total beside its curated score, on the disc of the release it is named, and fails where a curated score is not below the total it stands for.

Type 42's 1550 points is the one points value that rests on the executable rather than play, the hourglass's values on the other two discs apart, since only the object catalogue holds one;
[annotations.md](annotations.md) gives what each name and value rests on, entry by entry.

**A level with no key plays as a bonus level, by its keys and not by its slot.**
The loader counts the keys, every slot of type 31 on a record of a kind below 5, and writes the level's mode word:
1 where there are none and 0 otherwise, then 2 where the settings record, kind 9, carries a type of 1 in its first slot, the hidden flag, and last 0 again where the game's mode word is 1, the Simon rooms' mode.

Nothing else writes the level's word, and the two words are two:
the game's word names the game being played, 1 in the Simon rooms, and the level's word names the level's own mode, 0 the arcade's mode, 1 a level with no key and 2 a hidden level, which the deaths' penalty ([motion.md](motion.md)) and the ending's view ([camera.md](camera.md)) read.
The start routine at `0x80035fbc` sets a second flag from the same count outside the Simon rooms.

The mode is presentation, the deaths' penalty apart, a death or a time-out leaving the level's score at nothing in a mode past the arcade's mode ([motion.md](motion.md)):
the second set of textures, the bonus song (`0x80040678`), the key icons off and the blocks-left meter on, no level number on the pause screen, and the level that follows, which is the slot last saved on entering a bonus or hidden level rather than the next one.
The second flag is the play:
with it set the game marks the blocks the ball stands on, 50 for each the first time, ends the level with the last of them ([motion.md](motion.md)), and gives the ball one of the three bonus balls ([ggi.md](ggi.md)).

A level with no key and an exit has the exit's face marked open from the first frame, since the marking asks only that the key count be zero (`0x8002c150`), but the ball cannot leave by it:
the game tests the exits only while the second flag is clear, so such a level ends only by its blocks.
The exit also keeps the red model and the slower turn the loader gives every exit, which only the last key changes ([motion.md](motion.md)).

The word for the level's slot in its pack is read by the menus, the HUD and the level advance alone:
nothing the ball, the loader, the faces or the scoring do looks at it, so a level with no key plays as a bonus level in a numbered slot and a level with a key plays as an arcade level in a bonus slot.

A level is wider than its lattice.
A `kind 8` record spans a beam between two cells it names in its own fields:
on all 123 in the game the pair differs on exactly one axis, the type is the direction to the far end, one field gives the axis and another says whether the beam starts lit, and no block ever stands between the two ends.

The beam's colour is a word of the record's second slot, a circuit number the switches and teleporters of that colour share, 0 yellow, 1 blue, 2 green, 3 red;
LEVEL 109 lines five of them up as red, yellow, green, yellow, red and the word reads `3, 0, 2, 0, 3`, and LEVEL 98's three lasers and three switches read the same three numbers.

**64 of the 246 ends are cells the lattice leaves empty**, and the game stands a block on each anyway:
the routine at `0x80035a70` walks the records at load, and for each kind 8 writes style 0 into the lattice at both ends and `-2` into every cell between, a value no level file holds.
`OBJ LEVEL` shows it in play, carrying one lattice block above its floor where the game draws two, joined by a beam.
So a level's `placed` in `public/map_data.json` counts the lattice and the lattice alone.

A moving platform (kind 5) has the same layout:
its `type` is the direction it sets off in, the first three of its cells are the end of the run lower along the axis and the next three the end higher, and its second slot holds which end it is at, how many blocks long it is, 2 or 3, laid from its cell along the positive way of the axis its first field names, and its speed, 30 a frame on all 37, which the loader scales by 50/60;
the routine at `0x80032af4` runs it, and [motion.md](motion.md) has the numbers.

Only a platform's first block has a cell in the lattice: the other 40, on 25 levels, stand on cells the file leaves empty.
So what the viewer counts as a level's blocks is every block in play, the lattice's blocks, the empty ends of a beam and the rest of a platform.

## The fields of an object

A slot is sixteen words, and the map names each by its place in the slot, counting the kind word as 0:
the type is word 1, the eleven fields are `f2` to `f12`, which ship as the list `f`, and the value is `f14`, which ships as `v`.

The fields were once numbered from 5, the place they had when the record was read cell first, and the commits before "Number a slot's fields by their word in the slot" use those numbers, each three more than its number here.
Words 13 and 15 hold only `-1` or `0` on the disc, in all 34,200 slots, and the build leaves them out; the game writes to both as it plays.

What each means is read per type:
`annotations.json` names the field that tells a type's variants apart (`by`), the one that holds the way it points (`facing`) and the one that says whether a switched device starts on (`state`).

A `facing` field is not one of the six direction numbers:
it takes 1 to 4 and turns the thing a quarter turn at a time about the inward normal of its face, from a first tangent that is the world's `+y` laid onto the face, the world's up on the `+y` face and the world's down on the `-y` face.
LEVEL 62's arrows fixed the top in play, one arrow of each value, pointing +y, -x, -y and +x;
LEVEL 106's arrows fixed three sides, its `+x` arrows reading 2 and pointing up, its `-x` arrows reading 4 and pointing up, its `+y` arrows reading 1 and pointing up, which one first tangent could not give and the two above give exactly.

The executable's own tables of the six faces, the one the loader lays the things on a block by and the captivators' own (`0x8003f98c`), lay the same first tangents, and play has fixed five of the faces, the `-y` face among them:
LEVEL 68's three arrows on a `-y` face, reading 3, point up under it in the game as they do on the map.

Two fields are the same for every type that has them.

**`f5` numbers a level's pickups, on the disc.**
It is set on exactly the pickup types, key, the two pills, hourglass, gem, coin, sunglasses, the five fruit and the two catalogue-only types 34 and 42, and on nothing else, and within a level of the NTSC-U disc it runs 0 to n-1 with no repeats on 223 of the 228 levels that have any.
The five with a repeat are BONUS 16, LEVEL 94, LEVEL 134, FINAL 11 and FINAL 13, and on each one of every pair that shares a number stands on a crumbling block, which the game never walks:
the editor numbered them and the block was changed under them after, and with those left out no level on the map repeats a number.

The game does not play by the disc's numbers in any case: the loader at `0x80035998` numbers the objects it walks afresh, in the order it meets them.
The 30 pickups whose number is unset, all on BONUS 30 with their `f9`, `f10` and `f14` unset too, get one the same way, on the NTSC-U and Japanese discs;
the PAL disc's BONUS 30, a level of its own, numbers its 25 pickups, and The Cutting Room Floor records BONUS 30 as the one arcade level rebuilt between the PAL and the NTSC release.

**The start is the last slot of type 30 or 29 the loader meets** walking the records of kinds below 5 and their six slots (`0x80036100`):
it stands the ball off that face, turned by the slot's `f2` the way an arrow is, and where the type was 29 writes 8 into the slot (`0x8003627c`), so the ball starts on a clock.
ARCTIC's LEVEL 58 and Hell's LEVEL 136 do, each with no type 30 at all, and in play both start the ball on a clock.
Every level has one start the game reaches; LEVEL 130's second start, on a vanishing block, is one it never walks.

**`f4` on a teleporter or a switch is its circuit's starting state**, 1 for on and 2 for off, and it is the same bit the laser record keeps for whether its beam starts lit.
On every level that has lasers and switches or teleporters of one colour, the two agree, no exceptions across LEVEL 93, 97, 98, 101, 103, 104, 105, 109, 124, 136 and 149, FINAL 3, 6, 10, 18 and 20 and the nine copies of OBJ LEVEL.
The draw lights a teleporter, a switch or an exit while its `f4` is 1 ([motion.md](motion.md)).

**A switch flips a list, and a teleporter names where it sends the ball.**
Both keep a link, a word that is a record's index times sixteen plus a face, with face 6 naming a laser's own record.

A switch's `f7` starts its list:
a switch or a teleporter on it has its `f4` turned from 1 to 2 or back and names the next in its `f6`, and a laser has its lit flag, the first slot's `f3`, turned from 1 to 0 or back and names the next in word 7 of its second slot;
-1 ends the list ([motion.md](motion.md) has when a switch is thrown).

On every level each switch's list is exactly the switches, teleporters and lasers of its colour, itself among them, 104 switches in all, and since a colour starts on or off as one, a press turns the whole colour over.

A teleporter whose `f4` is 1 puts the ball on the face its `f7` names, at that record's cell, facing the way the `f2` of the teleporter there says ([motion.md](motion.md) has when it sends).
The routine that faces it is the one that faces the ball at the start (called there at `0x80036114`), which turns the heading for an `f2` of 2, 3 or 4 alone, so an `f2` of 0 heads as a 1 does.

All 147 name a teleporter of their own colour, and a colour's teleporters on a level send the ball round one ring:
55 pairs, 18 that name themselves, two in each copy of OBJ LEVEL, and four longer rings, LEVEL 68's three blue and five yellow, LEVEL 70's three green and BONUS 23's eight red teleporters, each gone round one way.

## Level numbers and world names

The game numbers its levels straight through the worlds (`LEVEL 1`-`LEVEL 150`) and keeps the bonus and hidden levels and the lesson in the same packs, and the finals and the Simon rooms in packs of their own, all under their own names.

Those names are in the level records and the game never shows them for a numbered level:
the pause screen's number comes from the routine at `0x800478dc`, which computes the world's place times fifteen plus the slot plus one, and times two plus 151 for The Final.
So Atlantis's `LECEL 94` plays as LEVEL 94, and Hell, whose records say 135 to 138 and then skip to 140, plays as 136 to 150.

World ids are the disc's directory names (`HIRO`, `ATLANT`, ...), and that is all the game has:
the executable's only mention of a world is the path it loads the pack from, so the disc supplies no player-facing world name at all.

## The levels no menu asks for

A world's pack holds twenty slots: 0 to 14 are the numbered levels, 15 to 17 the bonus ones, 18 the hidden one, and 19 the slot no menu asks for.

Slot 19 is `OBJ LEVEL` in every world but the first on the US and Japanese discs, where the first holds the Japanese release's tutorial, and in every world on the PAL disc, which has no LESSON.

**`OBJ LEVEL`** ships in nine of the ten worlds, identical every time, in all ten on the PAL disc, and never appears in the game.
It is the developers' object catalogue:
36 objects and nine records of the kinds that are their own thing on a flat floor, covering **23 of the 30 object types the levels place** and the two that stand nowhere else.
Everything on it stands on top, so walking it once in an emulator names most of the game's vocabulary and says nothing about faces.

**Any level is a cheat away.**
Aris Efraimidis's GameShark codes name the three words the game loads a level from, two that take the world, 0 to 9 in pack order, and one the slot within it.

An emulator cheat that sets those reaches any of the 200 without touching the disc, and `python3 tools/kula_warp.py --cheat --level /HELL/HELL.PAK#18` prints it in the form DuckStation takes and in the words of whichever of the three discs it is given, together with, on this disc and the PAL disc, a second cheat that frees the camera to orbit the level the way the Japanese release's Select button does ([camera.md](camera.md));
this disc's word that frees it is from The Cutting Room Floor.

The words of the PAL and the Japanese disc are read off each executable where its pause screen numbers the level (`0x80048048`, `0x80046cd8`) and where the level's start reads the world (`0x8003684c`, `0x8003635c`, this disc's `0x80035ff4`).

The developers had a shorter route still:
Left, Up, Right, Down, Square, Triangle, Circle, Cross on the pad arms a loader that takes a level over the console's serial port, and the code is still in the shipped build.
