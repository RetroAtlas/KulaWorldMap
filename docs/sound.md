# The sounds

This document reads the game's sound bank, `/HIRO/HIRO.SFX`, as the game loads it and the SPU plays it: the file's header, the blocks of each sample and how the SPU decodes them, and the two shapes a sample takes, a one-shot and a loop; and then the executable's side of it: the voices the loader lays the samples out as, the pitch the library gives a note, the sound call that plays a sound's number on one of the voices, and the helpers that follow, lower, cut and free them.

Every figure of the bank is measured on the discs with `tools/kula_sfx.py`, which reads the US disc's bank unless `--release` names another, and its `--check` holds that disc's bank to the readings below.

Every figure of the executable's is `tools/kula_motion_sound.py`'s, which `python3 tools/kula_motion.py` prints with the address each is read at, the US disc's unless `--release` names another, and composes into the motion table's `sound`, which the build ships for each disc ([tools.md](tools.md)).

```bash
python3 tools/kula_sfx.py                        # each sample: its offset, blocks, note word, shape and seconds
python3 tools/kula_sfx.py --release jp --check   # the Japanese disc's bank held to the readings, the summary alone
python3 tools/kula_sfx.py --wav out/sfx          # each sample as a WAV, into a directory that stands
python3 tools/kula_motion.py --release eu        # the PAL executable's readings, the sound call's among them
```

## The bank

`/HIRO/HIRO.SFX` is the one file of its kind on the disc, 437,916 bytes.

The game's main routine at `0x80040004`, which the start-up code calls once (`0x80069a24`), names it through the namer at `0x8004ccf8` with extension 1, `.SFX` in the table of five at `0x80073504`, into `0x80106000` (`0x8004011c`), and hands it to the loader at `0x8004da5c` (`0x80040130`), that routine's one call, before the same buffer takes the `.GGI` ([ggi.md](ggi.md)), so the bank is loaded once and not per world.

It opens with a little-endian `u32` count, 33, then a pair of `u32` for each sample, the offset of its first byte in the file and its note word, and the samples follow end to end: the first opens where the pairs end, at 268, and each runs to the next one's offset, the last to the end of the file.

A sample is SPU ADPCM, a run of 16-byte blocks: a header byte whose low nibble is the range, 0 to 12, and whose high nibble is the filter, 0 to 4, a flag byte, and fourteen bytes of 28 four-bit samples, the low nibble first.

A block's flags are the SPU's, bit 0 an end, bit 1 repeat and bit 2 a loop's start: after a block with bit 0 set the voice goes back to its loop's start, playing on where bit 1 is set too and with its envelope dropped to nothing where it is not, and no block sets a bit above the three.

The SPU decodes a block's nibbles in order: a nibble `t`, sign-extended, gives `(t << 12) >> range`, to which `(old * f0) >> 6` and `(older * f1) >> 6` are added, two arithmetic shifts with nothing added to round them, and the sum clamped to −32768 to 32767 is the sample, `older` taking `old` and `old` the sample; `(f0, f1)` is (0, 0), (60, 0), (115, −52), (98, −55) or (122, −60) by the filter, and the history runs on from one block into the next.

Every sample opens on a block of sixteen bytes of nothing, which decodes to 28 samples of nothing and leaves the history at nothing, so the blocks after it decode the same whatever the voice held before.

27 of the 33 samples are one-shots, which end on two blocks: one flagged 1, an end without repeat, which the SPU plays and then drops the voice's envelope to nothing, so it is the last block heard, and a last one flagged 7, end, repeat and start, which the voice never reaches; every block before them is flagged 0.

The other six, 11, 12, 22, 23, 27 and 28, loop: block 1 is flagged 6, a loop's start with repeat, the last block 3, end and repeat, and every block between 2, repeat alone, so after the last block the voice goes back to block 1 and plays on, its envelope kept and the decoder's history carried.

A repeat so decodes block 1 from the history the last block leaves rather than from the zero block's nothing, and where block 1's filter is not 0, in five of the six, all but 23, the repeat's first samples come out otherwise than the first pass's.

Every loop's repeat leaves its last block on the history its first pass leaves, so each repeat after the first decodes as the first, and a loop is heard as its first pass and then its repeat over and over.

The note word is the note a sample plays at, its high byte a semitone, and is under 0x8000 on every sample: the loader plays a word with bit 15 clear against a sample note of 0x2400, and the library's routine turns the two into the pitch the voice plays the sample at ("The voices" and "The pitch" below).

The US bank's words are 0x0d00, 0x1900, 0x1f00, 0x2200 and 0x2400, whole semitones, at pitches of 1085, 2170, 3069, 3649 and 4096, 11,681.8, 23,363.5, 33,042.7, 39,287.3 and 44,100 Hz; the PAL disc plays the same words at 1083, 2167, 3049, 3616 and 4096, 11,660.2, 23,331.2, 32,827.4, 38,932 and 44,100 Hz.

`--check` holds a bank to all of it: the pairs end where the first sample opens, each sample opens after the one before it and inside the file and is a whole number of blocks with a note word under 0x8000, its first block is nothing, every filter is 4 at most, every range 12 at most and no flag sets a bit past the three, the end flag stands where its shape puts it and nowhere else, a loop's start at block 1 alone, and a loop's repeat leaves its last block on its first pass's history.

It stops at the first sample that does not hold, naming it and, where a block is at fault, the first such block, and otherwise prints one line saying the bank holds, with its count and its loops.

`--wav` writes each sample as a 16-bit mono WAV, a loop as its first pass followed by one repeat, to listen to while naming them, at its note's rate by equal temperament, 44,100 × 2^((n − 0x2400) / 3072) Hz to the hertz for a word `n`, which lies within a few hertz of the rate the voice plays it at, and the printout gives each sample's seconds at the same rate.

The PAL disc's bank is the US one byte for byte.

The Japanese disc's is 472,172 bytes and holds 37 samples, the first opening at 300: 0 to 27 and 29 to 32 are the US ones byte for byte and at the same note words, 28 is another sample, a one-shot of 821 blocks at 0x1600, a pitch of 1825, 19,649 Hz, where the US disc's 28 is a loop of 190 blocks at 0x1900, and 33 to 36 are new, one-shots at 0x0700, a pitch of 767, 8,258 Hz.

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

The PAL and the Japanese discs' loaders set the same figures, the Japanese one through a pointer to the record (`SCPS_100.64`, `0x80050ad4`), and their SpuSetVoiceAttr is the US one at addresses of its own.

## The pitch

The note-to-pitch routine is libspu's, in one of two versions by the disc: the tabled version on the US and the Japanese discs, at `0x8006c7d0` and `0x8006f9b8`, and the stepped version on the PAL disc, at `0x8006ce34`; the reader follows SpuSetVoiceAttr's call to it (`0x8006c28c`) on each disc and reads it at its own address, telling the version by its first instruction.

The tabled version adds the two notes' low bytes, carries a semitone at 128 of them and takes the note's high byte with the carry less the sample note's as the semitones, split into octaves of 12 toward minus infinity, and the semitone's entry of a table of twelve halfwords times the entry for the sum's bits under the carry of a table of 128, shifted down by 16, is the pitch once it is shifted down by 2 less the octaves with half its last bit added first, or 16383 where that shift is nothing or less (`0x8006c7d0` to `0x8006c89c`).

Its tables lie at `0x800a2998` and `0x800a29b0` on the US disc and at `0x8009e034` and `0x8009e04c` on the Japanese, the same halfwords.

The stepped version counts each note in 128ths of a semitone, its high byte shifted up 7 bits with its low byte added, and takes the note's count less the sample note's: octaves of 1536 of them make the base, 4096 shifted up by those of a note above, or down by those of a note under and one more where it does not end on an octave, the rest then taken from 1536, the base kept to a halfword (`0x8006ce34` to `0x8006cec0`).

It then climbs the rest a quarter of a semitone, 32 of the 128ths, at a time: a multiplier that starts at 4155 is taken times 4155 and shifted down by 12 at each quarter, and the base times the multiplier at the quarter the rest reaches, with a 32nd of the way to the next quarter's for each 128th past it, shifted down by 12, is the pitch, at most 16383 (`0x8006cec4` to `0x8006cf5c`).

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

Once the voice is keyed on, the call turns its reverb on where the lethargy pill's mode word at `0x800a572c` stands and off where it does not, through SpuSetReverbVoice at `0x8006b510` (`0x8004e104` to `0x8004e128`), so a voice keyed on while the pill lasts is sent to the reverb for as long as it sounds; the map plays no reverb.

The PAL disc's call and table are the US ones at addresses of their own (`SCES_010.00`, `0x8004eb6c`).

The Japanese call takes numbers under 130 through a table at `0x80075f48`, its routine laid out otherwise with the same arithmetic (`SCPS_100.64`, `0x80050d30`): the table names no sample at 115, where the US's names 28, and names 28 at 118 and 33 to 36 at 119 to 122, where the US's names none or has ended.

## The helpers

`0x8004e2b8` follows a tagged voice: it finds the voice whose tag it is handed and sets its two sides again from the level the call kept and the position it is handed, by the call's fall-off, both shifted down by 1, never reading the swap word, so a followed sound plays at its full level until the first follow and at half after it (`0x8004e2f4` to `0x8004e474`).

`0x8004e560` lowers a tagged voice's two sides by 200 a call, no lower than nothing, writing the left into the right side and the right into the left; its one caller is the world-loading loop's fade (`0x8003fed8`), outside a level (`0x8004e584` to `0x8004e664`).

`0x8004e690` cuts a tagged voice, freeing its entry and keying it off, `0x8004e730` does so to every voice that sounds and whose tag is not 0, and `0x8004e7e8` to every voice that sounds (`0x8004e6b0` to `0x8004e718`, `0x8004e74c` to `0x8004e7a8`, `0x8004e804` to `0x8004e848`).

A press of Start, which asks the pause, and the outcome's first frame cut the tagged voices (`0x800371dc`, `0x80041ba0`), so every tagged voice stops as a level pauses or ends while an untagged one rings on, and every voice is cut once the level's loop returns (`0x8004069c`).

The reaper at `0x8004e18c`, which the level's loop runs once a pass (`0x80040ca4`), reads every voice's key status: it frees a voice that is off, keys off one keyed on whose envelope has ended, status 3, and silences and frees one keyed off whose envelope is on, status 2, writing nothing into both its sides (`0x8004e1b4` to `0x8004e26c`).

It reads that voice's sample word back after freeing it, so it writes the sides through the record before the first, its mask of the two sides keeping the write to the voice's volume and the right voice silenced all the same (`0x8004e228`, `0x8004e230`, `0x8004e268`).

So a one-shot's voice is free two passes after its sound ends, keyed off on the first and freed on the second, and a voice cut falls silent on the reaper's next pass, the envelope's release never moving it, and is free at once, the cut having freed its entry; the motion table ships the three as `sound.passes`.

On the Japanese disc the cuts key a voice off and free nothing, leaving its entry to the reaper, which reads the sample word before it frees it, silences the voice through its own record and passes over one whose entry names no sample, so a voice cut is free with its silence (`SCPS_100.64`, `0x80051a34`, `0x80051aac`, `0x80051b30`, `0x800510cc`, `0x80051170`).
