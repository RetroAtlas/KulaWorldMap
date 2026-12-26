# The camera

How the game frames a level:
where its camera stands and looks while the ball rolls, how it flies in as a level opens, and the free camera the Japanese release gives the Select button, read off the code of the NTSC-U release with `tools/mips.py`.
None of it comes from the level: the camera is a rule the executable applies to the ball's start and to the lattice.

Angles are in 4096ths of a turn and distances in units of which a block is 512, as in [motion.md](motion.md).
A view is three rows, right, down and ahead, that the geometry coprocessor turns a point by before it adds the view's translation and divides by depth.

## The ball's frame

The start ([level-format.md](level-format.md)) lays the ball three unit vectors from the start slot's face and its `f2`:
up, the face's outward normal;
ahead, the face's first tangent turned a quarter turn about the inward normal for each step of `f2` past 1, which is the rule an arrow's facing follows;
and right.
So the ball starts facing the way the map turns it, and the camera looks that way.

## The view in play

The view is built each frame from the ball's frame: its rows are right, the normal negated and ahead, pitched down by 250, which is 22 degrees.
Its translation puts the ball's centre, 100 off its face, with a platform's travel added, 250 below the middle of the view and 800 ahead of the eye, so the eye stands 648 units behind that point and 531 above it, a block and a quarter back and a block up.

The projection is done by the coprocessor, with a screen distance of 160 (set through `0x800607a8` from a word nothing writes) on a screen 320 wide and 240 high with its middle at the centre (`0x8004ee90`):
90 degrees across and, the scene squashed to 15 of 16 top to bottom by the scale below, 77 from top to bottom.
The ball's centre is 47 lines below the middle and a block is a third of the screen wide there.

The transform that lays the level's faces on the screen (`0x8005662c`) cuts none of them at the eye:
it leaves a face out whole where the coprocessor's flag says the depth of one of its four corners went out of range, bit 18 (`0x8005686c`), which a corner behind the eye's plane sets (`0x8005687c` to `0x80056888` for the first three corners, `0x80056920` to `0x8005692c` and `0x80056950` to `0x8005695c` for the fourth), and where none of the four lands on the screen (`0x800568e4` to `0x80056940`).

The PAL and the Japanese discs' transforms hold the same tests of the flag (`SCES_010.00`, `0x800575c4`, `0x80057668`, `0x80057698`; `SCPS_100.64`, `0x80059dd4`, `0x80059e78`, `0x80059ea8`).

The viewer's view in play, with Perspective on, is this view:
no yaw and this pitch, the eye where this translation puts it, and the field the screen's figures give, which comes out 90 degrees across and 77 from top to bottom on all three discs, the PAL disc's taller screen and unscaled height seeing as far down as this disc's screen;
the game's screen fills the map's width or the height the strip leaves, the map showing more beyond it at the sides or above and below ([viewer.md](viewer.md)).

The start camera the map draws takes its field from the same figures, so it too sees as high on every disc.

The game lays the view's target on the ball's centre on every frame and eases nothing, so the ball holds one place on the game's screen as it rolls.

With Perspective on the viewer eases nothing either, so the whole picture moves on the game's frames alone, and where the display's rate is not the game's rate those frames fall unevenly among the display's frames:
the PAL disc's fifty frames a second come on a 60 Hz display as five game frames in every six drawn, the sixth showing the picture as it stood, which is what the map shows of a game at another rate than the display's rate.

On a display at the game's own rate each draw takes one game frame, and the picture holds or skips a frame only where the display's clock and the page's clock have drifted a whole frame apart, once in about seventeen seconds on a display at 59.94 Hz.

The viewer leaves a face out whole for a corner behind the eye's plane only where the eye stands within three eighths of a block of the face's own plane, and cuts it a sixteenth of a block before the eye where the eye stands further off, which keeps the floor at the foot of a canvas taller than the game's screen and a wall beside the ball at rest ([viewer.md](viewer.md)).

The rows the view is built from are the ball's side, normal and heading as the view last took them, with a yaw and a pitch added, which a turn and a face change ramp from the old frame to the new over 19, 13 or 16 frames ([motion.md](motion.md)), and at rest both are zero.

While the ball falls, or is in a jump's last seven rows, over no block, the view pitches further down:
the extra pitch grows each frame by a rate that rises by one a frame from 3, so by 4, 5 and on to 32, until it passes 550, then by a rate that falls by one a frame to no less than 10 until it reaches 650, 57 degrees on top of the view's own 22;
once the ball is neither falling nor in those rows the rate is 3 again, and on a frame the pitch has not grown, over a block or at rest, it comes back by 18.

R1 held adds 21 a frame to the same pitch, to 650, and R2 holds a pitch of its own that grows and comes back the same way and pitches the view up instead, bringing the eye in by half of it and the target up the screen by a third.

**The view reaches the screen through two scales, one across and one down, and the lethargy pill rolls the view, stretches the scene by a waning sine, flashes the screen white as it is taken, carries a tinted ghost of the last frame while it works and fades a white glow as it ends.**

Each pass the loop draws the background, the level and the sun's flare, the level from the view as it is and the background and the flare each from a copy of it whose translation has 8192 taken off every word and is then shifted down by 4.

All three are scaled as they are projected, across and down, by the two scales, over 4096, which load as 4096 and 3840 and are put back to those on an ending's first pass, so at rest the scene is drawn 15 of 16 as high as the coprocessor projects it, which is what a game authored for 256 lines does with 240.

On the PAL disc both load as 4096, so that disc draws the scene as high as the coprocessor projects it; the Japanese disc keeps this disc's 3840.

While the lethargy pill's word is positive ([motion.md](motion.md)) the view rolls about its line of sight by a sine, 128 either way at most, 11 degrees, a cycle every 32 passes, over 180 passes, 6 s at the two-blank wait the pill brings.

A positive angle tips the view's up to the left and turns the picture clockwise, and the roll's first angle tips it to the right, 90 of 4096, 8 degrees.

On the pill's own pass a white quad, [ggi.md](ggi.md)'s sprite 122 stretched over the whole screen, is added to what is behind it at full strength, a flash to white.

On each pass after, while the pill works, the frame before is drawn with the colour (96, 112, 96), a greenish ghost at half strength over or under the new frame, so what moves trails.

The scene is stretched wide as it is squashed tall and back, by a sine times a magnitude that is 775 of 4096 on the first pass and wanes 5 a pass, a cycle every 19 passes, to nothing over 155 passes, 5.2 s, after which the scales stand within 5 of rest until the level ends.

On the pass the pill's word reaches nothing the ghost is drawn once more, and on each pass after the white quad is added again at a level that starts at 72 of 128 and falls by 8 to nothing over 10 passes, a white glow fading out.

The loop clears the pill's screen on an ending's first pass, so from the pass after nothing of it is drawn and the loop waits one blank a pass again.

The viewer's rules end the screen on the frame a level's outcome is written ([motion.md](motion.md)), so that frame is drawn without it, where the game's draw of that pass, which runs before the loop clears the pill's screen, still shows it.

The viewer does not stretch the scene under the pill.

## The fly-in

**As a level opens, and again on a restart, the start lays a cubic curve from 8 blocks behind the ball and 8 to its left to 100 units above the face it stands on, where its centre rests, and the view flies along it for 68 frames, 1.13 s, before the view in play takes over.**

**Over the flight the view turns from a quarter turn to the right to straight ahead, rolls from upside down to upright, and closes in from 14,000 units further out, so the level opens far off to the ball's left, upside down, and swings in behind it.**

The flight ends where the view in play puts the ball's centre, so the hand-over moves the target by nothing.

**Under the flight the pad is dead for 69 frames and read from the 70th, 1.17 s in, with the clock 70 ticks down, and the platforms, the captivators and the hazards stand from the second frame to the 68th.**

Through the flight the clock ticks, the captivators' reach is tried against where they stand, the intents, the state and the landings run with nothing asked, and the contact walk, which needs the ball live, runs on its first frame alone, and there only where the start's guard does not stand ([motion.md](motion.md)).

The Simon rooms' mode alone, in which the level's clock does not run either, skips the flight, so the view in play runs from the first frame and the start's wait of 20 for the pad stands ([motion.md](motion.md)).

The viewer leaves the fly-in out, its flight undrawn and the pad's long wait with it.
The map's flat view is an orthographic orbit about its target with a zoom for its distance ([viewer.md](viewer.md)), with no eye to fly along the curve, so there the flight could only be faked as a turning and zooming orbit, a different picture from the game's swoop in from far off, upside down and to the ball's left, and one that adds nothing to how a level plays;
and a pad dead for 69 frames with no flight to watch would read as lag, so the pad's wait goes with the flight.

Play keeps the flight's hold of the platforms, the captivators' moves and the hazards in its shorter opening, standing them from its second frame to short of its 19th, so that by its first read of the pad they have run as often as they have in the game by its own read, starts the level's clock where the game's clock stands at its first read, and steps on the game's frames what the game's draw steps through the flight ([motion.md](motion.md)).

The view through the game's eye, Perspective on, has an eye that could fly the curve, and drawing the flight there, with the pad's long wait, is an open question ([backlog item 40](../backlog/item-040-the-fly-in-through-the-games-eye.md)).

A level opens in the viewer by the start's own words, the pad dead for 19 frames and read from the 20th and the platforms where the level's start leaves them, as the Simon rooms open in the game ([motion.md](motion.md)), and in the flight's place the view eases from where it stood to the ball's view over 600 ms with Motion on, and cuts to it without, as play enters a level, as a level starts again and as a run goes on to the next level.

A level started again for a replay that goes on from a stop ([viewer.md](viewer.md)) cuts to the ball's view with Motion on too, the kept run being under way already as the level is shown.

## The free camera

The start's routine that lays the fly-in's curve measures the lattice too: the box round every cell it fills, the box's middle, and the distance from the middle to the furthest of them, plus 1200.
While a word of the ball is set, which the Japanese release's Select button does and a cheat in [level-format.md](level-format.md) does on this one and the PAL disc, `0x80034684` holds the eye that far from the box's middle and turns it with the pad.
The level feeds this camera nothing either.

The box takes in every platform's run and every beam and leaves out a vanishing block whose phase starts it absent, so on the levels "The view at an ending" below names it is not the box round the lattice's own blocks, and the distance runs to the middle of the furthest cell and falls by half blocks ([backlog item 41](../backlog/item-041-the-box-the-start-measures.md)).

The word lies 386 into the ball's record on every disc, at `0x800d312a` on the Japanese disc, tested at `0x800347e8` there.

The Japanese input routine sets the word on a new press of Select outside the Simon rooms' mode, while the ball is at rest and a halfword at `0x8009f068` is at nothing (`SCPS_100.64`, `0x80037994` to `0x800379e4`), and clears it on another new press outside that mode (`SCPS_100.64`, `0x8003780c` to `0x8003784c`), the level's start clearing it too (`SCPS_100.64`, `0x800361d8`).

The routine that starts an effect sets that halfword as it starts one of kind 3, and the effects' run clears it at its head and sets it again where an entry's word at 168 matches a word at `0x800a0824` whose meaning is not read (`SCPS_100.64`, `0x80011970`, `0x800119c4`, `0x80011c28` to `0x80011c3c`).

The PAL input routine clears the word on a new press of Circle while it stands and sets it on no button (`SCES_010.00`, `0x80037a58` to `0x80037a7c`), and this disc's routine reads the word to gate the camera's keys and reads no button for it.

## The view at an ending

While the level's outcome word at `0x800a5e00` is set, by a death, the exit or the clock, or either of two more words the loop asks ([motion.md](motion.md) has the three), the loop runs the ending's routine each frame instead of the ball's routine.
Its view turns about the lattice's middle, the free camera's target, by three angles of its own that step −8, 3 and 10 a frame, a turn about x by the first after one about y by the second after one about z by the third (`0x80060b0c`, `0x80060b20`, `0x80060b34` and `0x80060b74`), so the third angle turns the level about the lattice's upright and the first about the view's own across axis.
Where the eye stands turns on the level's mode word ([level-format.md](level-format.md)), in three cases.

At 0, the arcade's mode, it stands the free camera's distance plus 1400 from the middle, 1000 further and nearer by turns as a fourth angle steps 12 a frame, a swing every 341 frames, 5.7 s;
at 1, a level with no key, the fourth steps 58 and the eye swings 3000 about 3400 further, a swing every 70 frames, 1.2 s;
and at any other value, the hidden levels' mode 2, the fourth angle does not step and the eye stands at the distance plus 400, so the level turns under an eye that does not swing.
In the Simon rooms the word is 0, so a room's ending swings as in the arcade.

On the Japanese disc the three angles step −5, 2 and 7 a frame under the same swings, so an ending turns the level more slowly there.

The ball is not drawn while the outcome stands, and the level that follows, the same after a death, opens with the fly-in.

The viewer stands the eye by the level's mode word in the three cases, the arcade's swing at 0, the Simon rooms included, the quicker and wider swing at 1 and the still eye at 2, and runs each for the frames one swing of the arcade's eye takes, the still eye for the same count;
how long the game's own view shows is not counted ("Not settled" in [motion.md](motion.md)).

Through the game's eye, Perspective on, the viewer stands its eye that far off the level's middle at the view in play's field, the level's radius, half its box's diagonal, standing in for the free camera's distance, whose margin past the furthest cell the table does not ship;
in the flat view the zoom stands in for how large the level looks from the eye, each case starting at the fit, the whole level in the frame, so there the still eye stands no nearer than the arcade's eye starts, where the game's still eye stands 1000 nearer than the middle of the arcade's swing.

The viewer turns its yaw by the third of the game's three angles and its pitch by the first, as they stand, their sense against the viewer's axes being unread ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)), and leaves out the second, since its orbit has a yaw and a pitch alone.

The viewer's box is the lattice's own box, so its ending turns about a middle that stands off the game's middle along y by 2.5 blocks on LEVEL 74, a block on LEVEL 92 and half a block on the US and PAL discs' HIDDEN 6 ([backlog item 41](../backlog/item-041-the-box-the-start-measures.md)).

The lattice's own box takes in the vanishing blocks that start absent, so on LEVEL 80 and FINAL 16 the viewer's ending turns about a middle half a block along z and a block along y off the game's middle on every disc ([backlog item 41](../backlog/item-041-the-box-the-start-measures.md)).
