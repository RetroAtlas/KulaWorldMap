# The level editor

What the editor's files hold and what its writers put on the disc, reading by reading, with what each rests on.

The project file is the editor's permanent record of a level and this document is its specification, so that a reader outside this repo can read one;
the level file is the game's own bytes, and the rules for writing it from a project are here, with what a reader of any file the game would load goes by and what it leaves behind, which words the game never reads, and what holds both writers to the disc.

[level-format.md](level-format.md) is where the readings of the game's file come from, and `tools/kula_kwl.py` is the Python writer every figure here was measured with.

## The project file

A project is a JSON document in UTF-8, a byte-order mark passed over, with the extension `.kula.json`.

It spells the game's own structure in the game's own numbers: cells are lattice coordinates with `z` counting down, kinds and types are the numbers the game uses, faces are the game's six faces.

```json
{
  "format": "kula-world-level",
  "version": 1,
  "title": "Spiral",
  "author": "",
  "notes": "",
  "world": "HIRO",
  "into": "/HIRO/HIRO.PAK#0",
  "from": "/HIRO/HIRO.PAK#3",
  "time": 99,
  "hidden": false,
  "invisibleFromAfar": false,
  "simon": false,
  "circuits": { "1": "off" },
  "blocks": [
    { "cell": [17, 12, 17], "kind": 0, "faces": { "0": { "type": 30, "facing": 3 } } },
    { "cell": [17, 13, 17], "kind": 0, "faces": { "0": { "type": 37, "variant": 2 }, "5": { "type": 5, "facing": 4, "variant": 1 } } },
    { "cell": [17, 14, 17], "kind": 2 },
    { "cell": [20, 12, 17], "kind": 6 },
    { "cell": [21, 12, 17], "kind": 7, "phase": 1 },
    { "cell": [10, 12, 17], "kind": 5, "far": [10, 16, 17], "length": 2, "speed": 30 },
    { "cell": [10, 20, 14], "kind": 8, "far": [14, 20, 14], "colour": 3 }
  ]
}
```

| key | meaning | default on read |
| --- | --- | --- |
| `format`, `version` | the marker `kula-world-level` and the integer 1; a reader refuses any other marker | the marker is required; a `version` that is not a whole number is read as 1 with a line, and a higher one is read with a line saying the file is newer |
| `title`, `author`, `notes` | the author's texts, a title of up to 80 characters and the others of up to 2000; the game never shows them | `""`, and a longer text is cut to its most with a line |
| `world` | one of the ten disc ids, `HIRO`, `HILLS`, `INCA`, `ARCTIC`, `COWBOY`, `FIELD`, `ATLANT`, `HAZE`, `MARS`, `HELL`: the artwork, the ball and the music | `""`, which the checks name as an error and the file opener refuses, and a longer text is cut to 2000 with a line |
| `into` | the target slot on the disc, in the repo's `pack#index` form, a world pack's slot 0 to 19, a finals pack's slot 0 or 1 or the Simon rooms' pack's slot 0 to 9 | none, and a longer text is cut to 2000 with a line |
| `from` | where a template came from, the shipped level's `pack#index` | none, and a longer text is cut to 2000 with a line |
| `fromRelease` | the disc the template came from, `eu` or `jp`, where it was not the US one | none, a `from` without it is a template of the US release, and a longer text is cut to 2000 with a line |
| `time` | the level's time as the file holds it, which each disc's start fills its clock from in its own ticks ([motion.md](motion.md)) | 99 |
| `hidden` | the settings record's type 1: the glass ball and translucent faces | `false` |
| `invisibleFromAfar` | the settings record's `f2` 1: invisible blocks show from afar and fade near the ball | `false` |
| `simon` | the level is a Simon room, played in the game's Simon mode as the rooms of the Copycat pack are, with its world's artwork, no clock and the pad read one move at a time ([motion.md](motion.md)); a copy of a shipped room carries it, and a level with a key plays as an arcade level whatever the flag, which stays stored and inert until the key goes | `false` |
| `circuits` | per colour `"0"` to `"3"`, yellow, blue, green, red, `"on"` or `"off"`; a colour not named starts on | `{}` |
| `blocks` | the sparse lattice, one entry per placed cell | `[]` with a line where it is missing or not a list |

A block is `cell`, three coordinates each 1 to 32, and `kind`, 0 to 8:
0 plain, 1 fire, 2 ice, 3 invisible, 4 acid, 5 moving platform, 6 crumbling, 7 vanishing, 8 laser;
the settings kind 9 is never a block.

A block of kinds 0 to 4 may carry `faces`, keyed by the game's face numbers `"0"` to `"5"`, top, `+x`, `+y`, `-y`, `-x`, underside, each `{ "type", "facing", "variant" }`.

`facing` is 1 to 4, a quarter turn at a time about the face's inward normal from its first tangent ([level-format.md](level-format.md)), on the types that turn, the teleporter 5, the arrow 28, the two starts 29 and 30 and the captivators 50 to 53 and 56.

A wandering ball or a corkscrew with no facing heads as 1 does, which is how the disc leaves most of them, since the captivators' routine turns for a word of 2, 3 or 4 alone ([motion.md](motion.md)), as do the two stars and the wheel, whose heading comes through the same routine, and so does what the start's routine turns, the starts and the teleporter, which turns for the same three words.

The hazards routine lays the arrow's way from its facing by the rule the start follows ([motion.md](motion.md)), and a facing of 0 heads as 1 there as it does for the starts, so every reader of this repo reads a facing of 0 on a type that needs one as 1, with a line saying so.

Every type that turns needs one but the wandering ball 53 and the corkscrew 56, and a project's reader takes a facing that is missing where one is needed as 1 too, with a line.

`variant` is what the type's one varying field holds, the colour 0 to 3 of a teleporter 5 or a switch 9, the tier 2, 1, 0 of a coin 37 for bronze, blue, gold, the cut 0, 1, 2 of a gem 36 for blue, green, red, and the phase 0 to 3 of the moving spikes 11 and the corkscrew 56.

A vanishing block carries `phase`, 0 to 3 on the disc, 4 and 5 accepted as "dims at once".

A platform carries `far`, the other end of its run, `length` in blocks, 2 or 3 on the disc, and `speed`, 30 on the disc, a step the game adds to the position each frame, scaled by 50/60 first on the US and the Japanese discs.
A laser carries `far` and `colour`.
The record's own cell is one end of a span and `far` the other, on one axis, and the span is read from the two whichever is lower.

The writers of this repo write a project the same way, so a diff between two is a diff between levels:
blocks in lattice order, ascending `x`, then `y`, then `z`, which is also the game's record order;
`facing` only on a type that turns and only where the word is not 0;
`variant` on every type that has one, 0 included;
`length` and `speed` always on a platform;
`circuits` holding only the colours that start off;
`from` where there is a source.

**The growth rule.**
Keys are only ever added; a published key never changes its meaning or its type; every optional key has a default on read; a reader ignores keys it does not know.

`version` stays 1 for as long as that holds, which is meant to be forever;
it exists so that a reader meeting a higher number can say the file is newer than it, read what it knows and warn rather than misread it.

**Reading a project file.**
`readProject`, and `read_project` in the tool, refuse a document that does not carry the marker and take everything else, with a report line for every value it could not take as written:

- A key of the wrong type takes its default, so `"length": "3"` is a two-block platform and a `time` that is not a whole number is 99, a whole number being one JSON spells within the 2^53 both readers hold exactly, with or without a point, so a larger one takes the default as a fraction does.
- A platform with no `length` is two blocks long and one with no `speed` runs at 30, and a vanishing block with no `phase` is at 0, none of them with a line.
- A `type`, `facing`, `speed`, `phase` or `time` past the file's word, -32768 to 32767, is the nearest word the file holds, as is a `variant` on a type whose variant has no range.
- A colour or a variant outside its range, or missing, is 0.
- A platform's `length` whose run reaches past the edge from the run's upper end is the most the edge leaves room for, or 1 where it leaves none, and one below 1 is 1.
- A face key that is not one of the six, a second spelling of a face already named, and a face entry with nothing standing there, a type of 0 or below, or one that is missing or not a whole number, are left out.
- Of two spellings of one face the plain one is read, `"5"` over `"05"`, wherever each stands in the file, and of two with zeros ahead of the number the first.
- `faces` on a block of kinds 5 to 8, which carries none, is kept without a line and written back, for the checks to name as an error, and the level file holds nothing of it.
- A colour in `circuits` that is not one of the four is left out, `"01"` among them, since a colour has one spelling, and one that is neither `"on"` nor `"off"` starts on.
- A block is left out where it has no cell of three whole numbers and a kind, where its cell lies outside the lattice, where its kind is not 0 to 8, where an earlier block that was kept stands on its cell, or where it is a span with no far end, or one on its own cell, outside the lattice or along no one axis from its cell, since the writer has no bytes for any of these.
- A key the reader does not know is passed over in silence.

So the reader leaves out only what has no shape the file can hold, keeps everything that has one, and what comes out is a project the level writer writes, with the checks naming what the game would make of it, a cell past the edge, a type the game does not play or a run over the cap among them.

The one such project the writer still refuses is one with so many records that a link or a pickup number runs past the file's word.

## What is never stored, and why

Everything the game derives at load or never reads is left out and rebuilt at every write, so that a file cannot carry a stale copy of it:
- The links between switches, teleporters and lasers (a stale one hangs the game or sends the ball into garbage).
- The pickup numbers (the loader renumbers everything it walks).
- Each device's own state word (a colour turns over as one, so the colour's state is what is stored).
- The header word (unread, [level-format.md](level-format.md)).
- The trailer's cell and two numbers (unread).
- The sixteen never-set words, the extras and the filler words of every slot, the type word of a vanishing block's slots 1 to 5 among them, though the game reads it for a captivator walking one of those faces.
- Record order (lattice order at every write).
- The beam's cells (the loader writes them).
- A span's direction, axis and end order (derived from `cell` and `far`).
- The crumbling block's copy of its own cell.
- The level type (derived from the key count).
- Names, since names change and numbers do not.
- Any id local to one browser, since a file is a level and not a slot in someone's browser.

The mode a level is played in comes from the pack and not from the level:
the game plays a room of the Copycat pack in its Simon mode by where it lies, and a level's bytes have no place for the mode, so the file carries `simon` for the map alone, which is how a level kept outside the pack says it is a room.

## The level file a project means

A `.kwl` is the inflated level exactly as the game loads it, the one form every community tool shares.

`canonical(project)` writes one file for a project and writes it the same way every time, so two writers that agree on the rules below agree to the byte.

**The container.**
The lattice of 39,304 little-endian `u16` cells indexed `x*1156 + y*34 + z`, `0xFFFF` where nothing stands, 0 to 4 for a block of that kind with nothing on it, and `5 + i` for the block carrying record `i`;
a beam's cells and the rest of a platform's run are left empty, since the loader fills them.

Then the header, an `i32` holding the placed-cell count, which the game never reads, and the `u16` record count, which excludes the trailer.

Then the records, 256 bytes each:
every block of kinds 5 to 8 and every block of kinds 0 to 4 with something on a face, in lattice order, then the settings record where `hidden` or `invisibleFromAfar` is set and otherwise no settings record at all, then the trailer.
The file is `78614 + 256 x (count + 1)` bytes long.

**A record** is 128 `i16` words: six slots of sixteen at words 0 to 95, the never-set words 96 to 111 at -1, the extras 112 to 124 at -1, and the cell at 125 to 127.
A slot's words are the kind word, the type, the fields `f2` to `f12`, a pad, `f14` and a pad.
The six slots are the six faces in the order above.

| kind | slot 0 | slot 1 | slots 2 to 5 | extras |
| --- | --- | --- | --- | --- |
| 0 to 4, a bare face | `[K, 0, -1, -1, 0, -1, -1, -1, 0, -1 x7]` | the same with -1 for K | the same | -1 |
| 0 to 4, an object | `[K, type, facing, variant, state, number, next, link, 0, F9, F10, -1, -1, -1, F14, -1]` | the same with -1 for K | the same | -1 |
| 5 platform | `[5, dir, axis, 1, lx, ly, lz, ux, uy, uz, -1 x6]` | `[end, length, speed, -1, 5 + k, -1 x11]` | -1 x16 | words 119 to 121 `512 x cell`, 122 to 124 `256` |
| 6 crumbling | `[6, 1, 512x, 512y, 512z, -1 x11]` | -1 x16 | -1 x16 | -1 |
| 7 vanishing | `[7, 0, phase, -1 x13]` | -1 x16 | -1 x16 | -1 |
| 8 laser | `[8, dir, axis, lit, lx, ly, lz, ux, uy, uz, -1 x6]` | `[-1, 1, -1, -1, 5 + k, -1, colour, next, -1 x8]` | -1 x16 | -1 |
| 9 settings | `[9, hidden, flip, 0 x13]` | 0 x16 | 0 x16 | 0, and the cell `0, 0, 0` |
| 666 trailer | `[666, sx, sy, sz, 0, 0, time, -1 x9]` | -1 x16 | -1 x16 | -1, and the cell `-1, -1, -1` |

`K` is the block's kind in slot 0 and -1 in slots 1 to 5.

A face with nothing on it on a block of kinds 0 to 4 is the bare slot, the form the disc holds on most of its empty faces, and the game tests only its type 0 and its state 0;
the slots a record of kinds 5 to 8 has no use for are -1 throughout, which is what the disc holds in most of them, the rest carrying an editor's leftovers in words the game never reads, but for the type word of a vanishing block's slot, which it reads for a captivator walking that face.

On a level the writers write, the -1 there stops a captivator walking any face of a vanishing block but its top, as a device does, where the disc's leftovers let one over on 16 levels, none of which brings one to such a face ([motion.md](motion.md)).

`dir` is the game's direction from the record's cell to `far`, 0 `-z`, 1 `+x`, 2 `+y`, 3 `-y`, 4 `-x`, 5 `+z`;
`axis` is 1, 2 or 5 for a run along `x`, `y` or `z`;
`l` is the lower end and `u` the upper, lower first on all 160 spans of the disc;
`end` is 0 when the record stands at the lower end and 1 at the upper;
`lit` is 1 where the laser's colour starts on and 0 where it starts off;
`5 + k` is the record's own lattice value, which the platform loader writes over its whole run.

`phase` is the vanishing block's `phase`; `hidden` and `flip` are the two settings; `sx, sy, sz` is the cell of the start the game takes, or `0, 0, 0` with no start; `time` is the project's `time`.

The trailer's cell words are -1, so every file ends `ff ff ff ff ff ff`.

**The words of an object slot by type.**
`facing` is the project's `facing` where the type turns and 0 elsewhere;
`variant` is the project's `variant` where the type has one and 0 elsewhere;
`state` is `f4`, the word the draw (`0x80039280`) and contact walks gate on, so a pickup with 0 there is neither drawn nor collected;
`number` is the pickup's number, below, and -1 on anything else;
`next` and `link` are the links, below, and -1 on anything else;
`f8` is 0, the frame the draw command carries;
`F9`, `F10` and `F14` are the constants the disc holds for the type, which the loader overwrites or never reads.

| type | what | facing | variant | state | F9, F10, F14 |
| --- | --- | --- | --- | --- | --- |
| 1 fire, 2 ice | paint | | | 0 | -1, -1, -1 |
| 4 acid patch | paint | | | 0 | -1, -1, -1 |
| 5 teleporter | device | yes | colour | the colour's state, 1 on or 2 off | 256, 1, 30 |
| 7 exit | device | | | 2 | 500, 1, 30 |
| 8 clock | paint | | | 0 | 256, 0, 0 |
| 9 switch | device | | colour | the colour's state, 1 on or 2 off | 256, 0, 0 |
| 10 boost button | device | | | 1 | 256, 3, 0 |
| 11 moving spikes | hazard | | phase | 1 | 256, 0, 0 |
| 12 spikes | hazard | | | 1 | 256, 0, 0 |
| 26 hidden exit | device | | | 2 | 500, 1, 30 |
| 28 arrow | paint | yes | | 1 | 256, 0, 0 |
| 29 start on a clock | start | yes | | 0 | 386, 1, -100 |
| 30 start | start | yes | | 0 | 256, 0, 0 |
| 31 key | pickup | | | 1 | 386, 1, -100 |
| 32, 33, 34 pills, 35 hourglass | pickup | | | 1 | 386, 2, 100 |
| 36 gem | pickup | | cut | 1 | 386, 1, -17 |
| 37 coin | pickup | | tier | 1 | 386, 1, -100 |
| 38 sunglasses | pickup | | | 1 | 386, 1, -100 |
| 42 hedgehog | pickup | | | 1 | 416, 0, 100 |
| 43 to 47 fruit | pickup | | | 1 | 386, 1, 100 |
| 50, 51, 52 captivators | hazard | yes | | 0 | -1, -1, -1 |
| 53 wandering ball | hazard | yes | | 0 | -1, -1, -1 |
| 56 corkscrew | hazard | yes | phase | 0 | -1, -1, -1 |

A type not in the table is written with state 0 and the constants -1, which is a slot the game skips.

**The links.**
For each colour, the members are its switches and teleporters as `(record, face)` and its lasers as `(record, 6)`, sorted ascending, `M[0]` to `M[n-1]`, and `link(m) = record x 16 + face`.

`next(M[0])` is -1 and `next(M[i])` is `link(M[i-1])`, written to `f6` of a device and to word 7 of a laser's second slot, so the list a switch walks runs down the members from the highest;
every switch's `f7` is `link(M[n-1])`.
The colour's teleporters sorted ascending, `T[0]` to `T[m-1]`, send the ball round one ring, `f7(T[i]) = link(T[(i-1) mod m])`, a lone teleporter naming itself.
This is the rule the disc's switches, teleporters and lasers follow ([level-format.md](level-format.md)), but for the `next` of one of LEVEL 125's two yellow teleporters, which the disc leaves unlinked and nothing walks.

**The pickup numbers.**
Walking the records in order and the faces 0 to 5 of each, the fourteen pickup types, 31 to 38 and 42 to 47, take `f5` of 0 to n-1 and every other slot -1.

**Undefined bytes.**
A project has no level file, and `canonical` raises rather than invent one, where a cell is not three coordinates in 0 to 33, two blocks stand on one cell, a kind is not 0 to 8, a face key with something standing under it is not an integer or names a face outside the six, one face of a block is named twice, as `"5"` and `"05"` do, a span has no far end or one outside 0 to 33 or runs along no one axis, a platform's length runs past the lattice from the run's upper end or is below one, a laser's colour or a device's variant is not one of the four, or any word is asked for more than -32768 to 32767, the file's range, as a time or a platform's speed can;
both writers refuse each with one sentence, and `validate` names each of these as an error first.

## Reading a file the game would load

`read_kwl(blob)` reads what the game reads and repairs what the lattice contradicts, and tells the caller what it did in a report, a line per repair and a line per value it kept that an author should know of, with the count of the repairs alone beside it.

The game walks the lattice by value and the records by the count, so the lattice is the authority for where a block is and which records exist;
the community's files break the parser's rules in ways the game shrugs off, so only one thing is fatal, a length that is not the lattice, six bytes and whole 256-byte stretches.

The level written back does not take these from the file, whatever they hold:

- A span's direction and axis words, which are never read.
- The order of its records, which are written back in lattice order, and the report says so where the order decides play:
  where the file holds captivators, whose dice follow the walk order, or several starts, of which the game takes the last.
- The pickup numbers, the links, the filler words and the header word, which are never read;
  where the file's wiring in play, the slots each switch's list reaches and the place each teleporter leads to, read as the cells and faces they name, is not what the colour rule's wiring gives, as a community file left unwired or wired by hand is, the report says the level written back follows the colours;
  a link word nothing walks, a teleporter's next on a colour with no switch, is not compared, since the community's viewer does not carry it.

## What the game would make of a project

`validate(project, hides)` returns findings, each a level, a text and where it is, a cell and perhaps a face; errors are what the game would mishandle, warnings what an author should know.

The page and the tool give one reading of every project a reader gives them, in the same sentences but for ` s` after the number in the tool's sentences on a time;
a document handed to the checks without a reader, which no path of the page or the tool takes, may read apart where a value has a shape no reader passes on.

The rules below are those that rest on something the game does which the rule alone does not say; `validate` holds the others too.

**Errors.**

- A device, 5, 7 or 9, or the moving spikes 11 on a block that is not plain, since the glow loader and the spikes' init take kind 0 alone.
- A platform longer than 4 blocks, since the loader keeps the faces of its blocks in the platform's own record, which has room for those of 4, and the faces of a fifth go over the platform's place and into the record after it.
- A beam crossing a block, or ending on a block that is neither plain nor another laser's block, since the loader writes style 0 over both ends and `-2` between unconditionally.
- A platform's run through a beam or over a beam's end, a beam through a platform's run, or a beam ending in another's beam, since the loaders fill the lattice in record order and the last to write a cell has it.

**Warnings.**

- A beam ending on a plain block that carries something, which keeps working but paints plain.
- A hidden exit 26 on a block that is not plain, which the glow loader passes over and the game has not been seen to take.
- A level with no key that is neither hidden nor a Simon room, which the game draws with the bonus artwork, placing a block or a face that artwork has no picture for, whose models there are the placeholder texture ([tgi.md](tgi.md)), and which no keyless level of the disc places.

The caps, past which a count is an error, are the room the game's memory holds, unchecked by the game:

- The level's record table runs into the frame buffers after 123 records.
- The 160-byte face structs run into the per-cell table after 768.
- The 64-byte entries of the loader's table of blocks run into the next table after 256, one for each block with a face built, an invisible one among them though the blocks a level with no key counts leave it out ([level-format.md](level-format.md)).
- The 48-byte object entries run to the frame flag, 256 of them, and the loader zeroes the next entry's word before it reads each face, so the 256th object has the loader write past the table.
- The light maker searches the 32 entries of its list for a free one and, finding none, falls through and writes the 33rd light past the list.
- The moving spikes' init appends every type 11 on a plain block to a list which has room for 64 before the next table.
- The captivators' 180-byte entries run to the next table after 32.
- The crumbling and vanishing blocks' index lists hold 64 each before the tables that follow them.
- The table of beams has room for 4,095 words and the one that closes it before the next table, and a laser takes 7 of them and each cell between its ends 62, so the cap on cells of beam falls as lasers join:
  65 with 1 to 9 of them, 64 with 10.

The cap on platforms, 8, is a conservative choice with no traced table behind it.

The faces are counted as the loader builds them, replaying `skins.hides` of `public/objects.json` ([tgi.md](tgi.md)) over every block inside 1 to 32 but a platform's, a beam's two ends standing plain blocks first.
A laser's own cell hides and counts as the plain block the loader has made of it, which, with the ends standing plain blocks, is read off the loader and untested in play, since no keyless level of the disc outside the Simon rooms, which score nothing, has a laser.

A platform's blocks take their faces from the loader's tables whatever stands beside them, six on a lone block and five, four and five along a run, so a run of n blocks counts 4n + 2.

## The drafts a browser keeps

The browser store is a convenience and the exported file is the record.

### The store

`public/js/editor/drafts.js` keeps the drafts under `localStorage["kula.drafts"]` as `{ "version": 1, "next": n, "drafts": { id: { "doc", "updated", "saved", "edits" } }, "bundles": { id: { "title", "author", "notes", "levels", "updated" } } }`:
`version` is 1 in this version, or the higher number the store was found with, `doc` is a project as the file holds it, `updated` the time of the last change, `saved` the time of the last save to a file or null, `edits` the changes since that save, counted as below.

Ids are whole numbers taken from `next`, which only ever grows.

A bundle is a set of the browser's levels in play order under a title, an author and notes:
`levels` lists its drafts' ids in that order and `updated` is the time of its last change, and its id is taken from `next` as a draft's id is, so one tab numbers the two apart, though two tabs may give one number to a draft and to a bundle, and nothing relies on their not doing so.

A draft is in at most one bundle.

A key at the top of the store beside `version`, `next`, `drafts` and `bundles`, which a newer version of the page may keep there, is read as it is, written back as it is and taken from the other tab's copy by a merge where both tabs carry it, since a tab never changes what it does not know, so a table a newer page adds survives a write from an older one.

### A draft as a level

A draft is drawn as `toLevel(doc, id)`, a level whose pack is `/DRAFT/DRAFT.PAK` and whose index is its id, so its permalink reads `#DRAFT/<id>/...` with no change to the link's grammar.

### Reading the store

The store is read once at boot, through the same `readProject` the file importer uses:
a store that does not parse is an empty one, and an entry that cannot be read as a draft is never drawn but stays in storage as it is, under its own key.

An entry of `bundles` that is not an object listing its levels stays in storage as it is, under its own key, as a draft that could not be read does, its key kept out of `next`'s way.

A repair the reader makes to a stored document at boot is silent and the draft's saved mark stands, where the importer says what it repaired.

A store whose `version` is higher than this version's number is read for what this version knows and written back under that version, with the entries this version does not know.

### Writing the store

A browser whose storage throws on read keeps the drafts in memory alone and says they live until the page is closed;
one that refuses a write for want of room, told by the error's name, says it gives the map no room to keep levels while no level is stored yet and that it is full once levels are, and one that refuses a write for any other reason says plainly that it could not keep the levels just now, each once per streak of failures, not at every keystroke.

Writes wait 300 ms after the last change and are flushed on `pagehide`, on `visibilitychange` to hidden and through `flush()`, which an export calls first, and every write first merges the stored copy where it is not the text this tab last read or wrote, as a page shown again from the back-forward cache (`pageshow` with `persisted`) or thawed (`resume`) does, since either may have missed another tab's writes.

A `storage` event for the key from another tab merges that tab's copy: per draft the later `updated` wins, and at one `updated` the larger text, so that two tabs settle on the same copy.

The same copy is merged per bundle, the later `updated` winning and at one `updated` the larger text.

A draft changed here since the last write is kept where the other tab's copy lacks it, one deleted here is not taken back unless it never reached storage, in which case it is simply forgotten and a level of theirs under its id is taken as theirs, and a draft of theirs under an id this tab handed out and never wrote is a level of its own, so this tab's draft moves to a fresh id with its steps and, where it is on screen, the view, and a toast says so.

A bundle changed here since the last write is kept where the other tab's copy lacks it, one deleted here is not taken back unless it never reached storage, and two bundles made under one id in two tabs are settled by the later change.

### Changes and steps

`edits` counts the changes since the last save: a step adds one, undo takes one away and redo adds it back, and the count never falls below zero.

The steps a draft took, which undo and redo walk, live in the editor's memory alone, never stored, never in a file, and dropped when the draft is deleted or another tab's copy of it is taken.

## The link that carries a level

A level travels whole in the map's own link as a segment at the permalink's tail, lettered `s` and read by shape as every tail segment is, so a version of the map that does not know the letter passes over it and a letter once taken means the same forever.

The segment carries the project file's canonical text, what `writeProject` writes, so a link holds every field of the document's head, from the title to the disc slot a copy came from, with the circuits and the blocks, nothing of any browser's store, and two links of one level hold one segment.

The text is deflated at level 9 as a zlib stream through the vendored deflate and written as base64url without padding, an alphabet of letters, digits, hyphen and underscore that no part of the hash's grammar reads as its own.

`encodeLevel` in `public/js/format/sharewrite.js` writes the segment, and that module is the one of the two that needs the vendored deflate;
`decodeSegment` in `public/js/format/share.js` reads one with the browser's own decompressor, so opening a link loads no compressor.

The reader refuses a segment over 200,000 characters before decoding anything of it, refuses a character outside the alphabet, inflates under the 1 MiB ceiling every inflate of the page has, reads the bytes as UTF-8 and JSON and through `readProject` as a file is read, refuses a document whose world is not one of the disc's ten worlds, and says each refusal in one sentence a toast can show.

A carried level opens under the pack `/SHARED/SHARED.PAK` at the index `digestOf` gives its canonical text, the letter `L` and FNV-1a 32 over the text's UTF-16 code units in base36 upper case, so the index survives the hash reader's upper-casing and is never all digits.

The segment stands after a whole head, since the hash's head is read by position and a tail segment only after it:
the share box writes the permalink's full form, the shared pack, the index, the yaw and the pitch, `fit` in the view's place and the slice, then the segment, `#SHARED/<index>/<yaw>,<pitch>/fit/<slice>/s…`, and a segment set before a whole head opens no level.

The segment and not the digest is what the level is:
`public/js/community/link.js` answers any slot under the shared pack with the level of the segment the link carries, so a head that was hand-edited still opens and the bar is rewritten with the digest the level has, and two texts that differ are two levels even under one digest.

What reads a carried level holds it to the game's caps as well as to the file's rules, by `overCaps` in `public/js/format/checks.js`, so that a link of tens of thousands of blocks is refused before it reaches the renderer or the store.

A dense hand-made level grows with its block count, and its author and notes may run to 2,000 characters each, which is why the reader caps the segment and the caps gate what it reads.

A codec over the game's bytes, which packs a dense level several times smaller, would ride under a letter of its own, since a segment never changes what it means.

## The bundle file

A bundle is a set of levels in play order under a title, an author and notes, a JSON document in UTF-8 with the extension `.kula-bundle.json`, so a campaign of several levels travels as one file.

```json
{
  "format": "kula-world-bundle",
  "version": 1,
  "title": "Spiral campaign",
  "author": "",
  "notes": "",
  "levels": [
    {
      "format": "kula-world-level",
      "version": 1,
      "title": "Spiral 1",
      "author": "",
      "notes": "",
      "world": "HIRO",
      "time": 99,
      "hidden": false,
      "invisibleFromAfar": false,
      "simon": false,
      "circuits": {},
      "blocks": [
        { "cell": [17, 17, 17], "kind": 0, "faces": { "0": { "type": 30, "facing": 3 } } }
      ]
    }
  ]
}
```

| key | meaning | default on read |
| --- | --- | --- |
| `format`, `version` | the marker `kula-world-bundle` and the integer 1; a reader refuses any other marker | the marker is required; a `version` that is not a whole number is read as 1 with a line, and a higher one is read with a line saying the file is newer |
| `title`, `author`, `notes` | the bundle's own texts, a title of up to 80 characters and the others of up to 2000, which say what the set is and stand beside each level's own texts | `""`, and a longer text is cut to its most with a line |
| `levels` | the levels in play order, each a whole project document as "The project file" above specifies it | `[]` with a line where it is missing or not a list |

A bundle carries no world, target or flag of its own:
each level keeps every key of its own document, so one bundle may gather levels of several worlds, and a level's `into` stays the slot of the disc it is meant for, which is what the disc box reads.

**The growth rule.**
The bundle file grows by the rule the project file grows by, as "The project file" above states it, and `version` stays 1 for as long as that holds.

A world or artwork of a level's own, if one is ever carried, comes as a new key under the growth rule, with `world` still naming the disc world an older reader draws the level in.

**Reading a bundle file.**
`readBundle` refuses a document that does not carry the marker and takes everything else, with a report line for every value it could not take as written:

- The head's texts are read as a level's texts are, and one that is not text is left empty with a line.
- An entry of `levels` that is not an object carrying the level file's marker is left out with a line naming its place in the list, counted from 0 as the blocks of a level are.
- Every other entry is read by `readProject` under the project reader's rules above, every line it collects prefixed with its place and its title, `level 3 (Spiral 2): `, an untitled level named as the map names one, and its repairs counted into the bundle's count.
- A list of more than 230 levels, as many as the disc has slots, keeps the first 230 and says so in one line.
- A key the reader does not know is passed over in silence.

Lines of one shape, the same words with other numbers, are kept to the first three and the rest counted, once over the whole report with every level's lines in it as its reader collected them, so a bundle of broken levels gives a report shorter than itself and lines of one shape from levels numbered alike are counted together.

Each level's own read, which `levels` carries, has its lines kept to three a shape on their own, as `readProject` gives them for a level file.

The reader gates nothing the project reader does not:
a level whose world is not one of the disc's worlds and one the level writer refuses are read and left to whoever opens the bundle, as a level file is left to the file opener.

**Writing a bundle file.**
`writeBundle` writes the head's five keys one a line in the order above, then each level as `writeProject` writes it, its lines indented inside its own braces in the list, so a diff between two bundles is a diff between levels, a level can be cut out of a bundle by taking its indent away, with the comma after its closing brace where it is not the last, and a bundle read and written again is the same text.

The bundle has no Python twin:
`public/js/format/bundle.js` is its one reader and writer, and the levels inside one are held to the Python side by the project file's fixtures, since each is read and written as a level file is.

## Onto the disc

The disc box puts drafts on the disc:
what it does is in [viewer.md](viewer.md) under "Patch the game's disc", and the ways a level goes into a pack and the bytes of the patches are in [disc.md](disc.md).

The box takes a level's slot from its project's `into`, or settles on one where the project names none, and writes the slot to the draft only when the author changes it, so the file carries a target the author chose and never the box's default or its guess.

## Levels from elsewhere

`readLevelFile` in `public/js/editor/files.js` reads a file by what it holds and never by its name, a patch looked for first, since a patch is small and unmistakable, and a disc image next, so that one handed over as a file is read a slice at a time rather than whole.

### The community's viewer

The community's Saturn viewer, orbit, keeps a level as JSON of blocks, and the same level in a share link.

In the JSON, `type` is the game's kind, `pos` is the game's cell `(x, y, z)` written as `(x, 33 - z, y)`, and a block of kinds 0 to 4 carries six `items`, one a face, each the slot's words under the viewer's names, `id`, `option`, `variant` and `state` for the type, the facing, the variant and the state, with `route` and `to` for the two link words on a teleporter or a switch, 65535 where the file holds -1, and `null` where the link leaves a slot empty;
a block with no item is the lattice's own block and a block whose items are all bare is one too.

A platform carries `from`, `to` and `start` as the game's points with `y` and `z` swapped and no flip, the last times 512 as the file has it, with `movement`, `orientation`, `length`, `speed` and `id` for the words the file holds under those meanings;
a vanishing block carries its record's first eight words as `intervals`, the phase second;
and a laser carries `from`, `to`, `orientation` and four words named `length`, `speed`, `variant` and `state` that are really whether it starts lit, its own lattice value, its colour and its next link, so they are mapped by position rather than by name.

`hidden` and `reverse` are the two settings, `reverse` the invisible-from-afar flag, each read as true or false, anything else said in the report and taken as false, and `time` the clock.

Of the viewer's 203 level files, 169 read back to the canonical bytes of a shipped level and the rest to none of the disc's levels, and `tests/fixtures/orbit-levels.json` holds five of the 169 with the slot each is, lasers, a platform, devices and the flag among them, so the axes and the laser words are held to the disc.

The share link carries the level as text, a header of `time|hidden|reverse` and a line a block, every number in base 36 with `~` for 65535 and `_` for an empty slot, gzipped and written in base64url without padding under `level=`, with the viewer's theme under `theme=`.

### The PC recompilation's editor

A PC recompilation of the game ships a level editor of its own, the Roll Away level editor, which saves a level as `.rlv`: a 60-byte header and then the game's level file whole, byte for byte.

The header is `RALV`, four bytes the map leaves unread, a little-endian word counting the bytes past the header, and the level's name, NUL-padded to the header's end.

## What holds the writers to the disc

**The digest fixture.**
`tests/fixtures/kwl-digests.json` holds, for each of the 230 shipped levels keyed by `pack#index`, the SHA-256 of its canonical file rebuilt from `public/map_data.json`, the SHA-256 of that file's zlib stream at level 6, the level the disc was packed at, and at level 9, the level a pack's records are recompressed at to make room, and the level-6 stream's length, under the version of the zlib that wrote them.

`python3 tools/kula_kwl.py --digests` writes it, sorted and one key a line so a rebuild diffs line by line, and the Python tests and the viewer's own writer are both held to it, so the two writers cannot drift apart without the fixture saying so.

zlib's output at a level has been stable across its releases, and a zlib whose output differs fails the deflate lines alone, each naming the version the fixture was written with beside the one running.

**The deflate vectors.**
`tests/fixtures/deflate-vectors.json` holds four inputs, two thousand zero bytes, the word KULA five hundred times over, four kilobytes of noise and a sparse lattice of the level file's size, with the stream zlib writes for each at level 6 and at level 9, the two levels the page compresses at, and the version of zlib that wrote them, and the unit tests hold the page's vendored deflate to every stream.

`python3 tools/kula_kwl.py --deflate-vectors` rewrites the streams from the inputs the fixture holds with the Python's own zlib;
a vector is added by appending its name and its input, in base64, and rewriting.

**The hostile documents.**
`tests/fixtures/hostile-projects.json` holds project documents written to break a reader, with what the reader gives for each, the project and the report, and the digest of the level the writer writes for that project or the sentence it refuses it with;
a document of another format carries its refusal alone.

`python3 tools/kula_kwl.py --hostile` rewrites the outcomes from the documents with the Python reader and writer, a case is added by appending its name and document and rewriting, and the page's reader and writer are held to every case, so the two sides cannot answer a document differently without the fixture saying so.

**The viewer's writer.**
The page writes and reads the same bytes in `public/js/format/kwl.js`, whose `writeKwl`, `readKwl` and `levelOf` port `canonical`, `read_kwl` and the parser, and models a level in `public/js/format/project.js`, which holds the project file's reader and writer and the copy-on-write edits, with `validate`, `counts` and `playsAs`, the tool's `plays_as`, in `public/js/format/checks.js`.

The unit tests hold the port to the Python side through the digest fixture, all three digests over all 230 templates, and through the fixed point:
a template written to the game's bytes and read back is the same project, and the level the viewer draws of a project carries the shipped level's markers, by cell and by every field the renderer reads.

**The disc check.**
`python3 tools/kula_kwl.py --check`, with `$KULA_DISC` set, or with `--release eu` or `--release jp` and `$KULA_DISC_EU` or `$KULA_DISC_JP` set, parses every level of that disc, rebuilds it from its fields through `project_of_level` and `canonical`, and holds the rebuild to the disc two ways:
in play, the blocks, the records, the objects, the circuits, the time and the settings alike, and word for word outside a mask of the words the game never reads.

All 230 levels of each of the three discs play as that disc's levels do.

Outside the mask the rebuild differs from a disc in the words the tool's own table lists for its release and in no others, each a leftover nothing on its level reads, and `--check` fails where a count moves or a class appears, so a writer change that moves one is a finding and not a filler;
the check also holds the three constants the writer puts in an object slot by type, `F9`, `F10` and `F14`, to the values most of the disc's objects of that type carry, so a wrong constant fails the check and not only the digests.

**The loader's own counts.**
The same run holds what the tools count of a level to the game:
`tools/kula_loader.py` runs the disc's own level loader, out of its executable, on each level as `canonical` writes it until the loader has built the level's faces, and the faces and the blocks it has counted by then have to be what `counts` gives, and the blocks it leaves a level with no key to mark what `tallied` in `tools/kula_score.py` gives.

It walks the table of beams the loader has filled as well, whose words have to be what the lasers and the cells of beam in `counts` take.

The disc's levels stand few of the kinds side by side and reach neither the longest platform the checks allow nor the fullest table of beams, so the loader also runs on levels made up to stand every kind before and after every other along each axis, two platforms one record after the other at every length up to that one, and beams that fill their table to its last word.

A change to either function or to `skins.hides` is run against the three discs, as a change to a writer is.
