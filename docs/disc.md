# The disc

What the disc holds for writing a level back onto it, reading by reading, with what each rests on:
the image and where its room is, how a sector is built so that a console takes it as pressed, and the packs, with how a level goes into one and how a patch carries it.

Every figure here is measured on the NTSC-U image under `$KULA_DISC`:
by `tools/kula_sector.py`, whose `--check` rebuilds the disc's own sectors and compares, by `tools/kula_place.py`, which puts a level into a pack on a copy of the image, and by `tools/kula_patch.py`, which writes the result out as a patch;
the unit tests hold the readings to the disc wherever it is present.

The PAL image under `$KULA_DISC_EU` and the Japanese image under `$KULA_DISC_JP` were measured the same way, by the same tools, and their figures stand under "The image" and "The packs" where they differ from the NTSC-U image's figures.

[level-format.md](level-format.md) is the level inside a pack, and [editor.md](editor.md) how a level is written from its fields.

## The image

The image is 257,795,664 bytes, which is 109,607 sectors of 2352 bytes and nothing over, one Mode 2 data track, so the cue sheet is the three lines `tools/kula_warp.py` writes beside a copy.

Every sector of the 109,607 opens with the twelve-byte sync, carries its own address in the header as minutes, seconds and frames in BCD counted from the two-second pregap, so sector 1002 reads `00 15 27 02` and the last, 109606, `24 23 31 02`, and has 2 for its mode;
both copies of the subheader agree on every sector of the NTSC-U and PAL images.

On the Japanese image under `$KULA_DISC_JP` one sector of an ending movie, 86762 in `/XA/170_320.IKI`, carries two different copies of its subheader, `01 ef 14 a0` and `01 8f c8 12`, with an EDC and an ECC that are those of its bytes, which `tools/kula_sector.py --sweep` reports and passes over.

The primary volume descriptor is sector 16:
type 1, `CD001`, system and application identifier `PLAYSTATION`, a volume identifier of 32 spaces, a volume space of 109,607 blocks of 2048 bytes, and no Joliet descriptor after it, so every file has exactly one directory record.

Sector 17 is the terminator, 18 to 21 the two path tables with their copies, 22 the root directory and 23 `SYSTEM.CNF`, which boots `cdrom:SLUS_007.24;1`, the executable at 24 to 321.

Sectors 0 to 15 are the system area: 0 to 3 empty, 4 to 11 the licence data, and 12 to 15 Form 2 sectors with nothing in them.

42 files lie in twelve directories of one sector each:
the root at 22, `/XA` at 3946, and the ten worlds, HIRO at 322, ARCTIC 1012, ATLANT 1340, COWBOY 1675, FIELD 1991, HAZE 2321, HELL 2645, HILLS 2971, INCA 3293 and MARS 3616.

The data files lie in address order with no gap between them but the directory sectors:
each world's directory stands between the last pack of the world before it, or for HIRO the executable, and its own first file, its artwork in every world but HIRO, whose sound bank and meshes come first, so `COPYCAT.PAK` ends at 1011, ARCTIC's directory is 1012 and `ARCTIC.TGI` begins at 1013.
A pack is therefore followed at once by the next file or by a directory, and cannot grow past the sectors it has.

The PAL and Japanese images lay each world's files alphabetically behind its directory, so a world pack precedes its artwork there and its finals pack follows it, where the NTSC-U image puts the packs last, behind the artwork.

So each world's directory, `/XA` and the room lie at other sectors on those two images.

A directory record holds a file's extent and size in both byte orders, little-endian at 2 and 10 and big-endian at 6 and 14, and the two agree on every record of the disc.

The one room on the disc is `/3.00`, the last file: 31,752,000 bytes at sector 93953, 15,504 sectors whose user data is zero on every one, and a name the executable never spells.

After it, sectors 109457 to 109606 are the track's postgap, 150 sectors with a sync and a header and zero from the subheader on, which is also what the EDC and ECC of nothing come to, so they check as they stand.

Of the 109,607 sectors, 31,601 are Form 1 and 78,006 Form 2.
The Form 1 sectors are every data file, `/3.00`, the system area but for four sectors, the postgap, the picture frames of the two video streams and the empty sectors of the interleave in three of the music files and the logo stream;
the Form 2 sectors are the four music files' XA audio, the sound of the streams and those four sectors of the system area.

A Form 2 sector carries 2324 bytes of data, no ECC, and an EDC at 2348 over bytes 16 to 2347, which is a Form 1 sector's CRC over a longer span and checks on all 78,006.
Nothing here writes one.

The three images side by side, each figure read off its own image:
the sectors, the volume descriptor's creation date, the executable the boot line names and the sectors it lies at, the Form 1 and Form 2 sectors, the root and `/XA` directory sectors and the room's sector.

The twelve directories of one sector, the 21 pack paths, the offsets of the packs' records inside their directory sectors and the room's 31,752,000 bytes are the same on all three.

| disc | sectors | created | boots | Form 1 | Form 2 | root | `/XA` | `/3.00` |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Roll Away, SLUS-00724 | 109,607 | 1998-11-03 | `SLUS_007.24` at 24 to 321 | 31,601 | 78,006 | 22 | 3946 | 93953 |
| Kula World, SCES-01000 | 108,471 | 1998-06-24 | `SCES_010.00` at 24 to 318 | 29,444 | 79,027 | 22 | 4040 | 92817 |
| Kula Quest, SCPS-10064 | 136,980 | 1999-04-01 | `SCPS_100.64` at 3652 to 3941 | 55,553 | 81,427 | 22 | 3943 | 121326 |

On the Japanese image the executable lies after the last pack, `/MARS/MARSFI.PAK` at 3651, with `SYSTEM.CNF` at 3942 behind it, where the other two images put `SYSTEM.CNF` at 23 and the executable from 24.

## The sector

Every data sector of the disc is a Mode 2 Form 1 sector, whose layout, EDC and ECC the head of `tools/kula_sector.py` gives, and the tool's `--sweep` rebuilds each of the NTSC-U image's 31,601 bit for bit from its address, subheader and user data alone.

The subheader's file, channel and coding are 0 on every sector outside `/XA`; the files in it use file 1 and channels 0 to 3, with coding 1 on the audio.

The submode is `0x08`, data, on an ordinary sector of a file and `0x89`, data with end of record and end of file, on the last sector of every file outside `/XA`, of every directory, and of the terminator, the path tables and the root, 53 in all;
the volume descriptor alone has `0x09`.

The streams' picture frames carry `0x48`, real-time data, and `FINAL.STR` ends on `0xC8`;
`0x00` is on 5,696 sectors, the postgap's 150 sectors and the rest inside three of the music files and the logo stream, the empty sectors of their interleave.

Among the Form 2 sectors `0x64` is the audio, `0xE4` the last sector of each of the music's channels and of the logo's sound, 17 in all, and `0x20` the four empty sectors of the system area.

**A pack runs on `0x08` and ends on `0x89`**, on all 21, 85 sectors in all, so a pack of one sector is one `0x89` sector; the unit tests hold this to the disc.

An emulator passes a sector on whatever its parity says and a console's drive does not, which is why every sector the tools write is rebuilt whole.

## The packs

Each release's file under `public/releases/` carries the layout of its disc as `packs`:
where `/3.00` lies, and for each of the 21 packs where it lies, its size, the bytes its sectors hold and the length of each record, as stored and recompressed at level 9.
What a pack leaves of its last sector is its slack; `INCA.PAK` fills its sectors exactly and has none.

On the PAL and Japanese images the 21 packs lie at other sectors but one, the PAL image's `HIROFI.PAK` at the NTSC-U image's sector 1008.

Seven packs differ in size between the images, four on the PAL image and five on the Japanese, `MARS.PAK` and `HELL.PAK` among both, and eighteen slots' records differ, five on the PAL image and thirteen on the Japanese, which are the slots whose levels differ.

The Japanese image's `FIELD.PAK` is 12,072 bytes in six sectors, a capacity of 12,288, where the NTSC-U image's 12,347 bytes take seven;
every other pack has the same capacity on the three images, so the Japanese packs take 84 sectors to the other two's 85.

## The pack, written back

A pack is written back as the disc lays it out, in the layout the head of `tools/kula_pak.py` gives.

The padding between a pack's names and its records is the one thing the disc fills with leftovers, a few bytes of a name's text on some packs and zeros on others, and nothing reads it, so the writer pads with zeros;
with that one allowance, `kula_pak.pack` reproduces every pack of the disc from its names and records, and the unit tests hold it to all 21.

The game never reads a name, so what a slot is called is for the next reader of the pack.

A level placed in its slot's own bytes keeps the slot's name, since nothing else of the pack moves.
A pack rebuilt or moved names the slot after the level's title, in upper-case ASCII and no longer than the name it replaces, or keeps the old name where the title gives nothing;
the length rule keeps the name table from growing, so that how much room a slot has is a matter of the records alone and a fit worked out from the table's sizes is never optimistic.

## The look of a place

The game goes by the world and the slot it is in for a level's number, for what a lost ball costs and for a save, and by the world alone for what the level looks and sounds like:
its artwork, the sky among it, the ball, the sun, the lights of the exits, the teleporters and the switches, the colours a bonus level's blocks go through, and the music.
So a level in another world's slot shows that world's look, unless the program is changed.

Each release's file carries as `program` what a patch writes over that release's executable to give every place of the campaign a look of its own, which `tools/kula_looks.py` works out from the executable and whose head says how the routines go about it:
where the table lies in the executable's file, each stretch of code with where it goes, and the check of what the disc has under them.

The table holds a byte for each place, the number of the world whose look it shows, twenty for each world's pack and then two for each world's finals, then the place the game ends at and the look on show.

A change of look takes a load, as a change of world does, between levels and never within one.

On the Japanese disc the ball is the one the player picked, in every world, so there no look changes it.

The Simon rooms have no place in the table, since each is played in the world whose turn it is.

**The game ends at a place** as it ends past LEVEL 150: the movie, the scores, which name the place come to, and the title, with the arcade counted as finished, which opens the finals.
A bonus level the last level leads to is played first, and the end follows it won or lost.

The offer to save comes before the end does, so a save made after the last level is an ordinary save of the next one, and a game loaded from it goes on with the disc's own levels.

The scores name LEVEL 151 for any place of the last world, since they read the end of that world as the end of the arcade.

## Placing a level

A level arrives as a zlib stream of the file [editor.md](editor.md) writes, deflated at level 6 as the disc's own streams are, and goes into a slot by the first of three paths that fits, each a reading of how the game reads a pack.

The game loads a pack by its directory record's size, reading `(size >> 11) + 1` sectors into a 32,768-byte buffer, and takes a record from the buffer by the offset and size the table gives, so a record's bytes beyond its size and a pack's bytes beyond its size are never read.

**In place**, when the stream is no longer than the record it replaces: the stream is written over the record's first bytes, the table's size for the slot is set, and nothing else moves.
The bytes the old record had past the new one are left as they were.

**Rebuilt**, when the pack laid out again fits the sectors it has:
first with the other records as they are, then, when that overflows, with the other records recompressed at level 9, which the game's inflater takes like any other zlib stream and which wins bytes, 505 to 951 a world pack.
The rebuilt pack is written over the pack's own sectors with zeros to the end of the last, as the disc's slack is, and the directory record's size is rewritten in both byte orders where it changed.

A rebuilt pack carries the game's other levels, recompressed where that is what made room, so a patch of it carries them too.
The sectors written are the ones the pack then occupies, which are the sectors it had but in one case:
a shorter name can take the table under a sector boundary, and the pack then ends a sector early, with the sector past its new end left as it was, named by nothing, as a moved pack's old sectors are.

**Moved**, when even that does not fit:
the pack is written into the first run of zero sectors in `/3.00`, the one file on the disc whose sectors are free, that holds it with a clear sector on either side, and the directory record's extent and size are rewritten.

The sector after the pack is kept clear, since the game reads one sector past a pack whose size is a multiple of 2048, and the sector before it where the run is not the head of the file, so that a second pack moves in behind the first and neither reads into the other;
the move is refused where no such run is left.
A pack is never longer than 32,767 bytes on any path, the most the buffer takes with the sector the game reads over.

Written back from their fields, 224 of the disc's 230 levels go into their own slot in place;
six come out a few bytes longer than the disc's stream, BONUS 30 by 82 since its pickups are renumbered, and rebuild their pack, LEVEL 33 recompressing INCA's world pack, which has no slack at all.

**Several levels** go onto the disc as one patch.
Each is placed over the image as the earlier ones left it, in the order given.

The page works a fit out from the layout of the chosen disc alone before it has the image, so an image whose packs are not the disc's packs gives another fit when it is read, and that one is the truth.

**The looks and the end** are written once every level is placed.
A level's place takes the look of the level's own world, and every other place keeps the look the image shows there.
The end is set where the levels fill the campaign from LEVEL 1 on with none left out, to come after the last of them or not at all, and elsewhere the image keeps the end it has.

The executable is written only where that changes what it shows, the sectors that differ each rewritten under its own subheader, so the patch of levels that lie in their own worlds, with no end asked for, is the levels alone.
An executable that is neither the release's own nor one a patch has written is left as it is, with a warning where a look or an end was asked for.

## What changes on the disc

A placement is a list of sectors, each built whole with its address, subheader, EDC and ECC, and written only where it differs from the sector the image has.

The image is known by its structure and by the release its boot line names, and never by a hash, so that a sector count that release does not have, or a boot line that names none of the three, is a warning rather than a refusal.

## The patch

A placement's sectors are what a patch carries, in either of two forms, each worked out against the original image.
Both describe the changed stretches alone, a stretch being a maximal run of bytes that differ between the original and the patched image, so the sync and header of a written sector, which never change, are left out, as is any byte that happens to agree.

**PPF 3.0** is the PlayStation convention.

The file opens with `PPF30`, the version byte 2, fifty bytes of description padded with spaces, which here is `Kula World Map: ` and the level's title, or the titles of several joined by commas, cut to fit, the image type 0 for an image of 2352-byte sectors, the block check flag 1, the undo flag 0 and a zero;
then the block check, the 1024 bytes of the original image at offset `0x9320`, 32 bytes into sector 16, which is the volume descriptor from its system identifier `PLAYSTATION` on;
then the records, each an eight-byte little-endian offset into the image, a one-byte length from 1 to 255 and that many bytes, one record per changed stretch and a stretch longer than 255 bytes split into several.

**VCDIFF**, the format of xdelta, is written as xdelta3 decodes it, with the header `D6 C3 C4 00` and a header indicator of 0, so no secondary compression, no code table and no application header, then one window per 8 MiB of the image, 31 for the disc.

xdelta3 checks the Adler-32 of every window and that the delta encoding's length counts everything after it, and the encoding is one that xdelta3 and Rom Patcher JS decode.

The PPF's block check says whether an image is the one the patch was made for, read by one slice; a VCDIFF has no such check, so a stretch that does not apply is what says so.

**How an emulator applies a PPF.**
DuckStation reads a patch named after the image it loads, with `.ppf` in place of the extension, from the image's own directory, and only while Apply Image Patches in its console settings is on, which it is not by default;
it lays each record over the sector it falls in and leaves EDC and ECC as the patch has them.

PCSX-Redux reads the same file by the same name with nothing to turn on.

ePSXe and PCSX-ReARMed read it from their patches folder under the game's serial, `SLUS_007.24`, `SCES_010.00` or `SCPS_100.64` for the disc the image's boot line names, with no extension.

Mednafen, Beetle and RetroArch apply no patch to a disc image and take the patched copy instead, which plays everywhere and can be burned, since every sector it carries is built whole.
