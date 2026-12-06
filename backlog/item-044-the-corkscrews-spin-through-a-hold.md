# 44. The corkscrew's spin through a hold

## What and why

The game's draw turns each corkscrew about its normal on every pass of the loop by −400 times the cosine of the angle its bounce stands at (`0x8003e4bc`), which the table ships as type 56's `bounce.spin`, while the bounce is stepped with the captivators' moves in the ball's routine, which the flight's skip passes over from its second frame to its 68th, a catch's ending holds (`0x800366d0`) and the ending's routine stands in for once an outcome stands ("The captivators" and "The level's clock and its end" in [docs/motion.md](../docs/motion.md)).

So through each hold the corkscrew turns on in place at the one rate its held angle gives, nearly 400 a frame about a landing and nothing at the top of a bounce, through the flight's 67 held frames as much as six and a half turns.

The map takes the spin from the bounce's angle in closed form, the sum of the steps of a bounce stepped on every frame, in the bounce's branch of `pose` in `public/js/viewer/motion.js`, and play poses the bounce by the captivators' moves, so its spin stands with the bounce through play's opening, a catch's ending and an ending's view, where the game's spin turns on.

At play's first read the bounce stands where the game's bounce does, and the spin lacks the turns the game's draw gave it through the flight's hold.

## Sketch

Keep each corkscrew's spin as an angle of its own, stepped on every game frame play runs, the frames of the ending's view among them, by the table's spin times the cosine of the angle the bounce stands at, held or not, and hand it to the draw beside `moved`.

The run's start would add the steps the game's draw takes through the frames its flight holds past play's opening, the opening's `behind` of them at the angle the first frame's move leaves, as the start lays the platforms' runs before the first frame.

The viewer's own clock steps the bounce on every frame, where the closed form and the angle agree, so outside play the closed form stands.

## Ruled out

Posing the spin by the frame rather than by the moves: through a hold the game's spin runs at the held angle's one rate rather than at the bounce's rate, so the frame would be as wrong as the moves, the other way.
