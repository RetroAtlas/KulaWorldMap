# The sounds

This document reads the game's sound bank, `/HIRO/HIRO.SFX`, as the game loads it and the SPU plays it;
then the executable's side of it, the voice, the pitch, the level and the two sides a sound plays at, and what in a level plays each sound;
and last what the map plays of them.

Every figure of the bank is measured on the discs with `tools/kula_sfx.py`, which reads the US disc's bank unless `--release` names another, and its `--check` holds that disc's bank to the file's form and to the two shapes a sample takes, which its docstring gives.

The figures of the executable that the motion table ships as its `sound` are read by `tools/kula_motion_sound.py` or by `tools/kula_motion_moments.py`, and `python3 tools/kula_motion.py` prints each with the address it is read at, the US disc's address unless `--release` names another.

`tools/kula_motion_calls.py` counts the calls of the sound routine, a count the same run holds each disc to and prints and no table ships ("The silences" below).

An address given below is one no tool holds, read with `python3 tools/mips.py --at`, the US disc's address unless a line names another disc's executable.

## The bank

`/HIRO/HIRO.SFX` is the one file of its kind on the disc, and the game's main routine at `0x80040004`, which the start-up code calls once (`0x80069a24`), names it into the buffer at `0x80106000` that the `.GGI` takes after it (`0x8004011c`) and hands it to its loader (`0x80040130`), that routine's one call, so the bank is loaded once and not per world.

The form both `tools/kula_sfx.py` and `public/js/viewer/adpcm.js` decode a block by is read off no disc:
the decoders of the SPU written against tests on the hardware shift each product of a past sample and its filter's weight down on its own, while nocash's psx-spx gives the SPU no formula of its own and defers to its line for the CD's XA audio, which rounds the two products as one sum, `(old * f0 + older * f1 + 32) / 64`;
with its division floored, that line differs from the two shifts on about three in four of the 16-bit samples the banks decode to, by 89 steps at most, some 45 dB under the signal.

Of the US bank's 33 samples 27 are one-shots and six, 11, 12, 22, 23, 27 and 28, loop:
after a loop's last block the voice goes back to block 1 and plays on, its envelope kept and the decoder's history carried.

A repeat so decodes block 1 from the history the last block leaves rather than from the nothing that block 0, a block of nothing on every sample, leaves, and where block 1's filter is not 0, in five of the six, all but 23, the repeat's first samples come out otherwise than the first pass's samples.

The PAL disc's bank is the US one byte for byte.

The Japanese disc's bank holds 37 samples:
0 to 27 and 29 to 32 are the US ones byte for byte and at the same note words ("The voices" below), 28 is another sample, a one-shot where the US disc's sample 28 is a loop, and 33 to 36 are new, one-shots.

Samples 33 to 36 set flag 4, a loop's start alone, on block 1, which changes nothing they play, since they end on the 1 and the 7 of a one-shot ("The voices" below).

## The voices

The loader lays every sample of the bank out as a record of libspu's voice attributes, from `0x800e3588`, which the sound call fills in and hands to the library each time it plays the sample ("The sound call" below).

A record's note is the sample's note word, its high byte a semitone, played against a sample note of 0x2400.

That holds for a word with bit 15 clear, and no word of the three banks sets the bit, with which the word would give the sample note instead, its other bits, played against a note of 0x2400.

The PAL and the Japanese discs' loaders set the same figures, the Japanese one through a pointer to the record (`SCPS_100.64`, `0x80050ad4`).

The loader starts the options' level, the word the call reads, at 12; other code sets that word otherwise, which the map leaves at 12.

A voice is at full the moment it is keyed on and stays there:
its decay ends at once, its sustain level being full, its sustain never moves, and its release is the slowest the SPU has, so a voice keyed off sounds on as it was and a one-shot falls silent at the end of its block flagged 1, the SPU dropping the envelope to nothing there, so the block flagged 7 after it is never heard.

libspu's SpuSetVoiceAttr sets every attribute of a record whose mask is nothing, as the call hands it, writing the record's pitch word into the voice and then, over it, the pitch its note-to-pitch routine gives the note against the sample note, so the note decides the pitch and the record's own pitch word is never heard.

Every record's loop address is 0x10000 (`0x8004dc64`, `0x8004dc70`), which SpuSetVoiceAttr writes to the voice's repeat address ahead of every key-on (`0x8006c498` to `0x8006c4a0`), and no loop goes back to it:
a written repeat address holds against the blocks' start flags only until the voice is keyed on, as the decoders of the SPU written against tests on the hardware have it, so a loop's block 1 sets the repeat address to itself as the voice plays it, and a one-shot's end sends the voice to 0x10000, inside sample 3, or to its own block 1 where that sets the flag, with its envelope at nothing.

## The pitch

The note-to-pitch routine belongs to libspu, in one of two versions by the disc: the tabled version on the US and the Japanese discs, and the stepped version on the PAL disc.

The stepped version climbs a quarter of a semitone at a time by 4155 over 4096, which falls short of one, and cuts each step, so the PAL disc plays every note off the sample note's octaves flat of the other two discs, the flattest a semitone under an octave, about 1% low.

A sample plays at 44,100 Hz times its pitch over 4096, the pitch both versions give a note on the sample note itself.

The banks' words are whole semitones and a tag lowers a note by a whole one ("The sound call" below), so a voice's pitch is always the pitch of a whole note word, which the motion table ships by the word's high byte and the map plays by;
a word with a low byte would be played at the whole semitone its high byte gives.

## The sound call

Every sound effect of the game goes through one routine, the sound call, handed a sound's number, a tag, a position and a volume.

A sound's number is taken through a table to a sample, or to none, for which the call plays nothing.

The call takes the first of 24 voices that is free, and plays nothing where none is; it takes a voice for a sound it plays silent too.

The level is the call's volume times the options' level over 12, toward nothing, so the options' level of 12 leaves the volume as it is.

The distance is the root of the position's three squares' sum, taken by libgte's SquareRoot0.

The root it gives is never past the true root and is short of it more often than not, so the map takes it by the routine's own table rather than take the true root.

The fall-off is three times the distance, or the level where that is less.

The level falls off linearly with the distance, silent from three times the distance at the level on, and the sides lean toward the way the position's x lies by a third of x over the distance at most, a ratio of 2 to 1 for a position along x.

The call takes the position as its caller hands it: the position's origin is where the sound is heard from and its x the way the right side lies, so each caller chooses its listener.

A tag over 32768 lowers the record's note by 256, a semitone, for the key-on, so its voice plays a semitone low.

The Japanese call takes numbers under 130 through a table of its own, its routine laid out otherwise with the same arithmetic (`SCPS_100.64`, `0x80050d30`).

## The helpers

A follow finds the voice whose tag it is handed and sets its two sides again from the level the call kept and the position it is handed, by the call's fall-off, both shifted down by 1, so a followed sound plays at its full level until the first follow and at half after it.

Three helpers cut voices, each freeing the call's entry for a voice it cuts and keying the voice off:
one the voice of a tag, one every voice that sounds and whose tag is not 0, and one every voice that sounds.

A press of Start, which asks the pause, and the outcome's first frame cut the tagged voices, so every tagged voice stops as a level pauses or ends while an untagged one rings on, and every voice is cut once the level's loop returns.

The level's loop pauses and cuts the tagged voices itself in two more places, each only while no outcome stands, the pause's word is clear and the words at `0x800a342c` and `0x800a57f8` are nothing:
where a pad is plugged or pulled (`0x80040d4c` to `0x80040dc8`), and where neither pad answers (`0x80040df8` to `0x80040e64`), a pad answering where its status byte is clear and its type is 4, 5 or 7 (`0x8004efe8`).

The outcome's first frame is the ending's first pass ([motion.md](motion.md)), which the loop takes where the pass before kept no outcome.

A reaper, which the level's loop runs once a pass, frees the voices whose sound has ended, so a one-shot's voice is free two passes after its sound ends, keyed off on the first and freed on the second, and a voice cut falls silent on the reaper's next pass, the envelope's release never moving it, and is free at once, the cut having freed its entry.

On the Japanese disc the cuts key a voice off and free nothing, leaving its entry to the reaper, so a voice cut is free with its silence (`SCPS_100.64`, `0x80051a34`, `0x80051aac`, `0x80051b30`, `0x800510cc`).

## The hall under the lethargy pill

The loader lays the SPU's reverb out as libspu's hall, and the sound call sends a voice to it where the lethargy pill's mode word stands as it keys the voice on, so what sounds while the pill lasts rings in the hall.

The loader lays the hall at mode 5 with its depth at 0x7fff on both sides, so it comes back at full scale on every disc, and mode 5's preset of 32 registers is the one psx-spx gives as Hall.

The library turns the reverb on only where its check at `0x8006aa50` finds the work area free, and it always does:
the check looks through a table of the blocks handed out, which the library's start lays at nothing (`0x80069cb4`) and nothing else writes.

A voice keyed on while the word stands is sent to the hall for as long as it sounds, and one keyed on after it clears is not, however the hall still rings.

The pill's own take rings in the hall, its case writing the mode word before its call, and the word stands from that pass until the screen's fade clears it or the level ends ([motion.md](motion.md)).

The outcome's first frame clears the word just after its cut of the tagged voices ([camera.md](camera.md)), ahead of the Japanese disc's endings' calls on that frame, so no ending's call, no game's end and nothing else called from there on is sent to the hall ("The endings on the Japanese disc" and "The game's end" below).

The CD's sound, which the map does not play, rings in no hall.

### The SPU's formula

The SPU runs its reverb as nocash's psx-spx gives it under "SPU Reverb Formula", at 22,050 Hz, half the voices' rate.

The formula's notes find that a vIIR of −0x8000 negates what it writes and leave open whether other volumes of −0x8000 do too, as the hall's vLIN and vRIN are, which would turn the whole hall's sign over and change nothing of its delays or its decay.

## The moments heard at the ball

Every moment below but those of "The silences" is a call of the sound routine handed nothing for its tag and a vector of nothing for its position, so its distance is nothing, both its sides take its level, the volume times the options' setting of 12 over 12, and neither a pause nor the outcome's first frame cuts its voice ("The sound call" and "The helpers" above).

No store through gp or `$at` reaches a byte of those vectors, and every address built into one is a call's position or the start of a copy's loads, the marking's copy and three the level's load makes into the ball's record (`0x80035ecc`, `0x80035efc`, `0x80035f30`), on all three discs.

Every one of them plays at a volume of 7000 but a block marked, which plays at 5000 (below).

### The takes

A pickup's take plays its own type as its number:
a key 31 while keys are left, the hourglass 35, a gem 36, a coin 37, the sunglasses 38 and each fruit, types 43 to 47, its own, five numbers the table takes to one sample.

The contact walk's case for type 27, which nothing reaches, plays 47 for its five fruit at once (`0x80039000`).

The last key plays 114 as it opens the exits, in place of the 31.

The pills' numbers do not follow their types:
the lethargy pill, type 32, plays 32, the invincibility pill, type 34, plays 32 as well, and the bouncy pill, type 33, plays 34, so the lethargy and the invincibility pills sound alike and no call plays 33, which the table takes to their sample.

### The devices and the hazards

A switch thrown plays by its own `f4` before the throw turns its colour over: 9 where it is 1, on, so that the throw turns it off, and 100 where it is off.

A teleporter plays 5 as it sends the ball, its count run out.

A boost button plays 10 as it launches the ball.

A crumbling block plays 101 as the ball first stands on it whole, as it scores and breaks it.

Spikes, type 12, play 11 as they kill the ball, no invincibility pill and no wait running, and the moving spikes, type 11, play 11 as well while they are deadly and no invincibility pill runs, from one call for a ball that has just landed on them and one for a ball that stands there with no wait running.

A captivator's catch plays 113, one call for all five types, 50 to 53 and 56, and passes over a ball whose ending is the catch's −5 already, so a captivator touching a ball already caught plays nothing more.

The hedgehog, type 42, is silent in both forms: its brown form's touch writes the −5 ending itself and makes no call, and its green form's take makes none either.

### The ball and the level

The ball's landings all play 102:
a landing, while the ball is live, with no teleporter's mark and the start's guard down, a hop's end on a block, a block met in the air, a block above dropping it, and a landing on a platform or against its end.

The live word is the one the contact walk asks, which the start leaves set and every frame of the fly-in takes from the ball ([motion.md](motion.md)), and the landing reads it before the frame's view step writes it, so outside a Simon room a landing on a block finds the ball live on a level's first frame and from its first read of the pad, and on no frame between.

The PAL and Japanese discs' landings read the word the same way, each ahead of its disc's view step (`SCES_010.00`, `0x800314ec`; `SCPS_100.64`, `0x80030d78`).

A block marked on a level with no key plays 116 at 5000, where the marking sets a mark rather than clearing one.

A level's start plays 30 just before the level's loop is entered, where the game's mode word is nothing, as in the arcade, or 2, as in the time trial, with the word at `0x800a5928` at 1, so never in the Simon rooms.

Ahead of the mode word the start reads the word at `0x800a3438` and makes no call where it is nothing or 4.

Four things write that 4 to tell the game's loop the game is over:
the game's end in the arcade, a Simon match's end (`0x8004ada4`), the time trial's end with the word at `0x800a5928` at 2 (`0x8004b5bc`), and a press in the demo (`0x800482c4`).

The game loop puts the word back to nothing (`0x800406bc` to `0x800406cc`).

The menus raise the word by one from that nothing as they start a game (`0x80048c44`, `0x80048c80` to `0x80048c90`), so every level of a started game, its first among them, passes the gate.

### The silences

The sound call is reached by a call alone on all three discs, so its calls are every sound effect the game makes.

As a world's load begins the game loop plays 111 at 8000 under tag 888 (`0x80040314`, `0x8004032c` to `0x8004033c`), a number the table takes to sample 22, a loop, and the world-loading loop fades it, lowering both its sides by 200 a call (`0x8003fed8`), all outside a level, so the map plays none of it.

The first load after the executable starts makes no such call, the game loop calling the routine at `0x8004675c` in its place where the word at `0x800a341c`, which nothing else reads or writes, stands at nothing, as the executable loads it, and setting the word (`0x80040308` to `0x80040320`).

The PAL and the Japanese main routines play the same 111 at 8000 under tag 888 as the game starts, which this disc's main routine does not, so on those discs it is already sounding as the first world loads, where this disc's first load is silent.

The time trial's prompt plays 30 at 7000 with no tag on a vector of nothing at `0x800a3898` on a new press of ✕, while the word at `0x800a57f8` is 1, which the level routine sets only in the game's mode 2 with the word at `0x800a5928` at 2 and the prompt clears with its call (`0x80040880` to `0x800408a4`, `0x8004133c` to `0x80041378`, `0x8004a000` to `0x8004a03c`), so such a trial's level, which the start's call passes over, sounds its start as ✕ is pressed.

The cheats' routine, which the level's loop calls on every pass after its read of the pad and nothing else calls (`0x80040d34`), plays 109 at 8000 with no tag where the last eight new presses match one of its nine sequences while the pause's word at `0x800a38a4` is clear and the word at `0x800a3438` is not nothing, as it is through a started game ("The ball and the level" above, `0x800474c8` to `0x800475b8`), a call of an unpaused level that play has no input for, every sequence taking a button play's pad has not.

The pause makes a call of its own as it closes, which play, having no pause, never makes.

So the game plays nothing for a jump, a turn or a roll, and on the US and PAL discs nothing as the laser, acid or fire kills the ball, as it falls out of the lattice or as the clock runs out, the fire's loop cut with the other tagged voices on the outcome's first frame.

The PAL disc's calls in a level are the US ones;
the Japanese disc adds two calls as a level ends, by its outcome, and one as a Simon room is failed, so on that disc a way out and the clock's death are heard as the level ends ("The endings on the Japanese disc" below).

## Fire and ice under the ball

Fire and ice each play a loop of their own while the ball stands on them, heard at the ball on a vector of nothing as the moments above are but each under a tag of its own:
fire plays 1 under tag 1 and ice 2 under tag 2, both at 7000.

The table takes both numbers to loops ("The bank" above), so each sounds on until it is cut.

Each loop's number is the word for what the ball stands on, 1 for fire and 2 for ice, which a fire or an ice block gives and a plain block's face gives where its slot's type is 1 or 2, so a fire or an ice patch on a plain block plays its loop as a whole block does ([motion.md](motion.md)).

Fire keeps a count, which the level's load clears:
on every frame the ball stands on fire on the ground the count is set to 7, the loop called first where it stood at nothing, and in the air over fire it neither restarts nor falls.

On every frame the ball stands on anything else, in the air or on the ground, the count falls by one, and as it reaches nothing the loop is cut by its tag, so the loop is cut on the seventh frame after the ball leaves fire, and a return to fire within those frames carries it on unbroken.

Ice keeps a flag, which the level's load clears:
on the first frame the ball stands on ice on the ground the flag is set and the loop called, and on the first frame its word is anything else, in the air or on the ground, the flag is cleared and the loop cut by its tag.

So the ice's loop rings on in the air over ice, the flag standing, and a landing back on ice carries it on unbroken.

## What moves, heard from where it stands

Five calls of a level are handed where what sounds stands rather than a vector of nothing, so each falls off with its distance and leans to the side its x lies ("The sound call" above):
the moving spikes' call, which plays both their numbers, heard through the view, and the calls of a platform, the fast star, the corkscrew and the wandering ball, heard from the ball.

### The two listeners

The moving spikes hand the call their block's centre, turned and moved by the view in play, which the frame's ball routine has built before the moving blocks step ([camera.md](camera.md)).

So the vector is the block's centre as the eye sees it, its x to the right of the screen and its length its distance from the eye, the fly-in's eye on the frames it flies.

The other four hand the call the position of what sounds less the ball's position, the ball's centre in the level with its platform's travel added.

That vector lies along the level's own axes, so its sides lean by the level's x, whichever way the view faces.

### The moving spikes

The moving spikes play 105 as they start to rise and 106 as they start to retract, both at 7000 with no tag:
the rise on the frame the down count runs out, which turns them deadly two frames before they leave the ground, and the retraction on the frame the held count runs out, 35 frames on ([motion.md](motion.md)).

### The platforms

A platform hums 107 at 8000 on the last frame of its dwell, as the count the routine takes down each frame stands at 1, and moves from the frame after.

Its tag is 128 times the level's records before it plus 1, so each platform's voice is its own among the platforms.

A platform that is a level's first record takes tag 1, which is fire's tag ("Fire and ice under the ball" above), so on a level that holds fire too a follow or a cut under that tag finds whichever of the two voices stands first among the 24, which no level of the three discs meets, those that open on a platform, LEVEL 149 and the US and PAL discs' HIDDEN 6, holding no fire, and a level of your own can.

On each frame it moves its voice is followed from where it stands less the ball's centre, and as it arrives the voice is cut by its tag and the dwell laid again, 48 frames, so a platform hums from the frame before it leaves an end to the frame it reaches the other, at its full level on the first and at half from the first follow on ("The helpers" above).

Where it stands is its record's position before that frame's move, which the routine makes after the follow (`0x80032c70`), and the frame it arrives on is followed too, its cut coming after the move.

The level's load lays every dwell at nothing, so a platform's first leg is silent:
it moves from the routine's first run, the load's run, before the level's first frame ([motion.md](motion.md)), with no call made, the follows finding no voice under its tag, and first hums as it leaves the end it first reaches.

The load's run hands the routine a vector of nothing in the ball's centre's place, so a call it makes is heard from the platform's own place in the lattice, at least 10,617 units off its corner on every level of the three discs, HIDDEN 6's platform the nearest, where both sides come out at nothing.

The start's run hands the routine the ball's position words before the start lays them, so a follow it makes is heard from wherever the ball last stood.

The Japanese load lays every dwell at 2, where the other two discs lay it at nothing, so there the load's run takes the count to 1 and every platform hums from it, silent from the vector of nothing yet taking a voice, the start's run follows the voice from wherever the ball last stood as it moves the platform, and the first frame follows it from the ball's centre, the platform moving a frame later than on the other two ([motion.md](motion.md)).

### The captivators

The fast star, type 52, plays 22 at 2000 under 666 plus the captivators laid before it, on a frame its sway's angle, stepped by 53 modulo a turn, stands at 1024 or 3072, the two ends of its swing, and on every other frame follows its voice from where it stands less the ball's centre.

Where it stands is the position its routine has just laid from the angle before that frame's step, which comes after (`0x8003c16c`, [motion.md](motion.md)), so its call and its follow hear it a step of its sway behind the angle they test, which is the stepped one.

Its angle starts at nothing ([motion.md](motion.md)) and 53 shares no factor with a turn of 4096, so the angle stands at 1024 only on the 1024th step and at 3072 only on the 3072nd, and again 4096 steps on, 68 s, and the fast star is heard twice in that time rather than at each end of each swing.

On the PAL disc the angle steps 64, a sixty-fourth of a turn, so it stands at both ends of every swing and the fast star whirrs every 32 frames, 0.64 s.

The corkscrew, type 56, plays 24 at 7000 with no tag on each frame its bounce's angle reaches 2048, as it lands, and the wandering ball, type 53, plays 23 at 7000 with no tag on the frame its shake's count reaches 77, as it stops shaking and dashes off, each from where it stands less the ball's centre.

Where each stands is the position its entry holds as the call is made:
the corkscrew's position from the frame before, since its bounce writes the new rise into its position after the call, and the wandering ball's position its home, which the shake's end copies into its position just before the call (`0x8003cb34` to `0x8003cb50`, `0x8003cb7c`).

The slow star, type 50, and the wheel, type 51, are silent as they move.

## The clock's last seconds

As the level's clock comes within 1200 ticks of running out, the level's loop plays 112 each time the clock crosses a multiple of 60, on the pass the HUD's count drops, from 20 down to 1 ([motion.md](motion.md)), heard at the ball.

The loop calls where the clock stands under 1200 and above nothing, its remainder by 60 at 26 or more where the clock the pass before had one under 25, neither a pause nor an outcome standing, so on the first pass the clock stands under a multiple of 60, even where it has stepped past it by several ticks at once, as it does under the lethargy pill.

The loop keeps the clock each pass in a word only it writes, which the executable loads as nothing, so a level's first pass weighs its clock against the last level's last clock.

So the one level whose clock starts under 1200 ticks, `/ARCTIC/ARCTIC.PAK` at index 2, 20 seconds, sounds on its first pass, as its clock first ticks to 999, where the clock kept from whatever was played last has a remainder under 25, at a volume of 1010 and a semitone low;
on the PAL disc the call at 999 sounds the same way at a volume of 510, and on the Japanese disc, whose clock starts at 1200, the call at 1199 takes a voice silently.

Its tag is 37000, past the 32768 that lowers a voice a semitone ("The sound call" above), where the clock's remainder by 100 is 60 or more, and nothing otherwise.

Its volume is 8000 less 10 for each tick the clock stands over 300, so it grows louder as the clock runs down, to 10,410 at 59.

At 1199 and 1139 that volume is below nothing, which the call's fall-off takes as its own, both sides coming out at nothing, so those two calls are silent but each takes a voice ("The sound call" above).

The PAL disc sounds the last 1000 ticks, at every 50, which its HUD's count drops by, the calls alternating a semitone low and at the sample's own note from the first, and even the first is heard.

## The endings on the Japanese disc

On the outcome's first frame the Japanese disc's level loop sounds the ending by its outcome, where the US and PAL loops make no call, so those two discs sound an ending only where it ends the game, as every disc does later in that ending ("The game's end" below).

A way out, an outcome above nothing, plays 119 where the game's mode word is nothing and the routine that judges a run perfect answered 1 on that first frame, and 118 on any other way out, a Simon room done among them, its outcome the 1 of an exit in the Simon rooms' mode.

The end screen letters the way out Perfect! by the same answer ([motion.md](motion.md)).

The time trial, the game's mode 2, plays 119 by a time test of its own, where the time the trial keeps for the player, over 60 toward nothing, plus the difficulty's word, is nothing or less, and 118 otherwise;
the end screen tests the same time in frames ([motion.md](motion.md)).

The clock run out, the outcome −2, plays 121, and every other death nothing on that frame.

All of them play at 8000 with no tag, heard at the ball, so the cut of the tagged voices, which the loop makes just before them, leaves them ringing, as it leaves every moment heard at the ball ("The helpers" above).

A Simon room failed plays 122 at 7000 with no tag, heard at the ball, in the ball's routine on the frame its wrong move's verdict becomes the room's ending −8, the ball at rest with no turn running, and the outcome's first frame that follows, an outcome below nothing and not the clock's outcome, plays nothing more.

The Japanese table takes 120 to sample 34, which no call plays.

The Japanese disc's level routine plays 111 under 888, the world-loading loop's sound, at two places of its own after its loop has returned, as a world loads, outside a level.

## The game's end

As the end screen turns from a death's lettering to Game Over!, it plays 110 at 8000 with no tag, so no cut of the tagged voices reaches it, heard at the ball, on all three discs ("The helpers" above).

The level's loop calls the end screen on every pass of an ending ([motion.md](motion.md)), and a death on an ordinary level of the arcade ends the game where the total stands below nothing once the pass's points are settled.

Each pass the end screen counts a word up by 3 while it stands under 256, and takes its fade to be that count less half the line its lettering is drawn on, cut toward nothing.

It holds the fade at nothing and at 128, and on a death that ends the game lowers it by 3 a pass once it has stood at 128, making the call on the pass the fade falls below nothing.

The fade is the colour of the end screen's lettering (`0x800161c4` to `0x800162b8`), so the death's lettering comes up as the count climbs and goes out again from full, and Game Over! comes up in its place from the call's pass, the fade climbing back by 3 a pass (`0x80016104` to `0x80016110`).

The end screen draws a death's lettering in the arcade 3 lines down the screen, so the fade lags the count by 1.

It draws the lettering a death by acid takes, which the last final's completion takes too, 50 lines down, as far down as it draws a way out's lettering, so after a death by acid the fade lags the count by 25.

Just ahead of a level's start the game loop lays the end screen's count at nothing, so every level opens with the count at nothing, a game's first level, a level started again after a death and the next level of a world alike.

Nothing that counts the word ahead of that reaches a level, neither a world's load, which counts it up to 128 and back to nothing (`0x800402e0` to `0x80040300`, `0x8003feb4`, `0x80016350` to `0x80016364`), nor the menu that starts a game, which lays it at 256 (`0x80048cdc`, `0x80043048`), nor the ending of the level before, which counts it up on every pass.

So a game's end on a level never paused since its start sounds on the ending's 86th pass, the outcome's first pass the first, the fade full on the 43rd and below nothing 43 passes on, and on the 94th for the acid.

The pause screen lays the count at 256 on every pass the level's loop draws it over a level of a started game (`0x800411e8`, `0x80047834` to `0x80047864`, `0x80015f84` to `0x80015f88`; `SCES_010.00`, `0x800418f4`, `0x80047fa0` to `0x80047fd0`, `0x80016da0` to `0x80016da4`; `SCPS_100.64`, `0x80041004`, `0x80046c34` to `0x80046c64`, `0x8001e778` to `0x8001e77c`), and nothing lowers it before the level ends, so a game's end on a level paused since its start sounds on the ending's 44th pass, the fade full on the first.

The tally's button held, ✕ or the Japanese disc's ○, lays the count at 256 and the fade at 128 and turns a game's end straight to Game Over!, which so stands at once, and the call is never made (`0x8004abe0` to `0x8004abf8`, `0x80015f94` to `0x80015fdc`; `SCES_010.00`, `0x8004b370` to `0x8004b388`; `SCPS_100.64`, `0x80049850` to `0x8004985c`).

The PAL disc's end screen draws a death's lettering 5 lines down, lower on its screen of 256 lines, so its fade lags the count by 2 and its game's end sounds on the ending's 87th pass, and on the 94th for the acid.

## What the map plays

### The panel's buttons and a pick

A thing's panel, and a block's panel where its kind sounds, has a button for each moment the motion table ships under its type or its kind, the one the ball's meeting plays first where there is one, and none for a moment whose number takes no sample or whose level is nothing, which the game plays silent ([viewer.md](viewer.md)).

A switch's panel has its throw off and its throw on in the table's order whatever the switch stands at, and a pick of it plays the throw its next press would make, the throw off while the switch is on and the throw on while it is off, as the game plays a switch's throw by its own `f4`.

With Sound effects on in Settings, as it is by default, a pick that opens the panel on a face plays the first moment of the thing on that face, or, where no thing there sounds, the first of the block's kind, the one the ball sounds as it stands on the block or a platform's hum, and never one of the ball's or the level's own moments, and a pick plays nothing while a level is edited.

A travelling thing is picked as the cell it started from and the face it stands on, which holds its record, so a pick of it plays its own thing's first moment.

With Sound effects on, a switch's button in the panel plays the throw from the state the switch stands in before the press turns it, and the exits' button plays the last key's moment as it opens them, as taking the last key does, and nothing as it shuts them.

The sound of a pick, or of a switch's or an exit's button, that cannot start within half a second, its bank still on its way, is dropped rather than heard late, where Play sound waits for its bank.

The sound of a pick or of a button that starts where the page's audio context does not run, as a phone leaves the context through a call, gives the context what is left of that half second to run in, and past it is stopped where the context's clock stands, so that nothing more of it is heard whenever the context next runs, where the sound Play sound asks for is heard as the context runs, however late.

Where a press has asked the context to run and the context is still waking as that half second ends, the sound waits on until the context is waking no more, and is then heard where the context has come to run and stopped the same way where it has not, since a browser on a busy machine can take over a second to run a context from the press that asks.

A press or a pick plays its moment's sample centred, both sides at the moment's level, and at the pitch the disc shown plays the sample's note at.

One sound plays at a time, each cutting the one before it, and a loop plays its first pass alone, fading out as it ends, where the game would go back to its block 1.

### The moments at the ball in play

With Sound effects on, play sounds every moment heard at the ball as the game sounds it, each game frame making the game's calls from what happened in it:
a thing's take by its type, the last key's take in place of a key's take as it opens the exits, a switch's throw by the state it stood in, a teleporter's send, a boost button's launch, a crumbling block's break once, as the ball first stands on the block whole, the spikes' and a captivator's catch and never the hedgehog's catch, every landing, a block marked on a level with no key, and the level's start as the run begins, never in the Simon rooms.

Play sounds the moving spikes' and a captivator's catch only where the death takes, so two calls the game makes are silent in play, each on one frame:
the moving spikes' catch for a ball that has just landed on them deadly while another death's wait runs, the game making that call before it tests the wait (`0x8003b158`), and a captivator's catch on the frame an outcome is set, the game's catch testing the ending and never the outcome.

A landing on a block sounds only on a frame the game's ball is live on ([motion.md](motion.md)):
a run's first frame and every frame from its first read of the pad, and every frame of a Simon room, with no teleporter's mark and the start's guard down, while a landing on a platform, a hop's end and a block met in the air sound whatever those hold.

Play plays every level as one of a started game, its start's first word past nothing and short of the 4 of the game's end, so the start sounds as the gate lets it ("The ball and the level" above).

Play sounds fire's and ice's loops as the game does, each under its tag, by the word for what the ball stood on as the frame before left it, on the frames whose hazards run.

### What moves in play

Play sounds what moves as the game does, the platforms and the captivators before the hazards' calls, where the ball's routine moves them.

The captivators stand while a catch's ending stands, and no platform and no captivator sounds once the outcome stands, as the game's ball routine moves none of them then.

Play hears the moving spikes' rise and retraction from the game's eye, on the frames of their cycle the table gives their phase, after the calls of the ball's routine and ahead of the clock's last seconds, as the game's draw steps them:
their block's centre turned and moved by the game's view in play as the frame left it, which play builds from the run alone, the ball's frame with the look's pitch and depths, the fall's word and the pill's roll, whatever the page draws and however a drag has turned its view, and only on a frame they sound.

Play counts the moving spikes' cycle on the game's frames, the run's frame with the frames its opening leaves out added ([motion.md](motion.md)), so they rise and retract as the game's spikes do through the opening's hold as well, as the game's draw sounds them through its flight, heard there from the ball's view rather than the flight's eye.

While an ending's view turns play makes no call for the moving spikes, since the game hears them then through the ending's view, which is unread ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)).

A call whose sides come out at nothing takes its voice all the same, so a level of many moving spikes runs out of voices as it does in the game.

On the Japanese disc play calls a platform's first hum as its run starts, from where the platform stands less the load's vector, both sides at nothing and a voice taken, ahead of the level's start, as the game's load's run calls it, and follows it from the first frame, leaving out the start's run's follow, which is heard from wherever the ball last stood.

Where a level of your own is edited with the ball on it, the level is laid again under the run with every platform where the level's start lays it, and play cuts every hum on the first frame after the edit, so a platform is silent on the leg the edit starts it on, the Japanese load's call not made again, and hums again on the last frame of its next dwell.

Where a replay goes on from a stop ([viewer.md](viewer.md)), play makes none of the calls of the frames passed over, nor the Japanese load's call as the run starts, so a platform found under way is silent on the leg it is on, with no hum to follow, and hums again on the last frame of its next dwell, as after an edit.

While play's opening holds the platforms and the captivators' moves, no platform and no captivator sounds, the corkscrew's landings silent with the rest, its bounce standing with the moves, as the game's ball routine moves none of them through its fly-in ([motion.md](motion.md)).

### The clock in play

Play sounds the clock's last seconds as the level's loop does, after the moving spikes' calls and ahead of the cut on the outcome's first frame, the Japanese disc's endings and the game's end, by the figures of the disc shown.

The game weighs a level's first pass against the clock it kept from whatever was played before, which the map cannot know, and play's clock starts where the game's clock stands at its first read of the pad ([motion.md](motion.md)), so play weighs a run's first frame against the clock its start leaves.

Play's opening runs through the clock the last frames of the game's flight run through, so the calls the game makes on its first pass and on the flight's earlier frames come before play's first frame.

So of the one level whose clock starts under the bound ("The clock's last seconds" above), play sounds none of the ticks the game's first pass and its flight make on the US and PAL discs, whose flights cross 960 and 950 before the frames play's opening runs through, and on the Japanese disc takes the silent voice of the tick at 1139 on its 11th frame, as the game's flight takes it on its 61st.

### The outcome's cut and the endings

On the outcome's first frame play cuts the tagged voices as the game does ("The helpers" above), and on the Japanese disc it sounds the ending after that cut, as the level's loop does ("The endings on the Japanese disc" above).

Play sounds a Simon room's failure on the frame the wrong move's verdict becomes the room's ending, ahead of the frame's other calls, as the game's ball routine makes it before its platforms' and its captivators' calls.

On the US and PAL discs play makes none of those calls, and on no disc does it ask the time trial's test, since play plays no trial.

On every disc play sounds the game's end as the end screen does, where a death on an ordinary level of the arcade has put a run's total below nothing, Level progression being on.

It reads the run's total on the call's pass, long after the ending's step has settled it on the outcome's first frame, after that frame's sound, as the game's points routine settles it ahead of the end screen's first pass.

Play's ending runs one swing of the arcade's eye, longer on every disc than the passes the game's end waits for, so it sounds with Motion on unless a key cuts the ending short, and never with Motion off, whose ending stands until a key.

Play opens every level with the end screen's count at nothing, as the game's start lays it, and has no pause to raise it, so its game's end always sounds on the pass the game sounds it on a level never paused, and play, having no tally, has no held button to turn the screen to Game Over! at once.

### Forgive and a ball put on a face

Forgive is the map's own control and no part of the game, and play's sound reads the frame of an ending Forgive undoes, a fall off the level or a death whose countdown has run out, as a frame with no outcome:
it makes no cut for the ending, calls the clock's tick where one is due and keeps no outcome, so no call of the frame after is passed over for an outcome kept.

A death that comes on the frame after a death Forgive undid calls no catch, so a ball put back where it dies again on every frame, as one that jumps onto spikes with a key held and is put back on them, sounds the catch once rather than once a frame until every voice holds it, and a death that follows a frame with none, or a ball put on a face, sounds its catch again.

### Play's voices on the page

Play keeps the game's 24 voices in the game's frames whether Sound effects is on or not, and a sound lasts in the SPU's own time, so where the game's passes wait longer, under the lethargy pill's screen or a teleport's flash, a voice is freed in fewer frames.

A voice called at both sides nothing starts nothing on the page where it carries no tag, since a follow finds a voice by its tag and nothing else raises a voice's sides, so it could never be heard;
under a tag it starts at nothing for a follow to raise, which is how the hum the Japanese disc's load calls comes to be heard, and either voice keeps its entry in play's table of voices, as in the game.

A one-shot starts at its sample's beginning where the last frame of its draw comes fewer blanks after its call than the passes the reaper takes to free a voice whose sound has ended, and as far into its sample as the time since its call has taken where that frame comes later, or not at all once that time passes its sample's end.

So a one-shot starts whole on the draw that runs the frame of its call and, at a blank a frame, on one that has run a frame more, as every draw has where the page draws at half the game's rate:
a start a frame into its sample would skip the attack, which holds more than half of a landing's energy.

A draw comes at no fixed point of the game's frame, so the draw that stops a one-shot begun whole a frame late, its voice freed, can come sooner in its frame than the draw that began it did, and take up to that much off the end of the sound:
under a blank at a blank a frame, and under two blanks where the lethargy pill's screen or a teleport's flash begins a frame after its call, however the page draws.

Each draw, a voice the table has followed since it started moves its sides to the follow's sides, eased with a time constant of 10 ms.

A one-shot called while the switch is off, the bank is on its way or the page's audio context neither runs nor is waking, as a phone leaves it through a call, is never heard, where a loop standing in play's table of voices starts once the switch is on, the bank has landed and the context runs or is waking, as far into its repeat as the frames since its call take it.

The context is waking from the press that asks it to run, the first the browser counts since it was made or its state last changed, until it runs, the browser refuses or three seconds have passed, and a voice started meanwhile sounds as the context comes to run, so the level's start is heard where the press that begins play is the first press of a visit, in a browser that runs a context some tens of milliseconds after the press that makes it, as Firefox does.

The three seconds bound a browser that leaves the press unanswered: Firefox has taken over a second on a busy machine to run a context from the press that made it.

A press that asks again while the context still has not run begins no second wait, so a context a phone holds through a call is waking for three seconds after the first press at most and no longer, however many presses follow, and the sounds called through the call do not all ring out as it ends.

A voice started partway into its sample, as a loop sounding again or a one-shot whose draw came too late for its beginning, rises from nothing with a time constant of 2 ms rather than start partway through a wave at its full level.

A voice gone from the table, or silenced by the reaper after its cut, stops, ramping down over 5 ms against the click the SPU's step to nothing would make, and a cut voice that is not sounding never starts.

A voice whose context has not run since the voice started stops with no ramp, at the time the context's clock stands at, so that nothing of it sounds as the context next runs, where a ramp laid past a standing clock would let the voice's first 5 ms out then.

While play's frames stand, as with Motion off and the ball at rest or while an ending waits for a key, play's loops fade out over 30 ms and its one-shots ring on, and the loops sound again as the frames run.

### The hall in play

A voice the game's call would send to the hall plays as any other voice does and into a convolver of the hall's response as well ("The hall under the lethargy pill" above), and a preview, from a panel or a pick, never does.

`public/js/viewer/reverb.js` runs the SPU's formula in floating point, leaving out the SPU's rounding of each product and of each value it writes to a whole step, which lies under the least step of a 16-bit sample, the floor the response ends at, and the 44,100 Hz sample, half a pass of the reverb, by which the SPU works the right side after the left.

psx-spx gives the 39 taps by which the SPU brings its reverb up to 44,100 Hz and not their scale on the way up, so the map takes the scale at which the interpolation neither raises nor lowers the hall, as emulators of the SPU do:
the middle tap, 0x4000, passes every other sample whole and the taps about it, which sum to 0x3ffe, lay the sample between at the same level, where half that scale would lay the hall 6 dB lower, and no console has been heard to settle the scale, or the hall's sign ("The SPU's formula" above).

The SPU takes the reverb's input down to 22,050 Hz through the same taps, a way the map leaves out:
the response holds nothing above half the reverb's rate for an input to reach, but the taps take a share off an input under that rate too, so the map's hall stands over the SPU's hall from about 9 kHz up, by 2 dB at 10 kHz and by up to 6 dB at half the reverb's rate.

Each way through the 39 taps, worked on the samples as they come, sets what passes it 19 samples of 44,100 Hz back, so the SPU's hall sounds 38 samples, 0.86 ms, after the map's hall, whose interpolation stands centred on each sample and which takes no way down.

The hall rings on as the SPU's reverb does once the voices sent to it are cut, as a level ends or starts again or play is left, its tail running out by itself, and turning Sound effects off fades it out with them.

### A voice's interpolation and the master gain

The SPU plays no decoded sample as it stands:
each sample a voice puts out, at the SPU's own rate, is the four decoded samples its pitch counter last reached, weighed by a Gaussian table of 512 words that psx-spx gives under "4-Point Gaussian Interpolation", at every pitch, which takes 3.3 dB off a sample at a quarter of its own rate and 13.9 dB at its half, and on the sample note, where one index of the table weighs every sample, by 4807, 22963 and 4871 of 0x8000, 3.1 dB and 7.8 dB.

That interpolation dulls the top of a sample's band, and the map leaves it out ([backlog item 45](../backlog/item-045-the-spus-interpolation-of-a-voice.md)):
it lays a sample's buffer as decoded and plays it at a playback rate, so each browser's own resampler makes the pitch, and a sample on the sample note passes as decoded where the page's audio context runs at the SPU's rate.

So the map plays the top of every sample's band brighter than the game does, by an amount that turns on the browser's resampler and on its output's rate:
as decoded, a key's and a coin's takes sound up to about 3 dB louder as a whole than the SPU plays them, and fire's loop, the brightest sample off that note, up to 3.4 dB louder, where a landing differs by a tenth of a dB.

The sounds run through a master gain of a half, for headroom, into a limiter, so sounds that add up past full scale are held under it rather than clipped, as the SPU clamps its sum.

### The bank's fetch

Where the browser has no Web Audio the panel has no Play sound and no bank is fetched.

A browser that refuses the page a context does so at the press that first asks for one, by which the bank may have been fetched ahead, and from that press the map stands as it does with no Web Audio and fetches no bank.

Turning Sound effects on fetches the shown disc's bank, and with the switch on as a visit opens, by default or as an earlier visit kept it, the bank is fetched once the map has drawn the world's textures and the page is idle, at a low priority, never ahead where the browser is set to save data.

A bank that does not land, does not hold to its table or holds a sample that does not decode is said once and forgotten, and only Play sound or the switch turned on asks for it again, so neither play, a pick nor the fetch ahead asks for it meanwhile.

### The press the sound starts from

The map asks the browser for its sound within the press that first has a sound due, as a browser starts a page's sound only from a press:
Play sound, the switch turned on, and while the switch is on a pick of a thing that sounds, a switch's button, the exits' button as it opens them, and the press that asks for the ball.

A press that sounds nothing asks for none, a turn or a pan of the level among them, since the first sound a browser makes since its launch holds the press that asks for it, about a twentieth to a fifth of a second.

Once the sound is made, while the switch is on, a press anywhere on the page wakes it wherever it has stopped running, as a phone leaves it after a call.
