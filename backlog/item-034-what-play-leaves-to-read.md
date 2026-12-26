# 34. What play leaves to read

## What and why

"The ball's roll" in [docs/motion.md](../docs/motion.md) reads how the ball rolls, turns, goes round an edge and up a wall, jumps, falls and lands, which is enough for a play mode to roll the ball over plain blocks as the game does, which the map's Rolling the ball ([docs/viewer.md](../docs/viewer.md)) now does.
The sections after it read what the ball takes, the devices and the blocks under it, what harms it and how a level ends, which is what a play mode runs.

This item holds what is left, each with where it was last seen in the code, so that the next reading starts where this one stopped;
and as [item 25](item-025-play-checks-for-the-editor.md) lists what only an emulator can settle about a written level, it ends with what only an emulator can settle about the ball.

## Sketch

The free camera:
the camera The Cutting Room Floor says the Japanese release gives the Select button, which the cheat frees here, takes Up and Down as a pitch of 25 either way, Left and Right as a yaw of 32 and L1 and L2 as a zoom of 4 between 4 and 20 in the input routine's tail (`0x800371ec` to `0x80037338`), and `0x80034684` draws from them;
what it shows is unread.

The ball on a moving platform, past what motion.md's "The blocks under the ball" reads:

- What the riding read of the platform's lattice (`0x80033978` onward) writes at 356, for which the map stands the platform's own word in.
- Whether a ball riding a platform can roll off its end onto a block the platform docks against, since the platform's lattice holds no block of the level, is for the emulator.

The ball in the air, what the reading passed over:
how the ball is laid after the arrow's bounce, and the word at 700 the draw scales the ball by, which the level's load clears (`0x80035e34`) and a routine of the jump alone writes (`0x80032558` to `0x8003259c`) from a word at gp+6456 that nothing writes but to clear it (`0x800324ec`).

The Japanese disc's turns away from rest, which play does not follow (motion.md's Not settled):
its arcade reading asks a turn only of a ball at rest or under the bouncy pill, keeps a Left or Right pressed away from rest at 360 or 362 only where Up is not held, and asks one kept through the fall, the hop or the jump, by a word at `0x8009f4bc`, only of a direction still held on the first frame at rest (`SCPS_100.64`, `0x80036ea8` to `0x80037008`), where play turns the ball there as under the US table.

To build it, the tool that reads that disc's jump reads the case's turn words beside it and holds them to the disc, the table ships the queue's test of Up and the word kept from the air, and the rules judge the turn where they judge the jump's press, on that reading and not on play's own path under the US table, which keeps a tapped turn the US routine drops (`0x80036b9c`).

The Japanese Simon rooms' turn, asked of a new press of Left or Right from the idle count's second gate rather than of a held one (`SCPS_100.64`, `0x80037488` to `0x80037494`, `0x800375c0` to `0x80037618`), is left the same way, play taking a room's turn held on every disc.

The Japanese disc's measure, which play does not follow (motion.md's Not settled):
once it has stored the ball's rise at 326 it puts a rise of exactly 492 at nothing (`SCPS_100.64`, `0x8003842c`, `0x80038434` `lh $v1, 326($a2)`, `0x80038438` `addiu $v0, $zero, 492`, `0x8003843c` `bne $v1, $v0, 0x80038448`, `0x80038444` `sh $zero, 326($a2)`), the rise of the frame a hop or a jump from the rest height drops back into its own cell, so that disc's test for a block above sets the ball back by nothing there and drops it at nothing (`0x80030b38`, `0x80030b40`, `0x80030bcc` to `0x80030c58`) and its bounce off a wall leaves the fall's speed standing (`0x80030ac0`, `0x80030acc`), where play, measuring as the US routine does under every table (`0x80037d3c`, `0x80037d40`), throws a hop turned in the air down through its floor.

To build it, the tool that reads that disc's jump reads the measure's rise beside it and holds it to the disc, the table ships it, null on the US and PAL discs, and play's measure puts a rise of that word at nothing where it keeps the rise.

Two of motion.md's sentences rest on less than a listing:
that a snapped centre lying in a block lands inside it where it was less than 156 over the block's far face, the wall met at 412 standing between, follows from the landing's arithmetic and was not read off a case;
and the call at `0x8004f108` the −66 landing makes, the pad's vibration under the vibration option, is made on a bounce and on a hit on a block above too (`0x80030924`, `0x80030a94`), which the map has no pad to shudder for.

The ending's view:
how long the game holds it before the next level loads, and the sense of each of its three angles against the viewer's axes, are unread (`0x800347b8`, [docs/camera.md](../docs/camera.md));
the map runs it for the length of one swing of an arcade level's eye, whichever level it is, or until a key, turns its yaw and pitch by the game's third and first angles as they stand, and stands the level's radius in for the free camera's distance, whose measure [item 41](item-041-the-box-the-start-measures.md) takes up.

The moving spikes rise and retract on through an ending, each call turned by the view at `0x800a5964`;
whether the ending's view routine writes that view, with the sense of its angles and the free camera's margin the table does not ship, is what play would need to hear them from the ending's eye, and until it is read play makes no call for them while an ending's view turns ([docs/sound.md](../docs/sound.md)).

The view's other word:
a second yaw at 506, which decays by 33 a frame toward nothing while the word at 498 is clear and is added to the turn's yaw (`0x800351c0` to `0x8003521c`, `0x80035238`);
what sets it is unread.

The two boost buttons on LEVEL 119 and SIMON 8 that sink by the game's measure and stand on the map (motion.md's Not settled): to look at in DuckStation as each level opens.

A jump from a roll lands at the progress it left, and the landing leaves a ball past 180 of progress at rest where it is:
whether play shows a ball resting off a middle, or something unread brings it to one, is for the emulator.

The counts that would hold the reading to play, in DuckStation with frame advance after `python3 tools/kula_warp.py --cheat --level /HIRO/HIRO.PAK#0`:

- The frames from one middle to the next with Up held from rest, 18, and rolling on, 15 or 16 by turns.
- A turn, the ball facing the new way from the first frame and the view coming round over 19.
- An edge, four frames of arc and eight to the middle, and a wall, five to the middle.
- The jump, 30 frames of rows and the 31st landing two blocks on, and the hop.
- A held Left turning again on the seventh frame after a turn ends.
- The view pitching down over a fall.
- Which way the body spins, with the roll or against it, since the sense of five times the speed about its own x rests on the model's handedness.
- The slide across ice ending at the first stone block's middle.
- A crumbling block gone on the twentieth frame from the one the ball first stands on.
- Through a teleport the body's turn, which the reading says is kept, the ball arriving turned within its new frame as it stood within the old rather than laid afresh as the start lays it.
- The passes from a death that ends the game to the Game Over's sound, 86 on a level never paused since its start, a game's first level among them, and 44 on a level paused before the death ("The game's end" in [docs/sound.md](../docs/sound.md)).
- At the first frame that reads the pad, the 70th, every platform 100 units along its run from home, four steps of 25, and the clock 70 ticks down;
  on the PAL disc on the 71st, 120 units and 71 ticks, and on the Japanese disc on the 70th, 75 units, its load's run moving nothing, and 70 ticks.
- A landing on a face whose normal points the positive way, +x, +y or an underside, that finds the centre less than 156 over the far face of the block the point under it lies in, which a vanishing block come back about a falling ball gives:
  the ball held inside the block and landed again where it lies on every frame while no hop is asked, and on the Japanese disc dropped out through the block's far face, where the map stands it on the block's face on every disc.
- On LEVEL 94 (`--level /ATLANT/ATLANT.PAK#3`), a hop in place on its moving platform boarding it again on the hop's 30th frame, the 27th on the PAL disc, a step of the platform on from where it left, with the landing's sound and squash.
- On the same level, a jump along the run off a side of its platform under a block above rising into the block and landing two on, with neither the drop's sound nor its shudder, where a jump no ride has marked drops under one.
- On the same level, a hop in place begun within a step of its platform's leading end face boarding it again on the hop's 31st frame, the 28th on the PAL disc, where it left, and falling past the end face where the platform has stopped under it.
- On the same level, a hop in place on its platform with Up held as well before it boards, the ball heading along the run with the platform's other block ahead:
  the forward jump of the frame after the hop boards begins a hop's sink under the rest height, so where the centre then stands 412 or more into its cell in the level that block throws the ball back on the jump's first frame, by twice its progress in the level less its progress on the platform, 312 to 510 from its block's middle, where a jump from a block is thrown back 94.
- On LEVEL 149 (`--level /HELL/HELL.PAK#13`), a hop in place on the top of its platform as it rises boarding it again on the hop's 31st frame, the 28th on the PAL disc.
- On LEVEL 97 (`--level /ATLANT/ATLANT.PAK#6`), a jump from a roll begun on the block at `17,8,17` at 412 to 449 of progress, toward the block one high at `17,5,16`, landed at rest at that progress, 63 to 100 short of that block, with Up let go in the air, and Cross then held:
  the ball thrown down through its floor on the eighth hop's 30th frame, the 247th frame of the held Cross, with the sound and the shudder of a block met above, and lost.
- On LEVEL 3 (`--level /HIRO/HIRO.PAK#2`), a jump from a roll landed as far short of either pillar of its arch, a turn in place, a hop once the view has come round, and Left or Right pressed from the hop's 9th frame to its 19th frame:
  the ball thrown down through its floor on the hop's 20th frame and lost, where a press on the 8th frame or sooner drops the ball under the pillar's second block on its way up and a press on the 20th frame or later lets the hop end.
- On the Japanese disc, an arcade level started again after a death with Cross held through its fly-in, the ball answering no key until Cross is let go, where the US disc's ball hops from the 70th frame on the same held Cross.
- On the Japanese disc, a Left pressed in a hop with Up let go turning nothing in the air, turning the ball as the hop ends where Left is still held and not at all where it was let go, and a Left pressed in a roll with Up held leaving the ball to roll on, where the US disc's ball turns in the air and a Left held through its roll stops it at the next middle.
- On the Japanese disc, under the bouncy pill, a hop from a block beside a block one above the ball's level with Left or Right pressed while the centre stands in the cell over its own:
  the ball dropped on the hop's 20th frame from where it stands, with the sound and the shudder of a block met above, and landed on its floor, where the US disc's ball is thrown down through it and lost.

Each count that differs corrects motion.md, and the ball on the map with it.

## Ruled out

Reading any of it from the level data: none of it is there, and every rule above is in the executable.

Running the game in the page, as item 32 ruled out.
