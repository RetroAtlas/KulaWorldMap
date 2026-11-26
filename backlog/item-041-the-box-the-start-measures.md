# 41. The box the start measures

## What and why

"The free camera" in [docs/camera.md](../docs/camera.md) reads that the routine laying the fly-in's curve, `0x80033e94`, measures a box round the lattice, its middle and a distance from the middle plus 1200, and "The view at an ending" there that the ending's view turns about that middle and stands its eye that distance and more off it (`0x800348e4` to `0x800348f8`, `0x80034920`).

The level's start calls it (`0x800362bc`) after its load of the platforms (`0x80035d9c`), which fills every cell of each run with the record's own word, and the game's loop calls the start (`0x800405c4`) after the level's load (`0x800405bc`), whose walk over the lasers (`0x80025c14`) writes style 0 into both ends of every beam and −2 into the cells between ([docs/level-format.md](../docs/level-format.md)).

The measure counts every cell whose word is not −1 (`0x80033f88` to `0x80033f90`, `0x800340e4` to `0x800340ec`), so its box takes in every run and both ends of every beam, which the map's box, the `min` and `max` the build takes from the lattice's own cells, leaves out.

On three levels that widens the box: LEVEL 74's run reaches y 23 where its blocks stop at 18, LEVEL 92's beam ends at y 21 where its blocks stop at 19, and HIDDEN 6's run reaches y 11 where its blocks start at 12, the Japanese disc's HIDDEN 6, a level of its own, having no platform.

So the game's ending turns LEVEL 74 about a middle 2.5 blocks further along y than the map's box gives, LEVEL 92 about one a block further and HIDDEN 6 about one half a block back, and stands the eye 256 further on LEVEL 74 and LEVEL 92, 4784 where the lattice's cells alone would give 4528, HIDDEN 6's root rounding to the same 4272 either way.

The map stands the level's radius, half its box's diagonal, in for the distance, off the middle of the lattice's own box, since the table ships neither the measure nor its margin.

## Sketch

The box's corners start at 34 and at nothing and close on every counted cell (`0x80033f3c` to `0x80033f60`, `0x80033f98` to `0x80034024`), and the middle is kept twice over, as the sums of the corners (`0x80034064` to `0x800340a0`).

The distance is the library's table root of the largest of the counted cells' squared distances from the middle, in half blocks (`0x800340ac` to `0x80034120`, `0x800600b8`), times 256 and plus 1200 (`0x8003417c` to `0x800341cc`), so it is measured to the furthest cell the lattice fills and rounded down to a half block.

The PAL and the Japanese starts call the same measure after their loads of the platforms, counting by the same test and adding the same 1200 (`SCES_010.00`, `0x800365f8`, `0x80036b14`, `0x800347ec`, `0x80034948`, `0x80034a24`; `SCPS_100.64`, `0x80036188`, `0x800365c8`, `0x8003441c`, `0x80034578`, `0x80034654`).

A reader beside the fly-in's curve in `tools/kula_motion_jump.py` would hold the test, the root's scale and the margin, and the table would ship the margin beside the ending's eye in `play`'s `view`.

Play's ending would then count the lattice's cells, every run as `cellsAlong` lays it and every beam's ends and cells, and stand the eye at the game's distance off that box's middle, in place of the level's radius off the lattice's own.

## Ruled out

Widening the `min` and `max` the build ships: they are the lattice's own box, which the viewer's fit, its slice and the editor read, and the game measures the wider box for its cameras alone.

A margin on the level's radius: the game measures to the furthest counted cell rather than to the box's corner and rounds to a half block, so no one margin matches it on every level.
