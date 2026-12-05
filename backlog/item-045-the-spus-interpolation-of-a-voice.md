# 45. The SPU's interpolation of a voice

## What and why

The SPU plays no decoded sample as it stands: each sample a voice puts out, at 44,100 Hz, is the four decoded samples its pitch counter last reached, weighed by a Gaussian table of 512 words that psx-spx gives under "4-Point Gaussian Interpolation", indexed by bits 4 to 11 of the counter, at every pitch.

The four weights sum to a little under 0x8000 at every index and pass the sample as through a low pass: over the indices a voice off the sample note runs through, 3.3 dB down at a quarter of the sample's own rate, 7.5 dB at three eighths and 13.9 dB at its half.

A voice on the sample note reads index 0 alone, three weights of 4807, 22963 and 4871 of 0x8000, which stand 3.1 dB down at 11,025 Hz and 7.8 dB at 22,050 Hz.

The map lays a sample's buffer as decoded and plays it at a playback rate (`bufferOf` and `voice` in `public/js/viewer/ui/audio.js`), so the browser's own resampler makes the pitch, which "What the map plays" in [docs/sound.md](../docs/sound.md) declares.

Over the US disc's bank the SPU's interpolation takes 3.2 dB off a coin's take as a whole, 3.1 dB off a key's take, 3.4 dB off fire's loop and 0.1 dB off a landing.

A linear interpolation of the decoded samples takes 2.0 dB off fire's loop, and off the two takes, which stand on the sample note, 1.9 dB in a context at 48,000 Hz and nothing in a context at 44,100 Hz, and a resampler that keeps a sample's band whole takes nothing off any of them.

So the map plays the two takes and fire's loop 1.3 to 3.4 dB louder than the game does, and brighter, by an amount that turns on the browser's resampler and on its output's rate.

The figures are of one run of the SPU's arithmetic in integers over sines and over the bank as `tools/kula_sfx.py` decodes it, with psx-spx's table, which the repository does not hold, so no command here takes them again, and which resampler a browser runs was measured in none.

## Sketch

Keep the table beside the decoder as a figure of the hardware read off no disc, as `public/js/viewer/reverb.js` keeps the taps of the reverb's interpolation, with a unit test holding it to psx-spx's table written out, as `tests/unit/reverb.test.js` holds those taps.

Lay each sample through it once, as it is first decoded, at twice the sample's rate: for each decoded sample the table's output at index 0 and at index 128, into a buffer of twice the length at twice `sound.rate`, played at the playback rate it plays at today.

The table weighs a sample the same way at every pitch, so one buffer serves a sample at its note and at the semitone under it a tag lowers it to, and a voice on the sample note in a context at the SPU's rate reads the index 0 samples alone, the SPU's own output.

The decoder and its vectors stay as they are, the table a step after them, and a unit test holds the laid samples to vectors run in integers as the SPU runs them, as `tests/unit/adpcm.test.js` holds the decoder.

A loop's two points stay whole samples, each twice what it was, and so does every other place in a buffer the page counts in decoded samples, where a draw starts a late voice and where a preview's first pass ends among them.

The four weights must be carried round every loop's seam: the samples a repeat opens on are laid from the three before them, which on every pass after the first are the last three of the repeat.

The decoder holds a repeat to the two words of history its first pass leaves, where the weights reach a third, so the bank's check would hold the third too, or the seam be laid twice.

On the six loops of the US disc's bank the first pass and the repeat end on the same three samples (by the same run).

## Ruled out

Laying each sample at its pitch into a buffer at 44,100 Hz played at a rate of 1, the SPU's output sample for sample: no loop's repeat is a whole number of output samples at its pitch, fire's 36,344 samples coming to 68,601.39 at a pitch of 2170, so the counter's phase differs on every pass and a loop laid once is an approximation of its own.

That way every count in decoded samples would be scaled by 4096 over the pitch too, and the clock's tick would need a second buffer for the semitone its tag lowers it.

## What stands in the way

Twice the rate leaves the browser's resampler a remainder that is known for no engine.

Read by a linear interpolation, the laid buffer comes out under the SPU's voice off the sample note, by 0.1 dB at an eighth of the sample's rate, 0.45 dB at a quarter, 1.0 dB at three eighths and 1.75 dB just under its half, where the map today stands 0.4, 1.5, 3.3 and 5.8 dB over it (by the same run).

A sample on the sample note in a context at a rate other than the SPU's rate, 48,000 Hz the commonest, fares worst at its top: the SPU's voice stands 7.8 dB down just under half the sample's rate, the laid buffer read linearly 15.0 dB down, and the decoded samples read linearly, as the map plays them today, 7.5 dB down.

As a whole the laid buffer still comes nearer there: a coin's take 0.7 dB under the SPU's voice and a key's take 0.65 dB under it, where today each stands 1.3 dB over, and fire's loop 0.3 dB under it where today it stands 1.4 dB over.

So the mend wants each engine's resampler heard first, in Chromium, Firefox and WebKit at 44,100 Hz and at 48,000 Hz, and its gain weighed against a decoded bank of twice the size in memory.
