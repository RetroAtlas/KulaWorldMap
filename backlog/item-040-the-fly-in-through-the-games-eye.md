# 40. The fly-in through the game's eye

## What and why

"The fly-in" in [docs/camera.md](../docs/camera.md) reads the curve the level's start lays and the view's flight along it for 68 frames, which the table ships as `play`'s `flight`, and the viewer leaves the flight out, the pad's long wait with it, since the map's flat view has no eye to fly.

The view through the game's eye has one, so the flight could be drawn as the game draws it, from far off to the ball's left and upside down, swinging in behind it.

Play keeps what the flight holds and runs all the same: its hold in play's shorter opening, its clock's ticks and what the game's draw steps through it ("The fly-in" there).

## Sketch

Evaluate the curve's cubic at the flight's parameter as the game steps it, turn the view by the parameter's yaw and roll, and lay the lens's target at the curve's point, its eye 800 before it plus 14,000 times the remainder over 1024, so the flight ends on the view in play, the ease kept where Perspective or Motion is off.

Hold the pad dead for the flight's frames, as the game does, once the flight is there to watch.

With the flight flown, the run's frames would be the game's own, so through the game's eye the shorter opening that `openingOf` in `public/js/play/rules.js` holds and the frames `drawnAt` in `public/js/play/world.js` adds would give way to the flight's own countdown, which holds the movers as the game's countdown does.

Whether a flight on every start again wears on a player, where the game flies it after every death too, is a question of play rather than of the reading.

## Ruled out

Faking the flight in the flat view, as camera.md says why.
