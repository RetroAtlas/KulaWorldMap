# The tools

Dependency-free Python 3, standard library only.
`oxipng` is used to compress images where it is on PATH, and the `.js` tools run under Node, `ogcard.js` and `icons.js` with Playwright.
Every tool that reads the disc takes it from `$KULA_DISC`, a raw 2352-byte-sector `.bin` image, which is never committed.

A tool that reads a release's disc takes its image from `--disc`, else from `$KULA_DISC`, `$KULA_DISC_EU` or `$KULA_DISC_JP` by the release, and refuses one whose boot line names another release's executable.

What each tool does is said at its head, with its commands where it takes a switch.

The build does not write the worlds' atlases:
`python3 tools/kula_tex.py` does, and the build cuts another release's sheets against the committed atlases, so where a change alters them `kula_tex.py` runs first.

A figure many instructions work out between them is read by running them:
`Machine` in `tools/mips.py` runs a routine of the executable, or its code from one address to another, over the console's memory and none of its other hardware, so code that waits on the disc, the screen or the pad does not get through it.

A release's map, `tools/maps/<id>.json`, says where each instruction the readers match on the US executable stands on that release's executable.
`python3 tools/kula_map.py --release <id>` writes it from the two executables and the hand table, `tools/kula_map_hand.py`, after a change to the rows a reader lists or to the hand table and before the build.
What the aligner, `tools/kula_align.py`, and the hand table do not settle between them, such as an instruction with no place or a value that stands in no relation to the US value, stays in the map as its pending rows, and the map is not finished while it has any.

`python3 tools/kula_build.py --all` runs every release whose variable is set, the US first, since the other two are written against its data.

The build's US run holds every committed map to its own readings, the US value of every keyed row against what the US executable reads at the row's address, and stops at the first that differs, naming it.
A row a reader has gained, which the map does not have, passes that run and stops the first run that reads the release's executable through the map.

A map that still has pending rows is held the same way by the rows it has, its pending block passed over.

A map that still has pending rows is not read through, the release's run saying so, since the build never ships a table read through an unfinished map, which the readers' own runs refuse.

The run keeps instead the four readings of the executable its meshes are read with and the motion and skins records the release's committed file carries, laid over the US ones as the viewer lays them, so a rebuild after a US reading changes leaves the release's own numbers standing and only a key or an entry the committed record lacks is the US one.

It stops where no committed file carries the readings and both records, where a kept key or entry is one the US table lacks or is not shaped as the US one, as an entry written whole before a reading added a key to it would be, and where the kept motion table and the rules disagree on a reading both readers make.

The Simon rooms of a release whose map has pending rows are the committed rooms, as with no map, so one of that release's rooms that differs from the US room is refused.

The end screen's words are pictures, so the word the hand table gives a pair of them is read by eye, off the PNG `python3 tools/kula_map.py --words <id> <dir>` writes, and the digest the map keeps beside the word holds the pictures and not the word.
