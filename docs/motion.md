# How each thing moves

What the executable does to every object and every moving block each frame, read off the code of the NTSC-U release with `tools/mips.py`, and what each reading rests on.
`python3 tools/kula_motion.py` holds every instruction the motion tools' rows name to the disc, each row beside what it does, prints every reading the motion table is built from with the address it was read at, and stops at the first instruction that is not the one it expects;
an address given below that no tool holds was read by hand, and nothing checks it.

`--table` prints what the build ships under `motion` in `public/objects.json`, in the game's units, from the readings below and from what [camera.md](camera.md) and [ggi.md](ggi.md) read of the camera and the models.

[level-format.md](level-format.md) is the same document for the level file and [ggi.md](ggi.md) for the meshes.

## The frame

**Everything below is per frame, and a frame is a sixtieth of a second.**

Each pass of the level's frame loop waits once for a flag a callback sets (`0x8003fdb4`), which every rate play has borne out puts at once a vertical blank;
while the lethargy pill works ("What the ball takes" below), or while the word of the teleport's flash is set (`0x800a592c`, "The effects" below), it waits for two, which halves the game's pace, and a counter ticks by two instead of one (`0x8004188c`).

Play bears out that the level's clock ticks once a pass:
OBJ LEVEL's 99 seconds are 4950 passes, 82.5 s, and play counted 57 moves of a wandering ball in them, at 86 a move, where 99 seconds of sixtieths would have held 69.

The HUD draws the clock's digits only from 50 down ("The level's clock and its end" below), which play on the US disc bears out, the figure fading in at 48 about 34 seconds after the camera settles behind the ball and the time running out about 82 seconds after it.

Every rate and count the PAL executable holds otherwise than this disc does is this disc's value times 60 over 50, a rate, or times 50 over 60, a count, cut toward nothing, or the value this disc's value was cut from the same way, but for the readings the hand table `tools/kula_map_hand.py` names by key.

The Japanese executable runs at sixty and scales nothing, so every keyed row of its map reads this disc's value, or this disc's word at an address of its own, but for the readings the hand table `tools/kula_map_hand_jp.py` names by key.

Angles are in 4096ths of a turn; distances are in units of which a block is 512; and one word, `0x800a33d0`, gates every update below with a test against zero.
It selects a second view the shipped game never draws: it is a data word that loads as 0 and is never written, so the gates are always open.

A frame is a sixtieth of a second on this disc and the Japanese and a fiftieth on the PAL disc, by the video mode each executable's startup sets, NTSC on this disc and the Japanese, PAL on the PAL disc.

## The things on a block

One routine walks every record of kinds 0 to 4, every slot of each, and every object whose `f4` is not zero, and both advances and draws it; the table at `0x80010290` sends each type to its own case.

**An object's angles live in its own slot**:
`f11`, `f12` and `f13`, which this document calls A, B and C, are set at load (`0x80035930`) to random values up to 4095 for every type the loader knows, so the phase of every pickup is random on every visit, and the map hashes it from the thing's cell so that it is the same on every visit here;
the boost button alone starts at A = 16.
Which angle turns which axis is named by the game as x, y and z, and its z is the axis [ggi.md](ggi.md) calls y, the normal of the face the thing stands on, since a coin's spin is its z.

The bob some types have, and the hedgehog's circling, are an offset the routine adds to the object's position, and before it does it turns the offset by the object's own matrix (`0x80039cf0`), the one built from its face and facing, so a bob is along the face's normal on whatever face the thing stands, twenty units either way where a block is 512, and the circling is in the face's plane.

| type | what it does, per frame |
| --- | --- |
| 31 key, 37 coin, 38 sunglasses | turns about the normal by −75, a turn in 0.91 s; bobs by 20·sin C + 10 with C stepping −58, a cycle in 1.18 s |
| 36 gem | turns by 29, a turn in 2.35 s; no bob; its facets glint ("The gem's glints" below) |
| 43 to 47 fruit | turns by 20 (3.4 s a turn); tilts by 150·sin B about its own `x`, across the way it points, 13° either way, with B stepping −66 (1.03 s); bobs by 20·sin C + 10 with C stepping −50 (1.37 s) |
| 35 hourglass | swings by 2048·sin A + 30 about the way it points, half a turn either way and back, with A stepping 26, so it goes over twice in 2.63 s; and turns about the normal by −16, a turn in 4.3 s |
| 32 to 34 pills | flips about the way it points by 66 (1.03 s a turn) while turning about the normal by 20 (3.4 s) |
| 42 hedgehog | A steps 13 and the form is the brown model while A is below 2049 and the green one after, so it changes every 2.6 s; it circles its block's centre at radius 100 with C stepping 83 in the brown form (a lap in 0.82 s) and 6 in the green (11 s), turned about the normal by 1024 − C; a third angle B grows while green and is not drawn with |
| 5 teleporter | turns about the normal by 25 (2.7 s) while its `f4` is 1, on, and stands still while it is off, so one that starts off stands at the random angle the loader gave it |
| 7 exit, 26 hidden exit | turns by −45 (1.5 s) while its `f4` is 1, open, and by −20 (3.4 s) otherwise (`0x80039678`); the loader writes 1, the red model, into an exit's `f3` whatever the level holds there, and the last key sets it to 0, the green model, and `f4` to 1, and writes 1 into the hidden exit's `f4`, which every hidden exit holds as 2 on the disc and the loader sets to 0, so the walk, which passes over a thing whose `f4` is 0, takes it up and turns it at the open rate (`0x80039288`) |
| 9 switch, 11 moving spikes, 12 spikes, 28 arrow | no turn; the moving spikes' frame is written by the routine below into `f8`, which the draw command carries (`0x8002d920`) |
| 10 boost button | reacts to the ball and does nothing on its own: A is a height of 16, sinks by 1 a frame, to flat and no lower, while the ball is within 700 units, and rises by 4 a frame after, the model's height scaled by A/16 along its normal (`0x80039b48`): flat in 16 frames, a quarter of a second, and back in 4. Once A is back to 16 or more the game draws the model unscaled, so a rise from a height that is not a multiple of 4 overshoots by up to 3/16 for one frame and no longer |
| 39 to 41, 48, 49 | the placeholder arrows turn by −14 |

The variant a type draws is `f3` for every type, read by the draw dispatcher at `0x8002d878` as the model `type × 16 + row × 4 + f3` in the second table of the .GGI, the row a level of detail ([ggi.md](ggi.md)), which is why a coin's tier, a gem's cut and a teleporter's colour are all the same field, and why type 42 changes its shape by writing its own `f3`.

Three more things happen outside the walk, two in the draw and one at load:

- A teleporter, a switch or an exit whose `f4` is 1 turns a light on the faces round it over every 19 frames ("The devices' light" below).
- The exit's face shows the second quad of its model, the green cross, on every frame with no keys left (`0x8002c150`), the face being the last exit face the loader builds, which walks the lattice with `z` outermost and `x` fastest (`0x8002787c`, `0x800279fc`), as the exit the last key opens is the last the object loader meets, which walks the records in their order, so that where a level has more than one exit the two can be different exits.
- A fruit's type is rewritten at load to the lowest of the five whose bit in the word at `0x800a5664` is clear, which reads as the first not yet collected;
  the map draws a numbered level's fruit by the level's number counted round the five, the picture of a run that takes every one, and while a run is on places the level's fruit by the run's own word, as the loader does ("What the ball takes" below).

The loader also numbers each object it knows in the order it meets them and writes that into `f5` (`0x80035998`), the index of its runtime entry, so the number the disc holds there is not the one the game plays by.

The viewer steps a boost button's count as the game does, a frame at a time, and presses it with the ball at the level's start, the block under the pointer and the one selected, but measures from the point where the ball touches its face to the button's place on its own face, where the game measures from the ball's centre, 100 off the face ("The ball's moves" below), to the middle of the button's block, so two buttons that stand up on the map sink by the game's measure ("Not settled" below).

## The ball

The ball at rest breathes.
An idle swell never stops:
an angle steps by 40 a frame plus a fortieth of what the level's time is short of 6000 ticks, the clock being filled at 50 ticks a second of the level's time, and the ball is drawn 200·sin of it wider across the face, in 4096ths, and twice that shorter along the normal, a landing's squash added to it ("The ball's roll" below).

The swell scales the ball about its centre, and the draw then moves the centre along the normal by the ball's radius of 100 times what it has taken off its height, so its underside stays on the face and its top alone rises and falls.
On a level with 99 seconds that is a breath every 62 frames, just over a second, quickening to one every 22 as the clock runs down.

The draw scales the ball by a second amount too, twice a word at 700 ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)) plus the burning ball's swell ("What harms the ball" below), held to 4096, drawing it that much wider across the face and that much shorter along the normal (`0x8003138c` to `0x800313b0`, `0x800313dc` to `0x800313ec`).
The centre's lift takes that amount in as it takes the breath, so a burning ball spreads flat on its face, at the most twice as wide and with no height.

## The ball's moves

**The ball keeps a frame of three unit vectors, a heading, a side and a normal, and a position, and reads the lattice about itself every frame.**
Its words lie in a record of its own, whose address on each disc `tools/kula_disc.py` holds, and a word of the ball said to be at a number, as the one at 356 is, lies that many bytes into it.

The start lays the three from the face and the slot's `f2` ([camera.md](camera.md)), the normal being the face's outward normal.

The draw lays a second frame from the same three, the side, the heading turned round and the normal turned round its columns, the frame the model is drawn in, which says nothing of the way the ball goes, and the body's own turn within that frame is a third matrix ("The ball's roll" below).

The position is the ball's centre:
the start puts it on the face, at its cell's centre and 256 along the normal, and the state the ball rests in lays it 100 units off the face plane nearest it along the normal on every frame from the first, the cell boundary within 256 of the centre, so a centre as much as 356 below where it rests, 256 into its block, or short of 156 above it comes back to the same face, and the distance off the face is the h the shadow fades by ("The shadows" below).

Rolling, the state multiplies its speed by the heading and adds that to the position, **so the heading points the way the ball travels**.

A cell reads as empty where the lattice holds nothing and where it lies at the lattice's edge or past it, at 0 or at 33 or beyond on any axis, and otherwise as what the lattice holds, a moving platform's cell alone read otherwise ("The blocks under the ball" below).
So a block the ball can stand on or roll against is any cell the lattice fills, an invisible block, a crumbling block and the block a laser's end stands on among them, and a beam's cells, −1 or −2, read as empty.

**The ball's progress through its cell is measured from the edge behind it, so that 256 is the middle.**

The ball has come to the middle of its cell where its progress is 256 or more and the last frame's progress was 256 or less.

**The move step runs in the rolling state alone**, and first asks whether the ball has come to the middle of its cell:
there it stops, the centre laid at the middle, the speed nothing and the state at rest, where the forward request is gone or a turn is asked, so the ball rests at the middles of cells and nowhere else.

Else it asks whether the ball may roll on: it may where the floor ahead is there, else where both cells beside the block under are empty, else only on ice.

Where it may not, a roll short of the middle goes on to it, and a roll already past it stops where it is, the frame's advance taken off the position again.
Where it may, two things can change the face the ball is on, and the roll on to the block ahead is what happens where neither does.

The move step's branch that slides a refused roll on ice on past the middle is never reached, since on ice the test refuses nothing.

**A wall ahead takes the ball up it, with no arc.**
Where the cell ahead at the ball's own level holds a block and the progress has reached 413, the move step lays the centre at 412 along the heading, 100 short of the wall and so touching it.

The turn is made as the camera runs, later in the same frame:
the heading becomes the old normal, up the wall, the normal the old heading turned round, out of the wall, and the ball stands on the wall's face 100 off it, at a progress of 100 from the floor it left, and rolls on up to the middle of that face.

The heading the view lays there is the normal it saved as its last ramp ended, or as the start ran it, so it is the old normal only where no ramp still runs as the wall is met.

At the closed end of a passage one block high, with Up held, that ramp still runs as the ball meets the ceiling, ten frames after the end wall where the ramp takes sixteen, so the heading laid there is the floor's normal, straight against the ceiling's normal and into the block the ball now stands on.
The wall's test then takes the ball again on every frame, laying the centre back and starting the ramp anew, so the ball hangs there with its view pitching on without end, whatever is pressed but the jump:
the block throws a jump back at once, and where Up is let go the ball then rests, its heading still into the block.
On the PAL disc the ceiling comes eight frames after the wall and the ramp takes fourteen, and on the Japanese disc both are as here.

This is read by stepping each disc's own routine over such a passage of plain blocks, and no screen has shown it yet ([backlog item 48](../backlog/item-048-the-ceiling-met-in-a-walls-ramp.md)).
Play's climb lays the ball's own normal whatever the ramp does, so there its ball rolls onto the ceiling and back along it, as the game's ball does where Up is let go at the end wall and pressed again once the ramp is over.

The wall takes the ball whatever stands beside the block under;
its one gate is that the roll was allowed at all, which asks that the floor ahead be there under the wall, or both cells beside the block under be empty, or the ball be on ice.

**An edge takes the ball round it, onto the next face of the block it was standing on.**
Where the centre has passed the edge, the ball's cell having become the cell ahead, with no block under that cell, where the two cells beside the block the ball is leaving are both empty, and where the last frame's progress plus the speed reaches 512, the cell's far edge, past which the progress itself has wrapped, the move step sets the ball going round the edge, lays the progress at nothing and swaps the frame.

The normal becomes the old heading, out of the block's far face, the heading the old normal turned round, down that face, and the state runs the centre round the edge and puts the ball back rolling, from where it rolls on to the middle of the new face.
The two cells it asks after are the two that decide whether the ball may roll on:
going round an edge needs the floor ahead empty and both cells beside the block under empty, and an edge where a block stands beside the block under is refused by the test above of whether the ball may roll on, and in the Simon rooms by the input routine too.

**The input routine's case for the Simon rooms refuses the edge beside a neighbour before the roll starts; the arcade's case leaves the request standing, and the roll's own gate refuses it.**
Its case for the Simon rooms' mode ("The Simon rooms" below), where forward is asked and no jump is, drops the forward request where the floor ahead is empty and a block stands beside the block under on either side;
the arcade's case reads no cell, and nothing else reaches that test.

At rest the forward request starts the roll where a block is under the ball and it may roll on, so a ball facing such an edge from rest does not move in either mode, and one rolling toward it stops at the middle of the last block:
in the Simon rooms the request is dropped on every frame it stands there, and in the arcade the move step, finding the roll refused at the middle, lays the centre there and the ball at rest with the speed at nothing.
A jump asked with it lets the request stand.

## The ball's roll

**Each frame the ball's routine runs in one order:
the level's clock, the pad, what moves and what can hurt, the ball's intents and state, the cells about it, its place in its cell, the move step, the landings, its contact with what it stands on, and the camera**.

The landings take the state as the state and the move step left it, the jump, the hop and the fall each a branch of its own and a ball at rest, rolling or going round an edge none, so a ball the state turns to the fall, from rest, from a roll or at a hop's end, is tried for a platform and then a block on the frame it drops.

The landings come after the frame's read of the cells and lay the ball without reading them again, measuring its place in its cell afresh, so the words a landing's frame leaves for the next, the block under the ball's cell among them, are read about the centre as it stood before the landing.

The pad is not read while either of two countdowns runs, the first a device's, an ending's or the fly-in's wait ([camera.md](camera.md)), the second a run of frames the game rolls the ball for itself:
before the pad, on every frame the second count is not nothing, the ball's routine takes one off it, asks the roll and drops the turn and the jump, and the gate reads the count after, so the pad is read again on the frame it reaches nothing;
nor is the pad read while the ball stands on a boost button.

The draw that follows draws the ball and then the things on the blocks, and takes the cell of the point 256 along the normal from the ball's centre on each axis, and where that cell is 36 or more, or −2 or less, writes −3 into the level's outcome word, the ball lost.

**The pad asks three things of the ball:
the roll while Up is held, the jump while Cross is held, and a turn, left or right, as Left or Right is pressed**, all three of which the input routine first puts at nothing, so a request made earlier in the frame stands only where the pad is not read.

A press is a key held this frame and not on the last, and the loop keeps the last frame's keys on every frame, read or not.

A count runs while no turn does, and once it has passed 6 the last frame's pad is forgotten, so a held Left or Right presses again from the seventh frame after a turn ends, the 6 standing while the option at `0x800a33b4`, which the options menu toggles (`0x8004814c`, `0x80048154`), is set, and 0 otherwise, a held turn then repeating at once.

On the Japanese disc the last frame's pad is never forgotten, so a held Left or Right presses once there and does not press again, which is that disc's turn rule for a ball at rest alone:
what its routine does with a press made away from rest is read under "Not settled" below.

On the Japanese disc the arcade's reading asks the jump on a new press of any of the four face buttons rather than while Cross is held.

There, in the fall, the hop or the jump, a new press asks nothing and is kept (`0x8009f4b4`), and on the first frame the routine runs with the ball out of the air a press kept asks the jump of any face button held then and is let go whether one is or not, so a press made in the air and held as the ball lands hops or jumps it on the frame after the landing, and one let go first is lost.

The level's start lets a press kept go as well.

The Japanese Simon rooms set Cross's latch by the same rule in place of a held Cross, so a move there takes a new press, and a press kept from the air comes to nothing, since it is let go on the first frame at rest and the latch it sets is cleared on that frame, the idle count standing at 1 ("The Simon rooms" below).

A Left or Right pressed while a turn runs waits and is asked as the turn ends.

Nothing is read until the view routine has marked the ball live, which the fly-in holds off for 69 frames.

The intents take the requests at rest, a jump asked with the roll as the forward jump and alone as the hop, else the roll, else a turn;
rolling, a jump asked is the forward jump at once, whatever the roll's request, and a turn may be asked during a hop.

**From rest the ball reaches its top speed in six frames, and a block from rest takes 18.**
The rolling state first moves the centre across toward the middle of its cell by 8 a frame where it is more than 8 off, then grows the speed by 6 a frame to 33 and moves the centre by it along the heading, so the speeds run 6, 12, 18, 24, 30 and then 33, 90 units in the first five frames and 33 a frame after, and the middle of the next cell, 512 on, is reached on the 18th frame, 0.3 s, where the move step lays the centre at the middle and drops the speed where the roll is no longer asked.

Rolling on, with Up held through the middle, the ball covers a block in 512/33 frames, 15 or 16 by turns, 0.26 s.
A roll's speed is the spin's speed too, and the rest state puts the spin's speed at nothing on every frame it runs.

A roll over nothing, with no block under the ball's cell, between 101 and 427 of progress and not on a platform, drops the ball into a fall, as a ball at rest with the block under it gone is dropped, each by the block under the ball's cell as the last frame's read left it (`0x8002f8f0`, `0x8002f93c`), the state running before the frame's read of the cells;
a slide on ice is where a roll gets there.

The roll runs on past its drop as a roll that does not fall runs on, the speed the drop put at nothing growing by the roll's gain and the centre moving on by it, which the spin's speed takes, so the ball comes a step on along its heading on the frame it drops, turning at that speed, and the fall drops the speed on the next.

A turn asked while rolling stops the ball at the next middle, as "The ball's moves" above has it, and a held Left or Right, pressing again on every frame once the count has passed 6, asks the turn there;
a tap short of the middle is lost.

**A turn in place turns the ball's frame at once, the body not at all, and the view over 19 frames, 53 a frame, 0.32 s.**
A turn is refused while a turn or a face change's ramp (below) runs.

The view routine, later in the same frame, swaps the ball's frame, so the ball faces its old left or right from that frame, and then on each frame of the count adds the step to the view's yaw and clamps the ball's speed to 10 while the count runs, a roll started during a turn being slowed and not refused.

The camera is built not from the ball's frame but from the side, the normal and the heading the view holds, turned by the yaw about its down axis and by a pitch about its right axis, a positive yaw turning it left and a positive pitch down.

So over a turn the view turns from the old frame by 53, 106 and so on to 954 on the 18th frame, and on the 19th, as the count runs out, takes the ball's side and heading with the yaw at nothing again, the last step being the 70 left of the quarter turn's 1024.

The draw of the frame the turn starts on, taking no spin step, turns the body's matrix by a quarter turn about the frame's down axis and the frame's matrix by the same turn the other way, so their product, which is what is drawn, is as it was:
the body stands still in the world while the view turns round it, and from the next frame the spin turns it about the new side.

**Round an edge the centre runs a quarter circle of the ball's radius in four frames, and the view pitches after it over 13.**
The state the move step enters ("The ball's moves" above), with the centre laid at the edge and the frame swapped, moves the centre along the new normal and the new heading by 38 and 8 on the first frame, 32 and 22 on the second, 22 and 32 on the third and 8 and 39 on the fourth, 100 along the normal in all, from the plane of the new face to the ball's rest height, and 101 along the heading, from 100 short of the new face's near edge to 1 past it, each point within a unit of 100 from the edge.

The fourth frame lays the centre 100 off the face plane nearest it and puts the ball back rolling at the speed it came with, from a progress of 1, so the middle of the new face is 255 on, eight frames at 33.

The view runs a ramp, adding 78 to its pitch on each frame of a count of 13, 78 to 936 over twelve frames, and on the 13th takes the ball's normal and heading with the pitch at nothing, 88 for the last step, 0.22 s in all.

Once the move step has sent the ball round an edge it sends it round no other until the progress reaches 101.

On the four draws a frame behind the arc's four frames, each taking no spin step, the frame's matrix is turned by −256 about its own x, the side, 1024 in all, so the body turns a quarter turn round the edge in the roll's sense.

While an edge's ramp or a wall's ramp runs the frame's matrix is not rebuilt from the frame, and the rebuild as an edge's ramp ends finds it within a few 4096ths of what the four turns left.

**Up a wall the roll goes on from a progress of 100, and the view pitches over 16 frames of 64.**
The wall lays the centre at 412 and the view swaps the ball's frame as "The ball's moves" has it, so the heading runs up the wall and the centre, 100 off the wall and 100 off the floor, stands at a progress of 100 on the new face, from which the roll goes on at its speed to the middle, five frames at 33.

The pitch runs −64 a frame to −1024 and the view takes the new normal and heading as the count runs out, so the turn up is even, 16 steps of a sixty-fourth of a turn, 0.27 s.

On the frame after the wall takes the ball the draw takes no spin step and turns the body's matrix by −1024 about the frame's x and the frame's matrix by the same the other way, so the body is as it was and the frame alone has turned up the wall under it.

**The ball falls 5 a frame faster to 66, and lands where the point under its centre enters a block.**
The fall starts down at −10 from a roll or from rest and at −30 after a hop over nothing, and adds −5 a frame to no more than −66, 3960 units a second, moving the centre by it along the normal and by its speed along the heading, which the fall first drops wherever it is forward, on every frame of the fall, and lets decay by 6 a frame toward nothing where it is back, a bounce's speed, so a falling ball never travels forward, whatever a roll, a jump or a block above left in it, and drifts back only after a bounce.

The spin's speed grows by 6 to 33 while Up is held and wanes by 1 a frame otherwise, so a falling ball keeps turning.

On the PAL disc the spin's speed grows in a fall by the same 6 a frame, to 40, the one gain of the roll and the fall the PAL build leaves unscaled.

A falling ball with a block ahead at its level, at a progress of 411 or more, is held at 409, and with one behind, under 102, at 103, about its radius, 103, off either wall, on a frame the landings below take it nowhere, since a platform or a block that takes it ends their branch before the holds.

Each frame the landings try a platform under it and then a block:
the landing takes the point 100 under the centre along the normal and looks up the cell it lies in, and where that holds a block that is not part of a moving platform lifts the centre 100 along the normal and lays it 100 off the face plane nearest it, at rest.

On the Japanese disc the landing takes the point 101 under the centre, a unit deeper, and lifts the centre 100 as here, so under a jump's snapped centre the point lies a unit inside a block whose face's normal points the positive way, where this disc's point lies on the face plane and that landing fails (below).

Where Up is held the speed is 33 at once, the spin's speed written nowhere, so what the ball turned by in the air stands until the next state writes it, the rest state's nothing on the frame after, the hop's nothing or the roll's copy of its speed.

Where it landed short of 180 of progress with no jump asked, the roll is asked at 33 and the count the game rolls the ball by put at 1, which the next frame takes to nothing before the pad's gate, the pad then dropping the request with the others before it reads the keys, so the request is lost wherever the pad is read.

A ball landing on plain ground rolls on only where Up is held, from the near third of a block or beyond it alike, and rests where it landed otherwise, the speed standing as the landing left it for the roll asked next, whose start writes no speed, so a ball that lands from a jump and rests rolls off at 33 from its first frame.

A ball that comes down at −66 shudders the pad as it lands, where the vibration option is on.
The map shudders no pad, then or at any other moment the game does.

The same landing shakes the screen:
with a magnitude of 3 over 24 frames, down the screen alone ("The crumbling block" below for the shake), and no other landing does but a jump's landing on a block after the ball came down on a platform at −66, which leaves the fall's speed standing ("The blocks under the ball" below).

A landing or a hop's end squashes the ball:
the squash rises by 187 a frame for four frames, to 748 of 4096, and comes off by 100 less 10 each frame, 90, 80 and on down to no less than 20, gone in 28 frames, 0.47 s, and is drawn with the breath as one squash, wider across the face by it and twice as much shorter along the normal.

On the PAL disc the squash's figures stand unscaled, so it is gone in the same 28 frames, 0.56 s there.

**The jump runs the centre along a table of rows from the mesh file, 30 frames in the air, and lands two blocks on.**
The forward jump needs a block under the ball.

It saves the centre, takes the count of 33 and the first row of the table in the .GGI's section 5, counted from 0 ([ggi.md](ggi.md)), and sets the speed and the spin's speed to 33;
the rows write neither, so the ball turns at the roll's full rate through the arc.

Each frame the count falls by one, and from 3 straight to nothing, and while it stands a row's height, right and back are taken, turned by the ball's frame, right along the side, back against the heading and height along the normal, and added to the saved centre, which is drawn across toward the middle of its cell by 8 a frame as a roll's centre is;
so the rows run for 30 frames, 0.5 s, the centre 458 up on the 15th and 16th and 986 along on the 30th.

On the 31st the centre is the saved one moved 1024 along the heading, two blocks, and the landing is tried.

On the PAL disc the arc's count of 28 falls by one to nothing with no skip, so its 27 rows run 27 frames, 0.54 s, the centre 411 up on the 14th and 15th and 1024 along on the 27th, and the landing is tried on the 28th ([ggi.md](ggi.md)).

On a face whose normal points the positive way along its axis, +x, +y or the underside, the point 100 under the snapped centre lies on the face plane itself, the saved centre having been laid 100 off it, and the lookup's rounding, which adds 256 to each coordinate and shifts it right by 9, puts it in the cell beyond the block, so that landing fails and the fall's landing, on the frame after, lays the ball where the snap left it.

The long jump takes each row's three numbers three halves over, the odd half dropped toward nothing, and lands 1536 along, three blocks, a word of its own counting the rows from the 1 it is armed with, the landing asking 3 or more of it, so its apex is 687.

The word is armed by the boost button's launch and by the bouncy pill's latch on the pad, both below;
it is put at nothing by the level's start, by a landing on a block or on a platform and by a bounce off a wall or a drop under a block above, and on every frame outside the jump's state the ball's routine puts a word of 2 or more at nothing, so a word armed at 1 waits for the jump and a count left by anything else is gone on the next frame.

Failing the landing, the ball falls from there with its speed along the heading dropped, down at the size of the last frame's change along the normal whichever way it went, 56 a frame, and with the long jump's word cleared, so a jump that finds no block two blocks on comes straight down in that cell and a long jump straight down three on, the two sharing the path from the landing's try.

A jump from a roll saves the centre wherever the roll had it, and lands at the same progress two blocks on.

**The hop runs the same rows a row ahead, in place and without a turn of the body, and a held Cross strings hops together with no rest between, each sinking the ball 14 further.**
The hop runs by the same count from the same first row, and writes neither speed at its start.

On each frame of its rows the hop puts the spin's speed at nothing and moves the centre by the next row's height less this row's height, along the normal and by nothing else, from where it is, so on its k-th frame it stands at the k-th row's height, a row ahead of the jump, 458 up on the 14th and 15th and 14 below where it began on the 30th, and does not turn, not even after a jump.

A hop from a ball that rides a platform leaves it and marks the hop carried, and while the mark stands each row adds the platform's step this frame to the centre as well ("The blocks under the ball" below);
the hop's end, the drop under a block above, the jump's start and the level's start put the mark at nothing, and a landing on a platform leaves it, which harms nothing, no row reading it but a hop's rows.

As the count runs out it asks after the block under the cell the centre stands in, as the last frame's cells left it:
with one there the ball is at rest and the squash restarts as a landing's squash does, and with none it falls at −30 with no speed along the heading.

The rest state's lay takes the 14 back on the first frame without Cross;
but Cross held is the jump asked on every frame, and the intents, which run before the state and take the requests at rest alone, start the next hop on the frame after the end, so the lay never comes between held hops and the 14 adds up, 14 a hop.

On the eighth, 112 in, the centre's cell is the block's own cell, and over a lone block the eighth hop ends in the fall, which the landings take on that frame, at −30, laying the ball at 100 again with a landing's squash;
over a deeper floor the sink goes on until Cross is let go, and the lay brings the centre back to its face from as far as 356 in, which the 26th hop passes.

Over a lone block the cells are read on that frame before the landing, about the centre inside the block, so on the frame after the word under the ball reads nothing, and where Cross is let go and no hop starts, the rest state drops the ball by it and the landings take it on that frame too, at −10, a second landing with its squash and its sound.

On the PAL disc the hop's count falls to nothing the same way, so its 27th frame reads the row past the section's 27, a height of nothing ([ggi.md](ggi.md)), and the hop ends at the face's level, held hops sinking the ball by nothing;
and a hop over nothing falls at the last frame's change along the normal, 56 a frame from that row, where this disc's fall starts at −30.

On the Japanese disc the hop's start, where the ball rides no platform, first lays the centre 100 off the face plane nearest it, so a hop that starts on the frame after another's end starts from the face and held hops never sink there;
and since that disc asks a new press for each jump (above), hops follow one another without a rest only where a press made in the air is held through the hop's end.

**A block met in the air bounces the ball back, and one above drops it.**
Jumping, the landings try a platform and then a block only while the count is under 12, the arc's last nine rows, and then a wall:
from a progress of 412, with a block ahead at the ball's level, or ahead and above where the centre is 412 or more into its cell along the normal, within its radius of the cell over its own, or in the floor ahead, the cell ahead one below the ball's own cell, where it is under 100, the ball is moved back twice the change of its progress since the last measure (below), and falls at that change reversed, with the spin's speed at nothing.

The wall is tried only where that change is nothing or more: where it is below nothing the test finds no wall and asks neither a cell nor the arrow's flag ("The blocks under the ball" below).

The bounce starts the fall down at −10 where the ball's rise since the last measure (below) is above nothing, and where it is not leaves the fall's speed as it stood, which the jump's rows never write.

On a row that follows another row of the jump the change of the progress is the row's own advance wherever the progress is 412 or more, the centre having stayed in its cell, and on the first row it is that advance too wherever the last measure was taken where the jump began.

A ball that rides a platform is measured against the platform, its position words kept relative to it, and the leave lays the ball back in the level and measures nothing ("The blocks under the ball" below), so on the first frame of a jump off a platform the change is the centre's progress in the level less its progress on the platform, the row's advance only where the platform stands whole blocks from its home along the heading:
where the change is below nothing the wall is not tried on that frame, and otherwise a wall met there throws the ball back by twice the whole of it.

A roll the move step stops past the middle is set back by its speed once the frame has measured it ("The ball's moves" above), so a jump begun on the frame after reads its first row's advance less that speed.

A block over the ball's own cell, or ahead and above from a progress of 412, or behind and above under 101, met with the centre 412 or more into its cell along the normal and its rise nothing or more, drops the ball at that rise reversed, the centre set back by twice that rise along the normal and the speed and the spin's speed at nothing (`0x800309f8`).

The rise is the change of the centre's measure into its cell along the normal since the last measure.

The ball's routine measures once its state has run, and a landing on a block or on a platform measures again where it has laid the ball, so the rise the test reads is the frame's own move, or the move since the landing where the frame before landed.

So the test runs at no rise as at one, and on the frame the centre drops back out of the cell over its own into its own, where the measure comes back near the cell's top from near the bottom of the cell over it and reads as a rise of nearly a block:
on the hop's 20th frame the centre drops from 7 into the cell over its own to 499 into its own, a rise of 492, and a block over its own cell then sets it back 984, through the cell under its own, and drops it at −492, which the fall takes to its top of −66 on the frame after;
the jump drops back so on its 21st frame.

The cells that test reads then are the cell the centre has just come down out of, which only a block it came into in the air fills, as a hop a platform carries can come into one ("The blocks under the ball" below), and with it, from a progress of 412, the cell ahead of that one, or under 101 the cell behind it.

Over a jump's centre those two are cells it has just passed through or the wall test has read;
a hop from a block moves along its normal alone and enters neither, and where it keeps its heading its way up tried both at the same progress, on the frames the centre stood 412 or more into its own cell, the 6th frame to the 9th frame from the rest height.

A hop takes a turn, and the view routine swaps the ball's frame for it later in the frame the turn is asked on, once the landings have run (above), so the test first reads the turned heading on the frame after.

So a hop turned in the air reads the cells ahead of and behind the one it comes down out of by a heading its way up never tried them by:
where the ball stands 156 or more off its cell's middle across its heading and the turn is asked from the hop's 9th frame to its 19th frame, the 20th frame finds the centre 412 or more into its cell along the turned heading, or under 101, and a block one above the ball's level in the cell the ball then faces, or in the cell behind it, sets it back 984, into the block under it, and drops it at −492, out through that block's underside on the frame after.

A turn asked sooner is read on the way up, where that block drops the ball at the frame's own rise reversed and the ball lands on its floor, and a turn asked from the 20th frame on is read with the centre back in its own cell and falling, where the test does not run.

A ball stands so far off its cell's middle across its heading where a jump from a roll has landed it that far along its cell (above) and a turn in place has turned it, the centre staying where it is.

The measure reads a rise of nearly a block too where the centre sinks out of its own cell into the cell of the block under it, as the eighth of a string of held hops sinks it on its 30th frame (above):
the centre comes from 43 into its own cell to 500 into the block's cell, a rise of 457, and the cells the test reads are then the cell the ball stood in and, from a progress of 412, the cell ahead of it at the ball's level, or under 101 the cell behind it, which no row of a hop tries before, the hop's branch testing no wall.

So where the ball rests 412 or more into its cell before a block at its level, a wall one block high, or under 101 with such a block behind it, that frame sets it back 914, through the block under it, and drops it at −457, where with no block beside it the eighth hop over a lone block ends in the fall and lands (above).

A jump from a roll rests the ball before such a block on a face whose normal points the negative way along its axis:
begun at a progress of 412 to 449 it lands at that progress two blocks on (above), 63 to 100 short of a block at its level in the cell after, and a jump begun from 450 meets that block as a wall first, its 30th row standing 38 short of the landing.

On a face whose normal points the positive way the jump's landing fails there and the fall is held at 409 before that block (above), short of the 412 the test asks, so the eighth hop ends as over a lone block.

On the PAL disc the arc's apex, 411 up on the jump's 14th and 15th frames and the hop's 13th and 14th frames, leaves the centre 511 into its cell, so the test runs at no rise on the jump's 15th frame and the hop's 14th frame, a block over the ball's own cell met there setting it back by nothing.

On the PAL disc a hop from a block is thrown down neither way:
a hop ends at the face's level there, so a string of hops sinks the centre by nothing, and the arc's apex leaves the centre in its own cell (above).

The Japanese disc throws down neither of the two hops, since its measure puts a rise of exactly 492 at nothing, so that a hop turned in the air is dropped where it stands, and no string of hops sinks the ball there ("Not settled" below).

Hopping, the landings try a platform alone while the count is under the jump's 12, never a block, and then that test for a block above on every row the count leaves, the mark a platform's leave sets (below) asked nowhere on the way, so a hop off a platform is dropped under a block above as a hop from a block is ("The blocks under the ball" below).

The test asks first after a platform overhead, which drops the ball as a block above does where the ball lies along the platform's body ("The blocks under the ball" below).

A jump that follows a platform's leave is spared that test:
the leave marks the ball ("The blocks under the ball" below), and the jump's test for a block above, which follows the wall test where no wall was met, runs only while no such mark stands.

Nothing clears the mark but the level's start and the jump's end landing on a block, so a landing in the arc's last rows, a landing on a platform, a bounce off a wall, a hop and the fall after a failed end landing leave it standing.

The mark gates nothing else: the wall test, the landings in the arc's last rows, the fall and the hop's test for a block above run whether it stands or not.

So a jump off a platform, and every jump after it until a jump's end lands on a block, is never dropped under a block above:
from a block's middle the blocks over the ball's own cell and over the cell ahead of it are met by that test alone, and the centre rises 458 up, 46 into the block over the cell ahead, the ball drawn inside it, with neither the sound nor the shudder a block above gives (`0x80030a94`), and lands two on.

On the PAL disc the arc's apex, 411 up, leaves the centre a unit short of the block over the cell ahead, the ball drawn 99 into it, and from a block's middle the arc meets that block by the gated test alone and the block over the ball's own cell by no test at all.

A block three above the floor is never met:
the test for a block above runs only with the centre 412 or more into its cell, and the arc's apex puts it 558 off the face the jump left, 46 into the cell two above, the cell three above beginning at 1024, while a block two above is met from the first row that brings the centre within 100 of it.
OBJ LEVEL's beam end over its floor stands three above, and the jump under it clears it.

A snapped centre that lies in a block lands all the same, the point under it lying in a block too, and is laid 100 off the face plane nearest it, inside the block where it was less than 156 over the block's far face;
the wall met a cell before, at 412, is what stands between the ball and that.

**The boost button takes the pad from the ball, rolls it on and launches it as the long jump, three blocks on and 687 up.**

On the ground, with a button under the ball, the hazards routine puts the count the game rolls the ball by at 10 on every frame the progress is 151 or more, so the roll is asked from the frame after, and from 231, or at any progress while the landing's flag stands, which a landing on a block and a hop's end on one set and the frame clears before the intents, so for the hazards of the frame after alone, it launches:
the launch sounds and shudders the pad, the count put at nothing, the jump and the roll asked, the long jump's word armed with 1 where it is nothing, and the turn dropped.

The intents of the same frame start the forward jump, at rest or rolling, which the word makes the long one, 30 rows to a landing 1536 along at the progress the launch found.

So a ball rolling onto a button rolls on without the keys, is rolled on by the game from 151 and leaves on the first frame its progress is 231 or more, within a frame's roll past 231;
a ball that lands on a button, from a jump, a fall or a hop, leaves on the frame after, from where it landed, whatever the keys;
and either lands three blocks on at that progress, so a button three blocks on from another sends the ball on again on the frame after it lands, where a plain block holds it at rest, or rolling where Up is held.
The level's start puts the count, the long jump's word and the flag at nothing.

**The bouncy pill asks the jump on every frame and takes Up and Cross through a latch, so the ball bounds whenever it is not rolling, and forward only once Up has been held four frames.**

While the pill's word at `0x800ba33c` is not negative the pad routine asks the jump on every frame it is read, whatever the keys, and in place of the plain reading of Up and Cross runs the latch:
Up held sets a latch at `0x800a33b8` and Cross held one at `0x800a33b6`, a count steps by one on every frame either latch stands and is put at nothing on a frame neither does, and while the count is under 4 nothing more of Up or Cross is read;
from 4 the roll's request is the Up latch, the long jump's word is armed with 1 where both latches stand, the word is nothing and the ball is not in the forward jump, and both latches are cleared with the count kept.

So Up held asks the roll on every frame from the fourth, the latch it sets again on each keeping the count stepping, and Up tapped asks it once, on the fourth frame counting the tap's own frame, its latch standing until the count passes 3, the count starting over on the first frame after that on which neither latch is set again.

Nothing outside the pad routine clears the latches, and the level's start puts the count at nothing in the Simon rooms' mode alone, whose reading of the pad shares the three words, so a latch or a count the last pill left stands into the next level.

After the pad, on every frame the pill's word is 839 or more, which it is from the pill's 840 on ("What the ball takes" below), and the ball is rolling, the ball's routine drops the jump and the roll and adds one to the word, so the jump the pad asks never reaches the intents while the ball rolls, and a roll under the pill runs on to the next middle, where the move step rests the ball with the request gone.

So a ball that takes the pill rolling rolls on to the middle, Up held or not.

One that comes down on it, from a jump, a hop or a fall, with the count at nothing hops on the frame after, Up held or not, since Up held steps the count to 1 there and the roll's request waits for 4.
With a count of 3 or more left by an earlier pill, Up held gives the roll's request on that first frame, and the ball jumps forward at once.

The frame after a roll's stop, a landing or a hop's end starts the next hop or jump, forward where the Up latch has stood four frames, in place otherwise:
with Up held the ball bounds two blocks at a time, with Up and Cross held three, the long jump's word armed again after each landing clears it, and with Up released it hops where it is, until the level ends or an invincibility pill puts the word back.

A long jump from the middle of its block toward a block two on and one up lands on it by the landing's own rule:
the landings are tried from the 22nd row, and on the 24th the point 100 under the centre, 474 up and 1243 along, lies in that block, so the ball is laid 100 off its top face at 475 of progress in it, where the plain jump, 458 up at its highest, is thrown back off it as a wall (above).

The viewer bounds the ball under the pill as the game does, but starts the latches and their count at nothing with a run, which is one level, so a latch or a count the last pill left is not carried into the next level as the game carries it.

**The body is a matrix of its own, kept from frame to frame and turned on each by −5 times the spin's speed about the frame's x, the side**, that speed being the roll's speed while the ball rolls, 33 through a jump's rows and the frame it lands on, nothing at rest and through a hop, and in a fall what Up grows or lets wane;
165 of 4096 a frame at full speed, a turn every 25 frames, 0.41 s, where a ball of its radius rolling without slipping would turn every 19.

The draw multiplies the frame's matrix by the squash and then by the body's matrix, and the camera's matrix by that, so the squash lies along the face and the body's turn within the frame, and it straightens both matrices on every frame but one that turns them for a turn, an edge or a wall as above.

The level's start lays both as the identity, the body aligned with its frame, and a jump's landing leaves the body alone.

The viewer lays a landing on a block as the game does but for one case (below), the centre lifted its radius along the normal and then laid its radius off the face plane nearest it, so a centre the landing finds deep in a block, lifted short of the block's middle, is laid inside the block, its radius over the block's far face, and the rest state drops it on the frame after where no block lies under the cell it stands in.

Where the viewer drops it there on a face whose normal points the negative way along its axis, the ball falls out of the block, the point under its centre lying on the far face plane, which the lookup's rounding puts in the cell beyond (above).

On a face whose normal points the positive way the rounding puts that point in the block, so by the game's instructions the landing takes the ball again where it lies, inside the block, on every frame the rest state drops it;
the viewer does not lay it there, and stands a centre the landing finds that deep on that block's face, a block further along the normal ("Not settled" below).

A hop's end in the viewer asks after the block under the centre's cell by the lattice as it stands, where the game asks by the last frame's read.

The viewer swaps the ball's frame as its intents take a turn, ahead of the frame's state and landings, where the game's view routine swaps it once they have run, so the viewer's test for a block above reads a turn on the frame it is asked and throws the ball for a turn asked from the hop's 10th frame to its 20th frame, where the game throws its ball for one asked from the 9th frame to the 19th frame.

A key tapped over frames the pad is not read for, which the game never sees, the viewer keeps for the first frame that reads it, one a key, so that with Motion off a tap can carry the level through its opening, a deviation of the viewer's own.

With Hold to hop turned on, the viewer asks the jump of a held Cross on every disc, the Japanese among them, its other deviation here, and the Japanese table's own jump and hop's lay stand unused.

The viewer's turn deviates as well:
outside a Simon room it keeps a turn pressed until the ball can take it, under every table, and under the Japanese table it takes one pressed away from rest as it does under this disc's table, neither as the game does ("Not settled" below).

## What the ball takes

**The ball's contact with what stands about it runs after the landings, over the 27 cells about the ball, and takes a pickup whose middle its centre has come within reach of.**
The walk over them takes a thing off a block of a kind below 5 alone, and passes over a slot whose `f4` is 0 and one whose type the loader marks as no pickup, as the exits, the devices and the arrows are.

The empty slots, the start, the captivators and a crumbling block's type word get no entry from the loader and keep the file's `f5`, and the start is never taken because its `f4` is 0 on every level and is passed over before its entry is asked.

The walk's own case for type 27, which takes a fruit of every kind at once for one fruit's 2500, is never reached, and the number in `f5` says where the entry is and nothing else, so the order the loader meets the pickups in decides nothing in play.

For a thing it reaches the walk squares the distance from the ball's centre to the thing's position and passes over the thing unless that is under its reach squared plus 10000, the ball's radius squared.

The reach is 160 for most pickups, 150 for a key and 180 for a fruit, and the position is where the draw walk last put the thing:
its block's centre moved along the face's normal by its stand, 386 for most, 406 for a coin, 416 for type 42, 436 for an hourglass and for a gem of the second or third cut, the first cut standing at 386, plus the bob or the circling turned into the face.

So the ball's centre, 356 from its block's centre, is 30 to 80 short of a pickup's middle along the normal, and the ball takes a pickup on its own face as its centre comes within about 170 to 185 of the block's middle, 200 for a fruit, at a progress of about 70 to 85 coming in, so one on the block ahead is taken only once the ball is on that block, the bob moving each mark by a few units and type 42's circling by up to 100.

**A pickup taken is gone from its face, scores at `0x800a53c8` and starts an effect.**

The walk's tail writes 0 into the slot's `f4` and its type and takes the painted shadow off the face.

The routine that takes it off reads the block's kind off the loader's table of faces (`0x8002c1f8`) and writes 0 into byte 3 of the face's flags word, the mark for the model's second quad that the loader sets on a plain block under a type of 20 or more, a start on a clock counting as the clock (`0x800276e0`, cleared at `0x8002c248`), and on ice under a type of 20 to 49 but 26, 28 and 30 (cleared at `0x8002c284`), and on a plain block in a level with no key, where the loader sets bit 16 of the word instead under the same types (`0x80027770`, `0x80027784`), clears that bit (`0x8002c22c` to `0x8002c244`), so the face is the bare stone, ice or swirl again.

All of it happens unless the case asked to keep the thing, which type 42's brown form alone does, ending the level as a captivator's touch does ("What harms the ball" below).

What each is worth is in [level-format.md](level-format.md);
the pills score nothing, and a fruit also sets its bit in the word at `0x800a5664` that the loader reads the next fruit's type from, the first of the five whose bit is clear, or the level's own fruit where every bit is set.

**A key takes one off the keys left, and the last opens the exits.**
The keys left, which the loader counts into `0x800a33fc`, come down by one, and where they reach nothing the key's case writes 0 into the exit's `f3`, the green model, 1 into its `f4`, open, and 1 into the hidden exit's `f4`, each the last of its kind the loader met.

**The hourglass turns the clock round and scores by what it leaves.**
Its case takes the clock at `0x800a573c` from 5999, a tick short of the 6000 the breath takes the time against, and writes the difference back, so a clock at c ticks becomes 5999 − c, and adds 10 for every whole second of the new clock, 50 ticks each:
taken as soon as the ball can move on a 99-second level, its clock down to 4880 by the first read of the pad, it leaves 1119 ticks, 22 whole seconds, and scores 220, and taken with s whole seconds left it leaves 119 − s and scores 1190 − 10·s, 1190 with less than a second left.

On the PAL disc the case takes the clock from 4999 and adds the same 10 for every 50 ticks of what it leaves, so taken as soon as the ball can move on a 99-second level, its clock down to 4879 by the first read, it leaves 120 ticks and scores 20, and taken with s whole seconds left it leaves 99 − s and scores 990 − 10·s, 990 at most.

On the Japanese disc the case takes the clock from 7199 and goes on with nothing added to the score, so the hourglass scores nothing on that disc, and taken as soon as the ball can move on a 99-second level, whose clock the start fills to 7140 and the first read finds at 7070, it leaves 129 ticks.

**A pill or the sunglasses set a word the hazards routine runs down.**
The level's load sets the four words to −1.

The lethargy pill sets its word, at `0x800ba338`, to 360 and, where the count of players at `0x800a33cc` is under two, sets the mode word the frame loop waits by ("The frame" above), which starts the screen's effect ([camera.md](camera.md)).

Each pass the hazards routine takes 2 off the word while it is not negative and ticks the clock 4 more, 724 ticks beyond its own over 181 passes, the routine testing the word before it counts it down, and on the pass it finds the word at nothing it asks the effect's end.

While the mode word stands the frame loop waits two blanks a pass instead of one ("The frame" above), from the pass after the pill's pass to the one the fade clears it on, 192 passes, 384 blanks, 6.4 s, so the ball and everything that moves run at half pace in real time, and the clock, 5 ticks a pass at 30 passes a second, loses 2.5 of the HUD's seconds a second where it loses 1, 15 of them in the 6 s the 181 passes last, 9 more than those seconds cost otherwise.

Play clears the mode on the frame the level's outcome is written, as the game's loop clears the mode word on the ending's first pass ([camera.md](camera.md)), so the ending's view shows no ghost and its passes wait one blank each, or the flash's blanks while a teleport's flash still stands.

The invincibility pill sets its word to 840, which comes down by one a frame;
while it is not negative every death the pill guards is refused ("The level's clock and its end" below names the three it does not), the bouncy pill's word is put back to −1 and the lethargy pill's word, where it is not negative, to 0, which ends a lethargy pill still working, and since the routine tests before it counts the ball is safe for 841 frames, 14 s.

The bouncy pill sets `0x800ba33c` to 840 and nothing counts it down, so the ball bounds as "The ball's roll" above has it until the level ends, or until an invincibility pill, which the disc places only on OBJ LEVEL, a level that never appears in the game, puts the word back.

The sunglasses set `0x800ba334` to 840 and turn on the flag at `0x800a5a98` the invisible block's light draws every face through, ending any blink still running;
the hazards routine counts the word down by one a frame and at nothing starts the blink, in which the flag goes off and on in 21 spells, off first and last, the first of 8 frames and the rest of 9, so every invisible face shows for 841 frames, 14 s, and blinks for 188 more, 3.1 s.

The blink runs on through a pause, which runs the ending's routine in the ball's routine's place and so holds the word, since the frame's draw steps the blink under the word at `0x800a5e78`, which a pause clears on Select alone ("The blocks under the ball" below);
the map's play has no pause.

Play takes a pickup where the map draws it, bobbing and circling from the angles the map hashes for the thing, since the game's angles are random, and without the ten the game's bob stands above its stand, which the table does not ship.

The 200 a fruit takes off a word by the world ("Not settled" below) play does not keep, nothing in the map reading it.

## The devices under the ball

**The hazards routine, which the ball's routine runs before its intents, runs the switch and the teleporter under the ball every frame**, each asking first whether the ball is in the air, falling or in a jump's rows, where neither acts and both clear a marker.

The marker keeps a device from acting twice in one visit:
a device that acts writes its type there, a device finding its own type there does nothing, and the ball's routine clears it once the ball's progress or its measure across is more than 100 off the middle, outside 156 to 356, as the hazards routine does after a teleport that leaves the progress at 357 or more.

**A switch is thrown as the ball comes within 59 of its middle, along and across, and turns its whole colour over.**
The progress and the measure across have both to be from 197 to 315, and the throw walks the list the switch's `f7` starts ([level-format.md](level-format.md)), turning over each laser's lit flag and each device's `f4`, and shakes the pad.

So a ball rolling across a switch throws it at 197 without stopping, and not again until it has left the middle by more than 100 and come back.

**An on teleporter sends the ball on the sixteenth frame it stands within 89 of the middle, to the middle of the face its `f7` names, facing by that teleporter's `f2`.**
With the slot's `f4` 1, the marker not its own and the progress from 167 to 345, a count starts at 15 where none runs, with an effect on the HUD ("The effects" below), and on every frame one is taken off it, the wait that keeps the pad from being read is laid at 15, and the roll, the turn and the jump are dropped, so a rolling ball stops at the middle.

On the frame the count passes from 0 to −1, the sixteenth, the device is marked, the flash starts ("The effects" below) and the wait is laid at 15 once more, and the ball stands at rest at the middle of the far face, its frame laid from that face and that teleporter's `f2` and the view's frame with it, so the camera cuts to the new face with no ramp.

The body keeps its turn within its frame through a teleport, and the draw after lays it on the new face as it stood on the old.

The count is dropped to −1 where the ball leaves the teleporter (`0x8003a5b4`) or the teleporter is off, and stands while the ball is on the teleporter with its progress outside 167 to 345.

**The ball leaves by an exit it stands on with no key left, five frames on, or at once as it lands on one.**
The hidden exit goes the same way, with an outcome of its own ("The level's clock and its end" below);
both ask that the ball be on the ground, and the five frames start only where no wait runs, while a landing asks after none.

The exit's `f4` is not asked, so the keys left alone open it, and a level with no key never asks ("The level's clock and its end" below).

Play's send lays the ball its radius off the far face, where the game's send lays its centre on the face's plane and the rest state lifts it on the next frame, since play's own cell arithmetic would put a centre on the plane in the block's own cell.

## What harms the ball

**Each frame the ball's routine runs the hazards, what the ball's cell and the block under it do to it, then the captivators' hit test, and a death is a countdown rather than a state**.

A cause sets its ending code and a countdown, the same wait a device lays ("The devices under the ball" above), where none runs yet, the captivators apart, and most freeze the ball:
its state does nothing, nor a jump's rows, nor the move step, nor the landings;
the speed and the spin's speed are dropped, and a mark flashes the ball's light, all three channels running through a sine that steps 1024 a frame, white to black every four frames, over whatever the heat had tinted.

While the countdown runs the pad is not read and the ball's requests are dropped, and as it reaches nothing the ending becomes the level's outcome:
the codes, the countdowns and the outcome's path are in "The level's clock and its end" below.

**A lit beam kills the ball whose cell it is, in four frames.**
With no countdown running and no invincibility pill, the beam sets a countdown of 4, drops the speeds and sets the heat to 1900, so the ball glows red as it dies, stopped but not frozen.

The test is on the cell the centre lies in, on the ground or in the air, so a jump through a beam kills too.

**A ball on the fast star's face scores 5 a frame while the jump is asked and the roll is not and the ball is not hopping, which no level is known to reach.**
The hazards ask it after the arrow's and the ice's cases ("The blocks under the ball" below) and with no other test (`0x8003aaf8` to `0x8003ab20`).

The PAL hazards routine carries the case and the Japanese none, so the 5 a frame is not scored on that disc.

**Fire heats the ball by 40 a frame, by 600 as it lands on it, and kills past 2000.**
The 40 is on the ground alone and the 600 comes besides on the frame after a landing, neither while the invincibility pill runs;
past 2000, with no countdown running, the ball is frozen with a countdown of 25, and while that runs it widens by 210 of 4096 a frame, so it swells as it burns.

Off fire the heat cools by 15 a frame, and on the ground on ice by 150 more, to no less than nothing.

From cold a ball standing on fire dies on its 51st frame, 0.85 s;
rolling on at full speed it takes about 620 a block, and from rest on the first of a row of fire blocks 1040 to cross it, so it dies on the third block, which is what play shows.

The heat shakes the pad by 40 plus a 25th of itself, with the big motor from 126, and tints the ball's light:
the heat, the acid's melt and the ice's cold each add their 400th to their own channel, red, green and blue, and take their 2000th off the other two, the light being 4096 untinted, so the red is doubled at a heat of 400.

**Acid dissolves the ball in six frames.**
On the ground on acid, with no countdown running and no invincibility pill, the countdown starts at 6 and the melt grows by 300, and by 300 a frame more while the countdown runs, held at 2000, so the ball greens as it goes.

Acid alone of the deaths neither freezes the ball nor drops its speed: a rolling ball rolls on through its six frames with the pad dead.

**Under the invincibility pill the ball's light runs red, green and blue by a counter stepping 100 round 8192, a round every 82 frames.**
It raises each channel by three times the sine of an angle of its own, 4096 at a quarter turn, on top of the heat's, the melt's and the cold's tints (above).

A channel rises for a quarter of the round and falls for the next, by up to 12288 either way of the 4096 of the untinted light, red over the first half of the round, green over the middle two quarters and blue over the last half, one channel falling as the next rises, a quarter round apart, about 20 frames, 0.34 s, and the round comes back to red every 82 frames, 1.37 s, the counter landing 8 further along each round since 100 does not divide 8192.

A ball that comes to the pill hot has its red raised twice over while the heat cools by 15 a frame (above), fire adding nothing to it while the word runs, and the flash writes over all three channels where the ball is marked dying;
the three words then go to the model's draw as they stand, and what the renderer makes of a channel past full or below nothing is not read.

The counter starts at nothing as the game is switched on and is never put back, so every later pill carries on from where the last left it, stepping only on the frames the ball is drawn with the pill's word not −1, the 841 a pill lasts.

**Spikes kill in ten frames, the moving spikes while their `f4` is 1.**
On either, with no invincibility pill and no countdown running, the ball is frozen, its speeds are dropped, it is marked dying and the pad shudders.

On the moving spikes the slot's `f4` must be 1, which their cycle sets as they rise and clears with 11 frames of the retraction left ("The moving spikes" below):
on the frame after a landing the countdown is 10, and standing as they rise it is 9, the ending the same either way.

**A captivator catches the ball within 212 units of its position, the wandering ball within 127.**
Each frame, while no invincibility pill runs, the hit test squares the distance from the ball's position words as they stand, with no travel added, to each captivator's position as this frame's move left it, 200 off its face, the corkscrew's position rising with its bounce (below), and a square of at most 44999 catches it, under 16200 for a wandering ball, with no air test and no countdown asked after, so a ball riding a platform, whose words are relative to it ("The blocks under the ball" below) and lie near the lattice's corner, where no captivator of the disc's levels stands, is caught by nothing.

The ball's routine then, unless the ball is captured already, shudders the pad, freezes the ball, sets the countdown to 10, drops the speeds and marks the ball dying, and the captivators stand still while the captivator's ending stands.

Type 42's brown form does the same from the contact walk, but catches nothing while a countdown runs; the green form is collected ("What the ball takes" above).

**The corkscrew catches from where it bounces: a ball rolling under it is within reach only about each landing, and one jumping over it only while it is up.**

The hit test's point is where the loader put the corkscrew's entry, 456 from the block's centre and 200 off the face, plus 400·sin θ along the normal, θ the angle of its bounce, and neither the 150 its draw takes off nor the 170 its shadow takes off enters it.

A ball on the corkscrew's face has its centre 100 off it ("The ball's moves" above), 100 under the point at a landing and 500 under it at the top of the bounce;
straight under, it is within 212 while the rise is at most 112, θ within 186 of a landing either way, 373 of the 2048 angles and 16 or 17 frames about each landing, 0.27 or 0.28 s, and clear for the rest of the bounce, and across the face the reach is 187 at a landing and 7 at a rise of 112.

The test has no air test and takes the ball's position words as they stand, so a jump, whose centre passes over the block near its apex, 458 up and 558 off the face ("The ball's roll" above), is within reach of a corkscrew risen 146 or more, θ from 244 to 1804, 67 or 68 frames of each bounce, and clear for the 21 or 22 about the landing;
the long jump's apex, 687 up, is within reach only of one risen 375 or more, θ from 793 to 1255, 20 or 21 frames about the top.

Play counts the burning ball's swell and does not draw it.
A channel of the invincible ball's light below nothing play holds at nothing, and one past full it leaves to the shading as it stands, since what the game's renderer makes of either is not read.

## The blocks under the ball

**Most of what is under the ball acts on the ground alone, and ice rolls the ball on.**
The hazards ask the air test before the kinds and types under the ball:
a ball falling, or in a hop or a jump while its count stands at 2 or more, through all its rows, is in the air, and the laser ("What harms the ball" above), the arrow and the ice's two requests, which come before the test, act in the air too, while fire's heating asks a test of its own.

The word for what the ball stands on ("The shadows" below) reads 2 for a kind-2 block.
A plain block's word is the type of the slot on the face the ball stands on, so a type-2 patch on that face reads 2 too, and a patch is ice to everything that asks the word, the test of whether the roll may go on ("The ball's moves" above) included.

On ice, the word reading 2, the hazards make the forward request and drop the turn's request on every frame, after the input routine and before the intents, so a ball on ice never rests, never turns and rolls on through every middle;
the jump's request stands, so Cross on ice is the forward jump.

On ice the test of whether the roll may go on refuses nothing ("The ball's moves" above):
over an edge beside a neighbour, where nothing takes the ball round, it falls from 101 of progress in the cell beyond;
an edge with nothing beside takes it round as on stone, and a wall ahead takes it up.

The slide ends on the first block that is not ice, where the request is left to the pad again:
at that block's middle where Up is not held, or in the fall, the way round an edge or the climb the ice sends it into.

On the ground on ice a cold grows by 40 a frame and is set back to 400 as it passes 500, so it runs 400, 440, 480 and back and the ball's light flickers blue ("What harms the ball" above);
off ice the cold wanes by 10 a frame to nothing.

**An arrow lets the ball roll off it its own way alone, and turns back a ball that arrives in the air against it.**
The hazards lay the arrow's way from its face and its `f2` by the facing rule the start and the things on a block follow ([level-format.md](level-format.md)), and where the ball's heading differs from it the forward request is dropped, on the ground or in the air.

The turn's request is left, so a ball on an arrow turns in place, and so is the jump's request, so Cross with Up against the arrow is the hop and not the forward jump.

In the air over an arrow the air test sets a flag, at `0x800a5e98`, cleared on the ground, and the wall test the jump runs reads it from a progress of 412:
where the heading differs from the arrow's way on any axis the ball bounces as off a wall, back twice the change of its progress since the last measure ("The ball's roll" above), and where it lies along the way the flag is cleared.

The wall test's gate on that change stands before the flag is read, so on a frame the progress has gone back since the last measure the ball is not thrown back off the way and the flag stands.

**A crumbling block breaks the frame the ball first stands on it and is gone on the twentieth frame.**
It scores 50 once, on the frame it breaks, however long the ball stands on it.

On the twentieth frame, as its size goes negative ("The crumbling block" below), the block is out of the lattice, and from then a ball at rest on it falls, and one rolling between 101 and 427 of progress ("The ball's roll" above).

The draw runs the crumbling blocks whatever the outcome, under a word of its own at `0x800a5e78` that the loop writes as 1 on every pass (`0x8004165c`, `0x800416b4`) and clears only on Select while paused (`0x80040fc4`), so a block breaking as the level ends goes on shrinking through the ending's view and is dropped from the lattice on its twentieth frame as it would have been.

The break draws each of the block's six faces whatever stands beyond, and the face each neighbour turns toward it, which the loader built unseen ([tgi.md](tgi.md)), the faces of an invisible block and of a platform apart.

The break starts the screen's shake ("The crumbling block" below) and shudders the pad.

While the ball stands on the block it is broken again on every frame, so the shake's timer is put back to 36 and the pad shuddered on each of those frames, and the shake runs down only once the ball has left the block or the block has gone.

A breaking block shrinks about its middle, its textures squashed onto the smaller faces, the neighbours' faces behind it showing.

A block takes 15 or 16 frames at full speed, so a ball rolling on crosses a crumbling block before it goes, and one that stops at its middle, eight frames in, has about a dozen frames left.

The input routine's tail keeps a ball on one from its free edge:
with the floor ahead empty and nothing beside the block under, where the edge would take the ball round, a rolling ball on a crumbling block with no jump asked loses the forward request and its speed from 301 of progress, and from 401 is set back 40 along its heading besides, the floor ahead, the blocks beside and the block under's word all read as the last frame's read of the cells left them, so it is held short of the far edge and cannot go round a crumbling block, only off it onto a block ahead, up a wall, into a jump, or down with it.

**A vanishing block drops the ball as it goes.**
Its cell reads empty for the 91 frames it is absent ("The vanishing block" below), so a ball at rest on it is dropped then, one rolling falls between 101 and 427 of progress, and nothing refuses a roll onto a block about to go, the test of whether the roll may go on asking only that the floor ahead be there.

**A moving platform carries the ball in a lattice of its own.**
The landings try a platform before a block, first by the body landing:
where the cell a block under the centre names one, with the ball on a face across the run, at most 100 off it and within the platform's body along the run (below), the ball rides it at rest, its position kept relative to the platform's position;
then by the end landing, which lays the ball against a platform's end face (below).

Riding, the cells about the ball are read from a lattice of the platform's own, at `0x800d4e30`, which holds the platform's blocks and nothing else, so the ball rolls along the platform and round its ends and sides as round a free block, never falls and sees none of the level's blocks;
the level's lattice is read at the ball's true cell for a lit beam alone, which kills a ball riding through it ("What harms the ball" above).

The ball's own position stands while it rides, and the travel, which the hazards take afresh each frame from where the platform stands, is what the view's target, the invisible block's light and the draw add to it;
the pad shudders while the platform moves.

The ball leaves a platform by the forward jump or the hop alone, which mark the leave, the mark that spares the jumps after it the block above ("The ball's roll" above);
at the run's ends the platform reverses under the ball, which rides on.

The leave lays the centre back in the level from the platform's position as this frame's move left it, the platforms running before the ball's state.

**A hop off a platform is carried along with it and boards it again.**
Each row of the hop the leave marks adds the platform's step ("The ball's roll" above), the first on the leave's own frame adding again the step the leave's position took already, so the ball keeps one step ahead of where it left, 25, or nothing while the platform dwells.

The landings' hop branch tries the platform's landing alone from a count under 12, and the body landing takes the ball at most 100 off the face, so from the rest height the 30th row alone, 14 under where the hop began, comes within it:
the ball boards on the hop's 30th frame with the landing's sound and squash and rides on at rest, the hop's end never reached.

The body landing leaves the height as it stands, and a held Cross starts the next hop before the rest state lays the ball again, so held hops board with the hop's sink carried:
the fourth starts 42 under the rest and its 29th row, 41 up, brings it to 99, so every fourth held hop boards on its 29th frame;
and each boards a step on from the last, so held hops creep along the run a step a hop until the body test refuses the centre past an end face and the hop runs out over the run.

A forward jump asked on the frame after the ball boards starts before the rest state has laid the ball too, so where the boarding left the centre under the rest height, 100, as a fall's last frame or a hop's sink does, the floor ahead is a wall to the jump's first row ("The ball's roll" above), and along the run, from 412 of progress in the level, the platform's own block ahead throws the ball back by twice the change of its progress since the last measure.

A block over the run drops a carried hop as a block above drops any hop, and the ball falls uncarried.

A block two over the run drops a carried hop too, where the rows carry the centre into it while it stands in the cell over its own, from the hop's 10th frame to its 19th, the hop's branch testing no wall:
on the 20th the centre drops back into its own cell, the test for a block above reads the block in the cell over it at a rise of 492 ("The ball's roll" above) and throws the ball down 984, through the platform's own cell, uncarried, where it would have boarded on its 30th frame.

On the PAL disc the step is 30, the hop's 27th row stands at the face's level, and every hop boards on its 27th frame; the Japanese disc carries the hop and boards it as this disc does.

On the Japanese disc the measure puts that 20th frame's rise of 492 at nothing ("The ball's roll" above), so a block two over the run sets a hop carried from the rest height back by nothing and drops it at nothing, uncarried, from where it stands.

**The body landing takes a ball on a face across the run and measures its centre along the run alone, and the end landing takes one on a face along the run and lays it against the end.**

The body landing refuses a face along the run, so a ball on a platform's end face, the top of a platform that runs up and down among them, lands on it through the end landing alone.

The body test they share measures along the axis alone:
it asks that the centre lie between the platform's two end faces, or a slack past either, the body landing's slack nothing, and nothing across the run or along the normal is measured, the cell under the centre and the 100 having fixed those.

Where the body landing does not take the ball, whether it finds no platform or refuses the one it finds, the end landing takes the platform the ball's own cell names, else the one the cell a block under the centre names, asks that the face lie along the run and runs the body test with a slack of 100, the rest height, so the centre may lie as much as 100 past either end face along the axis, where a ball resting against the face has it, and nothing is asked of its height.

It lays the centre along the axis 100 off the end face, where the rest state keeps it, and the ball rides as from the body landing.

**Every cell along a platform's run names it in the level's lattice.**

No two runs share a cell nor does any cross a block of its level on any disc, so every cell of a run names its platform wherever the body stands, and the body landing's probe of the cell a block under the centre and the end landing's probe of the ball's own cell find the platform anywhere along its run, the body test deciding;
where two runs cross, the later record's word stands, the fill running in the records' order.

**The read of the cells about the ball keeps a platform's word only over the ball and ahead of it, where the ball lies along the body.**
Where a cell names a platform's record the read keeps the word in the layer over the ball's own cell and in the row ahead of it alone, and there only where the body test passes with a slack of 100, the centre at most 100 past either end face along the run, and reads the cell empty in every other case.

So the block under a ball that does not ride never names a platform:
the rest state drops a ball over a platform's body by it, the roll drops one between 101 and 427 of progress, and a hop ending over one falls, and the landings try each on the frame it drops, a platform first, boarding it where the body test passes ("The ball's roll" above), while the row ahead, the floor ahead and the cell ahead among it, and the layer over the ball read a platform's word wherever that test passes.

So a hop off the top of a platform that rises under it, which its last row leaves a step beyond the end landing's slack, rides again on the frame its count runs out, the platform come that step nearer, and a hop begun within a step of the leading end face of a platform that runs level, whose last rows the body test refuses, rides again on that frame where it left, the platform come a step on under it.

Where the platform has stopped under such a hop the landings of that frame ride nothing:
off the top the ball falls a frame and comes down on the platform as a fresh landing, and at the leading end the centre, past the end face of a platform that stops only at an end of its run, stands over the cell past the run's end, which the run does not name, so the hop ends there by the last frame's read of that cell, the ball falling past the end face or resting on a block there, which only a draft lays.

**The test for a block above asks first after a platform overhead.**
The question goes by the words the read of the cells left, of which the ball's own cell never names a platform and the cell over it names one only where the body test, with a slack of 100, passed:
a platform whose run passes over the ball drops it wherever the centre lies within 100 past either end face of the body along the run, as the test of the cell over the ball that follows the question would.

Where the map still differs:

- The word for what the ball stands on is the platform's own word while it rides, what the game's read of the platform's lattice writes being unread ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)).
- The ball keeps its shadow on the platform, which the game's ball loses.
- A forgiven rider is set down in the level where it last rested rather than put back riding.
- Play's probe calls a platform's body solid where it stands now to a ball that does not ride it, in every cell about the ball but those over it that the test for a block above asks and the one under it that a hop's end asks, where the game's read keeps a platform's word only over the ball and ahead of it, where the body test passes, so a ball the map itself stands on a body it does not ride, from a block's panel or by Forgive, stands there until the body moves off, where the game's ball is dropped on the frame after and boarded ([backlog item 43](../backlog/item-043-a-platforms-run-to-what-does-not-ride-it.md)).
- By the same probe a ball that rolls onto a body from a block beside it, which only a draft lays, rolls on over it as over stone where the game's ball drops at 101 of progress and boards, and play boards a ball dropped from a roll or from rest only where a body has come under it since the frame before ([backlog item 43](../backlog/item-043-a-platforms-run-to-what-does-not-ride-it.md)).
- The walkers read a platform's word at its record's own cell alone and the rest of its run as empty, where the game's walkers read the word along the whole run, so a walker going ahead into a cell of a run goes on where the game's walker would not, which no walker of the discs' levels meets ("The captivators" below, [backlog item 43](../backlog/item-043-a-platforms-run-to-what-does-not-ride-it.md)).
- The viewer's landing on a platform puts the fall's speed at nothing, as its jump's and its hop's starts do, where the game's landing and starts leave its word alone, which only the ball's init, the drops from rest and from a roll, the fall, the jump's failed landing, a hop's end over nothing, the way round an edge, the bounce, the drop under a block above and a landing on a block write (`0x8002f338`, `0x8002f924`, `0x800301f0`, `0x80030584`, `0x80030d64`), so after a ride, the word standing at the speed the ball came down onto the platform at, a bounce met with no rise falls from that speed in the game and from nothing in the viewer, and a jump's landing on a block shakes the screen in the game alone where the ball boarded at the fall's top.
- Play's first frame stands for the game's first frame to the movers and the hazards, which run on it as they run on the game's first frame, while it reads what the game's draw steps at the game's frame, as every frame of play reads it ("The level's clock and its end" below);
  the frames between, through which the game's ball runs its state and its read of the cells, the flight's skip passing over the platforms, the captivators' moves and the hazards alone, play never runs, so a ball laid on a vanishing block that goes absent within the flight falls there in the game, which only a draft reaches, no start of the discs' levels standing on a vanishing block.

## The level's clock and its end

**The clock ticks once a frame at the top of the ball's routine, stands while the ball is on a clock face, and is shown by the HUD as one more than the whole seconds of 60 ticks it holds.**
It stands in the Simon rooms' mode too, and would stand while the word at `0x800a344c` is set, which the game only ever clears.
Where the clock comes to nothing or less the level ends, timed out.

The lethargy pill ticks the clock 4 more through the same routine ("What the ball takes" above), so those ticks stand on a clock face and in the Simon rooms too, and can time the level out.

The start fills the clock with the level's time times 50 ([level-format.md](level-format.md)), 4950 for 99 seconds, 82.5 s of frames, and a flag at `0x800a53c4` tells the HUD the clock stands.

The HUD reads 83 as a 99-second level starts and 1 as the clock runs out, never 0, and draws its digits only from 50 down ("The frame" above);
the 50-tick second is the hourglass's score alone ("What the ball takes" above).

The PAL start fills the clock with the level's time times 50 as the US start does, and its HUD shows the clock in seconds of 50 ticks and one more than the whole of them, so a 99-second level lasts its 99 seconds on that disc and reads 100 for the one tick its clock is full and 99 through the second after, which is what a player sees, since the clock counts from the level's first frame.

The Japanese start fills the clock with the level's time times 60 and then makes a clock of exactly 5940 into 7140, so every 99-second level lasts 119 seconds on that disc, and its HUD shows the whole seconds of 60 ticks and one more, as the US HUD does, 120 for the one tick such a level's clock is full and 119 from the next.

Play on the PAL and Japanese discs with the clock's digits patched to draw from the level's start bears both out, 99 and 119 on screen as the first level opens, those HUDs too drawing no digits as a level opens.

**A level ends in the outcome word, positive for a way out and negative for a loss.**
Most endings are first kept with a wait, through which the pad and the ball's requests are held off, and become the outcome as the wait runs out.

An ending whose wait has run out is copied to a result, which the ball's routine reads back after the pad and makes the outcome, an exit's ending only with one player or with both players' results at 1, the second player's result at `0x800a4ca0`.
An exit the ball lands on writes its ending to the result at once, after that read, so the level ends on the next frame, a frame later than on a bonus level's last block, whose landing writes the outcome itself.

The ways out are 1 by the exit, or a Simon room done, 2 by a bonus level's last block and 3 by the hidden exit, and the deaths −1 to −8, each beside its word below.
The spikes' and the moving spikes' ending becomes the outcome as its wait reaches 1, a frame before any other ending would.

The waits are 5 frames for the exits and the bonus level, 10 for the spikes and a captivator, 25 for fire and the Simon rooms, 6 for acid and 4 for a beam.

Every death but the clock, the lattice's edge and a Simon room's failure is refused while the invincibility pill's word is not −1, and an outcome below nothing in a mode past the arcade's mode, a bonus or a hidden level, leaves the score at nothing as the loop takes it.

**The end screen names the outcome in a word of the game's own lettering, a death's word in capitals.**
It is drawn on each pass while an ending stands, the screen's loader taking the word from a table of 38 sprites by the outcome and the game's mode, a word being a pair of them, the first taken off what is behind it and the second added to it, so the word stands embossed over the level.

The deaths read −1 "SPIKED!", −2 "TIME OUT!", −3 "FELL OFF!", −4 "FIRE!", −5 "CAPTURED!", −6 "ACID!", −7 "LASER!" and −8 "Wrong Move!", and every way out, by the exit, the hidden exit or a bonus level's last block, reads "Well Done!";
an outcome of nothing, the level loading, reads "LOADING!", and once the total is below nothing on an ordinary level of the arcade the screen fades to "Game Over!".
The lettering sets the mark a space off the title-case words but "Wrong Move!", which the table drops.

The fade that takes the death's word out and brings "Game Over!" in, the count it follows and the sound it makes as it turns, on all three discs, are read in "The game's end" in [sound.md](sound.md).

The PAL disc letters two words otherwise, its acid's word "Final Completed!" and a draw's word "Draw!" where this disc's words are "ACID!" and "Equal Time!".

The Japanese disc's words are its own but LOADING and Game Over, which stand without the mark there, its acid's word naming a cleared final, ファイナルクリア, as the PAL disc's word names a completed one.

The other modes have words of their own:
the time trial's exit reads "Very Well Done!" where a time the trial keeps per player, with 60 frames a step of the difficulty added, is under a frame and "Level Cleared!" where it is past 20 seconds, its qualifying "You qualified!" or "You failed to qualify!", and two players, there or in Copycat, a win's or a draw's word ("The Simon rooms" below).

The table's pair at 26 letters no word: it is the memory card menu's picture.

The Japanese disc's end screen shows a word the other two discs lack, 大変良くできました Perfect!, in place of the way out's word at a way out by the exit or the hidden exit, in the normal mode, on a level with a key that is not hidden, outside the finals, with every collectable point taken, and in the lesson with 14875 or more;
never on a bonus level, a hidden level, a Simon room, a trial level or a final.

The score Perfect! asks is the level's word in a table of 150 at `0x80075758`, by the world times fifteen plus the slot:
each level's best collectable score, the disc's total on 146 levels and 100, 150, 50 and 50 under it on LEVEL 40, 83, 94 and 150, where the disc holds points that cannot be collected, and 14875 is the lesson level's total, LESSON, /HIRO/HIRO.PAK#19.

The Japanese routine that asks for Perfect! reads the level's score at `0x800a1ec0`, the level's mode word and the finals flag at `0x8009f55c` (`SCPS_100.64`), and nothing of the outcome or the game's mode.

The Japanese end screen's tally in the normal mode draws the score as a share of the table's word for the level, 100 at most, or of 14875 in the lesson (`0x80049400` to `0x800494f8`), so a Perfect! run reads 100.

The lesson flag at `0x8009f500` is set by a main-menu handler (`0x80047698`) that also puts the game's mode at nothing and the slot at the loaded pack's count less one (`0x800476a4`, `0x800476d0` to `0x800476e8`) and has no counterpart in the US executable.

While the flag is set the pause screen draws neither its level label nor its number (`0x80046ca4`, `0x80046d44`).

The last final's completion picks the acid's word for one pass, the world counted past the ten before the screen is drawn, and the screen's loader taking a way out, with the world word at 10 and the finals flag set, as that word, and what the screen shows of that pass is not read.

**A bonus level marks the block under the ball on every frame it stands on one, 50 for the first time, and ends with the last.**
On a level with no key, outside the Simon rooms, the block under a ball on the ground is marked, and the block under the wall as the ball climbs it;
the invisible block is passed over, and not counted among the blocks left, a count the face builder fills at `0x800a5e58` and each mark takes one off.

The map marks no block under a ball that rides a platform, the cells about a riding ball being the platform's cells in play, where what the game's marking finds under it is unread, the ball's own position standing while it rides ("The blocks under the ball" above);
no level of the discs with no key has a platform, so only a draft meets it.

A mark changes the colour cycle the block's six faces run through, to the second of the world's pair ([tgi.md](tgi.md)), and never the frame of the texture a face shows.

A face marked on a frame is drawn on that frame a 32nd of the way from a grey a quarter brighter than its texture to its cycle's colour, a 32nd further on each frame after, and from the 32nd frame on in the cycle's colour itself, 0.53 s from grey to colour.

With no block left to mark the level ends, at once where the ball has just landed and else after the wait of 5, and the exits are never asked.

**A level opens with the pad dead for 19 frames and the hazards off for 18 by the start's own words, and for longer under the fly-in's hold.**
The level's start sets a wait of 20, so the input routine is skipped on 19 frames and runs from the 20th, which is how the Simon rooms open.

Elsewhere the fly-in holds the same wait ([camera.md](camera.md)), so the pad is dead for 69 frames and read from the 70th, and the platforms, the captivators and the hazards stand from the second frame to the 68th.

So by the first read of the pad, on the 70th frame, every platform has run four times, the load's run, the start's run, the first frame's run and the 69th frame's run ("The moving platform" below), the captivators have moved and the hazards run twice, on the first frame and the 69th, and the clock, which ticks on every frame of the flight, has ticked 70 times;
on the PAL disc, whose flight is a frame longer, the second run is the 70th frame's run and the read and the clock's 71st tick come on the 71st.

A guard, which counts up by one a frame while it stands and clears as it reaches 20, holds the hazards and the contact walk off while it stands.

The Japanese disc counts the guard in the Simon rooms' mode alone, so outside the rooms nothing clears that disc's guard but the input routine.

The guard is set to 1 on every frame the loop runs the ending's routine in the ball's routine's place, which it does while the level's outcome or a word that reads as the pause stands, and while a time trial's level waits for the press that answers its start prompt ("The silences" in [sound.md](sound.md)).

So, where the fly-in does not hold them longer, a level that follows another opens with the guard at 1 and the hazards and the contact run from the 19th frame, and the first level since the game was switched on opens with them running.

The input routine clears the guard as soon as it runs with Cross up, and with Cross held reads nothing while the guard stands, which keeps the press that closed the pause menu from jumping the ball.

On the Japanese disc the input routine reads nothing while the guard stands with any of the four face buttons held, not Cross alone, so an arcade level that follows another runs its hazards from the first frame the input routine runs with no face button held, and not while one is held, however long.

On the Japanese disc that first frame is the 69th at the earliest, a frame before the ball is live:
the input routine tests the guard before it asks whether the ball is live (`SCPS_100.64`, `0x80036e98`) and first runs on the 69th frame, the flight's last frame having put the wait at 1, and the view marks the ball live only after the contact walk's place in the routine, so with no face button held then the hazards, called later in that frame where the guard is clear, run from the 69th frame and the contact walk, which asks the ball live too, from the 70th frame.

On that disc a ball that stands on a boost button as an arcade level that follows another opens is never launched, and the guard stands to the level's end:
the input routine is passed over while the ball stands on type 10, which the read of the cells about the ball writes on every frame, the flight's frames among them, and the hazards routine, which the guard holds off, makes the launch.

The table ships no mask of the buttons that hold the guard, since the map's pad has no face button but Cross, which every disc's mask holds it for.

The game's contact walk runs only while the ball is live, which the start leaves it (`0x80033eac`, `0x80033eb0`) and which every frame of the flight takes from it until the view in play marks it again on the frame after the flight's last, so outside a Simon room the walk runs on a level's first frame and from its first read of the pad, the 70th, the 71st on the PAL disc, and a guard that clears by its count, on the 19th frame, holds it no longer than the flight does.

Play leaves the flight and the pad's longer wait out ([camera.md](camera.md)), and keeps what the flight holds and runs all the same:
its hold in play's shorter opening, its clock's ticks and what the game's draw steps through it.

Play holds the platforms, the captivators' moves and the hazards from its second frame to short of its 19th, as the game's flight holds them from its second frame to its 68th, and runs them on the first frame and the 19th, as the game runs them on its first and its 69th, so that by play's first read of the pad on the 20th frame they have run as often as they have in the game by its own read;
the hazards, which a standing guard holds off to the 19th frame, so run from the 19th either way, and on the first frame too where the guard is clear.

Play's clock starts where the game's clock stands at its first read, the frames the game's first read comes after play's first read ticked off the level's full clock as the run starts, 50 on this disc and the Japanese and 51 on the PAL, unless the ball stands on a clock face or the level is a Simon room, where the clock stands, and short of running out, a tick left of a clock the flight would run out.

The clock face is judged where the run stands the ball, on the face Play from here puts it on rather than the level's start, the run starting again from the start all the same.

The game's draw runs on every pass of the loop, the flight's passes among them, and steps on each what it animates:
the vanishing blocks (`0x8002a484`), the moving spikes (`0x8002a48c`), the captivators' turns about their own angles (`0x80036960`, `0x8003d680`), the pickups' and the exits' turns, the hedgehog's form and orbit, the boost button's press, the devices' lights and the gem's glints, in the same order on all three discs (`SCES_010.00`, `0x8002ad4c`, `0x8002ad54`, `0x800371b8`; `SCPS_100.64`, `0x8002aa1c`, `0x8002aa24`, `0x8002ab70`, `0x80036c10`).

The flight's skip in the ball's routine passes over the captivators' moves with the platforms and the hazards, and the corkscrew's bounce is stepped there ("What harms the ball" above), so through the flight the corkscrew stands where its first frame's move left it while the draw spins it in place, the spin's step taken from the angle that stands.

Play draws its run's frame n at the game's frame n + 50, n + 51 on the PAL disc, the frames the game's first read comes after play's first read, so what the game's draw steps runs through the hold on the game's frames and stands at play's first read where it stands in the game at its own.

Play poses the corkscrew's bounce by the captivators' moves rather than by the frame, so it stands through the hold and through a catch's ending as the game's bounce stands;
its spin, which the map takes from the bounce's angle, stands with it, where the game's spin turns on in place by the step the held angle gives ([backlog item 44](../backlog/item-044-the-corkscrews-spin-through-a-hold.md)).

**An ending turns the camera round the level, and a death costs points.**
The view's turns and where its eye stands are read in "The view at an ending" in [camera.md](camera.md).

On the first frame of an ending the loop settles the points:
a level completed adds its score, the word at `0x800a53c8` the pickups score at, to the total at `0x800a5e84`, and a death in the arcade mode, the level's mode word at nothing, takes off the total the score plus 50 times the level's number, the world's place times fifteen plus the slot plus one, at most 5000, the finals counting two a world and from one again, where the number the pause screen shows runs on from the worlds' 150 ([level-format.md](level-format.md));
a death on a bonus or a hidden level, its score left at nothing as above, goes the completed level's way, so nothing comes off the total.

As the level is left a total below nothing ends the game, back to the title with the total at nothing again, and otherwise the game's loop loads the level again from the disc and sets the ball's words afresh, the same level after a death.

The total starts a game at nothing, so the game keeps no lives but its points:
a death that costs more than has been banked ends the game, and from LEVEL 100 on every death costs 5000 and the level's points.

**A run banks its points and its fruit as each level ends, and the next-level routine picks the slot the game loads next.**
On the first pass of an ending the loop calls the points routine and then the next-level routine.

The fruit are kept in two words: the one the pickups write at `0x800a5664`, where a fruit of type 43 to 47 sets the bit 1, 2, 4, 8 or 16, and a bank at `0x800a53ec`.

A death on an ordinary level puts the bank back into the pickups' word, so a fruit taken on the level is lost with the level.

Any other ending, a way out or a death on a bonus or a hidden level, counts one more fruit in a halfword at `0x800a593c` where the two words differ, banks the pickups' word and adds the score to the total, so a fruit taken on a hidden level is kept though the ball dies there.

On an ordinary level with a way out the slot counts on by one.
Where the bank then holds all five fruit both words are cleared, the slot after is kept at `0x800a5914` and one of the bonus levels, slots 15 to 17, comes next, so the first five levels of a world open its first bonus level, the next five its second and the last five its third;
the hidden exit keeps the slot after the same way and leads to the hidden level, slot 18.

A bonus or a hidden level, whatever its outcome, goes back to the slot kept, unless the bank has filled meanwhile, when the routine clears both words and opens the bonus level of the kept slot's third, under 6 the first, under 11 the second and else the third.

The slot after the fifteenth level is replaced wherever it comes up by the pack's count, 20 on every world pack of this disc, the first word of the pack the game's loop loads at `0x80156000`, and a slot at the count or past it becomes 0 with the world word counted on, so the fifteenth level leads to the next world's first level, as does the bonus or hidden level it leads to, and slot 19 is never picked.

The time trial's branch of the routine is not read.

The world word reaching 10, as it does with the last final completed too, ends the game as a total below nothing does:
the slot goes back to 0, the world word too where the world's place is not the first, among other cases, and the total and both fruit words to nothing, as they stand when a game starts, so a run carries its total and its fruit from level to level and nothing else.

The map has no title screen, so where a total below nothing ends the game a run, which the map keeps while Level progression is on ([viewer.md](viewer.md)), starts afresh with its total, its fruit and the slot kept at nothing, and where the world counted past the ten ends it the map starts the last level again with the run carried.

The finals, whose entry the routine does not read, and a draft, which no world counts, play the same level again after every ending until their rules land.

## The Simon rooms

**In the Simon rooms the pad is read as one move at a time:
Up and Cross are latched and asked together on the fifth frame of the latch, which runs from the third frame at rest, a held Left or Right turns the ball from the sixth frame at rest, and each move is packed into a halfword and held to a stored sequence.**
The input routine takes a case of its own in the game's mode 1, the mode the Copycat pack's ten rooms are played in ([tgi.md](tgi.md)).

Nothing is read until the ball is live, nor while a round's verdict stands, the sequence done or a wrong move.

An idle count grows by one on every frame the ball is at rest with no turn running and goes back to nothing on any other.

Up held sets one latch and Cross held another, a count grows by one on every frame either is set, and on the frame it reaches 5 Cross's latch asks the jump and Up's latch the roll, and the count and both latches are cleared.

While the idle count is under 3 the count and the latches are cleared on every frame instead, so the latch runs from the third frame at rest, a tap of Up on that frame or any later one asks the roll on the fifth frame counting its own, 0.08 s, and a Cross held on any of the five joins it as the forward jump.

On the first two frames at rest a flag at `0x800a3458` is set to 1 where the sequence holds no move at the index and to 0 where it does, which the frame loop hands to a routine not read here while no outcome stands and the game is not paused.

While the idle count is under 6 the three requests are put at nothing, and from the sixth frame at rest a held Left asks a turn of 1 and a held Right one of −1, each putting the idle count back to nothing, so a turn is a move of its own, taken as held rather than as pressed, and a held Left turns again on the sixth frame after the turn ends, 0.1 s;
a request the latch makes is never dropped by that gate, since its count reaches 5 on the seventh frame at rest at the earliest.

A match keeps a sequence of 1024 moves, its index the move's count in the round:
where it holds none at the index the move is stored, and where the index then equals the count of moves the sequence is done;
where it holds one, a move unlike it is a wrong move;
and the index counts on by one either way.

The verdict becomes the ending, the exit's 1 or −8 with a wait of 25, as the ball rests with no turn running ("The level's clock and its end" above), and the sequence done passes the turn to the other player as it does.

**A room opens with the index at nothing and two more moves to make than the round before;
a failed round gives the other player a point and starts the match afresh with the other player first, in the next room after every second match.**

The match is reset on every load that follows a level whose outcome was not above nothing, its sequence emptied, its count of moves put at 1 and its round at nothing, and the turn goes to the player the starter word names, a word the menu that starts the mode sets to 1 and each reset flips first.

So the first round of a match asks two moves, at the index 0 and then at 1, the count;
a round done reloads the room, the ending's branch having passed the turn, with the count up by 2, so the other player copies the moves made and adds two, 2k moves in the k-th round and the sequence full in the 512th;
and a failed round, any outcome below nothing, ends the match.

On the ending's first pass a failed round gives a point to the player whose turn it was not, in a word a player from `0x800a56e8`;
and where the starter word is 1 the next-level routine, after a failed round alone, counts the room and the world word on by one together, the world back to the first where the furthest level reached falls short of it ([tgi.md](tgi.md) for the rooms' round), and puts both back to the first where the world word is 10 or more.

The load that follows flips the starter word and resets the match.
So each room is played twice over, the first match opened by the first player and the second by the second, and the rooms step on after the second.

The PAL disc's next-level routine steps the room and the world together the same way, through the same worlds, Hiro to Hell.

On the Japanese disc the next-level routine picks the next room and its world apart, by the player's progress and a word the level loop counts up, stepping past the rooms and the worlds already played, and picks none once three rooms have been played ([backlog item 35](../backlog/item-035-the-japanese-simon-rooms-worlds.md)).

So the world a room is played in there turns on the player and not on a list the executable holds, and the map draws the Japanese rooms, which are this disc's rooms byte for byte, in this disc's worlds.

The Japanese end screen and menu code ask whether three rooms have been played where this disc's end screen and menu code ask whether the slot is at nothing, as read below.

**The end screen names the winner once the slot has come round to the first room and a player has more than 5 points, and menu code ends the game on the same test.**
Where the outcome is below nothing it reads "Player 1 Won!", "Player 2 Won!" or "Equal Time!" by the two players' points, in place of the failure's own word;
the slot is at nothing in the first room and again once the tenth room's second match has stepped it past the pack's count and round to the first ([tgi.md](tgi.md)), the routines of the ending's first pass running before the screen is drawn.

The menu code asks the same of the slot and the points on a press of Cross, and where they pass puts the total below nothing, which ends the game ("The level's clock and its end" above);
otherwise the loop goes on to the room the next-level routine chose.

On the Japanese disc the screen's loader and the menu code name the winner and end the game where either player's points are 3 or more where this disc's ask 6, so a match is won past 2 points rather than 5, and the menu code reads a press of Circle where this disc's menu code reads Cross.

The map refuses a roll asked without a jump off an edge beside a neighbour on every level, where the game's input routine refuses it in this mode alone, though the arcade's roll comes to the same rest by its own gate ("The ball's moves" above).

The pad is dead from the frame the verdict becomes the ending until the frame the wait runs out, which reads it as any wait's last frame does, so a move made then is held to the sequence.

The map has no menu to go back to, so a game won or drawn opens a fresh one, the points at nothing and the first player opening.

What the game's HUD shows of a round and the flag the frame loop hands to a routine not read here are not drawn, and the rooms' world files, which the furthest level reached picks, are not followed:
a room is shown in its own world's look whatever has been reached.

## The moving spikes

The moving spikes, type 11, run through five states, each on a countdown of frames, the state kept in the kind word of the slot after their own, the countdown in `f15`, the last pad of their slot, and the frame shown in `f8`, which the routine at `0x8002bbec` steps, dispatching on the state through `0x8001005c`:

| state | what it is | lasts | the frame shown |
| --- | --- | --- | --- |
| 0 | down | 63 | 0 |
| 1 | rising | 6 | 0, 0, 6, 12, 19, 25 then 31; `f4` becomes 1, deadly, and sound 105 plays as it starts |
| 2 | rattling | 15 | 31 on even counts, and 2, 6, 11, 15, 20, 25, 29 on odd ones between them |
| 3 | held up | 14 | 31 |
| 4 | retracting | 45 | 31 falling to 0 in steps of 32/44; `f4` becomes 2, harmless, with 11 frames left; sound 106 as it starts |

**The cycle is 143 frames, 2.4 s, and `f3` is a phase of 35 frames a step.**
The loader sets the first state from `f3 × 35`:
under 63 it starts down with 63 − 35·f3 to go, under 96 held up with 96 − 70 to go, under 140 retracting with 140 − 105 to go, so on the first cycle a phase of 2 holds the spikes up for 26 frames instead of 14 and a phase of 3 starts them three quarters up;
from the second cycle on all four run the same 143 frames, 35, 72 and 107 frames apart.

`f3` is set to 0 at load, so every one draws the same model, and the 32 frames of the mesh go from flat to 388 units tall in equal steps.

**The spikes are deadly for 68 frames of the 143, from two frames before they leave the ground, and the first cycle's deadly frames are the steady cycle's deadly frames for every phase.**
Every slot holds an `f4` of 1 on the disc, and the loader writes over it 2, harmless, for a phase that starts down and 1, deadly, for one that starts held up or retracting.

So `f4` is 1 from the frame the down count runs out, two frames before the first frame off the ground, through the rising, the rattling and the held states to the retraction's 8 with 11 frames of it left, 68 frames, and 2 for the 75 after.

Since the loader lays each phase's first state so that its first retraction falls where the steady cycle's retraction does, a level opens with phases 0 and 1 harmless for 62 and 27 frames and phases 2 and 3 deadly for 58 and 23, the steady cycle's own frames, though a phase of 2 shows the spikes held up through frames on which the steady cycle rattles them.

Each frame the ball's routine, the hazards in it, runs before the moving blocks step, and the draw after both, so the hazards read the `f4` the last frame's step left while the frame drawn shows that step's own frame.

## The vanishing block

Kind 7 runs through six states, which the routine at `0x8002b6ec` steps, dispatching on the state through `0x80010044`, from the phase its first slot's `f2` gives on the disc, 0 to 3:

| state | what it is | lasts | what shows |
| --- | --- | --- | --- |
| 0 | absent | 91 | nothing; the lattice cell is −1 |
| 1 | fading in | 9 | the cell is set and the faces brighten from black to white |
| 2 | settling | 5 | white, then 211, 166, 121 and 76, under neutral grey |
| 3 | solid | 91 | neutral, `0x808080` |
| 4 | dimming | 9 | 32, then from 57 up to 232 by 25 a frame, with the faces' translucent flag on |
| 5 | flashing out | 19 | white fading to black; then the cell is −1 again |

**The cycle is 224 frames, 3.7 s, and `f2` is a phase of 56 frames a step**, a quarter exactly: a phase under 2 starts absent with 91 − 56·f2 to go and the others start solid with 196 − 56·f2 to go.
The block is in the lattice, and can be stood on, from the moment it starts fading in to the moment it finishes flashing out, 133 frames, and out of it for 91.

What the disc holds in the record's `type` word is overwritten at load with the lattice's own value for the cell, which is what the block's routine writes back when the block returns.

## The invisible block

Kind 3 is hidden until the ball comes near it, which is decided afresh every frame.
The ball is measured from its centre, 100 off its face ("The ball's moves" above), with a platform's travel added, which the ball's routine writes every frame into a struct at `0x800a5a58` that holds the near and the far distance and a flag of the light's own beside it.

The sunglasses have a flag, which their blink turns off and on as they end ("What the ball takes" above), and while it stands every invisible face is drawn and nothing else happens.
Otherwise every invisible face is hidden, and each invisible block near the ball is lit corner by corner:
full within the near distance, 350, and falling in a straight line to nothing at the far one, 512, so a block shows only within about a block of the ball.
A face with any corner lit is drawn, shaded between its corners' brightnesses, and added to what is behind it.

On a level whose settings record, kind 9, carries a first field of 1 ([level-format.md](level-format.md) names the levels) the two distances are 1280 and 1792 and the light is turned round, every invisible face first shown and a corner dark within the near distance and full from the far one out, so its invisible blocks show everywhere, fade as the ball comes within three and a half blocks and are gone within two and a half.

**The blocks lit are those in a box of cells about the ball**, on each axis from the cell the far distance takes the ball to one way to the cell it takes it to the other, a point being in the cell it falls in, no lower than 0 and no higher than 33, and of those only the blocks of kind 3.

Each of a face's four corners is measured from the ball on its own, by a root that draws a straight line between the roots of the powers of two either side, so it falls short of the true root between them, by up to 7 units at 418 and 26 at 1695.

With the sunglasses the faces are drawn flat, in a colour that pulses from 48 to 136 of 128 over 90 frames while they cycle through their seven frames of shimmer over 144, which is the look the map draws them in, so that they can be seen at all.

A lit face runs through its seven frames of shimmer at the steady brightness of its corners, without the pulse.

On a level that turns the light round, a face outside the box is drawn as it is through the sunglasses, and one in the box is steady in full light past the far distance and fades as the ball comes near.

The viewer lights the blocks as the game does, from the ball at the level's start and from the block under the pointer and the one selected, each as the ball standing on that block's face that looks the way the lit face does, the stand-ins the boost button takes, measured from where the ball touches the face rather than from its centre ("Not settled" below).

A face of a block in a stand-in's box is shaded between its corners' brightnesses, the nearest stand-in's brightness at each corner, and while Invisible blocks is on ([viewer.md](viewer.md)) the sunglasses' look fills in as much as each corner falls short of full, so a face in full light looks exactly as in the game and one out of reach keeps that look, with nothing darker between;
with Invisible blocks off a face is drawn only where the game would draw it.

On a level that turns the light round, that look is the game's own look for a face outside the box, and a face in it is drawn in the shading alone, as the game draws it, so it fades out as a stand-in comes near.

The corners' shading is interpolated evenly across the face, which is what the game's quartered near faces come to.

With Motion off nothing is lit while Invisible blocks is on, and the faces near a stand-in are lit still while it is off.

## The devices' light

**A teleporter, a switch or an exit that is on casts a coloured light on the faces round it, on for 19 frames and off for 19.**

The hidden exit, 26, casts none.

The loader starts every teleporter, switch and exit on a plain block, as all of them are, with 19 frames to count and no light (`0x80029744`), and the faces take their light before the walk that turns the lights over, so a thing on from the start is dark for the level's first 19 frames and lit for the next 19, lit while the frame over 19, rounded down, is odd.
One turned off loses its light at once and stops counting, and once on again counts on from where it stopped, so it comes back on a phase of its own.

Each time a thing's light comes on the game makes the light afresh, taking its faces from the lattice as it then stands, and as the light goes off it lets it go.
Play takes a light's faces again as soon as a crumbling block goes, so for up to 19 frames it can light a face the game does not light until the light next comes on.

**A light is a list of faces with a level at each corner, 0, 1 or 2.**
The game's list of lights holds 32, each a colour, −1 while the light is free, then up to seven faces (`0x800df184`), and a light made while all 32 are taken is written past the list ([editor.md](editor.md)).

A light takes the thing's own face at 2 all round, then for each of the face's four edges the first of three faces that is there:
the face of the block diagonally out over the edge that looks back across it, a wall rising from the edge;
else the face of the block beside the edge that looks the way the thing's face does;
else the face of the thing's own block down from the edge.
The first two take 2 at their two corners on the edge and nothing at the other two, and the third 1 at its two on the edge.

A face is there where the lattice holds a block that has the face, as the loader built it, so a face built unseen behind a crumbling block counts and one the loader built nothing for does not.

**Each frame the faces of a light are shaded between their corners with the light added.**

A pass before the invisible block's light marks every face of every light as shaded between its corners, each corner given the face's flat colour (`0x800511c0`), and a pass once the faces are drawn marks them flat again (`0x80051254`).

The light goes on after the invisible block's light:
a corner at level 2 has the light's colour added to the face's colour, one at level 1 seven sixteenths of it, each channel rounded down, and one at 0 nothing, the lowest bit of each channel cleared, and a channel that passes 255 stands at 254.

So the thing's face is lit all over, and the light fades across the next face on each side to nothing at its far edge.

**The colour is by world and circuit.**
The circuit is a teleporter's or a switch's `f3`, and an exit takes the same green in all ten worlds, 16, 64 and 16 where 128 is a channel's own brightness.

In most worlds a blue device lights the faces round it far more than the others do.

The map leaves the light off an invisible face, which its own light draws.

An exit is shut as the level loads it and casts no light until the last key, or its panel on the map, opens it, and is then dark for 19 frames.

## The gem's glints

**A gem's facets flash white and fade back, a few at a time, and every gem of a cut flashes the same ones.**

What glints is the model's own colours, so every gem of a cut drawn at one level of detail shows it.

**A glint starts a third of the time.**
The game runs the glints once a frame for each of the gem's three cuts at each of its three levels of detail, and each run first steps the glints' own generator, a word at `0x80073a54` that the executable loads as 1 and nothing else reads or writes, by the dice's rule, times 1103515245 plus 12345, so the generator is stepped nine times a frame.

Where the state's high half times 3 over 65536 comes to 0 and fewer than sixteen of the cut's facets glint at that level of detail, the run starts one on the polygon its low half times the count of the model's polygons over 65536 names, unless that polygon is glinting already.

The run keeps the polygon's colour, its first corner's colour alone for a flat polygon, which is all the renderer draws one in, where its branch for a Gouraud polygon (`0x80050e14`) is one none of the gem's nine models takes.

**A facet is white for one frame and fades over sixteen.**
Every polygon of the nine models is flat and translucent and has a channel at 0, so every glint lasts 18 frames:
the first lifts each channel by 128 as far as 254, which a channel at 126 or more reaches at once, the second has the facet white, and from the third it greys by 16 a frame, each channel stopping at the facet's own colour as the grey comes down to it, the strongest first, until the 18th has it back as it was.
So a cut at full detail has about five of its 32 facets glinting at a time.

The draw picks a level of detail by the thing's depth (`0x8002d87c` to `0x8002d8ac`) and each glints by itself, so a near gem and a far one of a cut glint on facets of their own.

Nothing sets the generator back, so it runs on from level to level from the first played after the game is switched on, and which facets glint on a level depends on what was played before it;
how often and how brightly does not.

The viewer glints every gem as the game glints one at full detail, the detail it draws them all at, from the generator's first value at the level's first frame.

## The crumbling block

Once the ball has broken the block, the block loses 26 of its 512 units a frame (`0x8002b3f4`), its six faces laid at the shrinking size about its middle on the way, and drops from the lattice as the size goes negative, on the twentieth frame, a third of a second ("The blocks under the ball" above).

**The break shakes the screen.**
The break starts a shake with a magnitude of 4 for 36 frames along both axes, the −66 landing one with a magnitude of 3 for 24 frames down the screen alone ("The ball's roll" above), and nothing else starts one.

The level's frame loop steps a shake on every pass, before the outcome gate and the ball's routine, so a shake started on the level's last frames runs on through the ending's view.

A step takes one off the shake's timer and then, along each axis the shake has, across first and then down, draws from the game's dice a number under twice the magnitude, takes the magnitude off it, multiplies by the timer and divides by the frames the shake started with, cut toward nothing, and adds that to the display's origin, the sum clamped at nothing.

The origin (`0x800a5ee8`, `0x800a5eec`) is the player's screen-position setting, laid at nothing as the game starts on this disc and the Japanese and by the setting's reset (`0x8004865c`, `0x80048664`), so by default a negative offset is clamped away here and the picture jolts right and down alone, by at most the magnitude less two of the game's 320 by 240 pixels on the first frame, the timer having lost one before the first draw, and less as the timer runs down, 2 pixels for the break and 1 for the landing.

The step's draws come before the walkers' and the effects' draws on the same frame ("The captivators" below), so a shake shifts the dice's sequence for everything drawn after it.

On the PAL disc the origin down is laid at 18 as the game starts (`SCES_010.00`, `0x800407f8`, and again by the setting's reset, `0x80048dc4`, `0x80048dd4`), the origin across at nothing as here, so along y the sum never meets the clamp and the picture jolts up as well as down there, up by as much as the magnitude less one and down by the magnitude less two, and right alone along x.

With Motion off the map's picture stands still through a shake, which runs on all the same.

## The moving platform

[level-format.md](level-format.md) has what the record of a platform, kind 5, says of its run, and the record's extras hold the platform's position, 512 times its cell, with three words of 256 after.

The routine that moves it (`0x80032af4`) takes one off the dwell, a count of frames the platform stands still over, where that is not nothing, plays sound 107 where the dwell then stands at 1, and where it stands at nothing moves the position by the speed along the direction, dispatching on it through a table of the six at `0x80010158`;
on reaching or passing the far end it reverses the direction and, after that frame's move, sets the dwell to 48, so the platform stands still for the 47 frames after the one it arrives on, 0.78 s, plays sound 107 on the last of them and moves on the 48th.
**At load the dwell is zeroed and the speed becomes 30 × 50 / 60 = 25**, 1500 units a second, a block in a third of a second.

**The routine runs twice before a level's first frame.**
The platforms' load runs it once as it ends and the level's start again straight after, handed the ball's position as it stands before the start lays it (`0x80036230` to `0x8003624c`), and from there the ball's routine runs it once a frame.

So by the level's first frame every platform on this disc has moved twice, 50 units along its run, and it moves for the third time on that frame, the first frame's draw showing it three steps on and the game never drawing it at home.

A restart and the next level of a run load the level again through the same start, so each opens with the same two runs.

The Japanese loader lays every dwell at 2 rather than nothing, so on that disc the load's run takes the dwell to 1, plays sound 107 and moves nothing, and the start's run takes it to nothing and moves the platform once, so every platform there stands a step behind this disc's platforms from the first frame on and does everything a frame later.

With the Motion switch off, and in a still, the viewer draws a platform at home, where its record lays it, which the game never draws;
play draws its walkers where its rules have stepped them, so with Motion off there a platform stands where the level's start leaves it until the frames run.

The record's faces are drawn at the platform's position, one block after another the positive way along `f2`'s axis, by `0x8002b26c`.

## The laser

Kind 8 is built at load by `0x800280d0` and drawn every frame by `0x80051754`, which is written by hand against the geometry coprocessor.
The builder lays a beam from the first cell its record names to the second, one stretch for each empty cell between, and all 123 name the lower end first;
it never reads the record's `type`, and it gives both ends the same plate ([tgi.md](tgi.md)), so neither end is the emitter.

A stretch reaches 256 units either way of its cell's centre, face to face, and carries four lines 90 units off the axis on both axes across it.
Each line is two flat quads 14 units wide, crossed along it, and a one-pixel line down their middle.

The renderer files a cell's stretches by the depth of the cell's centre and draws them in the blend that adds them to what is behind, so a block in front of a beam hides it;
a dark beam, `f3` 0, it skips.

**A line's colour is its circuit's channels times a level it steps through on its own.**
The table a line steps through is 240 levels, each from 0 to 31, which light red and green for circuit 0, blue for 1, green for 2 and red for 3, a full level 248 in each channel it lights.

Each of a beam's four lines starts at a random place in the table and steps one entry a frame, so the table runs through in 4 s and the four lines shimmer out of step:
it holds 31 on most frames, with a few fades, dips as low as 4 and runs of 31 and 12 on alternate frames.

The map hashes each line's start from its beam's first cell, and draws nothing for a dark beam, as the game does, but a broken line among the outlines.

**The lattice follows the switch.**
Every frame, after drawing, the renderer writes −1 into every cell a dark beam crosses (`0x80051c0c`) and then −2 into every cell a lit one crosses (`0x80051c64`), so a dark beam's cells are open to the ball and to a captivator's probe alike, and where two beams cross, as on LEVEL 96, 98, 105 and 124 and FINAL 10, a lit one fills the cell.
A switch turns the beam over in its record ([level-format.md](level-format.md)), so the writes follow it from the next frame on.

## The captivators

Types 50, 51, 52, 53 and 56 are lifted out of their slots at load into entries of their own (`0x800ba3dc`, `0x8003b5dc`), each standing **456 units from its block's centre along the face normal**, 200 off the face, with the normal, a home position, a heading from `f2` and three angles of its own.
Of what the slot holds past the heading, the `f3` of a corkscrew alone survives, as a phase.

**Each is drawn with its model's origin where its entry is**:
the stars, the wheel and the wandering ball all have their middles 200 off the face whatever their size, which leaves the small wandering ball clear of the floor by more than half its height;
the corkscrew alone is drawn 150 nearer its face than its entry, 50 off, and bounces from there.

| type | moves | turns |
| --- | --- | --- |
| 50 slow star | 13 units a frame along its heading, a block in 0.66 s, and decides what to do next each time it crosses the middle of a cell (`0x8003bb98`) | tumbles about its three axes by 11, −100 and 43, turns in 6.2, 0.68 and 1.6 s |
| 52 fast star | sways about its home along its heading by 600·sin θ, 1.17 blocks either way, with θ stepping 53, a swing and back in 1.29 s, starting at its home | tumbles by 64 and 32, turns in 1.07 and 2.1 s |
| 51 wheel | rolls 12 units a frame, a block in 0.71 s, and decides at cell middles; a turn steps its nose 13 a frame for 76 frames, 988 of a quarter's 1024, and the 77th snaps it square (`0x8003cdc8`), and an about-turn steps 26 and snaps the last 72 | rolls about its axle by −53, a turn in 1.29 s, while moving; the axle lies across the way its facing gives, which play on OBJ LEVEL fixed and which the viewer draws as a quarter turn on the mesh |
| 53 wandering ball | shakes for 76 frames, 1.27 s, lurching along the way it will go by 65·(1 − cos θ), up to 130 units, with θ stepping n²/8 on the nth frame so the shaking quickens; then dashes 53 units a frame, a block in ten, settles on the grid and draws a new way from four | tumbles like the slow star |
| 56 corkscrew | rises 400·sin θ along the normal, 0.78 blocks, with θ stepping 23 and wrapping at 2048, a half sine, so it lands and leaves at speed: a bounce every 89 frames, 1.48 s, with sound 24 at each landing, and the rise moves the entry itself, so the hit test catches from where it bounces ("What harms the ball" above) | spins about the normal by −400·cos θ a frame, the step taken from its angle, 2.8 turns up and 2.8 back |

On the PAL disc the rates of the table are scaled by the rule in "The frame" above but the fast star's tumble, left at 64 and 32.
The wheel there steps its nose 16 a frame for 64 frames and 32 for an about-turn, the quarter and the half exactly with nothing to snap.

The corkscrew's `f3` sets θ at load to 1024, 682, 341 or 0 for 0 to 3, a sixth of a bounce a step, with 0 the highest;
the other four start at their homes with everything zero, so their tumbling is in step across a level.

**Where a star or the wheel goes is decided against the lattice, with no dice.**
An entry keeps a heading and a side, the two tangents of its face turned by its `facing` (`0x8003f98c`, which lays the face's normal and the same two tangents an arrow's way is taken from, and turns the two for a facing of 2, 3 or 4 alone: a facing of 1 heads along the first tangent, +y on the top, each further value a quarter turn on, the side following, and any value it does not turn for heads as 1 does, the 0 that 28 of the 46 wandering balls carry among them), and asks the lattice about the block beside it on either side and the block ahead through `0x8003d278`, `0x8003d3f4` and `0x8003cf6c`.

A probe looks 400 units back toward the block, into its cell, and one block along the side or the heading, and a block counts if `0x8003fc00` says it can be stood over, which is any lattice style below 5 (`0x8003fc10`), a bare plain, fire, ice, invisible or acid block, a crumbling block, or a record whose slot for that face is empty, holds a captivator, the start, fire, ice or type 4, and never a moving platform, a coin, a key or a device;
going ahead also needs the cell above the block ahead empty, and a lit beam's cells count as filled, a dark beam's cells and a vanishing block's cell while it is gone as empty.

A vanishing block's top is asked through the record's type word, over which the loader writes the block's own lattice value, `5 + i` for record `i` (`0x80028bc4`, `0x80028bcc`), so to a walker on the tops a vanishing block counts only where that value is 30 or 50 or more.

Its other faces are asked through their own slots' type words by the same read (`0x8003fc48` to `0x8003fc5c`), which the block's loader and its cycle leave as the file holds them, writing the type word, `f3` and `f4` of the first slot alone (`0x80028bcc`, `0x80028c58`, `0x80028cc0`, `0x8002b844`, `0x8002bbd4`), so a walker on any face of a vanishing block but its top passes or stops by the file's type there, as it does on the face of a plain block.

The map ships none of a vanishing block's slots past its first, so the viewer reads the type word of its slot for each other face as the level writers write it, −1, and to a walker on any face but the top a vanishing block never counts;
the disc's own leftovers in those slots, a passing type in some, are not shipped, and no walker the disc places can ever ask the lattice about a vanishing block.

A beam's two ends count as the plain style, since the loader writes style 0 over both ([level-format.md](level-format.md)).

Turning is `0x8003d378`, `0x8003d4f4` and `0x8003d22c`:
toward the side, toward the other side, or about, and a turn swaps the heading and the side and touches nothing else;
what is drawn is RotMatrix of the entry's own three angles, so a star tumbles on unbroken through a turn, and the wheel's nose swings round only because its turn steps one of its angles.

The slow star decides each time it crosses the middle of a cell along its heading, which `0x8003fca4` measures:
if there is a block beside it on the side it turns onto it, else if there is one on the other side it turns that way, else if it cannot go on it turns about.

The fast star lays its position from θ as the frame finds it, each of its three words the home's word plus 600·sin θ along the heading, and stores θ stepped only after the last of the three (`0x8003bfd0`, `0x8003c058`, `0x8003c0e0`, `0x8003c16c`), so its first frame lays it at its home again and the hit test, later in the same frame, finds it a step of its sway behind its θ ("What harms the ball" above);
the PAL and the Japanese discs keep the order (`SCES_010.00`, `0x8003c884`, `0x8003c90c`, `0x8003c998`; `SCPS_100.64`, `0x8003c56c`, `0x8003c5d4`, `0x8003c644`).

The wheel rolls while it can go on, and only when it cannot, at the next middle of a cell, does it choose, the other side first, then the side, then about;
it stands for 77 frames while its nose swings a quarter or half round;
the viewer swings the nose evenly all the way round instead, without the game's click of 3° or 6° at the end.

The wandering ball settles on the grid after each block, draws one of the four ways until it finds one open, 0 the side, 1 the other side, 2 on and 3 back, then shakes toward it for 76 frames and dashes.

**The wandering ball's dice are seeded once, as its level starts.**
They are the game's one random routine: a word of state multiplied by 1103515245 and added 12345 at each draw, a draw of n being n times the state's low half over 65536.
A level's play seeds that state with 1 before anything else and then loops a frame at a time, so a restart seeds it afresh and nothing else does.

In the loop the balls draw in the order the loader lifted them, record by record and face by face (`0x8003b5dc`), each until it finds a way open, and the sequence runs on from one decision to the next.
Three other things draw from it, none on a level left to itself:
the screen's shake, a draw for each axis it has on each of its frames, 72 over a break's 36 frames from one start and 24 over a −66 landing's ("The crumbling block" above);
the effects ("The effects" below), only on a frame whose row asks a draw, which three of the seven tables do once each, and one is started by the ball's contacts;
and the pause and game-over menus.

So a level watched without playing walks its balls by their own draws alone, 1, 2, 3, 2, 3, 1, 2, 2, 2, 3, 0 and on from the start, the same on every play, and play on OBJ LEVEL bore that out move for move, 58 moves of the top ball from the start until the time ran out;
a pickup collected, a shake or a pause on the way can shift the sequence for everything after, as far as the three routines' gates show.

## The effects

**A pickup taken starts a burst of two sprites at its place, lit onto the faces about it, and a key, a fruit, the hourglass and a teleport start one on the HUD:
an effect is an entry in a list of sixteen, played from a table of its kind a frame at a time.**

No effect starts while sixteen run.

One in the world starts only where the count of players at `0x800a33cc` is 1, so a pickup bursts for one player alone, while one on the HUD runs for either.

**Each pass the frame loop runs every effect once, after the frame's draw and the routine after it, draws the row of its frame count and counts it on**.

A row of a table gives each of its two particles a sprite, an angle, a size and a brightness.
A size is the distance from the middle to a corner, in 64ths of a pixel on the HUD and 16ths of a unit in the world, an angle is in 4096ths of a turn and a brightness is of 128.

An effect of n frames draws on n passes, from the pass it starts on, and is dropped on the next, its light let go with it.

**A particle is one of seven sprites laid on a square, turned by its angle, its texture scaled by its brightness over 128 and added to what is behind it.**
The seven are [ggi.md](ggi.md)'s sprites 10 to 16, each 64 by 64, a purple glow, the ball's stripes, a red disc, an electric blue ball, a shell and two rings of sparks, called below by their lights, the dark ring and the white ring.

Startup lays the seven as textured quads of 40 bytes in a table of their own at `0x800ab454`, taken from the .GGI's sprite table from the header's first word on, as many as its second word counts ([ggi.md](ggi.md)).

Where a row's angle is below nothing the run draws one from the dice, any of a turn ("The captivators" above), and each row after adds its own angle to that draw;
where no row draws, the angles come from the table alone.

Where a row's size is not below nothing the square's four corners lie the size from the middle, the sprite's first corner at the angle;
where it is below nothing the square is the size a side and stands off the middle, the sprite's third corner lying there and the sprite turned a quarter on from the angle.

**An effect in the world is drawn where it is seen through the camera, its size scaled by its distance, over everything; one on the HUD at a point of the screen.**

In the world a particle is skipped where its depth is under 121 or where every corner lies off the screen, and its size is scaled by the screen's distance, the 160 of [camera.md](camera.md), over its depth.

A world particle's quad is linked into the frame's ordering table at its first word, so it is drawn after the whole scene, over whatever stands before it:
the table is the one of the buffer the frame draws to, by a word the level loop flips each pass (`0x80040b0c` to `0x80040b18`), stepped by the word that gates every update (`0x80012964`, `0x800129a0` to `0x800129a8`).

On the PAL disc the HUD's points lie on its screen of 256 lines, as its release's file carries them, the clock's point at `0x800a2dfc`, the icons' points at `0x800a2e04` and the teleport's point at `0x800a2e2c` (`SCES_010.00`).

**While it runs, an effect in the world colours the light it was given with the sum of its particles' colours, so the faces about the pickup glow with the burst.**
Each particle drawn adds its sprite's own colour times its brightness over 512, and the light takes that colour's first byte for its blue and its third for its red, so the red disc lights the faces blue, 60, 60 and 127, the electric blue ball red, 127, 20, 20, the shell cyan, the dark ring red, 80, 20, 20, and the glow purple.

The light is the one the contact walk makes from the thing's cell and face, as a device's light ("The devices' light" above), so the pickup's own face and the faces past its edges take the colour at the devices' levels and go dark as the effect ends and lets the light go.

An effect on the HUD is given no light, 0, and colours none, but its end lets the list's first light go all the same, which whatever holds it colours again on its next frame.

**The seven tables, by the kinds that use them.**

| kinds | started by | frames | particles |
| --- | --- | --- | --- |
| 0 | a key or a fruit, at its icon on the HUD | 67, 1.1 s | the white ring, and the glow, growing |
| 1 | the hourglass, at the clock on the HUD | 38, 0.63 s | the glow, growing, and the stripes |
| 2, 6 and 7 | a coin, 2, a key, 6, and a gem or type 42's green form, 7 | 50, 0.83 s | the dark ring, growing and gone from frame 30, and the white ring |
| 3 | a teleport, below the screen's middle | 58, 0.97 s | the glow, growing, and from frame 28 the shell in its place, and from frame 18 the blue ball |
| 4, 5 and 10 | a fruit, 4, and the hourglass, 10 | 54, 0.9 s | the glow, shrinking, and the stripes, growing and gone from frame 32 |
| 8 | the sunglasses | 52, 0.87 s | the glow, growing, and from frame 24 the red disc, growing |
| 9 | a pill | 49, 0.82 s | from frame 20 the white ring, growing and cut off at the last frame while still bright, and the red disc, growing and gone from frame 39 |

A pickup with two starts the one on the HUD first, and in the time trial, the game's mode 2, a fruit starts none there, and a key's effect is laid by a second table of places where the word at `0x800a5928` is 2 too (`0x80038958`).

A teleporter starts kind 3 as its count starts ("The devices under the ball" above), with no light, so it runs 58 frames, the fifteen frames of the count, the send and 42 more on the far face.

**A teleport flashes the screen white and slows the game's pace through the flash.**
The send starts the flash at a strength of 268 and sets the word at `0x800a592c` on which the frame loop waits two blanks ("The frame" above), and each pass takes 20 off the strength and, while it is above nothing, adds it to all three channels of every pixel, over everything, through a quad laid from the screen's corner to the width and the height at `0x800a33e8` and `0x800a33ec`.

So a teleport shows the flash on 13 passes, at 248 falling by 20 to 8, and the word stands from the send to the pass after the last, so the loop waits two blanks on 13 passes, 26 blanks, 0.43 s, the game at half pace as under the lethargy pill.
A level with no key, a hidden one and the Simon rooms apart, opens from white, the flash laid at 254 as it loads and fading by 6 over 42 passes, 0.7 s, at full pace.

The viewer plays the bursts as the game does, but for what follows.

The list of effects starts empty with a run and with a restart, which is the map's choice, the game's clearing of it as a level loads being unread.

In the flat view the camera is orthographic, so the game's scaling of the size by the screen's distance over the depth, and its skipping of a particle at a depth under 121, have no counterpart there.

Of the HUD's particles only the teleporter's particles, below the screen's middle, are drawn:
the key's, the fruit's and the hourglass's HUD effects stand at the game's HUD's icons, and the map's HUD plays no burst, so they are kept in the list, taking a slot of the sixteen, and not drawn.

A HUD effect's end letting the list's first light go for a pass is not kept.

With Motion off the flash is not drawn, since the frames run only while the ball is driven and the white would stand.
The white a level with no key opens from fades within the fly-in play leaves undrawn and is not seen in play.

## The shadows

Under a pickup the loader paints the shadow into the face ([tgi.md](tgi.md)), and the contact walk's tail paints it over as the pickup is taken ("What the ball takes" above).

Under the ball and the five captivators the game draws one every frame, **a flat square 300 units across laid on the face, textured with one of two sprites and taken away from what is behind it.**
Nothing else has one:
the square is drawn by the ball's draw and the captivators' draw (`0x8003d680`, through `0x8002c4b0`), and its two sprites are read by nothing but the loop that sets up its primitives.

**The square.**
It is dropped where its corners wind the wrong way on the screen, so a shadow shows only on a face turned toward the view.

The caller lays it flat on the face through a matrix it builds with `0x8003a114` from the face and a point it moves toward the block, turned a quarter about x before the rest.

**The sprites and the blend.**
The two are [ggi.md](ggi.md)'s sprites 130 and 131, both 32 by 32 at 4 bits, a soft round blot and a square with rounded corners.

The loop that sets up the shadows' primitives sets up sixteen of each of its two kinds, once (`0x80029048`).
A shadow that finds none of its kind's sixteen free takes the one past them (`0x8002c894` to `0x8002c8bc`, the ball's shadow at `0x8002cefc` to `0x8002cf24`), for a round one the first of the square ones, so the game draws a seventeenth round shadow square where the map draws it round.

No level of the discs comes to that:
the PAL disc's BONUS 30 alone has more than thirteen shadows, and its eighteen stars stand three on either side of each of three rows of blocks, so no view has more than nine of them turned toward it.

Their palettes run from 0, drawn as nothing, up to 10 of 31 in each channel, so a shadow's middle takes 10 of 31 off whatever it lies on, darkening a pale stone a little and a dark one to black, and falls off evenly to nothing at its rim, 150 units out.
How strong the shadow is scales every texel, over 128.

| under | sprite | where | how strong |
| --- | --- | --- | --- |
| 50, 52 and 53 | round | on the face, its entry's position moved 200 toward the block, so it goes where the entry goes | 128 |
| 51 wheel | square, turned about the normal by the angle the wheel's turns step | on the face | 128 |
| 56 corkscrew | round | 30 off its face, under its home, which the bounce never moves | 128 − 48·sin θ, θ its bounce, so 80 at the top of a bounce |
| the ball | round, and scaled across the face by the ball's two squash matrices, the landing's and the breath's matrices | moved toward the block by h, how far the ball's middle is off its face, which the ball's state keeps, or by 512 where the block under it is a moving platform or there is none (`0x80031e98`) | 128·(512 − h)/412 (`0x8003245c`): full at rest, 100 off, fading as the ball rises, and nothing a block up, over a platform or over a gap |

So the ball's shadow breathes with it, wider and narrower by 200 of 4096, and a corkscrew's shadow thins as it rises, its faint rim dropping out first, so it reads as smaller at the top of a bounce.
The stars' and the wandering ball's shadows stay the same size and strength however they tumble.

The ball's state keeps a word for what it stands on, at 356.
The routine that reads the cells about the ball takes the block under the cell the ball's centre lies in, the centre rounded to the nearest block, and gives a plain block's face the type of the slot there, fire, ice and acid their own numbers, and the invisible, platform, crumbling and vanishing kinds 93, 95, 96 and 97, so 96 is the ball on a crumbling block.

A lattice style reads as its kind, a bare plain block or no block as −1, and a lit beam's cell leaves the word as it was;
a laser's two ends hold style 0 from the loader's write ([level-format.md](level-format.md)) and read as a bare block.

## Not settled

Which of the two tangents a pill flips about and a fruit tilts about rests on the naming of the model's axes in [ggi.md](ggi.md) and on RotMatrix's order; a pill in play flips the way the map does.

Of the Japanese Simon rooms, what the word the level loop counts up holds as the menu starts the mode and as each room ends, whether every pass of the loop counts it and whether anything clears it in a block, and what the next-level routine's `div` leaves where no world is finished and the divisor is nothing ("The Simon rooms" above, [backlog item 35](../backlog/item-035-the-japanese-simon-rooms-worlds.md)), are not read, so which world a fresh save's first room opens in there is for an emulator to show.

On a crumbling block, h is scaled by a table before the shadow's strength is taken from it (`0x8003237c`), which the map does not draw.

Where a device's light looks for a face in a cell a lit beam crosses, the lattice holds the beam's −2, which the light takes for a block and looks up 32 words before the table of faces, in memory the executable does not fill;
whether it finds a face there, and so whether the light stops at that edge or falls through to the next face, is not settled.
Past a dark beam's −1 it falls through, and the map lets it fall through past a lit one too.

The map measures the invisible block's light and the boost button's reach from the point where the ball touches its face, where the game measures from the ball's centre, 100 off the face, and the button's reach to the middle of its block besides, so that the two buttons on SIMON 8 and LEVEL 119 that stand up on the map sink by the game's measure;
the map's measure stands until play has shown them sinking as the level opens.

Of the Simon rooms, what the frame loop's routine does with the flag at `0x800a3458`, what the start does with the turn word it copies to `0x800a553c` (`0x80036070`, `0x80036078`), which player's pad the loop reads in the mode (`0x80040cdc` to `0x80040d20`) and whether the outcome the game's loop keeps can stand above nothing as the mode opens, which would skip the reset, are not read.

The frame counts of the roll, the turn, the arc, the ramps and the jump are read off the code and not yet counted in play;
and a landing with Up released leaves the ball at rest where it landed, short of 180 of progress or past it, which a jump from a roll can bring about;
whether play shows the ball resting off a middle is not settled.

Of the body and the hop:
the draw's marks for the Simon rooms and the bouncy pill were not read, and a marked draw skips the breath's and the squash's step too, a hold of one frame the map need not draw.

Whether the game's ball is seen to sink under a held Cross, a fifth of a block after eight hops, snapping back with a squash over a lone block and sinking on over a deeper floor until the 26th hop lays it inside its block, is for the emulator to show;
the draw takes the ball's own position with the squash's offset and the travel a platform gives it, so the listing says it is seen.

The shake's step writes the display's word only along an axis the shake has, into the buffer the frame draws to (`0x800228fc`, `0x80022980`), and puts both axes of both buffers back to the origin as the timer passes nothing (`0x80022858` to `0x80022870`), so where a −66 landing's shake, down alone, starts while a break's shake runs, which a crumbling block with a block one below it gives, the game's picture stands across at what the break's last two draws left in the two buffers, one on each frame, until the timer passes nothing;
the map reads an axis the shake lacks as nothing, so its picture stands still across from the landing's shake's first frame.

Why the hop reads a row ahead of the jump is not traced, nor what the word at the start of the ball's record selects, 3 at a jump's start and in a fall, 1 at a hop's start and a turn, 2 at a roll's start and 0 at a landing, a hop's end and a teleport's send.

What a jump over flat ground shows otherwise than the game's jump, the landing cell and the 31 frames being as in the game, is for play to show.

What the fruit takes 200 off, a word by the world at `0x800a5584` that the level loop sets as a level starts and the menus read (`0x80038c88` onward, `0x800407f0`), is not read.

How the finals are reached, by the flag at `0x800a3454`, which one routine writes from a table and another sets to 1, is not read.

What the path that sets the word at `0x800a33f4`, which keeps an ending from banking anything and from picking the next level, receives through its port is not read:
that path alone sets the word (`0x80042af8`), and the loop takes it only where a word at `0x800a3888` is 1 (`0x800411f4`, `0x800411fc`), reading bytes through a port opened at 9600 (`0x80047708`), so the word never stands in ordinary play.

The routines that path opens the port by, with 9600, and reads it by (`0x8006f2f8`, `0x8006f690`) were not looked at.

Which level the Japanese lesson plays at a fresh boot, after a Simon room or after a final, where its handler takes the loaded pack's last slot (`0x800476d0`), is not read.

The hourglass's rule as read, 1190 less 10 a whole second left, differs from the one play had put at 1200 less 12 a second, and a count in play has not been taken against the code's rule.

How long an ending's view shows before the level is loaded again is not counted:
the loop leaves the level once a flag at `0x800a5aa4`, which nothing read here sets, stands and a button is pressed, or presses one for the player.

Whether the acid's six frames roll the ball on is for play to show, as is the swell of a ball burning, which the map does not draw.

Whether any level stands a captivator within reach of the start, which the reach test, tried through the fly-in's flight ([camera.md](camera.md)), would let catch the ball before the keys are live, is not checked.

Of the ball on a platform, whether a ball riding a platform can roll off its end onto a block the platform docks against, since the platform's lattice holds none of the level's blocks, is not read.

Whether the game's ball is seen thrown back further off its platform's own block than a jump from a block is thrown, on the first frame of a forward jump begun as a hop boards the platform, which the change of the ball's progress since the last measure, the ride's measure and the leave say ("The ball's roll" above), is for the emulator to show.

Whether the game's ball is seen held inside a block, landed again where it lies on every frame, once a landing on a face whose normal points the positive way, +x, +y or the underside, finds its centre less than 156 over the far face of the block the point under it lies in, which the landing's lay, the rest state's drop, the frame's order and the lookup's rounding say ("The ball's roll" above), is for the emulator to show:
it is read off the instructions and has not been counted on the console or an emulator, and the map does not follow it, standing that ball on the block's face.

On the Japanese disc the landing's point lies a unit deeper, in the cell beyond the block on a face of either sign, so no landing takes a ball dropped there, where the map stands the ball on the block's face on a face of the positive sign under that disc's table too.

Whether a ball standing on a crumbling block is seen to drop two frames after the block goes, which the state's word and the order the frame runs in say ("The ball's roll" above), is for the emulator to show.

Whether the game's ball is seen thrown down through its floor on the eighth of a string of held hops before a block one high, and on the 20th frame of a hop turned in the air beside a block one above its level, which the measure, the hop's branch, the hop's turn and the test for a block above say ("The ball's roll" above), is for the emulator to show:
both are read off the instructions and neither has been counted on the console or an emulator.

On the Japanese disc the measure puts a rise of exactly 492 at nothing (`SCPS_100.64`, `0x80038434` to `0x80038444`), where this disc's measure and the PAL disc's measure store the rise and return (`SCES_010.00`, `0x800385c4`), the rise read on the 20th frame of a hop from the rest height, so of those two hops that disc's game throws neither:
the hop turned in the air it drops where it stands, set back by nothing, and the eighth of a string of held hops, whose rise of 457 the rule leaves alone, its hops never reach, none of them sinking ("The ball's roll" above).

The viewer does not follow that reading:
its measure keeps a rise of 492 under every table, so under the Japanese table a hop turned in the air beside a block one above the ball's level is thrown down through its floor on its 20th frame and lost, with the pill or without it, a hop a platform carries into a block two over the run is thrown down through the platform, and a jump a wall throws back on its 21st frame starts its fall at the bounce's −10, where that disc's game drops the first two where they stand and leaves the third's fall at the speed it stood at.

With Hold to hop on in Settings the viewer throws the eighth of a string of held hops down under the Japanese table too, the switch letting hops sink there as that disc's game never does.

The table ships no word for the Japanese measure's rule, and whether that disc's ball is seen dropped where it stands is for the emulator to show, the rule read off the instructions and not counted on the console or an emulator ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)).

On the Japanese disc the arcade's reading asks a turn only of a ball at rest with no turn running, or of one under the bouncy pill, its word at 552 not negative, and away from rest asks none, the turn's request at 92 left at nothing, where this disc's routine asks a new press's turn in any state while no turn runs (`0x80036c3c`).

Away from rest that reading keeps a new press of Left or Right waiting only where Up is not held, and drops one made with Up held, where this disc's routine keeps one while a turn runs and at no other time, Up held or not ("The ball's roll" above).

A press kept so is asked on the first frame at rest with no turn running, held then or not, unless the ball was in the fall, the hop or the jump with a press kept, which sets a word at `0x8009f4bc`:
with the word set, that first frame lets both kept presses go, asks the turn only of a Left or Right held then and clears the word.

No routine but the input routine reads the kept presses, every other store to the request puts it at nothing, and the hop's intents read the request as on this disc (`0x8002f838` to `0x8002f858`), so without the pill a Japanese hop is never turned in the air, a turn pressed in the air with Up let go is asked at rest only where its key is still held, and Left or Right pressed with Up held, in the air, in a roll or while a turn runs, does nothing.

The viewer does not follow that reading:
under the Japanese table it takes a turn pressed away from rest as it does under this disc's table, so there a hop is turned in the air, a Left tapped in a jump turns the ball once it has landed, and a Left pressed in a roll with Up held stops the ball at the next middle and turns it;
the table ships neither the queue's test of Up nor the word kept from the air ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)).

Outside a Simon room the viewer keeps a turn pressed until the ball can take it, under every table, so a Left tapped in a jump, or in a roll short of the middle, turns the ball at its next rest, where this disc's routine puts the request at nothing on every read and such a tap is lost ("The ball's roll" above).

The Japanese Simon rooms' case asks its turn, from the sixth frame at rest, of a new press of Left or Right, where this disc's case asks it of a held one, so there a Left held on turns the ball once at most and one pressed sooner is lost;
the viewer takes a room's turn held under every table.

Of the effects:
the code at `0x8001fd70`, which starts kind 0 at the five fruit icons in turn every tenth pass (`0x8001fd8c`, `0x8001fda4`) and once more at `0x80020054`, is not read, nor what it is for;
whether the list's first light, let go by a HUD effect's end, is ever seen to flicker is for the emulator;
and what the seven sprites show is [ggi.md](ggi.md)'s reading of the sheet, not play's reading.

Of the lethargy pill's screen ([camera.md](camera.md)):
whether the ghost of the last frame lies over the scene or under it turns on the order the frame's tables are chained in at `0x8001dbec`, which is not read;
and the library's `VSync(2)` counts from its own last call, so whether the first of the two-blank passes waits one blank or two is not read.
