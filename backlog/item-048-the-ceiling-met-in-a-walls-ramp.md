# 48. The ceiling met in a wall's ramp

## What and why

At the closed end of a passage one block high, with Up held, the game's ball meets the ceiling while the view's ramp up the end wall still runs, takes a heading into the ceiling's block and hangs there until it jumps with Up let go ("The ball's moves" in [docs/motion.md](../docs/motion.md)).
Play's ball goes with it to the frame as far as the ceiling and then rolls back along it.

No screen has shown the game's ball hanging, and whether play should hang it too is open.

## How it was read

The ball's routine of each disc's executable was stepped in an interpreter of the processor's instructions, the sound, the pad's vibration, the clock, the hazards, the captivators, the platforms and the contact walk answered with nothing, over a passage of plain blocks on all three discs and over the levels' own lattices on the US disc.
A plain wall, a step of one block, a flight of them, an edge, a jump and a hop come out of it as motion.md has them.
No command here steps it again.

- Of the 52 corners below that the ball comes to, 50 hang it.
- At the other two, both on FINAL 12 over the block at `11,17,20`, the ceiling's block has a block on one side and none behind it, so the roll on is refused and the ball rests on the next frame, its heading into the block, until it is turned.

## Where it comes

A corner here is an open cell with a block under it, one ahead of it and one over it, whichever face is its floor.
They were counted over the discs' lattices, and no command here counts them again:

- 81 of the US disc's 230 levels hold 1,854 of them.
- 54 levels hold the 502 with an open cell behind that has a floor of its own, to roll in from.
  Over 492 of those the roof runs on, so they are the closed ends of passages one block high, and a count that asks the cell behind to be open above finds ten, on five levels.
- From the level's start, by rolls, walls, edges, jumps and teleporters over blocks alone, the ball comes to 52 on six levels:
  LEVEL 60, FINAL 12, LEVEL 110, LEVEL 111, LEVEL 112 and FINAL 19, those on LEVEL 110 only across spikes.
  On FINAL 3 it comes to six more only by way of a moving platform's run.
- The levels the PAL and the Japanese discs hold otherwise, five and thirteen, have 62 to roll into, and the ball comes to none of them over blocks.

## Sketch

In DuckStation, after `python3 tools/kula_warp.py --cheat --level /HELL/HELLFI.PAK#0`, FINAL 19 has the nearest, past nothing harmful, each key let go and the view left to come to rest before the next:
from the start Right twice, Up with Cross twice, Up round the edge, Left, Up round the next edge and Up on to the next block, which faces the corner.

- Up held there: the ball hanging at the ceiling from ten frames after the wall, the view pitching a whole turn every 64 frames, and Cross alone freeing it, once Up is let go.
- Up let go at the wall and pressed once the view is still: the ball rolling onto the ceiling and back along it.

What the screen shows settles motion.md's words, and play then follows the game or keeps its climb with the reason beside it.

## Open

- Whether play should hang the ball where the game does, which is faithful and leaves a player no way on but a jump.
  Follow holds Up through both walls, so it would have to rest on the first until the ramp is over.

## Ruled out

- The planner's walk as the count: it takes every cell of a moving platform's run as solid, so FINAL 3's six corners come out as reached over blocks.
