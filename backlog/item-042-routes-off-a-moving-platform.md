# 42. Routes off a moving platform

## What and why

The route planner's search, `shortestWalk` and `jumpAt` in `public/js/viewer/walk.js`, reads the lattice alone, so it knows nothing of the word a platform's leave sets at 488, which spares a jump off a platform and every jump after it the test for a block above until a jump's end lands on a block ("The ball's roll" in [docs/motion.md](../docs/motion.md)).

So a Shift-click is refused such a jump under a block over the ball's cell or over the cell ahead, and one the ball made, handed to the planner by Keep, is drawn as a dashed leap, a step the blocks do not allow, though play now passes under the block as the game does ([docs/viewer.md](../docs/viewer.md)).

Follow's course driver, `courseDriver` in `public/js/play/drive.js`, takes such a jump from a block, reading those two cells empty while the ball is marked, but it judges a route's jump through the probe the rules ask of the level, which for a riding ball calls the platform's own blocks alone solid, so a jump the way kept straight off a moving platform reads as a leap and Follow stops on the platform.

The way keeps a station on a platform at the cell the body stood in as the ball came to it, so the driver strays besides as soon as the platform carries the ball off that cell.

## Sketch

Carry the mark in the planner's search, a station reached marked or not, a jump from a marked station reading the cells over the ball's cell and over the cell ahead as empty, as `spared` in `drive.js` reads them, and a jump that ends on a block clearing it.

The search has no move that sets the mark, since a platform's block takes no stop, so a planned route would take its marks from the way the ball came, Keep handing the planner each station's mark beside the stations and the steps.

A link spells a route in nibbles of which all sixteen values are taken, the steps, the leap, the stop, the flight and the pad, so the marks would ride in a segment of their own at the link's tail, lettered as a new segment is.

Follow would hold the ball at rest aboard until the body stands at the station again, and judge the jump from there through the level's probe, as the leave lays the ball back in the level from where the platform stands, past the cells the mark spares.

## Ruled out

Calling every jump under a block above passable: play drops a jump that no ride has marked, so the route would promise what the ball does not do.

Stops on a platform's blocks: the body moves on, so such a stop would name a cell the platform stands in for part of its run alone.
