# The sounds

This document reads the game's sound bank, `/HIRO/HIRO.SFX`, as the game loads it and the SPU plays it: the file's header, the blocks of each sample and how the SPU decodes them, and the two shapes a sample takes, a one-shot and a loop; and then the executable's side of it: the voices the loader lays the samples out as, the pitch the library gives a note, the sound call that plays a sound's number on one of the voices, the helpers that follow, lower, cut and free them, the hall the lethargy pill's sounds ring in, the moments of a level heard at the ball, by what plays each, the loops fire and ice play under it, what moves, heard from where it stands, the clock's last seconds, the endings the Japanese disc alone sounds and the game's end, which every disc sounds as its end screen turns to it; and last what the map plays of them.

Every figure of the bank is measured on the discs with `tools/kula_sfx.py`, which reads the US disc's bank unless `--release` names another, and its `--check` holds that disc's bank to the readings below.

The figures of the executable that the motion table ships as its `sound` are read by `tools/kula_motion_sound.py` or by `tools/kula_motion_moments.py`, and `python3 tools/kula_motion.py` prints each with the address it is read at, the US disc's address unless `--release` names another, and composes them into that table, which the build ships for each disc ([tools.md](tools.md)).

The rest is read with `python3 tools/mips.py --at` at the addresses given beside it, the US disc's addresses unless a line names another disc's executable, and no tool holds it but where a line says a reader does: the sound of the contact walk's case for type 27, what writes and what clears the word a level's start reads, the time trial's prompt, what the cheats' call waits for, what the world-loading loop's sound plays, and what the load's blanks, the menu and the tally do to the end screen's count among it.

`tools/kula_motion_calls.py` counts the calls of the sound routine, a count the same run holds each disc to and prints and no table ships ("The silences" below).

```bash
python3 tools/kula_sfx.py                        # each sample: its offset, blocks, note word, shape and seconds
python3 tools/kula_sfx.py --release jp --check   # the Japanese disc's bank held to the readings, the summary alone
python3 tools/kula_sfx.py --wav out/sfx          # each sample as a WAV, into a directory that stands
python3 tools/kula_sfx.py --vectors tests/fixtures/adpcm-vectors.json   # the decoder's vectors, from no disc
python3 tools/kula_motion.py --release eu        # the PAL executable's readings, those of the sound call among them
```

## The bank

`/HIRO/HIRO.SFX` is the one file of its kind on the disc, 437,916 bytes.

The game's main routine at `0x80040004`, which the start-up code calls once (`0x80069a24`), names it through the namer at `0x8004ccf8` with extension 1, `.SFX` in the table of five at `0x80073504`, into `0x80106000` (`0x8004011c`), and hands it to the loader at `0x8004da5c` (`0x80040130`), that routine's one call, before the same buffer takes the `.GGI` ([ggi.md](ggi.md)), so the bank is loaded once and not per world.

It opens with a little-endian `u32` count, 33, then a pair of `u32` for each sample, the offset of its first byte in the file and its note word, and the samples follow end to end: the first opens where the pairs end, at 268, and each runs to the next one's offset, the last to the end of the file.

A sample is SPU ADPCM, a run of 16-byte blocks: a header byte whose low nibble is the range, 0 to 12, and whose high nibble is the filter, 0 to 4, a flag byte, and fourteen bytes of 28 four-bit samples, the low nibble first.

A block's flags are the SPU's flags, bit 0 an end, bit 1 repeat and bit 2 a loop's start: after a block with bit 0 set the voice goes back to its loop's start, playing on where bit 1 is set too and with its envelope dropped to nothing where it is not, and no block sets a bit above the three.

The SPU decodes a block's nibbles in order: a nibble `t`, sign-extended, gives `(t << 12) >> range`, to which `(old * f0) >> 6` and `(older * f1) >> 6` are added, two arithmetic shifts with nothing added to round them, and the sum clamped to −32768 to 32767 is the sample, `older` taking `old` and `old` the sample; `(f0, f1)` is (0, 0), (60, 0), (115, −52), (98, −55) or (122, −60) by the filter, and the history runs on from one block into the next.

That form is read off no disc: the decoders of the SPU written against tests on the hardware shift each product down on its own, while nocash's psx-spx gives the SPU no formula of its own and defers to its line for the CD's XA audio, which rounds the two products as one sum, `(old * f0 + older * f1 + 32) / 64`; with its division floored, that line differs from the two shifts on about three in four of the 16-bit samples the banks decode to, by 89 steps at most, some 45 dB under the signal.

Every sample opens on a block of sixteen bytes of nothing, which decodes to 28 samples of nothing and leaves the history at nothing, so the blocks after it decode the same whatever the voice held before.

27 of the 33 samples are one-shots, which end on two blocks: one flagged 1, an end without repeat, which the SPU plays and then drops the voice's envelope to nothing, so it is the last block heard, and a last one flagged 7, end, repeat and start, which the voice never reaches; every block before them is flagged 0.

The other six, 11, 12, 22, 23, 27 and 28, loop: block 1 is flagged 6, a loop's start with repeat, the last block 3, end and repeat, and every block between 2, repeat alone, so after the last block the voice goes back to block 1 and plays on, its envelope kept and the decoder's history carried.

A repeat so decodes block 1 from the history the last block leaves rather than from the zero block's nothing, and where block 1's filter is not 0, in five of the six, all but 23, the repeat's first samples come out otherwise than the first pass's samples.

Every loop's repeat leaves its last block on the history its first pass leaves, so each repeat after the first decodes as the first, and a loop is heard as its first pass and then its repeat over and over.

The note word is the note a sample plays at, its high byte a semitone, and is under 0x8000 on every sample: the loader plays a word with bit 15 clear against a sample note of 0x2400, and the library's routine turns the two into the pitch the voice plays the sample at ("The voices" and "The pitch" below).

The US bank's words are 0x0d00, 0x1900, 0x1f00, 0x2200 and 0x2400, whole semitones, at pitches of 1085, 2170, 3069, 3649 and 4096, 11,681.8, 23,363.5, 33,042.7, 39,287.3 and 44,100 Hz; the PAL disc plays the same words at 1083, 2167, 3049, 3616 and 4096, 11,660.2, 23,331.2, 32,827.4, 38,932 and 44,100 Hz.

`--check` holds a bank to all of it: the pairs end where the first sample opens, each sample opens after the one before it and inside the file and is a whole number of blocks with a note word under 0x8000, its first block is nothing, every filter is 4 at most, every range 12 at most and no flag sets a bit past the three, the end flag stands where its shape puts it and nowhere else, a loop's start at block 1 alone, and a loop's repeat leaves its last block on its first pass's history.

It stops at the first sample that does not hold, naming it and, where a block is at fault, the first such block, and otherwise prints one line saying the bank holds, with its count and its loops.

`--wav` writes each sample as a 16-bit mono WAV, a loop as its first pass followed by one repeat, to listen to while naming them, at its note's rate by equal temperament, 44,100 × 2^((n − 0x2400) / 3072) Hz to the hertz for a word `n`, which lies within a few hertz of the rate the voice plays it at on the US and the Japanese discs, and the printout gives each sample's seconds at the same rate.

On the PAL disc the voice plays every word of the bank but 0x2400 slower than that, by up to 357 Hz, 0.9%, at 0x2200 ("The pitch" below), so the WAVs `--release eu` writes are that much sharp and the seconds it prints that much short.

`--vectors` writes the decoder's vectors to the path it is given and reads no disc: runs of synthetic blocks through every range and every filter, the floors of the two products, both ends of the clamp and the history from block to block, each with the history it is decoded from, its samples and the history it leaves, a bank of two samples with its header read, and a one-shot and a loop whose block 1 has a filter as a voice plays them, every byte and every sample an integer, for the viewer's decoder to be held to ("What the map plays" below).

The PAL disc's bank is the US one byte for byte.

The Japanese disc's bank is 472,172 bytes and holds 37 samples, the first opening at 300: 0 to 27 and 29 to 32 are the US ones byte for byte and at the same note words, 28 is another sample, a one-shot of 821 blocks at 0x1600, a pitch of 1825, 19,649 Hz, where the US disc's sample 28 is a loop of 190 blocks at 0x1900, and 33 to 36 are new, one-shots at 0x0700, a pitch of 767, 8,258 Hz.

Samples 33 to 36 set flag 4, a loop's start alone, on block 1, which changes nothing they play, since they end on the 1 and the 7 of a one-shot.

## The voices

The loader at `0x8004da5c` lays every sample of the bank out as a record of libspu's voice attributes, from `0x800e3588`, which the sound call fills in and hands to the library each time it plays the sample ("The sound call" below).

A record's note and its sample note come from the sample's note word: a word with bit 15 clear is the note, played against a sample note of 0x2400, and one with bit 15 set gives the sample note, its other bits, played against a note of 0x2400 (`0x8004db78`, `0x8004dbc4` to `0x8004dc04`); no word of the three banks sets the bit.

The loader starts both sides of every record at 0x3fff, the SPU's full, which the call writes over before every key-on (`0x8004db80`, `0x8004dc44`, `0x8004dc48`).

It starts the options' level, the word the call reads at `0x8004dea0`, at 12 (`0x8004da7c`, `0x8004da80`); other code sets that word otherwise, which the map leaves at 12.

Every record asks an attack in mode 1, linear and rising, at a rate of nothing, a decay and a sustain at rate 127, a sustain level of 15, a sustain and a release in mode 3, linear and falling, and a release at rate 31, with both of its envelope words nothing (`0x8004db7c` to `0x8004dcfc`).

libspu's SpuSetVoiceAttr at `0x8006c1d0` writes a record's two envelope words into the voice and then each rate and the level over its own bits, a decay's rate past 15 taken as 15, a sustain in a mode it does not test falling linearly and a release in mode 3 linear (`0x8006c4cc` to `0x8006c740`), so every voice's ADSR1 is 0x00FF and its ADSR2 0x5FDF.

So a voice is at full the moment it is keyed on and stays there: its decay ends at once, the sustain level of 15 being full, its sustain at rate 127 never moves, and its release at rate 31 is the slowest the SPU has, so a voice keyed off sounds on as it was and a one-shot falls silent at its block flagged 1 alone ("The bank" above).

SpuSetVoiceAttr sets every attribute of a record whose mask is nothing, writing the record's pitch word into the voice and then, over it, the pitch its note-to-pitch routine gives the note against the sample note (`0x8006c204`, `0x8006c248` to `0x8006c2a4`), so the note decides the pitch and the record's own pitch word is never heard.

Every record's loop address is 0x10000 (`0x8004dc64`, `0x8004dc70`), which SpuSetVoiceAttr, the call's mask being nothing, writes to the voice's repeat address ahead of every key-on (`0x8004e064`, `0x8004e0b8`, `0x8006c498` to `0x8006c4a0`, `0x8004e0fc`), and no loop goes back to it: a written repeat address holds against the blocks' start flags only until the voice is keyed on, as the decoders of the SPU written against tests on the hardware have it, so a loop's block 1 sets the repeat address to itself as the voice plays it, and a one-shot's end sends the voice to 0x10000, inside sample 3, or to its own block 1 where that sets the flag, with its envelope at nothing.

The PAL and the Japanese discs' loaders set the same figures, the Japanese one through a pointer to the record (`SCPS_100.64`, `0x80050ad4`), and their SpuSetVoiceAttr is the US one at addresses of its own.

## The pitch

The note-to-pitch routine belongs to libspu, in one of two versions by the disc: the tabled version on the US and the Japanese discs, at `0x8006c7d0` and `0x8006f9b8`, and the stepped version on the PAL disc, at `0x8006ce34`; the reader follows SpuSetVoiceAttr's call to it (`0x8006c28c`) on each disc and reads it at its own address, telling the version by its first instruction.

The tabled version adds the two notes' low bytes, carries a semitone at 128 of them and takes the note's high byte with the carry less the sample note's high byte as the semitones, split into octaves of 12 toward minus infinity (`0x8006c7d0` to `0x8006c89c`).

It multiplies the semitone's entry of a table of twelve halfwords by the entry, in a table of 128, for the sum's seven bits under the carry, and shifts the product down by 16.

The pitch is that product shifted down again by 2 less the octaves and rounded to the nearest, a half going up, or 16383 where that shift is nothing or less.

The two tables lie at `0x800a2998` and `0x800a29b0` on the US disc and at `0x8009e034` and `0x8009e04c` on the Japanese, the same halfwords.

The stepped version counts each note in 128ths of a semitone, its high byte shifted up 7 bits with its low byte added, and takes the note's count less the sample note's count: octaves of 1536 of them make the base, 4096 shifted up by those of a note above, or down by those of a note under and one more where it does not end on an octave, the rest then taken from 1536, the base kept to a halfword (`0x8006ce34` to `0x8006cec0`).

It then climbs the rest a quarter of a semitone, 32 of the 128ths, at a time: a multiplier that starts at 4155 is taken times 4155 and shifted down by 12 at each quarter, and the base times the multiplier at the quarter the rest reaches, with a 32nd of the way to the next quarter's multiplier for each 128th past it, shifted down by 12, is the pitch, at most 16383 (`0x8006cec4` to `0x8006cf5c`).

4155 over 4096 falls short of a quarter of a semitone and each step is cut, so the PAL disc plays every note off the sample note's octaves flat of the other two discs, the flattest a semitone under an octave, about 1% low, and the flattest word of its bank 0x2200, at 3616 against 3649.

Both versions give 16383 from two octaves over the sample note, and four octaves over it the stepped version's base, kept to a halfword, falls to nothing and gives a pitch of nothing; no note of the banks lies so high.

A sample plays at 44,100 Hz times its pitch over 4096, the pitch both versions give a note on the sample note itself.

The motion table ships the pitch of every whole note word under 0x8000 against the sample note, by its high byte, from the routine the disc links, as `sound.pitch.notes`, beside the sample note and the switch's bit; the banks' words are whole semitones and the tag's step is one ("The sound call" below), so a voice's pitch is always among them.

## The sound call

`0x8004ddbc` is the sound call, which every sound effect of the game goes through, handed a sound's number, a tag, a position and a volume (`0x8004ddd8`).

A number under 120 is taken through a table of 120 halfwords at `0x80073598` to a sample, −1 for none, and one at 120 or past it as a sample itself, which no caller passes; a sample under nothing plays nothing (`0x8004dddc` to `0x8004de08`).

The call takes the first of 24 voices whose entry's sample word is −1, free, its search testing the voices under 23 in its loop and the 24th after it, and plays nothing where none is free; it takes a voice for a sound it plays silent too (`0x8004de0c` to `0x8004de68`).

A voice's entry, from `0x800cbc80`, keeps the tag, the level and the sample the call played on it (`0x8004e150` to `0x8004e168`).

The level is the call's volume times the options' level over 12, toward nothing, so the options' level of 12 leaves the volume as it is (`0x8004dea0` to `0x8004dee4`).

The distance is the root of the position's three squares' sum, each square the GTE's (`0x80060890`) and the root libgte's SquareRoot0, which the call reaches at `0x800600b8` and the reader reads at its own address on each disc (`0x8004dee0`).

SquareRoot0 lays the sum by its leading zeros, taken down to even, so that its top 8 bits less 64 index a table of 192 halfwords, 4096 to 8175, and that entry shifted up by half of 31 less the zeros and down by 12 is the root, a sum of nothing a root of nothing (`0x800600b8` to `0x80060138`).

The root it gives is never past the true root and is short of it more often than not, so the motion table ships the routine's figures and its table as `sound.root` rather than leave a reader to take the true root.

The fall-off is three times the distance, or the level where that is less (`0x8004dee8` to `0x8004df00`): at a fall-off of nothing both sides are the level, and otherwise each is the level less the fall-off, plus the position's x times that over the fall-off for the right side and less it for the left, each a divide toward nothing (`0x8004df0c` to `0x8004e044`).

So the level falls off linearly with the distance, silent from three times the distance at the level on, and the sides lean toward the way the position's x lies by a third of x over the distance at most, a ratio of 2 to 1 for a position along x.

A swap word at `0x800a5f00`, which nothing in the executable writes, would put the sum on the left and the difference on the right, so the right side takes the position's +x (`0x8004df40` to `0x8004dfc4`).

The call takes the position as its caller hands it: the position's origin is where the sound is heard from and its x the way the right side lies, so each caller chooses its listener.

It sets every attribute of the sample's record on the voice it found, its mask nothing, through SpuSetVoiceAttr, and keys the voice on (`0x8004e064`, `0x8004e074`, `0x8004e0b8`, `0x8004e0fc`).

A tag over 32768 lowers the record's note by 256, a semitone, for the key-on and puts it back after, so its voice plays a semitone low (`0x8004e078` to `0x8004e0f0`).

Once the voice is keyed on, the call turns its reverb on where the lethargy pill's mode word at `0x800a572c` stands and off where it does not, through SpuSetReverbVoice at `0x8006b510` (`0x8004e104` to `0x8004e12c`), so a voice keyed on while the pill lasts is sent to the reverb for as long as it sounds ("The hall under the lethargy pill" below).

The PAL disc's call and table are the US ones at addresses of their own (`SCES_010.00`, `0x8004eb6c`).

The Japanese call takes numbers under 130 through a table at `0x80075f48`, its routine laid out otherwise with the same arithmetic (`SCPS_100.64`, `0x80050d30`): the table names no sample at 115, where the US table names 28, and names 28 at 118 and 33 to 36 at 119 to 122, where the US table names none or has ended.

## The helpers

`0x8004e2b8` follows a tagged voice: it finds the voice whose tag it is handed and sets its two sides again from the level the call kept and the position it is handed, by the call's fall-off, both shifted down by 1, never reading the swap word, so a followed sound plays at its full level until the first follow and at half after it (`0x8004e2f4` to `0x8004e474`).

`0x8004e560` lowers a tagged voice's two sides by 200 a call, no lower than nothing, writing the left into the right side and the right into the left; its one caller is the world-loading loop's fade (`0x8003fed8`), outside a level (`0x8004e584` to `0x8004e664`).

The voice that fade lowers is one the game loop calls: as a world's load begins the loop plays 111 at 8000 under tag 888, a number the table takes to sample 22, a loop, outside a level, so the map plays none of it (`0x80040314`, `0x8004032c` to `0x8004033c`).

The loop makes that call only where the word at `0x800a341c` is not nothing, and where it is nothing calls the routine at `0x8004675c` in the call's place and sets the word, which the executable loads as nothing and nothing else reads or writes, so the first load after the executable starts makes no call (`0x80040308` to `0x80040320`).

`0x8004e690` cuts a tagged voice, freeing its entry and keying it off, `0x8004e730` does so to every voice that sounds and whose tag is not 0, and `0x8004e7e8` to every voice that sounds (`0x8004e6b0` to `0x8004e718`, `0x8004e74c` to `0x8004e7a8`, `0x8004e804` to `0x8004e848`).

A press of Start, which asks the pause, and the outcome's first frame cut the tagged voices (`0x800371dc`, `0x80041ba0`), so every tagged voice stops as a level pauses or ends while an untagged one rings on, and every voice is cut once the level's loop returns (`0x8004069c`).

The level's loop pauses and cuts the tagged voices itself in two more places, writing the pause's word at `0x800a38a4` just ahead of the cut: where either pad's answer differs from the one the loop keeps for it, a pad plugged or pulled (`0x80040d4c` to `0x80040dc8`), and where neither pad answers (`0x80040df8` to `0x80040e64`), a pad answering where its status byte is clear and its type is 4, 5 or 7 (`0x8004efe8`), and each only while no outcome stands, the pause's word is clear and the words at `0x800a342c` and `0x800a57f8` are nothing, so the cut has four callers, each a pause or the outcome's first frame.

The outcome's first frame is the ending's first pass, which the loop takes where the pass before kept no outcome ([motion.md](motion.md), `0x80041b08` to `0x80041b10`, `0x80041c30`).

A voice is untagged whose tag is nothing, the tag every moment heard at the ball is called with, which the motion table ships as `sound.tag.none` (`0x8004e788`).

The reaper at `0x8004e18c`, which the level's loop runs once a pass (`0x80040ca4`), reads every voice's key status: it frees a voice that is off, keys off one keyed on whose envelope has ended, status 3, and silences and frees one keyed off whose envelope is on, status 2, writing nothing into both its sides (`0x8004e1b4` to `0x8004e26c`).

It reads that voice's sample word back after freeing it, so it writes the sides through the record before the first, its mask of the two sides keeping the write to the voice's volume and the right voice silenced all the same (`0x8004e228`, `0x8004e230`, `0x8004e268`).

So a one-shot's voice is free two passes after its sound ends, keyed off on the first and freed on the second, and a voice cut falls silent on the reaper's next pass, the envelope's release never moving it, and is free at once, the cut having freed its entry; the motion table ships the three as `sound.passes`.

On the Japanese disc the cuts key a voice off and free nothing, leaving its entry to the reaper, which reads the sample word before it frees it, silences the voice through its own record and passes over one whose entry names no sample, so a voice cut is free with its silence (`SCPS_100.64`, `0x80051a34`, `0x80051aac`, `0x80051b30`, `0x800510cc`, `0x80051170`).

## The hall under the lethargy pill

The loader lays the SPU's reverb out as libspu's hall, and the sound call sends a voice to it where the lethargy pill's mode word stands as it keys the voice on, so what sounds while the pill lasts rings in the hall.

### What the loader lays

The loader lays the reverb's attributes at `0x800a5b5c`: their mask at nothing, which sets every one, the mode at 5 and the depth at 0x7fff on both sides (`0x8004dab0` to `0x8004dacc`, `0x8004db0c`).

It clears the mode's work area through SpuClearReverbWorkArea at `0x8006b800`, hands the attributes to SpuSetReverbModeParam at `0x8006aae0` and then to SpuSetReverbDepth at `0x8006b490`, and turns the reverb on through SpuSetReverb at `0x8006a900` with 1 (`0x8004db50`, `0x8004db58`, `0x8004dd5c` to `0x8004dd88`).

It lays the common attributes' CD reverb word at nothing, the only store to it, which SpuSetCommonAttr at `0x8006bcf0` makes bit 2 of the control word, so the CD's sound, which the map does not play, rings in no hall (`0x8004db08`, `0x8004dd54`, `0x8006bf24` to `0x8006bf60`).

### What the library writes

SpuSetReverbModeParam takes a mode under 10, 4 bytes into the attributes, copies its preset onto its stack, 68 bytes of a table at `0x800a2ae8`, a mask word and 32 halfwords, and writes the 32 in order through `0x8006afc0` into the SPU's reverb registers, dAPF1 at `0x1f801dc0` to vRIN at `0x1f801dfe`, and the mode's start, a word of a table at `0x800a2ab8`, into mBASE at `0x1f801da2` (`0x8006ab40` to `0x8006af58`).

As it sets a mode it lays the reverb's output volumes, vLOUT and vROUT at `0x1f801d84` and `0x1f801d86`, at nothing (`0x8006aeec`, `0x8006aef0`), and SpuSetReverbDepth writes the attributes' two depths into them (`0x8006b4b4` to `0x8006b4f0`), so the hall's depth is the loader's depth.

Mode 5's preset, its mask nothing, holds dAPF1 0x01A5, dAPF2 0x0139, vIIR 0x6000, vCOMB1 0x5000, vCOMB2 0x4C00, vCOMB3 0xB800, vCOMB4 0xBC00, vWALL 0xC000, vAPF1 0x6000, vAPF2 0x5C00, mLSAME 0x15BA, mRSAME 0x11BB, mLCOMB1 0x14C2, mRCOMB1 0x10BD, mLCOMB2 0x11BC, mRCOMB2 0x0DC1, dLSAME 0x11C0, dRSAME 0x0DC3, mLDIFF 0x0DC0, mRDIFF 0x09C1, mLCOMB3 0x0BC4, mRCOMB3 0x07C1, mLCOMB4 0x0A00, mRCOMB4 0x06CD, dLDIFF 0x09C2, dRDIFF 0x05C1, mLAPF1 0x05C0, mRAPF1 0x041A, mLAPF2 0x0274, mRAPF2 0x013A, vLIN 0x8000 and vRIN 0x8000, psx-spx's Hall, and its start is 0xEA44 (`0x800a2c40`, `0x800a2acc`).

Its work area runs from that start, in the SPU's units of 8 bytes, to the end of the SPU's memory, 44,512 bytes, as SpuClearReverbWorkArea sizes it, 0x10000 units less the start shifted up by the library's 3 (`0x8006b864` to `0x8006b894`, `0x80069e80`).

SpuSetReverb turns the reverb on by bit 7 of the control word at `0x1f801daa` where its area check at `0x8006aa50` finds the work area free (`0x8006a914` to `0x8006a9b0`), which the check always does, the table of allocated blocks it walks being laid at nothing by the library's start and written by nothing else (`0x8006aa64` to `0x8006aa70`, `0x80069cb4`), and SpuSetReverbModeParam asks the same check of a mode before it sets it (`0x8006ab7c`).

Every call of SpuSetReverb on the US and PAL discs passes 1, five of them, the loader's call among them.

The Japanese disc calls it a sixth time, with nothing, in a routine of its own at `0x80051b9c` that turns the reverb off and lays the hall's attributes again, and its main routine calls that routine just ahead of the bank's load and the loader, nothing but calls between them, so the loader turns the reverb on after it (`SCPS_100.64`, `0x8003fc70`, `0x8003fc98`, `0x80051bb0`).

The PAL and Japanese discs lay the same hall, its mode, depth, preset and start, from the same library's tables at addresses of their own (`SCES_010.00`, `0x800a25b4`, `0x800a2584`; `SCPS_100.64`, `0x8009e184`, `0x8009e154`).

### The send

The call's send is SpuSetReverbVoice at `0x8006b510`, which hands the voice's bit to the library's writer of voices' bits at `0x8006b540` for the SPU's reverb-on registers at `0x1f801d98` and `0x1f801d9a`, the writer setting the bit at 1 and clearing it at nothing (`0x8006b518` to `0x8006b520`, `0x8006b58c` to `0x8006b5a4`).

The call hands it 1 where the pill's mode word stands and nothing where it does not, with the voice's bit (`0x8004e110` to `0x8004e12c`), so a voice keyed on while the word stands is sent to the hall for as long as it sounds and one keyed on after it clears is not, however the hall still rings.

The pill's own take rings in the hall, its case writing the mode word before its call ("The takes" below), and the word stands from that pass until the screen's fade clears it or the level ends ([motion.md](motion.md)).

The outcome's first frame clears the word just after its cut of the tagged voices (`0x80041ba0`, `0x80041ba8`, `0x80020248`, [camera.md](camera.md)), ahead of the Japanese disc's endings' calls on that frame, so no ending's call, no game's end and nothing else called from there on is sent to the hall ("The endings on the Japanese disc" and "The game's end" below).

### The SPU's formula

The SPU runs its reverb as nocash's psx-spx gives it under "SPU Reverb Formula", at 22,050 Hz, half the voices' rate, over the work area as a ring whose address steps a sample of 2 bytes each pass, wrapping from the end of the SPU's memory back to mBASE.

A register named for a place is an offset from the ring's address in units of 8 bytes and one named for a volume a fraction of 0x8000, every product is divided by 0x8000 and every value written to the ring is held to 16 bits, so what is written at one offset is read at an offset under it 4 passes later for each unit between them.

Each pass the input on each side is the voices sent to the reverb, at their sides, times vLIN or vRIN; the side's same-side reflection, written at mLSAME or mRSAME, is the input and the echo read at dLSAME or dRSAME times vWALL, taken vIIR of the way from the reflection the pass before; and its different-side reflection, written at mLDIFF or mRDIFF, the same with the other side's echo, read at dRDIFF or dLDIFF.

Each side's output is its four comb taps, read at mLCOMB1 to mLCOMB4 or mRCOMB1 to mRCOMB4, times vCOMB1 to vCOMB4, through two all-pass filters, of vAPF1 written at mLAPF1 or mRAPF1 and read back dAPF1 units under it, then of vAPF2 at mLAPF2 or mRAPF2 and dAPF2, times vLOUT or vROUT.

The formula's notes find that a vIIR of −0x8000 negates what it writes and leave open whether other volumes of −0x8000 do too, as vLIN and vRIN are, which would turn the whole hall's sign over and change nothing of its delays or its decay.

The motion table ships the hall as `sound.reverb`: the mode, the depth the loader lays on both sides, the work area's bytes, a unit's bytes and the preset's registers by psx-spx's names, each volume signed and each offset in units.

Play rings in the hall what the game's call sends to it, and a thing's panel and a pick never do ("What the map plays" below).

## The moments heard at the ball

Every moment below is a call of the sound routine handed nothing for its tag and a vector of nothing for its position, so its distance is nothing, both its sides take its level, the volume times the options' setting of 12 over 12, and neither a pause nor the outcome's first frame cuts its voice ("The sound call" and "The helpers" above); each is read where its call is made, as a number and a volume, and every number is one the table takes to a sample.

Every one of them plays at a volume of 7000 but a block marked, which plays at 5000 (below).

The vectors are three halfwords of nothing in the executable's data, the call reading all three (`0x8004de70`, `0x8004de80`, `0x8004de8c`): `0x800a335c` for the takes, the devices, the crumbling block, the spikes and the catch, `0x800a3340` for the landings, `0x800a334c` for the landings on a platform and `0x800a3460` for the level's start, each built by a lui and an addiu into `$a2` beside its call, and `0x800a3338`, which the marking copies onto its stack as it opens and hands the call the copy of (`0x8002dc5c` to `0x8002dc80`, `0x8002dcc4`).

No store through gp or `$at` reaches a byte of them, and every address built into one is a call's position or the start of a copy's loads, the marking's copy and three the level's load makes into the ball's record (`0x80035ecc`, `0x80035efc`, `0x80035f30`), on all three discs.

The PAL disc makes the same calls with the same numbers and volumes at addresses of its own (`SCES_010.00`), its vectors at `0x800a2df4`, `0x800a2dd8`, `0x800a2de4`, `0x800a2f04` and `0x800a2dd0`.

The Japanese disc makes them too, its vectors at `0x8009f468`, `0x8009f450`, `0x8009f458` and `0x8009f568`, and its marking clears the vector on its stack through the library's memset rather than copying one (`SCPS_100.64`, `0x8002dde8` to `0x8002ddf8`, `0x8002dec8`).

The motion table ships each moment as its number and its volume under `sound`: a type's moments under `sound.types` and a kind's moments under `sound.kinds`, keyed by the game's number as the table's own types and kinds are, the one the ball's meeting plays first, a key's take before its last and a switch's throw off before its throw on, and the ball's and the level's own moments under `sound.moments`, every landing as the one `land`.

A call two types share is read once and shipped under each, the catch's call under all five captivators and the key's call under the lethargy pill as its take.

### The takes

A pickup's take plays its own type as its number: a key 31 while keys are left (`0x80038a40`, its call at `0x80038a9c`), the hourglass 35 (`0x80039048`, `0x80039058`), a gem 36 (`0x80038ae4`, `0x80038b0c`), a coin 37 (`0x80038b54`, `0x80038b64`), the sunglasses 38 (`0x800388cc`, `0x800388dc`) and each fruit, types 43 to 47, its own (`0x80038c64`, `0x80038d0c`, `0x80038db4`, `0x80038e5c`, `0x80038f04`), five numbers the table takes to one sample.

The last key plays 114 as it opens the exits, set over the 31 of the branch's delay slot on the path where no key is left (`0x80038a3c` to `0x80038a44`, its call at `0x80038a80`).

The pills' numbers do not follow their types: the lethargy pill, type 32, plays 32, its case going on to the key's call with the number in its jump's delay slot (`0x800387fc`, `0x80038800`), the invincibility pill, type 34, plays 32 as well (`0x8003883c`, `0x80038858`), and the bouncy pill, type 33, plays 34 (`0x800388a0`, `0x800388bc`), so the lethargy and the invincibility pills sound alike and no call plays 33, which the table takes to their sample.

The lethargy pill's case starts the screen's effect, which writes the pill's mode word in a game of one player, before it goes on to the call, so the reverb takes the pill's own sound (`0x800387d8`, `0x80020210`, "The hall under the lethargy pill" above).

The contact walk's case for type 27, which nothing reaches, plays 47 for its five fruit at once (`0x80039000`, `0x80039010`), and the table ships nothing of it.

### The devices and the hazards

A switch thrown plays by its own `f4` before the throw turns its colour over: 9 where it is 1, on, so that the throw turns it off, and 100 where it is off, the 100 set in the delay slot of the branch on the `f4` and the 9 after it on the path where it is 1 (`0x8003a418` to `0x8003a428`, its call at `0x8003a438`).

A teleporter plays 5 as it sends the ball, its count run out (`0x8003a698`, `0x8003a6b0`).

A boost button plays 10 as it launches the ball (`0x8003b280`, `0x8003b290`).

A crumbling block plays 101 as the ball first stands on it whole, as it scores and breaks it (`0x8003afe0`, `0x8003aff0`).

Spikes, type 12, play 11 as they kill an unharmed ball with no wait running (`0x8003b05c`, `0x8003b06c`), and the moving spikes, type 11, play 11 as well while they are deadly and the ball unharmed, from one call for a ball that has just landed on them and one for a ball that stands there with no wait running (`0x8003b134`, `0x8003b144`, `0x8003b1a8`, `0x8003b1b8`).

A captivator's catch plays 113, one call for all five types, 50 to 53 and 56 (`0x800367c0`, `0x800367cc`), and passes over a ball whose ending is the catch's −5 already, so a captivator touching a ball already caught plays nothing more (`0x800367b8`).

The hedgehog, type 42, is silent in both forms: its brown form's touch writes the −5 ending itself in the contact walk's case, which makes no call, and its green form's take makes none either (`0x800386f8` to `0x80038700`, `0x8003873c` to `0x8003878c`).

### The ball and the level

The ball's landings all play 102: a landing, while the ball is live at 460, with no teleporter's mark at 492 and the start's guard down (`0x80030c44` to `0x80030c7c`), a hop's end on a block (`0x800301c8`, `0x800301f4`, `0x80030204`), a block met in the air, from every path of the wall test, the arrow's path among them (`0x80030840`, `0x8003085c`, `0x800308d0`, `0x80030904`, `0x80030914`), a block above dropping it, from both its paths (`0x80030a28`, `0x80030a74`, `0x80030a84`), and a landing on a platform or against its end (`0x800330c0`, `0x800330d0`, `0x80033240`, `0x80033250`).

The live word is the one the contact walk asks, which the start leaves set and every frame of the fly-in takes from the ball ([motion.md](motion.md)).

The landing reads the live word (`0x80030c4c`, `0x80030c54`) before the frame's view step writes it, the ball's routine calling the two routines that call the landing ahead of that step (`0x80036838`, `0x80036898`, `0x800368dc`), so outside a Simon room a landing on a block finds the ball live on a level's first frame and from its first read of the pad, and on no frame between.

The PAL and Japanese discs' landings read the word the same way, each ahead of its disc's view step (`SCES_010.00`, `0x800314ec`, `0x80037134`; `SCPS_100.64`, `0x80030d78`, `0x80036ba4`).

A block marked on a level with no key plays 116 at 5000, where the marking sets a mark rather than clearing one (`0x8002dd2c` to `0x8002dd58`).

A level's start plays 30 just before the level's loop is entered, where the game's mode word is nothing, as in the arcade, or 2, as in the time trial, with the word at `0x800a5928` at 1, so never in the Simon rooms (`0x80040634` to `0x8004066c`).

Ahead of the mode word the start reads the word at `0x800a3438` and makes no call where it is nothing or 4 (`0x80040618` to `0x80040628`).

Four things write that 4 to tell the game's loop the game is over: the game's end in the arcade, a Simon match's end, the time trial's end with the word at `0x800a5928` at 2, and a press in the demo (`0x80041ec0`, `0x80041ec4`, `0x8004ada4`, `0x8004b5bc`, `0x800482c4`).

The game loop puts the word back to nothing (`0x800406bc` to `0x800406cc`).

The menus raise the word by one from that nothing as they start a game (`0x80048c44`, `0x80048c80` to `0x80048c90`), so every level of a started game, its first among them, passes the gate.

### The silences

The sound call is reached by `jal` alone on all three discs, no data word holding its address and no code building it, so its calls are every sound the game makes.

Of a level's other calls on the US disc, two are the fire's and the ice's loops (`0x8003aba4`, `0x8003ad20`, "Fire and ice under the ball" below), five are moving things heard from where they stand, the moving spikes as they rise and retract, a platform as it sets off and the fast star, the corkscrew and the wandering ball (`0x8002be1c`, `0x80032bc4`, `0x8003c218`, `0x8003c2f0`, `0x8003cbc8`, "What moves, heard from where it stands" below), one is the clock's last seconds (`0x80041494`, "The clock's last seconds" below) and one the end screen's call as it turns to the game's end (`0x8001614c`, "The game's end" below).

The time trial's prompt plays 30 at 7000 with no tag on a vector of nothing at `0x800a3898` on a new press of ✕, while the word at `0x800a57f8` is 1, which the level routine sets only in the game's mode 2 with the word at `0x800a5928` at 2 and the prompt clears with its call (`0x80040880` to `0x800408a4`, `0x8004133c` to `0x80041378`, `0x8004a000` to `0x8004a03c`), so such a trial's level, which the start's call passes over, sounds its start as ✕ is pressed.

The cheats' routine, which the level's loop calls on every pass after its read of the pad and nothing else calls (`0x80040d34`), plays 109 at 8000 with no tag where the last eight new presses match one of its nine sequences while the pause's word at `0x800a38a4` is clear and the word at `0x800a3438` is not nothing, as it is through a started game ("The ball and the level" above, `0x800474c8` to `0x800475b8`), a call of an unpaused level that play has no input for, every sequence taking a button play's pad has not.

So the game plays nothing for a jump, a turn or a roll, and on the US and PAL discs nothing as the laser, acid or fire kills the ball, as it falls out of the lattice or as the clock runs out, the fire's loop cut with the other tagged voices on the outcome's first frame, those discs sounding a death only where it ends the game, later in its ending ("The game's end" below).

The PAL disc's calls are the US ones; the Japanese disc adds two calls as a level ends, by its outcome, and one as a Simon room is failed (`SCPS_100.64`, `0x80041b6c`, `0x80041b98`, `0x800366d8`), so on that disc a way out and the clock's death are heard as the level ends ("The endings on the Japanese disc" below).

The reader holds the routine to a call alone and to a count of its calls on each disc it is run against (`tools/kula_motion_calls.py`): it stops at a jump to the routine, at a word holding its address and at a lui with an addiu or an ori after it building it, the address taken with its top bit, as it is written here, and without it, as the executables' own code and data hold an address, and where its calls number other than 115 on the US disc, 116 on the PAL and 118 on the Japanese.

In every routine where a call the readers read stands, a routine taken to run from one address a call is made to up to the next, it stops at a call of the sound routine that is neither read nor one it names, and it holds a named call's routine the same way.

It names the calls of those routines that the readers leave unread, the call of the contact walk's case for type 27 ("The takes" above) and the game loop's call of the world-loading loop's sound (`0x80040338`), and three calls in routines of their own that the level's loop runs, the cheats' call as a sequence of presses is matched (`0x800475b8`), the pause's call as it closes (`0x80047b18`) and the time trial's prompt's call above; on the PAL and the Japanese discs it names the main routine's call of that sound as the game starts too (`SCES_010.00`, `0x80040910`; `SCPS_100.64`, `0x8003fcb8`), and on the Japanese disc the two calls of the level routine as a world loads ("The endings on the Japanese disc" below).

## Fire and ice under the ball

Fire and ice each play a loop of their own while the ball stands on them, heard at the ball on a vector of nothing as the moments above are but each under a tag of its own: fire plays 1 under tag 1 and ice 2 under tag 2, both at 7000 (`0x8003ab94` to `0x8003aba8`, `0x8003ad10` to `0x8003ad24`).

The table takes 1 and 2 to samples 23 and 11, both loops ("The bank" above), so each sounds on until it is cut.

Each is the word for what the ball stands on, 1 for fire and 2 for ice, which a fire or an ice block gives and a plain block's face gives where its slot's type is 1 or 2, so a fire or an ice patch on a plain block plays its loop as a whole block does ([motion.md](motion.md)).

Fire keeps a count at `0x800a4ca8`, 7536 past gp, which the level's load clears (`0x80035d80`): on every frame the ball stands on fire on the ground the count is set to 7, the loop called first where it stood at nothing (`0x8003ab84` to `0x8003abb0`), and in the air over fire it neither restarts nor falls (`0x8003ab50`, `0x8003ab58`).

On every frame the ball stands on anything else, in the air or on the ground, the count falls by one, and as it reaches nothing the loop is cut by its tag (`0x8003ac2c` to `0x8003ac54`), so the loop is cut on the seventh frame after the ball leaves fire, and a return to fire within those frames carries it on unbroken.

No store through gp but the load's clear, the hold and the fall writes the count, on any of the three discs.

Ice keeps a flag 560 past the ball's record, at `0x800ba344`, which the level's load clears (`0x80035e48`, `0x80035e4c`): on the first frame the ball stands on ice on the ground the flag is set and the loop called (`0x8003ace4` to `0x8003ad24`), and on the first frame its word is anything else, in the air or on the ground, the flag is cleared and the loop cut by its tag (`0x8003aaa8` to `0x8003aae4`).

So the ice's loop rings on in the air over ice, the flag standing, and a landing back on ice carries it on unbroken.

The PAL and the Japanese discs play both loops with the same numbers, tags, volumes and hold (`SCES_010.00`, `SCPS_100.64`), the Japanese calling each under its own number as its tag, copied from the number's register (`0x8003b0b8`, `0x8003b228`).

The Japanese disc reaches the ice's flag through the ball's record, 560 past the record's address, and its load clears the flag among the record's words (`SCPS_100.64`, `0x8003b044`, `0x800361f8`).

A pause or the outcome's first frame cuts either loop with the other tagged voices, while the moments heard at the ball ring on ("The helpers" above).

The motion table ships each as the one moment of its kind and of its type, the same on both, fire's `burn` with its tag and its hold and ice's `slide` with its tag, under `sound.kinds` and `sound.types`.

Play sounds both loops as the game does, and a thing's panel and a pick play a loop's first pass ("What the map plays" below).

## What moves, heard from where it stands

Five calls of a level are handed where what sounds stands rather than a vector of nothing, so each falls off with its distance and leans to the side its x lies ("The sound call" above): the moving spikes' call, which plays both their numbers, heard through the view, and the calls of a platform, the fast star, the corkscrew and the wandering ball, heard from the ball.

### The two listeners

The moving spikes hand the call their block's cell, the three halfwords that close its record ([level-format.md](level-format.md)), each shifted up by 9, a block's 512 units, to the block's centre, turned by the view's rotation through the library's ApplyMatrixSV (`0x800606b8`), whose one command multiplies the vector by the rotation and adds nothing (`0x800606ec`), and then moved by the view's translation, added word by word (`0x8002bc88` to `0x8002bcbc`, `0x8002bdc0` to `0x8002be18`).

The view is the one at `0x800a5964`, picked by a word at `0x800a33d0` that the executable loads as nothing and no instruction writes, so the first, which the view in play builds from the ball's frame and the table's `look` in the frame's ball routine, before the moving blocks step and before the screen's scales are taken into the coprocessor's copy ([camera.md](camera.md), `0x80034e58`, `0x80034e60`).

So the vector is the block's centre as the eye sees it, its x to the right of the screen and its length its distance from the eye, the fly-in's eye on the frames it flies.

The other four hand the call the position of what sounds less the ball's position, the one the ball's routine hands the platforms and the captivators, its words at 60 with its platform's travel at 84 added, the ball's centre in the level (`0x80036660` to `0x80036694`, `0x800366d8`), laid by three stores through gp just before each call.

That vector lies along the level's own axes, so its sides lean by the level's x, whichever way the view faces.

The motion table ships the two as `sound.from`, the eye's vector with the view's axes and the shift that takes a cell to its block's centre, the ball's vector with the level's axes, and each moment of what moves names the one it is heard from as its `from`.

### The moving spikes

The moving spikes play 105 as they start to rise and 106 as they start to retract, both at 7000 with no tag (`0x8002bcc4`, `0x8002bdbc`, `0x8002be14`, `0x8002bddc`): the rise on the frame the down count runs out, which turns them deadly two frames before they leave the ground, and the retraction on the frame the held count runs out, 35 frames on ([motion.md](motion.md)).

The table takes 105 and 106 to samples 16 and 17, one-shots.

The table ships the two as type 11's `rise` and `retract`, after its catch, each with the frame of the cycle on whose step it calls, by phase as the cycle's own lists are: 62, 27, 133 and 98 for the rise and 97, 62, 25 and 133 for the retraction.

On the PAL disc they call on the frames of its 119-frame cycle, the rise on 51, 22, 110 and 81 and the retraction 30 frames on, on 81, 52, 21 and 111 (`SCES_010.00`, `0x8002c53c`, `0x8002c614`).

The Japanese disc's spikes make the calls the US disc's spikes make: their routine builds the view's address once at its head and adds only the low half of each word of the view's translation, which is all that the halfwords it hands the call keep (`SCPS_100.64`, `0x8002c150`, `0x8002c318`).

### The platforms

A platform hums 107 at 8000 on the last frame of its dwell, as the count the routine takes down each frame stands at 1, and moves from the frame after (`0x80032b14`, `0x80032b5c` to `0x80032bc8`).

Its tag is its record's offset in the routine's halfwords plus 1, 128 times the level's records before it plus 1, so each platform's voice is its own among the platforms (`0x80032b6c`, `0x80032b8c`, `0x80032e98`).

A platform that is a level's first record takes tag 1, which is fire's tag ("Fire and ice under the ball" above), so on a level that holds fire too a follow or a cut under that tag finds whichever of the two voices stands first among the 24, which no level of the three discs meets, those that open on a platform, LEVEL 149 and the US and PAL discs' HIDDEN 6, holding no fire, and a level of your own can.

On each frame it moves its voice is followed from where it stands less the ball's centre, and as it arrives the voice is cut by its tag and the dwell laid again, 48 frames (`0x80032be8` to `0x80032c34`, `0x80032e50` to `0x80032e80`), so a platform hums from the frame before it leaves an end to the frame it reaches the other, at its full level on the first and at half from the first follow on ("The helpers" above).

Where it stands is its record's position before that frame's move, which the routine makes after the follow (`0x80032bf0` to `0x80032c2c`, `0x80032c70`), and the frame it arrives on is followed too, its cut coming after the move.

The table takes 107 to sample 12, a loop.

The level's load lays every dwell at nothing (`0x80032a78`), so a platform's first leg is silent: it moves from the routine's first run, the load's run, before the level's first frame ([motion.md](motion.md)), with no call made, the follows finding no voice under its tag, and first hums as it leaves the end it first reaches.

The load's run hands the routine the vector of nothing the landings on a platform are handed, `0x800a334c` ("The moments heard at the ball" above), in the ball's centre's place, so a call it makes is heard from the platform's own place in the lattice, at least 10,617 units off its corner on every level of the three discs, HIDDEN 6's platform the nearest, where both sides come out at nothing.

The start's run hands the routine the ball's position words before the start lays them, so a follow it makes is heard from wherever the ball last stood.

The most records a level of the three discs holds is 76 and no platform stands past the 41st, so no tag passes the 32768 past which the call would play a platform's hum a semitone low ("The sound call" above).

The table ships the hum as kind 5's `hum`, with its tag, its step of 128 a record as its `per`, that its voice is followed, the dwell's count it hums at as its `dwell` and the halfwords of the vector the load's run hands the routine as its `loader`, the count the load lays being kind 5's own `laid` ([motion.md](motion.md)).

On the PAL disc the dwell is 40 frames (`SCES_010.00`, `0x800336d8`), which kind 5's own `dwell` ships, and the hum is the US one.

The Japanese load lays every dwell at 2, kept in a register from before its loop over the records where the other two discs lay nothing (`SCPS_100.64`, `0x80032cf8`, `0x80032f3c`), so there the load's run takes the count to 1 and every platform hums from it, silent from the vector of nothing at `0x8009f458` yet taking a voice, the start's run follows the voice from wherever the ball last stood as it moves the platform, and the first frame follows it from the ball's centre, the platform moving a frame later than on the other two ([motion.md](motion.md)).

### The captivators

The fast star, type 52, plays 22 at 2000 under 666 plus the captivators laid before it, on a frame its sway's angle, stepped by 53 modulo a turn, stands at 1024 or 3072, the two ends of its swing, and on every other frame follows its voice from where it stands less the ball's centre (`0x8003c1f4` to `0x8003c21c`, `0x8003c228`).

Where it stands is the position its routine has just laid from the angle before that frame's step, which comes after (`0x8003c16c`, `0x8003c190`, [motion.md](motion.md)), so its call and its follow hear it a step of its sway behind the angle they test, which is the stepped one.

Its angle starts at nothing ([motion.md](motion.md)) and 53 shares no factor with a turn of 4096, so the angle stands at 1024 only on the 1024th step and at 3072 only on the 3072nd, and again 4096 steps on, 68 s, and the fast star is heard twice in that time rather than at each end of each swing.

On the PAL disc the angle steps 64, a sixty-fourth of a turn, so it stands at both ends of every swing and the fast star whirrs every 32 frames, 0.64 s (`SCES_010.00`, `0x8003c988`); the Japanese disc keeps the US's 53 (`SCPS_100.64`, `0x8003c634`).

The corkscrew, type 56, plays 24 at 7000 with no tag on each frame its bounce's angle reaches 2048, as it lands, and the wandering ball, type 53, plays 23 at 7000 with no tag on the frame its shake's count reaches 77, as it stops shaking and dashes off, each from where it stands less the ball's centre (`0x8003c28c` to `0x8003c2f4`, `0x8003cb14` to `0x8003cbcc`).

Where each stands is the position its entry holds as the call is made: the corkscrew's position from the frame before, since its bounce writes the new rise into its position after the call (`0x8003c2a0` to `0x8003c2ec`, `0x8003c3f4`), and the wandering ball's position its home, which the shake's end copies into its position just before the call (`0x8003cb34` to `0x8003cb50`, `0x8003cb7c`).

The table takes 22, 24 and 23 to samples 31, 30 and 24, one-shots.

The slow star, type 50, and the wheel, type 51, are silent as they move: the captivators' routine calls the sound routine three times, for the fast star, the corkscrew and the wandering ball, and follows the fast star's voice alone (`0x8003ba88` to `0x8003cf48`).

The table ships the three after each type's catch, the fast star's `sway` with its tag, its step of 1 an entry as its `per`, that its voice is followed and the two angles it sounds at as its `angles`, the corkscrew's `bounce` and the wandering ball's `dash`; the angle's step, the bounce's wrap and the shake's count are those type 52's `sway`, type 56's `bounce` and type 53's `shake` ship ([motion.md](motion.md)).

On the PAL disc the corkscrew's angle steps 28 and the wandering ball shakes to 65 (`SCES_010.00`, `0x8003caa0`, `0x8003d340`), which their types ship, and the calls are the US ones; the Japanese disc's calls are the US ones too (`SCPS_100.64`).

Play sounds what moves as the game does; a thing's panel has a button for each of these moments and a platform's panel one for its hum, and a pick of a platform plays the hum's first pass ("What the map plays" below).

## The clock's last seconds

As the level's clock comes within 1200 ticks of running out, the level's loop plays 112 each time the clock crosses a multiple of 60, on the pass the HUD's count drops, from 20 down to 1 ([motion.md](motion.md)), heard at the ball on the level start's vector of nothing (`0x8004137c` to `0x80041498`).

The loop reads the clock the clock's routine ticks and calls where it stands under 1200 and above nothing, its remainder by 60 at 26 or more where the clock the pass before had one under 25, the pause's word at `0x800a38a4` clear and no outcome standing (`0x80041388` to `0x8004142c`), so on the first pass the clock stands under a multiple of 60, even where it has stepped past it by several ticks at once, as it does under the lethargy pill.

The loop keeps the clock each pass in a word only it writes, which the executable loads as nothing (`0x800414a8`), so a level's first pass weighs its clock against the last level's last clock.

So the one level whose clock starts under 1200 ticks, `/ARCTIC/ARCTIC.PAK` at index 2, 20 seconds, sounds on its first pass, as its clock first ticks to 999, where the clock kept from whatever was played last has a remainder under 25, at a volume of 1010 and a semitone low; on the PAL disc the call at 999 sounds the same way at a volume of 510, and on the Japanese disc, whose clock starts at 1200, the call at 1199 takes a voice silently.

Its tag is 37000, past the 32768 that lowers a voice a semitone ("The sound call" above), where the clock's remainder by 100 is 60 or more, and nothing otherwise (`0x80041430` to `0x80041474`).

So the calls at 1199 and 1079 play a semitone low and those at 1139, 1019 and 959 at the sample's own note, and the pattern repeats every 300 ticks.

Its volume is 8000 less 10 for each tick the clock stands over 300, so it grows louder as the clock runs down, to 10,410 at 59 (`0x80041480` to `0x80041498`).

At 1199 and 1139 that volume is below nothing, which the call's fall-off takes as its own, both sides coming out at nothing, so those two calls are silent but each takes a voice ("The sound call" above).

A pause or the outcome's first frame cuts a tagged call with the other tagged voices and the others ring on, though the loop makes none while the pause or an outcome stands ("The helpers" above).

The table takes 112 to sample 25, a one-shot.

The motion table ships it as the level's own `clock` under `sound.moments`, in the ticks of the clock the table's `play.clock` counts: its number, its volume at the mark and the 10 it grows by for each tick under it as its `louder`, its tag and the remainder it is tagged by as its `tagged`, and the bound, the count and the two remainders that take a crossing as its `below`, `every`, `past` and `before`.

The PAL disc sounds the last 1000 ticks, at every 50, which its HUD's count drops by, tags the calls where the remainder by 100 is 50 or more, so that they alternate low and as they are from the first, and puts the mark at 250, so that even the first, at 999, is heard, at 510 (`SCES_010.00`, `0x80041a94`, `0x80041b64`, `0x80041b84`).

The Japanese disc's calls are the US ones, at the US disc's bound, count, tag and mark, its HUD's count dropping every 60 ticks as the US disc's count does (`SCPS_100.64`, `0x80041058` to `0x80041168`).

Play sounds the clock's last seconds as the game does ("What the map plays" below), and no panel has a button for them.

## The endings on the Japanese disc

On the outcome's first frame the Japanese disc's level loop sounds the ending by its outcome, where the US and PAL loops make no call, so those two discs sound an ending only where it ends the game, as every disc does later in that ending ("The game's end" below).

It does so once its next-level routine has run and the tagged voices are cut, reading the outcome word again and calling the sound routine by it (`SCPS_100.64`, `0x80041ab8`, `0x80041ac0`, `0x80041ad8` to `0x80041b9c`).

A way out, an outcome above nothing, plays 119 where the game's mode word is nothing and the perfect routine answered 1 on that first frame (`0x80041ae0` to `0x80041b04`), and 118 on any other way out, a Simon room done among them, its outcome the 1 of an exit in the Simon rooms' mode (`0x80041b0c`, `0x80041b10`).

The loop keeps the routine's answer in a word of its own on that frame and tests the word against a 1 the level's routine keeps from before its loop, and the end screen letters the way out Perfect! by the same word ([motion.md](motion.md), `0x80041aa4`, `0x80041aac`, `0x80040564`).

The time trial, the game's mode 2, plays 119 by a time test of its own, where the time the trial keeps for the player, at `0x800a1ed0` by the player's word at `0x800a1ee4`, over 60 toward nothing, plus the difficulty's word at `0x8009f564`, is nothing or less, and 118 otherwise (`0x80041b14` to `0x80041b5c`); the end screen tests the same time in frames ([motion.md](motion.md)).

The clock run out, the outcome −2, plays 121 (`0x80041b74` to `0x80041b88`), and every other death nothing on that frame.

The two calls play at 8000 with no tag on the level start's vector of nothing at `0x8009f568` (`0x80041b60` to `0x80041b70`, `0x80041b8c` to `0x80041b9c`), so the cut before them leaves them ringing, as it leaves every moment heard at the ball ("The helpers" above).

A Simon room failed plays 122 at 7000 with no tag on the takes' vector of nothing at `0x8009f468`, in the ball's routine on the frame its wrong move's verdict becomes the room's ending −8, the ball at rest with no turn running, the wait of 25 stored in the call's delay slot (`SCPS_100.64`, `0x800366b8` to `0x800366dc`), and the outcome's first frame that follows, an outcome below nothing and not the clock's outcome, plays nothing more.

The table takes 118, 119, 121 and 122 to samples 28, 33, 35 and 36, one-shots the US bank lacks ("The bank" above), and 120 to sample 34, which no call plays.

The reader reads every one of them at the Japanese executable's own addresses, the US executable having no instruction for the map to place them by, and holds the outcome word to the one the clock's last seconds read, the mode word to the game's mode word, each call to the sound call the level's start makes and the two of an ending to its first pass past the cut.

The motion table ships them as the level's own `done`, `perfect`, `time` and `wrong` under `sound.moments`, each a number and a volume, `perfect` at the way out's call's volume, and the US and PAL tables ship each as null; no table ships the trial's test, since play plays no trial.

Play sounds them on the Japanese disc as the game does, while no panel has a button for them and no pick plays them, the panel and a pick playing a thing's or a block's moments and never the level's own moments ("What the map plays" below).

The Japanese disc's level routine plays 111 under 888, the world-loading loop's sound, at two places of its own after its loop has returned, as a world loads (`0x80041d48`, `0x80041f04`), outside a level.

## The game's end

As the end screen turns from a death's lettering to Game Over!, it plays 110 at 8000 with no tag, so no cut of the tagged voices reaches it, on a vector of nothing at `0x800a300c`, which no store reaches, on all three discs (`0x80016138` to `0x80016150`, "The helpers" above).

The table takes 110 to sample 21, a one-shot.

The level's loop calls the end screen on every pass of an ending ([motion.md](motion.md), `0x80041bf0`), which keeps a state at `0x800a3038`, 256 past gp: the loader of its lettering starts it at 1 on a death on an ordinary level of the arcade, the game's mode word and the level's mode word both at nothing, where the total stands below nothing once the pass's points are settled, and letters Game Over! once it stands at 3 (`0x800157c0` to `0x800157e4`).

Each pass the routine counts a word at `0x800a5acc` up by 3 while it stands under 256, and in the states under 2 takes its fade at `0x800a303c` to be that count less half the line its lettering is drawn on, cut toward nothing (`0x80016014` to `0x800160e8`).

It holds the fade at nothing and at 128 (`0x8001611c` to `0x80016168`) and turns the state from 1 to 2 on the pass the fade stands at 128 (`0x80016170` to `0x80016190`); in state 2 it lowers the fade by 3 a pass, and on the pass the fade falls below nothing it turns the state to 3 and makes the call (`0x800160ec` to `0x80016150`).

It writes the fade into the colour of both sprites of its lettering (`0x800161c4` to `0x800162b8`), so the death's lettering comes up as the count climbs and goes out again from full, and Game Over! comes up in its place from the call's pass, the fade climbing back by 3 a pass in state 3 (`0x80016104` to `0x80016110`).

The loader draws a death's lettering in the arcade 3 lines down the screen (`0x80015b38`, `0x80015e64`), so the fade lags the count by 1.

It draws the lettering at index 12, which a death by acid and the last final's completion share, 50 lines down, as far down as it draws a way out's lettering (`0x80015b68` to `0x80015b74`), so after a death by acid the fade lags the count by 25.

Just ahead of a level's start the game loop calls a routine whose last call lays the end screen's state and its count at nothing (`0x80040610`, `0x80011480`, `0x800156c8` to `0x800156d4`; `SCES_010.00`, `0x80040dec`, `0x80012334`, `0x800164dc` to `0x800164e8`; `SCPS_100.64`, `0x80040110`, `0x8001e5fc`, `0x8001e788` to `0x8001e794`), so every level opens with the count at nothing, a game's first level, a level started again after a death and the next level of a world alike.

Nothing that counts the word ahead of that call reaches a level.

A world's load counts it: the load the game loop calls hands the end screen 2, which lays the count and the fade at nothing, and the blank routine that draws LOADING! over the reads raises the count 3 a blank to 128 and, as the level's pack is read and its music started, takes 20 off it a blank after those 3, to nothing (`0x800402e0` to `0x80040300`, `0x8004d28c`, `0x80016000` to `0x80016010`, `0x8003feb4`, `0x80016350` to `0x80016364`, `0x800403c0` to `0x800403fc`, `0x8003fee8`, `0x80015f60` to `0x80015f78`).

The menu that starts a game lays it at 256 as it is drawn (`0x80048cdc`, `0x80043048`, `0x80015f84` to `0x80015f88`), and the ending of the level before counts it up on every pass.

So a game's end on a level never paused since its start sounds on the ending's 86th pass, the outcome's first pass the first, the fade full on the 43rd and below nothing 43 passes on, and on the 94th for the acid.

The pause screen lays the count at 256 on every pass the level's loop draws it over a level of a started game (`0x800411e8`, `0x80047834` to `0x80047864`, `0x80015f84` to `0x80015f88`; `SCES_010.00`, `0x800418f4`, `0x80047fa0` to `0x80047fd0`, `0x80016da0` to `0x80016da4`; `SCPS_100.64`, `0x80041004`, `0x80046c34` to `0x80046c64`, `0x8001e778` to `0x8001e77c`), and nothing lowers it before the level ends, so a game's end on a level paused since its start sounds on the ending's 44th pass, the fade full on the first.

The tally's button held, ✕ or the Japanese disc's ○, lays the count at 256 and the fade at 128 and puts a game's end straight into state 3, so Game Over! stands at once and the call is never made (`0x8004abe0` to `0x8004abf8`, `0x80015f94` to `0x80015fdc`; `SCES_010.00`, `0x8004b370` to `0x8004b388`; `SCPS_100.64`, `0x80049850` to `0x8004985c`).

The PAL disc's end screen is the US one at addresses of its own, its call at `0x80016f58` to `0x80016f68` on a vector of nothing at `0x800a2ab4`, and its loader draws a death's lettering 5 lines down, lower on its screen of 256 lines, so its fade lags the count by 2 and its game's end sounds on the ending's 87th pass, and on the 94th for the acid (`SCES_010.00`, `0x80016954`).

The Japanese disc's end screen is the US one, its call at `0x80016a20` to `0x80016a30` on a vector of nothing at `0x8009f144` (`SCPS_100.64`).

The reader holds the end screen's states to each other: the state a death starts is the state the fade comes full in, the state the fade falls in is the state it turns to there, and the state it turns to below nothing is the state the loader letters Game Over! in.

It holds the fade's full to the value the fade is held at, and holds that full, with the longest lag added, under the count's bound.

It holds the word a load hands the end screen to the word that lays its count at nothing, and the lettering drawn lower to the lettering the last final's completion picks.

It holds the count's store at a level's start to the word the end screen counts and, through the reset the store stands in, to the routine the game loop calls just ahead of the start's first read.

The motion table ships it as the level's own `over` under `sound.moments`: its number and its volume, the count a level's start lays as its `laid`, the count's step as its `rise`, the fade's full as its `full`, its fall a pass as its `fall`, and how far the fade lags the count, by each death's outcome, as its `lag`.

Play sounds it on every disc as the game does, while no panel has a button for it and no pick plays it ("What the map plays" below).

## What the map plays

### What the build ships

The build ships each disc's bank whole, header and all, as the disc stores it, once the bank holds to the shapes `--check` holds: the US disc's bank at `public/sfx/HIRO.sfx`, and for a disc whose bank is not the US one byte for byte a bank of its own under `public/sfx/<id>/`, the Japanese disc's bank at `public/sfx/jp/HIRO.sfx`, any bank an earlier build left there removed.

The motion table's sound names the bank its numbers take their samples from as `sound.bank`, a path under `public/`, the PAL disc's naming the US file, which its bank is byte for byte, so no disc's numbers are read against another disc's samples.

It ships each sample of that bank as a voice plays it as `sound.samples`, by its place in the bank: its note word, the samples it plays through its last block heard and, for a loop, the sample its repeat goes back to, nothing for a one-shot, so how long a voice sounds is known without the bank's own bytes; `tests/unit/adpcm.test.js` holds each to the bank the release plays.

Beside them it ships the SPU's own output rate, 44,100 Hz, at which a sample plays on its sample note, a figure of the hardware read off no disc, as `sound.rate`, by which the map times a voice and lays a sample's buffer and the hall's response.

`public/js/viewer/adpcm.js` reads a bank's header and decodes a sample as `kula_sfx.py` does, a one-shot through its last block heard and a loop's first pass followed by one repeat, with where the repeat begins and ends, holding the header and every block to the same shapes; `tests/unit/adpcm.test.js` holds it to the vectors `--vectors` writes and to every sample of the banks the build ships.

### The panel's buttons and a pick

A thing's panel, and a block's panel where its kind sounds, has a button for each moment the motion table ships under its type or its kind, the one the ball's meeting plays first where there is one, and none for a moment whose number takes no sample or whose level is nothing, which the game plays silent ([viewer.md](viewer.md)).

A switch's panel has its throw off and its throw on in the table's order whatever the switch stands at, and a pick of it plays the throw its next press would make, the throw off while the switch is on and the throw on while it is off, as the game plays a switch's throw by its own `f4`.

With Sound effects on in Settings, as it is by default, a pick that opens the panel on a face plays the first moment of the thing on that face, or, where no thing there sounds, the first of the block's kind, the one the ball sounds as it stands on the block or a platform's hum, and never one of the ball's or the level's own moments, and a pick plays nothing while a level is edited.

A travelling thing is picked as the cell it started from and the face it stands on, which holds its record, so a pick of it plays its own thing's first moment.

With Sound effects on, a switch's button in the panel plays the throw from the state the switch stands in before the press turns it, as the game plays a switch's throw by its own `f4`, and the exits' button plays the last key's moment as it opens them, as taking the last key does, and nothing as it shuts them.

The sound of a pick, or of a switch's or an exit's button, that cannot start within half a second, its bank still on its way, is dropped rather than heard late, where Play sound waits for its bank.

The sound of a pick or of a button that starts where the page's audio context does not run, as a phone leaves the context through a call, gives the context what is left of that half second to run in, and past it is stopped where the context's clock stands, so that nothing more of it is heard whenever the context next runs, where the sound Play sound asks for is heard as the context runs, however late.

Where a press has asked the context to run and the context is still waking as that half second ends, the sound waits on until the context is waking no more, and is then heard where the context has come to run and stopped the same way where it has not, since a browser on a busy machine can take over a second to run a context from the press that asks.

Play sound pressed while a pick's or a button's sound of the same moment waits on its bank takes that sound over, which then waits as long as the sound Play sound asks for would.

A press or a pick plays its moment's sample centred, both sides at the moment's level, its volume times the options' level over the divisor, as a gain of the full side, and at the pitch the table gives the sample's note over the pitch it gives the sample note, the PAL disc's pitches on that disc.

One sound plays at a time, each cutting the one before it with a fade of 30 ms, and a loop plays its first pass alone, fading over its last 100 ms where the game would go back to its block 1.

### The moments at the ball in play

With Sound effects on, play sounds every moment heard at the ball as the game sounds it, each game frame making the game's calls from what happened in it: a thing's take by its type, the last key's take in place of a key's take as it opens the exits, a switch's throw by the state it stood in, a teleporter's send, a boost button's launch, a crumbling block's break once, as the ball first stands on the block whole, the spikes' and a captivator's catch and never the hedgehog's catch, every landing, a block marked on a level with no key, and the level's start as the run begins, never in the Simon rooms.

Play sounds the moving spikes' and a captivator's catch only where the death takes, so two calls the game makes are silent in play, each on one frame: the moving spikes' catch for a ball that has just landed on them deadly while another death's wait runs, the game making that call before it tests the wait (`0x8003b144`, `0x8003b158`), and a captivator's catch on the frame an outcome is set, the game's catch testing the ending and never the outcome (`0x800367b8`, `0x800367cc`).

A landing on a block sounds only on a frame the game's ball is live on, which `awake` in `js/play/rules.js` answers for the landing as for the contact walk ([motion.md](motion.md)): a run's first frame and every frame from its first read of the pad, and every frame of a Simon room, with no teleporter's mark and the start's guard down, while a landing on a platform, a hop's end and a block met in the air sound whatever those hold.

Play plays every level as one of a started game, its start's first word past nothing and short of the 4 of the game's end, so the start sounds as the gate lets it ("The ball and the level" above).

Play sounds fire's and ice's loops as the game does, each under its tag, by the word for what the ball stood on as the frame before left it, on the frames whose hazards run: fire's loop called where its count stands at nothing on a frame on fire on the ground, the count set to its hold there, neither restarting nor falling in the air over fire and falling a frame on anything else, the loop cut as the count reaches nothing; ice's loop called on the first frame on ice on the ground and cut on the first frame the word is anything else.

Where a replay goes on from a stop ([viewer.md](viewer.md)), play runs the frames passed over unheard, making none of their calls, and makes the run's sound afresh as they leave the run, every voice free and the level's start not called: a crumbling block they left breaking up counts as having sounded its break, so it sounds none as it breaks on under the ball, and fire's and ice's loops are called by the rule above on the first frame that finds the ball on them.

### What moves in play

Play sounds what moves as the game does, read off what travels as the rules step it and called before the hazards' calls, where the ball's routine moves it: a platform's hum under its record's tag on the last frame of its dwell, followed on each frame it moves, the frame it arrives on among them, and cut as it arrives, the fast star's whirr under its entry's tag on the frames its sway's angle stands at either end of its swing, followed on every other frame, the corkscrew's landing on the frame its bounce's angle wraps, and the wandering ball's dash on the frame its shake ends.

The captivators stand while a catch's ending stands, and nothing of what moves sounds once the outcome stands, as the game's ball routine moves none of it then.

Play hears a platform and a captivator from the ball, at its position less the ball's centre as the frame began, along the level's axes: a platform where it stood as the frame began, before the rules stepped it, as the game's routine reads its record before its move, the fast star where the frame's step has laid it, from its angle as the frame began, as the game's routine lays it before it steps the angle, the corkscrew from where its move before left it, and the wandering ball from its home, where its dash stands it.

Play hears the moving spikes' rise and retraction from the game's eye, on the frames of their cycle the table gives their phase, after the calls of the ball's routine and ahead of the clock's last seconds, as the game's draw steps them: their block's centre turned and moved by the game's view in play as the frame left it, which play builds from the run alone, the ball's frame with the look's pitch and depths, the fall's word and the pill's roll, whatever the page draws and however a drag has turned its view, and only on a frame they sound.

Play counts the moving spikes' cycle on the game's frames, the run's frame with the frames its opening leaves out added ([motion.md](motion.md)), so they rise and retract as the game's spikes do through the opening's hold as well, as the game's draw sounds them through its flight, heard there from the ball's view rather than the flight's eye.

While an ending's view turns play makes no call for the moving spikes, since the game hears them then through the ending's view, which is unread ([backlog item 34](../backlog/item-034-what-play-leaves-to-read.md)).

Each call's two sides are the sides the sound call makes, from its position in whole units: its level less three times the distance by libgte's root as `sound.root` ships it, the right side leaning by the position's x and the left the other way, a divide toward nothing; a follow sets a voice's sides again from the level it kept, each shifted down by the follow's shift.

A call whose sides come out at nothing takes its voice all the same, so a level of many moving spikes runs out of voices as it does in the game.

Play's walkers lay every dwell at the disc's count and take the routine's runs before the level's first frame as the game's start takes them ([motion.md](motion.md)), so play calls, follows and cuts each hum on the game's frames.

On the Japanese disc play calls a platform's first hum as its run starts, from where the platform stands less the load's vector, both sides at nothing and a voice taken, ahead of the level's start, as the game's load's run calls it, and follows it from the first frame, leaving out the start's run's follow, which is heard from wherever the ball last stood.

Where a level of your own is edited with the ball on it, the level is laid again under the run with every platform where the level's start lays it ([viewer.md](viewer.md)), and play cuts every hum on the first frame after the edit, so a platform is silent on the leg the edit starts it on, the Japanese load's call not made again, and hums again on the last frame of its next dwell.

Where a replay goes on from a stop ([viewer.md](viewer.md)), play makes none of the calls of the frames passed over, nor the Japanese load's call as the run starts, so a platform found under way is silent on the leg it is on, with no hum to follow, and hums again on the last frame of its next dwell, as after an edit.

While play's opening holds the platforms and the captivators' moves, nothing of what moves sounds, the corkscrew's landings among them, its bounce standing with the moves, as the game's ball routine moves none of it through its fly-in ([motion.md](motion.md)).

### The clock in play

Play sounds the clock's last seconds as the level's loop does, after the moving spikes' calls and ahead of the cut on the outcome's first frame, the Japanese disc's endings and the game's end, by the figures of the disc shown: on a frame the run's clock, in the ticks the table's `play.clock` counts, stands under `below` and above nothing, its remainder by `every` at `past` or more where the clock the frame before had one under `before`, so each time it crosses a multiple of `every` as the HUD's count drops, and never once an outcome stands.

A tick plays under the moment's `tag`, a semitone low, where the clock's remainder by `tagged.of` is `tagged.from` or more, and at its `volume` less `louder.per` for each tick the clock stands over `louder.under`, so a tick whose volume comes to nothing or below is silent and takes its voice all the same.

The game weighs a level's first pass against the clock it kept from whatever was played before, which the map cannot know, and play's clock starts where the game's clock stands at its first read of the pad ([motion.md](motion.md)), so play weighs a run's first frame against the clock its start leaves.

Play's opening runs through the clock the last frames of the game's flight run through, so the calls the game makes on its first pass and on the flight's earlier frames come before play's first frame.

So of the one level whose clock starts under the bound ("The clock's last seconds" above), play sounds none of the ticks the game's first pass and its flight make on the US and PAL discs, whose flights cross 960 and 950 before the frames play's opening runs through, and on the Japanese disc takes the silent voice of the tick at 1139 on its 11th frame, as the game's flight takes it on its 61st.

### The outcome's cut and the endings

The outcome's first frame cuts every voice whose tag is not nothing, the loops among them, and the others ring on.

A cut voice sounds on at its sides until the reaper's next pass silences it, as `sound.passes.silent` ships, the release's envelope never moving it, and its entry is free at once on the US and PAL discs, where a call later in the frame of the cut takes it and so ends its sound, and only with its silence on the Japanese disc, as `sound.passes.free` ships.

On the Japanese disc play sounds the ending on the outcome's first frame after that cut, as the level's loop does, by the outcome's code, the one the run's `ended` event carries: a way out its `perfect` where the end screen calls it perfect, by `perfectOf` in `js/play/game.js` over the disc's rules and the levels of the run's pack, and its `done` otherwise, a Simon room done among them, and the clock run out, `play.ending.time`, its `time` ("The endings on the Japanese disc" above).

Play sounds a Simon room's `wrong` on the frame the wrong move's verdict becomes the room's ending, read off the run's verdict as the frame before left it and as the frame leaves it, ahead of the frame's other calls, as the game's ball routine makes it before its platforms' and its captivators' calls.

On the US and PAL discs, whose tables ship the four null, play makes none of those calls, and on no disc does it ask the trial's test, since play plays no trial.

On every disc play sounds the game's end as the end screen does, where a death on an ordinary level of the arcade has put a run's total below nothing, Level progression being on: on the pass of the ending `overOf` in `js/play/sounds.js` gives, the outcome's first frame the first, its fade come full on the pass `fullOf` gives from the table's `laid`, `rise`, `full` and the death's `lag` and fallen from there by the table's `fall` to below nothing ("The game's end" above).

It reads the run's total on the call's pass, long after the ending's step has settled it on the outcome's first frame, after that frame's sound, as the game's points routine settles it ahead of the end screen's first pass.

Play's ending runs one swing of the arcade's eye, longer on every disc than the passes the game's end waits for, so it sounds with Motion on unless a key cuts the ending short, and never with Motion off, whose ending stands until a key.

Play opens every level with the count the table's `laid` gives, as the game's start lays it, and has no pause to raise it, so its game's end always sounds on the pass the game sounds it on a level never paused, and play, having no tally, has no held button to turn the screen to Game Over! at once.

### Forgive and a ball put on a face

Forgive is the map's own control and no part of the game, and play's sound reads the frame of an ending Forgive undoes, a fall off the level or a death whose countdown has run out, as a frame with no outcome: it makes no cut for the ending, calls the clock's tick where one is due and keeps no outcome, so no call of the frame after is passed over for an outcome kept.

Once Forgive has put the ball back, or Play from here or the route's first stop has put it on a face ([viewer.md](viewer.md)), play reads again what its next frame takes from the frame before, the word for what the ball stands on, whether it is in the air, whether a captivator holds it and its centre, so fire's and ice's loops and what moves are called and heard from where the ball now stands.

With those play reads again the lethargy pill's screen's word and the blanks its next frame waits, and on the frame of an ending Forgive undoes it marks the clock's tick by the word that frame's end cleared, which the rules put back with the ball ([motion.md](motion.md)), so a death undone under the pill changes nothing of what play sends to the hall or of the pace its voices are timed at.

A death that comes on the frame after a death Forgive undid calls no catch, so a ball put back where it dies again on every frame, as one that jumps onto spikes with a key held and is put back on them, sounds the catch once rather than once a frame until every voice holds it, and a death that follows a frame with none, or a ball put on a face, sounds its catch again.

### Play's voices on the page

Play keeps the game's 24 voices in the game's frames whether the switch is on or not: a call whose number takes no sample takes no voice, a call with no voice free plays nothing, and a voice is freed the reaper's passes after its sound ends, the sound lasting its sample's heard samples at the rate its note plays at in the SPU's own time, so where the game's passes wait longer, under the lethargy pill's screen or a teleport's flash, a voice is freed in fewer frames.

The voices start afresh with each run, as the game cuts every voice once the level's loop returns.

Each draw, `voiced` in `public/js/viewer/sounds.js` decides what play's voices do and the page carries it out: a voice new to the table starts on play's own bus at its two sides, each a gain of the full side, and at its sample's rate, a loop as far into its sample as the frames since its call have taken, its voice playing its first pass and then its repeat over and over, decoded as `public/js/viewer/adpcm.js` gives it; leaving play or starting the level again cuts what play's bus plays.

A voice new to the table at both sides nothing starts nothing where it carries no tag, since a follow finds a voice by its tag and nothing else raises a voice's sides, so it could never be heard; under a tag it starts at nothing for a follow to raise, which is how the hum the Japanese disc's load calls comes to be heard, and either voice keeps its entry in play's table, as in the game.

A one-shot starts at its sample's beginning where the last frame of its draw comes fewer blanks after its call than the passes `sound.passes.ended` counts, and as far into its sample as the time since its call has taken where that frame comes later, or not at all once that time passes its sample's end.

So a one-shot starts whole on the draw that runs the frame of its call and, at a blank a frame, on one that has run a frame more, as every draw has where the page draws at half the game's rate: a start a frame into its sample would skip the attack, which holds more than half of a landing's energy.

The reaper sets the bound: it frees a one-shot's voice `sound.passes.ended` passes after its sound's end, each a blank or more after the pass before, so a one-shot begun whole fewer blanks late than there are such passes has sounded its whole length by the pass that frees its voice, where one begun whole later could be stopped short of its end.

Under the lethargy pill's screen or a teleport's flash, where a frame waits two blanks, a one-shot called a frame before the last frame of its draw is two blanks late and starts that far into its sample.

A draw comes at no fixed point of the game's frame, so the draw that stops a one-shot begun whole a frame late can come sooner in its frame than the draw that began it did, and take up to that much off the end of the sound: under a blank at a blank a frame, and under two blanks where the lethargy pill's screen or a teleport's flash begins a frame after its call, however the page draws.

A voice started partway into its sample, as a loop sounding again or a one-shot whose draw came too late for its beginning, rises from nothing with a time constant of 2 ms rather than start partway through a wave at its full level.

A voice gone from the table, or silenced by the reaper after its cut, stops, ramping down over 5 ms against the click the SPU's step to nothing would make, and a cut voice that is not sounding never starts.

Each draw, a voice the table has followed since it started moves its sides to the follow's sides, eased with a time constant of 10 ms.

A one-shot called while the switch is off, the bank is on its way or the page's audio context neither runs nor is waking, as a phone leaves it through a call, is never heard, where a loop standing in the table starts once the switch is on, the bank has landed and the context runs or is waking, as far into its repeat as the frames since its call take it.

The context is waking from the press that asks it to run, the first the browser counts since it was made or its state last changed, until it runs, the browser refuses or three seconds have passed, and a voice started meanwhile sounds as the context comes to run, so the level's start is heard where the press that begins play is the first press of a visit, in a browser that runs a context some tens of milliseconds after the press that makes it, as Firefox does.

The three seconds bound a browser that leaves the press unanswered: Firefox has taken over a second on a busy machine to run a context from the press that made it.

A press that asks again while the context still has not run begins no second wait, so a context a phone holds through a call is waking for three seconds after the first press at most and no longer, however many presses follow, and the sounds called through the call do not all ring out as it ends.

A one-shot started while the context did not run sounds from its sample's beginning as the context comes to run, later than its call by as long as that took, so the draw that finds its voice freed after its sound's end leaves it to end by itself, at its sample's end on the context's clock, where a stop on that draw would take that much off the end of the sound; leaving play, starting the level again or turning the switch off still stops it at once.

A voice whose context has not run since the voice started stops with no ramp, at the time the context's clock stands at, so that nothing of it sounds as the context next runs, where a ramp laid past a standing clock would let the voice's first 5 ms out then.

While play's frames stand, as with Motion off and the ball at rest or while an ending waits for a key, play's loops fade out over 30 ms and its one-shots ring on, and the loops sound again as the frames run.

### The hall in play

Play marks a voice as sent to the hall as it calls it where the lethargy pill's mode word stands as the game's call reads it, and the voice keeps the mark for its life: the word as the frame found it for the calls of the ball's routine, standing from the pill's own take on in its contact walk and for the moving spikes in the draw, and as the frame leaves it for the clock's last seconds, the Japanese disc's endings and the game's end ("The hall under the lethargy pill" above).

The frame a level's outcome is written on leaves the word at nothing, play's rules clearing the pill's screen at that frame's end, as the game's loop clears the mode word on the outcome's first frame ([motion.md](motion.md)), so play sends no ending's call and no game's end to the hall, and the game's end comes the ending's passes on at one blank each.

Each draw, a voice so marked starts on play's bus and into the hall as well, its two sides into a convolver of the hall's response, and a preview never does.

`public/js/viewer/reverb.js` runs the SPU's formula over the registers the table ships in floating point, each product divided by 0x8000 and each value written held to 16 bits, leaving out the SPU's rounding of each to a whole step, which lies under the floor below, and the 44,100 Hz sample, half a pass of the reverb, by which the SPU works the right side after the left.

The hall's response is the formula's output to an impulse on each side, true stereo, left to left, left to right, right to left and right to right, at 22,050 Hz and before the depth: the left's first sound 992 samples after its input, 45 ms, the right's first sound 1,016, and each side's first sound on the other side at 6,136 and 6,128, by the reflection across.

A round of the same-side reflection on, 4,072 samples, the first sound comes back at three eighths of itself turned over, vWALL's share of what vIIR lets through.

It ends after its last sample at the least step of a 16-bit sample, 1/0x8000 of full scale, under which the SPU's output holds nothing of it, every sample under that taken as nothing: 56,565 samples, 2.565 s, the formula run a turn of its ring at a time, 22,256 samples, until a turn gives nothing at the floor.

A convolver takes its response at the context's own rate, so the map interpolates the response to the SPU's 44,100 Hz by the 39 taps psx-spx gives for the SPU's interpolation of its reverb, every other sample its own, and from there linearly to the context's rate, each sample taken by the reverb's rate over the context's rate, so that a convolution at that rate keeps the hall's level.

psx-spx gives those taps and not their scale on the way up, so the map takes the scale at which the interpolation neither raises nor lowers the hall, as emulators of the SPU do: the middle tap, 0x4000, passes every other sample whole and the taps about it, which sum to 0x3ffe, lay the sample between at the same level, where half that scale would lay the hall 6 dB lower, and no console has been heard to settle the scale, or the hall's sign ("The SPU's formula" above).

The SPU takes the reverb's input down to 22,050 Hz through the same taps, a way the map leaves out: the response holds nothing above half the reverb's rate for an input to reach, but the taps take a share off an input under that rate too, so the map's hall stands over the SPU's hall from about 9 kHz up, by 2 dB at 10 kHz and by up to 6 dB at half the reverb's rate.

Each way through the 39 taps, worked on the samples as they come, sets what passes it 19 samples of 44,100 Hz back, so the SPU's hall sounds 38 samples, 0.86 ms, after the map's hall, whose interpolation stands centred on each sample and which takes no way down.

The convolver, its normalisation off, is laid ahead on a level that holds a lethargy pill, at the page's idle or a twentieth of a second on where that is sooner, once play's sounds can first start there, with the switch on and the bank landed, or the first time a voice rings in the hall where that comes sooner, and kept, from the table of the disc shown, every disc laying the same hall, and joins the master at the depth as a gain of full scale, 0x7fff of 0x8000.

A level that holds no lethargy pill has no hall laid ahead for it, since no sound played on it rings in the hall.

The hall rings on as the SPU's reverb does once the voices sent to it are cut, as a level ends or starts again or play is left, its tail running out by itself, and turning Sound effects off fades it out with them.

### A voice's interpolation and the master gain

The SPU plays no decoded sample as it stands: each sample a voice puts out, at the SPU's own rate, is the four decoded samples its pitch counter last reached, weighed by a Gaussian table of 512 words that psx-spx gives under "4-Point Gaussian Interpolation", at every pitch, which takes 3.3 dB off a sample at a quarter of its own rate and 13.9 dB at its half, and on the sample note, where one index of the table weighs every sample, by 4807, 22963 and 4871 of 0x8000, 3.1 dB and 7.8 dB.

The map leaves that interpolation out: it lays a sample's buffer as decoded and plays it at a playback rate, so each browser's own resampler makes the pitch, and a sample on the sample note passes as decoded where the page's audio context runs at the SPU's rate.

So the map plays the top of every sample's band brighter than the game does, by an amount that turns on the browser's resampler and on its output's rate, the most on the sample note: as decoded, a key's and a coin's takes sound up to about 3 dB louder as a whole than the SPU plays them, and fire's loop, the brightest sample off that note, up to 3.4 dB louder, where a landing differs by a tenth of a dB ([backlog item 45](../backlog/item-045-the-spus-interpolation-of-a-voice.md)).

The sounds run through a master gain of a half, for headroom, into a limiter, so sounds that add up past full scale are held under it rather than clipped, as the SPU clamps its sum.

### The bank's fetch

A disc's bank is fetched the first time a press, a pick or play wants one of its sounds, where the fetch ahead has not brought it already, the US and the PAL discs sharing theirs, held as it lands to its table's `sound.samples`, its count and each sample's note word and shape, and a sample is decoded the first time it plays.

A bank that does not land, does not hold to its table or holds a sample that does not decode is said once and forgotten, and only Play sound or the switch turned on asks for it again, so neither play, a pick nor the fetch ahead asks for it meanwhile.

Where the browser has no Web Audio the panel has no Play sound and no bank is fetched.

A browser that refuses the page a context does so at the press that first asks for one, by which the bank may have been fetched ahead, and from that press the map stands as it does with no Web Audio and fetches no bank.

Turning Sound effects on fetches the shown disc's bank, and with the switch on as a visit opens, by default or as an earlier visit kept it, the bank is fetched once the map has drawn the world's textures and the page is idle, at a low priority, never ahead where the browser is set to save data.

The fetch ahead waits on the page's idle two seconds at most, since a machine too slow for the frames of a level whose things move may never idle, and the bank would come only with the first sound asked of it.

Choosing another disc while the switch is on fetches that disc's bank at once, ahead of any sound asked of it, and so not where the browser is set to save data.

A link that brings another disc to a page already open fetches that disc's bank once the map has drawn the textures of the link's level and the page is idle, at a low priority, never where the browser is set to save data, and not where the disc shown before the link plays from the same bank.

The link a visit opens on fetches no bank as it opens.

### The press the sound starts from

The map asks the browser for its sound within the press that first has a sound due, as a browser starts a page's sound only from a press: Play sound, the switch turned on, and while the switch is on a pick of a thing that sounds, a switch's button, the exits' button as it opens them, and the press that asks for the ball.

A press that sounds nothing asks for none, a turn or a pan of the level among them, since the first sound a browser makes since its launch holds the press that asks for it, about a twentieth to a fifth of a second.

Once the sound is made, while the switch is on, a press anywhere on the page wakes it wherever it has stopped running, as a phone leaves it after a call.

What the waking press itself sounds is heard, a pick's sound or the level's start where that press begins play, started on the waking context and sounding as the context comes to run.
