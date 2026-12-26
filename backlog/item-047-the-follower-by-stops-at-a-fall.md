# 47. The follower by stops at a fall, a teleporter and a boost button

## What and why

Follow rolls the ball along a route by its stops through `courseDriver` in `public/js/play/drive.js`, which reads the ball at rest on a stop, asks the turn, the roll or the jump the route's next step wants, and is done at a leap, two stops no step joins ("Keep and Follow" in [docs/viewer.md](../docs/viewer.md)).

Three things the level does to the ball of itself, a crumbling block's fall, a teleporter's send and a boost button's launch, are kept as leaps, and the follower is done wherever the ball comes to rest before one:

- A fall through a crumbling block onto the block under it:
  the ball comes to rest on the crumbling block and the follower is done there, the block still under it, where a ball left alone is dropped onto the next stop as the block goes.
- A teleporter's send: the ball rests on the teleporter while its count runs, and the follower is done before the send.
- A boost button's launch that fires before the roll has passed the middle of the button's block:
  that block is then no stop, the landing is a leap from the stop before the button, and the follower is done on that stop, the roll into the button never asked.
- A boost button's launch of a ball that landed on the button, off a jump or off another button's launch:
  the ball rests on the button for the frame before the launch, so the follower is done there as at a leap, though the button launches the ball all the same.

A launch that fires once the roll has passed the middle of the button's block stops no follower:
that block is then a stop and the landing a leap from it, and the follower rolls the ball onto the button as a step of the route, is launched with it, the ball never at rest there for the leap to be judged, and goes on from the landing.

Which of the two a roll into a button makes is the frames' doing:
the launch fires on the first frame that finds the roll at the fire's progress or past it (`jump.boost.fire` of the ball's type in `public/objects.json`), which lies short of the block's middle (`rolling.middle` there), so the button's block is a stop only where one frame's step carries the roll from short of the fire's progress to the middle or past it.

A way kept with its run passes all three, Replay giving the run's own presses frame for frame, so the question is the follower alone, which is what a route planned by hand, a route changed by hand and a recording that is not replayed, kept on another disc or gone stale, are followed by.

## Sketch

A rule for each in the driver, told by the leap's two stops and by what stands on the block under the ball, with no new kind of step and nothing new in a link:
at rest on a crumbling block whose next stop is the block under it, give nothing and wait for the fall;
at rest on a teleporter that is on, whose next stop is the face it leads to, give nothing and wait for the send;
at rest on a boost button whose next stop is where the launch lands, give nothing and wait for the launch;
and on the stop before a boost button whose next stop is where the launch lands, hold the roll into the button.

Each landing is then read as any stop is, and a wait the level does not answer within the frames the device takes ends as a leap ends today.

## Open

- Whether the waits are worth having without the turns:
  on BONUS 22's first stack of crumbling blocks the way turns about as it comes down, a crumbling block is gone 20 frames after the ball first stands on it (`motion.kinds[6]` in `public/objects.json`, a size of 512 shrunk by 26 a frame) and a turn about is two quarter turns of 19 frames each (`quarter.frames` of the ball's type there), so the turn has to be made in the air, during the fall, and a route's stops do not say when a turn was made.
- A follower taught to wait at a fall was stepped through that stack once and lost the ball off the stack's foot, turning as the foot went; no command here steps it again.
- What would ask a turn in the air:
  the hand of `tests/unit/recording-rerun.test.js` that takes the ball down that stack presses the turn twice during the fall by reading the ball's state, which no stop carries.
- Whether a wait is safe to give at all, since the follower follows in the level as it stands and not from the level's start, so a block the way crossed may be gone already and a switch thrown otherwise.

## Ruled out

- What depends on the frame the ball arrives, a moving platform's ride, a vanishing block, a captivator's path, the moving spikes and how long a pill lasts:
  a stop holds no frame, so a rule for any of them would be the level's rules written a second time over the route, and a kept run replayed is what passes them ([item 42](item-042-routes-off-a-moving-platform.md) for the platform).
