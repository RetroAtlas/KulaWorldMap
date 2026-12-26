# What the curated names rest on

[`public/annotations.json`](../public/annotations.json) is what the map says about the things the game leaves numbered:
a name, the points a pickup scores, whether a thing is a hazard, what a raw field holds, a level's best score where the disc holds more than can be collected, a world's name where the disc cuts its directory short, and a note for whoever is looking at the map.

This file is why each of those is believed, one section per entry under the entry's key.
The note says what a thing is and does; the reasons stay here.
A type the file does not name shows on the map as its number, and `python3 tools/kula_kinds.py` writes the per-type contact sheets the naming started from.

A name rests on what the game draws for its number and on what the thing does in play:
a kind wears the texture the loader paints it with ([tgi.md](tgi.md)), a type is the model the mesh file keeps under its number ([ggi.md](ggi.md)) or the paint the loader gives its face, and a section adds what the executable says.

The points rest on play, and so does each level's `score`, the best score play reaches where the disc holds more than can be collected;
type 42's points rest on the executable instead, since only the object catalogue holds one, and so do the hourglass's points on the PAL and Japanese discs (type 35).

Syonyx's Roll Away walkthrough (GameFAQs, 2006) states a maximum score for 209 levels, and on 193 of them it is the disc's total, which is what says that everything on those can be collected;
of the other 16, play collects everything on LEVEL 128, BONUS 29, BONUS 30, FINAL 12 and FINAL 13, and each of the other 11 curates its `score` ([level-format.md](level-format.md) has the arithmetic).

The regional differences the notes mention were read off the three discs' images, slot by slot, and The Cutting Room Floor's Roll Away page, which the About credits, first named most of them, missing the exit the PAL disc's LEVEL 143 lacks, the crumbling block the Japanese disc's HIDDEN 2 loses, the green its LEVEL 133's moved gem takes, the third coin its BONUS 28 loses and the Lesson the PAL disc has none of.

An entry marked `hazard` is one that can cost the ball its life, and its section says what shows it.

The things that travel share one routine for it:
once a frame the ball's routine tests the ball against every type 50 to 53 and 56 on the level, and on a hit sets it dying with the cause the game keeps for them.

The notes call that capturing the ball, a word taken from the captivators' name, and use it for all of them and for type 42's brown form, since all set the same cause.

## Worlds

A world is named by its directory on the disc, which is all the game has for it ([level-format.md](level-format.md)), and an entry here gives the one directory the disc cuts short its full name, in the capitals the ids are shown in, so the sidebar's list keeps one form.

### world ATLANT: ATLANTIS

Every world's finals pack is its directory's name with FI added, `ATLANTFI.PAK`, and the disc's ISO 9660 names run to eight characters, so a directory's name runs to six:
the other nine worlds' names fit, and Atlantis, the one name of the ten that does not, is cut to ATLANT.

The world's artwork is blue water and riveted metal with portholes, and the archives of the game's textures and music and the players' guides all name the world Atlantis, where the executable, the box and the manual name no world at all.

## Block kinds

### kind 0: Block

The plain block, style 0 in the lattice and kind 0 in a record: every block that is none of the others ([level-format.md](level-format.md)).

### kind 1: Fire block

The loader paints it with the fire texture ([tgi.md](tgi.md)).

It is a hazard: in play the ball swells and reddens on it and burns on the third fire square in a row.

The code keeps a cause of its own for a ball that burns, rather than the captivators' cause, which is why the notes say it burns ([motion.md](motion.md)).

### kind 2: Ice block

The loader paints it with the ice texture ([tgi.md](tgi.md)), and in play the ball slides across it.

### kind 3: Invisible block

How one shows rests on the executable ([motion.md](motion.md)):
it lights up only within a block of the ball, and on the seven levels whose settings record carries a first field of 1 it is the other way round, seen everywhere and fading out as the ball comes near, which is the note's "only from far away".

### kind 4: Acid block

One cell in each copy of OBJ LEVEL and nowhere else.

The loader paints it with the green splat ([tgi.md](tgi.md)), and on OBJ LEVEL in play it is the green block.

The name was what it looks like until play settled it: the ball melts on it with the game calling out ACID!, which makes it a hazard.

### kind 5: Moving platform

[motion.md](motion.md) has the pause at each end.

`f2` is the axis, as the direction number of its positive way, 1, 2 or 5, and `f4` to `f6` and `f7` to `f9` are the two ends of its run, the lower along the axis first on all 37 ([level-format.md](level-format.md)).

### kind 6: Crumbling block

It is painted with the cracked stone ([tgi.md](tgi.md)), and in play each scores 50.

The record keeps its position in `f2` to `f4`, 512 times its own cell on all 435, which the game does not use ([level-format.md](level-format.md)).

### kind 7: Vanishing block

The record's `f2`, 0 to 3, is its phase, where in the cycle the block starts, which [motion.md](motion.md) decodes.

### kind 8: Laser

`f2` is the axis and `f4` to `f9` the beam's two ends, as on a moving platform and the lower first on all 123, and the slot after the record's own holds the circuit, the colour of the beam and of the switch and teleporter that share it.

That a beam starts switched off is the record's own flag, `f3`, 1 where the beam starts lit and 0 where it starts dark, which agrees with the switches of its colour on every level ([level-format.md](level-format.md)).

In play a beam burns the ball the moment it reaches it, which makes it a hazard.

### kind 9: Level settings

The loader reads the record's first slot as the level's settings, a type of 1 marking a hidden level and a first field of 1 turning round how invisible blocks show, as kind 3 has it ([level-format.md](level-format.md)).

The record stands on an empty cell on 114 of the 160 levels that have one.
Its other slots hold objects like any block's slots, which the game's walk over the level does not reach, so they read as a block deleted in the editor with its faces left as they were, and the build ships the record without them.

## Object types

### type 1: Fire

The loader paints the face with the fire block's own texture ([tgi.md](tgi.md)).

It is a hazard for the fire block's reasons.

### type 2: Ice

The loader paints the face with the ice block's own texture ([tgi.md](tgi.md)).

The game reads a patch as ice for the roll as for the chill ([motion.md](motion.md)).

### type 5: Teleporter

The colour is `f3`, the circuit number the lasers and switches use: LEVEL 68's teleporters are yellow and blue and read 0 and 1, LEVEL 70's yellow, red and green teleporters read 0, 3 and 2.

`f4` says whether it starts on, 1 for on and 2 for off ([level-format.md](level-format.md)).

`f7` is its destination, the record and face of the teleporter the ball comes out of, on all 147 one of the same colour ([level-format.md](level-format.md)).

`f2` is its facing, the way the ball faces as it comes out of this one:
the game faces the ball by the field as it faces it at the start, so it counts in the quarter turns the start and the arrows do, and the loader turns the teleporter itself by the same field.
It is 1 to 4 on all 147, and unlike the start's facing it has not been checked in play.

### type 7: Exit

LEVEL 1's, LEVEL 2's and HIDDEN 10's exits stand on the cells and faces the map draws them on.

On the Japanese disc the exit's two models are a sign reading 出口 in place of the cross, green and red as the cross is ([ggi.md](ggi.md)), and the red and the green are its two variants there as on the US disc, so the sign turns green as the cross does and its note there says what the player sees.

### type 8: Clock

The loader paints the face as a clock ([tgi.md](tgi.md)).

### type 9: Switch

LEVEL 98's red, green and blue switches read 3, 2 and 1 in `f3`, the same circuit numbers its three lasers carry.

`f4` is the circuit's starting state, 1 for on and 2 for off ([level-format.md](level-format.md)).

That a switch turns every laser and teleporter of its colour on and off rests on the code:
a press walks a list its `f7` starts and turns over each thing on it, and on every level the list is exactly the switches, teleporters and lasers of the switch's colour ([level-format.md](level-format.md)).

### type 10: Boost button

[motion.md](motion.md) has how it launches the ball.

### type 11: Moving spikes

`f3` takes four values, which is where in the cycle each one starts, its phase ([motion.md](motion.md)).

They are a hazard while up: the game sets the ball dying on one whose `f4` is 1, which the cycle sets as the spikes rise and clears as they retract ([motion.md](motion.md)).

### type 12: Spikes

They are a hazard: the game sets the ball dying with one under it ([motion.md](motion.md)).

### type 26: Hidden exit

Ten levels carry one, one in each world, and the disc keeps a second on two of them, LEVEL 25 and LEVEL 82, on records the game never walks.

On the Japanese disc the hidden exit is the exit's sign again, in the green exit's colours, every polygon of it translucent and none culled where it faces away ([ggi.md](ggi.md)), so it shows as a faint sign seen from both sides where the US disc's hidden exit shows a faint cross, which is what its note there says.

### type 28: Arrow

`f2` takes 1 to 4, a quarter turn each on the face, which LEVEL 62's arrows in play fixed, one of each ([level-format.md](level-format.md)).

### type 29: Start on a clock

The game takes a type 29 for the start as it takes a type 30, faces the ball by the same field, and then makes the slot a clock, type 8, so the ball starts on a clock, and the two in the game, on LEVEL 58 and LEVEL 136, were both checked in play.

### type 30: Start

The block and face the ball starts on, checked in play on LEVEL 1, LEVEL 2 and HIDDEN 10.

`f2` is the way the ball faces, in the quarter turns the arrows use: LEVEL 1's start reads 3, which is -y, and the first coin is two blocks that way.

### type 31: Key

It scores 1000 in play, the figure the code adds for it, which the hedgehog's section lists (type 42).

HIDDEN 10's fifth key stands on its settings record and three of FINAL 13's keys on crumbling blocks, records the game never walks, so in play HIDDEN 10 asks for four and FINAL 13 for three.

LEVEL 1's and LEVEL 2's keys are on the cells the map draws them on, and HIDDEN 10's four keys are on the face.

### type 32: Lethargy pill

Named for what it does in play: the ball and everything else run at half pace while the screen rocks ([motion.md](motion.md), [camera.md](camera.md)).

The echo its note gives rests on the sound call, which sends to a reverb every voice it keys on while the pill slows the game ([sound.md](sound.md) "The hall under the lethargy pill").

How long it lasts rests on the code:
it lasts 181 passes of the game's loop, six seconds at two blanks each, and costs 724 ticks beyond the clock's own ticks, 14.5 of its seconds at fifty ticks to the second ([motion.md](motion.md)), which the note gives as about fifteen.

On the PAL disc it lasts 151 passes, six seconds at two blanks each of a fiftieth, and costs 604 ticks, about twelve of that disc's seconds at fifty ticks to the second, which its note gives.

On the Japanese disc the pill's model is grey ([ggi.md](ggi.md)), and it lasts the 181 passes and costs the 724 ticks the US one does, about twelve of that disc's seconds at sixty ticks to the second, which its note gives with the grey named.

### type 33: Bouncy pill

[motion.md](motion.md) has how it makes the ball bound, and for how long.

### type 34: Invincibility pill

The name rests on play:
taken on OBJ LEVEL, it sets the ball flashing in colours, and while it does nothing harms it, not the spikes, the moving spikes, the stars, the rolling stone, the corkscrew or fire.

The code says the same:
the laser's beam, fire, the acid block, the spikes, the moving spikes, the things that travel and type 42's brown form each set the ball dying only while the pill is not running.

It scores nothing and lasts 14 s ([motion.md](motion.md)), and while it runs it ends the bouncy and the lethargy pill, both of which it cancels in play too.

It stands only on the copies of OBJ LEVEL ([level-format.md](level-format.md)), so it is catalogue stock the levels never use.

### type 35: Hourglass

The code turns the clock round and scores by what it leaves ([motion.md](motion.md) has it, with what a take as soon as the ball can move scores on each disc):
taken with s whole seconds left, counted at 50 ticks each and not at the HUD's 60, it leaves 119 − s seconds and scores 1190 − 10·s, 1190 with less than a second left, which is the most it can score and what the map counts each at.

On the PAL disc, taken with s whole seconds left, it leaves 99 − s seconds and scores 990 − 10·s, 990 with less than a second left, which is the most it can score there and what the map counts each at under that release.

On the Japanese disc, taken with s whole seconds left, it leaves 119 − s seconds and never touches the score, which is why the map counts each at nothing under that release.

The notes count a take from the ball's first move, the earliest a take can come, rather than from the timer's reading, since the HUD shows one more than the whole seconds its clock holds and differs by disc, 82 at that move of a 99-second level on the US disc, 98 on the PAL disc and 118 on the Japanese, so a reading names a moment on one disc alone where the first move is one moment on all three.

The notes put that take on a level of the usual length, since 84 of the US disc's 92 levels with an hourglass run 99 seconds and the other 8 run 20 to 35, where a take as soon as the ball can move scores 1010 down to 860 on that disc and 810 down to 660 on the PAL disc.

### type 36: Gem

It scores 2975 in play whatever the colour, the figure the code adds for it, which the hedgehog's section lists (type 42).

The colour is `f3`: LEVEL 5's blue gems read 0, LEVEL 64's one green gem 1, and the red ones of LEVEL 77, 103 and 118 read 2.

### type 37: Coin

Three tiers, told apart by `f3`, which score 250, 500 and 750 in play, the three figures the code adds for a coin, which the hedgehog's section lists (type 42).

LEVEL 1's and LEVEL 2's coins are the 250 kind and read bronze in play;
LEVEL 112's thirteen and HIDDEN 10's eight coins, which show gold, are the 750 kind;
the middle tier is the blue one, on BONUS 15 and HIDDEN 5 among others.
The three colours are the models' own colours ([ggi.md](ggi.md)).

### type 38: Sunglasses

Each scores 500 in play ([motion.md](motion.md) has the timer it starts).

### type 42: Hedgehog

The name rests on its two models, one for each form, a spiny creature with two eyes, brown in the form that captures the ball and green and smaller in the one that is collected, and on how it goes, running round its block's centre, a lap in 0.82 s while brown and in 11 s while green ([motion.md](motion.md)).

What it does is in the code ([motion.md](motion.md)), which reads its form, `f3`, as the ball reaches it.

In the green form, 1, it adds 1550 to the score and is taken off its face, as a pickup is.

The same walk adds a key's 1000 points to that score, a gem's 2975, a coin's 250, 500 or 750 and a fruit's 2500, which the points of those entries rest on beside play.

It stands only on the copies of OBJ LEVEL ([level-format.md](level-format.md)), so it is catalogue stock the levels never use.

In the brown form, 0, it stays, and sets the ball dying with the cause a captivator's touch sets, which makes it a hazard.

### type 43: Fruit

Its model is the apple.

### type 44: Fruit

It scores 2500 in play like the rest, the figure the code adds for a fruit, which the hedgehog's section lists (type 42).

Its model is the watermelon.

### type 45: Fruit

Its model is the pumpkin.

### type 46: Fruit

The fruit of LEVEL 1 and LEVEL 2 stands on the cell the map draws this on.

Its model is the bananas, but in play LEVEL 1 shows an apple and each numbered level after it the next fruit round apple, watermelon, pumpkin, bananas and strawberry, which is how the map draws the numbered levels ([ggi.md](ggi.md)).

Which fruit a level shows in play is progress rather than data.

### type 47: Fruit

Its model is the strawberry.

### type 50: Captivator, slow

That it is the thinner star with three long points was seen in play beside type 52, and it is the slower of the two ([motion.md](motion.md)); `f2` is its direction.

In play, touching it costs the ball its life, and the lost life is what restarts the level.
It is a hazard by the routine the things that travel share.

### type 51: Rolling stone

Drawn as the wheel the disc keeps beside the stars.

It rolls round a course of its own, turning where it cannot go on ([motion.md](motion.md)), and in play touching it costs the ball its life.
It is a hazard by the routine the things that travel share.

### type 52: Captivator, quick

That it is the fuller star with four short points was seen in play beside type 50, and it is the quicker of the two ([motion.md](motion.md)); `f2` is its direction.

In play, touching it costs the ball its life, and the lost life is what restarts the level.
It is a hazard by the routine the things that travel share.

### type 53: Captivator, wandering

The way one shakes before it moves tells which way it will go ([motion.md](motion.md)).
Its `f2` is a facing, but the dice draw each move from the four ways about it, so it does not tell which way one will go, and the entry names no `facing`.

Its walk is the same on every play of a level, which play on OBJ LEVEL showed and the game's dice explain, seeded as the level starts and drawn from by nothing else while the ball stands still ([motion.md](motion.md)).

In play, touching it costs the ball its life, as the rolling stone does.
It is a hazard by the routine the things that travel share.

### type 56: Captivator, bouncing

LEVEL 122's corkscrews go up in sequence, which is what `f3`, four-valued, reads as: its phase ([motion.md](motion.md)).

In play, touching it costs the ball its life.
It is a hazard by the routine the things that travel share.

Its hit test reads the position its bounce writes, so a ball under it is within reach only about each landing and a ball jumping over it only while it is up ([motion.md](motion.md)), which is what the note's advice rests on.

## Levels

### /HIRO/HIRO.PAK#19: LESSON

Aris Efraimidis's GameShark codes found it, and `python3 tools/kula_warp.py --cheat --level /HIRO/HIRO.PAK#19` prints the cheat that reaches it.

On the PAL disc HIRO's slot 19 holds the catalogue, byte for byte the other nine worlds' copy, so that disc has no LESSON, read off its image.

On the Japanese disc the slot holds the LESSON byte for byte as the US disc does, read off the two images.

That the Japanese release's main menu lists it is from The Cutting Room Floor's Roll Away page.

It carries 22 of the 30 object types the levels place ([level-format.md](level-format.md)), several of them many times over.

### /HILLS/HILLS.PAK#19, /INCA/INCA.PAK#19, /ARCTIC/ARCTIC.PAK#19, /COWBOY/COWBOY.PAK#19, /FIELD/FIELD.PAK#19, /ATLANT/ATLANT.PAK#19, /HAZE/HAZE.PAK#19, /MARS/MARS.PAK#19, /HELL/HELL.PAK#19: OBJ LEVEL

The name is what it holds:
one of nearly every object in the game on a flat floor, identical in the nine worlds that ship it on the US and Japanese discs and in all ten on the PAL disc, read off the three images, and no way to it in play.

Walked once in an emulator, each object names itself; `tools/kula_objlevel.py` writes the floor plan, and `tools/kula_warp.py --cheat` prints the emulator cheat that reaches it.

### /HILLS/HILLS.PAK#15: BONUS 4

The best score in play.
The disc holds 3500 more, the twelve coins on the corners of the lowest ring: they and the four gems inside that ring cannot both be had, and the gems score more.

On the Japanese disc the twelve coins are gone, read off its image, and its total is the best score here, so everything on it can be collected there and the score is taken away.

### /HILLS/HILLS.PAK#18: HIDDEN 2

The best score in play: it leaves one of the ten crumbling blocks, and takes the coin under the exit block, which the Japanese release removes.
The disc holds 50 more.

On the Japanese disc the coin under the exit block and the lowest of the ten crumbling blocks are gone, read off its image, and play on that disc collects everything on the level, so no score is curated there.

### /HILLS/HILLSFI.PAK#0: FINAL 3

From The Cutting Room Floor's Roll Away page.

On the PAL disc a fruit stands on the top face of 16,17,12, two blocks from the blue teleporter on 16,19,12 and the one fruit in the finals on any disc, read off the three images, and the notes call it a fruit since the map draws its type by its model, the bananas, on a final (type 46).

The teleporter is left with nothing to reach because the ice on 15,18,12 and 17,18,12 slides the ball past the turn onto 16,17,12, the block the fruit stood on, so the teleporter at 16,19,12 is the only way there.

### /INCA/INCA.PAK#9: LEVEL 40

The best score in play.
The disc holds 100 more, two crumbling blocks that cannot be reached.

The Japanese executable's table of the score its end screen asks of each level to call it perfect ([motion.md](motion.md)) holds the same figure, 8675.

### /FIELD/FIELD.PAK#7: LEVEL 83

The best score in play.
The disc holds 150 more, three crumbling blocks on the top level that cannot be broken by any means.

The Japanese executable's table of the score its end screen asks of each level to call it perfect ([motion.md](motion.md)) holds the same figure, 4650.

### /FIELD/FIELD.PAK#15: BONUS 16

The redesign is from The Cutting Room Floor's Roll Away page.

On the Japanese disc the ring of thirteen blocks, the six moving spikes, the two gems and the four coins on them are gone, read off its image.

### /FIELD/FIELD.PAK#16: BONUS 17

The best score in play.
The disc holds 4475 more, the gem and two gold coins on whichever end block is reached last, since touching the last block ends a bonus level before anything on it can be collected.

On the Japanese disc each end block carries one blue gem, on the outward face of three and on the `+y` side of the fourth, 3,17,17, where the US and PAL discs' end blocks carry a coin on top, a coin on the outward face, a lethargy pill on each other side and a gem beneath, read off the three images, and play on that disc collects everything on the level, so no score is curated there.

### /FIELD/FIELD.PAK#18: HIDDEN 6

From The Cutting Room Floor's Roll Away page.

On the Japanese disc the coin under the exit block and the two platforms are gone, read off its image.

### /ATLANT/ATLANT.PAK#3: LEVEL 94

The best score in play.
The disc holds 50 more, a crumbling block that is out of reach.

The Japanese executable's table of the score its end screen asks of each level to call it perfect ([motion.md](motion.md)) holds the same figure, 9975.

### /ATLANT/ATLANT.PAK#11: LEVEL 102

The best score in play.
The disc holds 750 more, a gold coin inside one of the rings that cannot be reached.

On the PAL disc it holds 750 more, the same coin, the score moving with the hourglass's points there (type 35).

On the Japanese disc the coin is gone, read off its image, so everything on it can be collected there and the score is taken away.

### /HAZE/HAZEFI.PAK#1: FINAL 16

The best score in play.
The disc holds 30500 more: ten of the eleven gems on the ring at y=28, which cannot be left once reached, and a gold coin.

On the PAL disc it holds 30500 more, the same gems and coin, the score moving with the hourglass's points there (type 35).

On the Japanese disc it holds 30500 more, the same gems and coin, the score moving with the hourglass's points there (type 35).

### /MARS/MARS.PAK#10: LEVEL 131

The regional difference is from The Cutting Room Floor's Roll Away page, which also calls the coin unreachable; in this release it is not.
It is the blue coin on the -x face of the ice block at 7,16,21, and it was collected in play for the level's full 12,290 points, everything the disc holds.

On the Japanese disc 7,16,21 is a plain block with ice on its five other faces and an arrow on its `+x` face, and the coin is gone, read off its image.

### /MARS/MARS.PAK#11: LEVEL 132

That the hidden exit at 14,19,18 cannot be reached once it has appeared rests on the walkthrough, which finds no way to it.

The regional history is from The Cutting Room Floor's Roll Away page.

On the PAL disc the exit is gone and nothing else of the level changes, read off its image, and with LEVEL 143's exit gone too that disc has no way into HIDDEN 9 or HIDDEN 10.

On the Japanese disc the exit is gone the same way and LEVEL 134 has Mars's exit instead, read off its image, so that disc has a hidden exit for each of its ten hidden levels.

### /MARS/MARS.PAK#12: LEVEL 133

From The Cutting Room Floor's Roll Away page.

On the Japanese disc the gem on one of the two fire blocks is gone and a green one stands on a plain block, where the US one is red, read off its image.

### /MARS/MARS.PAK#13: LEVEL 134

On the Japanese disc a hidden exit stands on the underside of 15,16,20, Mars's one there, read off its image.

### /MARS/MARS.PAK#16: BONUS 26

The best score in play.
The disc holds 8925 more, three gems on the outward faces of the three-by-three wall of blocks at the level's `+x` edge, which only the bouncy pill reaches and which the pill then keeps you from collecting.

The fourth gem on that wall's `+x` side, on 21,15,23, is one the best score collects.

On the Japanese disc the three gems are gone, read off its image, and its total is the best score here, so everything on it can be collected there and the score is taken away.

### /MARS/MARS.PAK#18: HIDDEN 9

From The Cutting Room Floor's Roll Away page.

On the PAL disc the level is the US one, read off its image, and no level of that disc has the exit that leads here, LEVEL 132's exit being gone.

On the Japanese disc the fruit is gone, read off its image, and LEVEL 134's exit leads here.

### /HELL/HELL.PAK#7: LEVEL 143

The exit is the one type 26 on the level, on the underside of the block at 17,5,17, on the US and Japanese discs, read off their images.

On the PAL disc the exit is gone and nothing else of the level changes, read off its image.

### /HELL/HELL.PAK#14: LEVEL 150

The best score in play.
The disc holds 50 more, the one crumbling block it leaves standing.

On the PAL disc it holds 50 more, the same crumbling block, the score moving with the hourglass's points there (type 35).

On the Japanese disc it holds 50 more, the same crumbling block, the score moving with the hourglass's points there (type 35).

The Japanese executable's table of the score its end screen asks of each level to call it perfect ([motion.md](motion.md)) holds that disc's figure, 21250.

### /HELL/HELL.PAK#15: BONUS 28

The best score in play.
The disc holds 1000 more, the two coins on top of the first platform, a face that cannot be reached.

On the Japanese disc the two coins on top of the platform and one under it are gone, read off its image, and with the two top coins gone everything on it can be collected there, so the score is taken away.

### /HELL/HELL.PAK#17: BONUS 30

From The Cutting Room Floor's Roll Away page.

On the PAL disc the slot holds another level altogether, read off its image, with an hourglass, sunglasses and a fruit where the US and Japanese level has none.

The PAL disc's level is the earlier one, the game having been made in Sweden and released in Europe first, which is why the notes call the US and Japanese level the rebuild.

### /HELL/HELL.PAK#18: HIDDEN 10

Everything the level places stands on the `-y` face of its upright frame, the side from which the lettering reads the right way round ([level-format.md](level-format.md) has how the lettering fixed the handedness).

On the PAL disc the level is the US one, read off its image, and no level of that disc has the exit that leads here, LEVEL 143's exit being gone.
