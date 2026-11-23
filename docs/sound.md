# The sounds

This document reads the game's sound bank, `/HIRO/HIRO.SFX`, as the game loads it and the SPU plays it: the file's header, the blocks of each sample and how the SPU decodes them, and the two shapes a sample takes, a one-shot and a loop.

Every figure here is measured on the discs with `tools/kula_sfx.py`, which reads the US disc's bank unless `--release` names another, and its `--check` holds that disc's bank to the readings below.

```bash
python3 tools/kula_sfx.py                        # each sample: its offset, blocks, note word, shape and seconds
python3 tools/kula_sfx.py --release jp --check   # the Japanese disc's bank held to the readings, the summary alone
python3 tools/kula_sfx.py --wav out/sfx          # each sample as a WAV, into a directory that stands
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

The note word is the note a sample plays at, 256 to a semitone, and is under 0x8000 on every sample: the loader at `0x8004da5c` plays a word with bit 15 clear against a sample note of 0x2400, so a word `n` plays its sample at 44,100 × 2^((n − 0x2400) / 3072) Hz, by equal temperament.

The US bank's words are 0x0d00, 0x1900, 0x1f00, 0x2200 and 0x2400, rates of 11,680.6, 23,361.2, 33,037.7, 39,288.6 and 44,100 Hz.

`--check` holds a bank to all of it: the pairs end where the first sample opens, each sample opens after the one before it and inside the file and is a whole number of blocks with a note word under 0x8000, its first block is nothing, every filter is 4 at most, every range 12 at most and no flag sets a bit past the three, the end flag stands where its shape puts it and nowhere else, a loop's start at block 1 alone, and a loop's repeat leaves its last block on its first pass's history.

It stops at the first sample that does not hold, naming it and, where a block is at fault, the first such block, and otherwise prints one line saying the bank holds, with its count and its loops.

`--wav` writes each sample as a 16-bit mono WAV at its note's rate to the hertz, a loop as its first pass followed by one repeat, to listen to while naming them.

The PAL disc's bank is the US one byte for byte.

The Japanese disc's is 472,172 bytes and holds 37 samples, the first opening at 300: 0 to 27 and 29 to 32 are the US ones byte for byte and at the same note words, 28 is another sample, a one-shot of 821 blocks at 0x1600, 19,644.3 Hz, where the US disc's 28 is a loop of 190 blocks at 0x1900, and 33 to 36 are new, one-shots at 0x0700, 8,259.4 Hz.

Samples 33 to 36 set flag 4, a loop's start alone, on block 1, which changes nothing they play, since they end on the 1 and the 7 of a one-shot.
