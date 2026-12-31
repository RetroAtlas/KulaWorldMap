# The community levels

The community levels are levels players made and sent in, each its author's work shared under CC BY 4.0 with credit to the name in its Author field, published in one catalogue the page reads rather than in any browser's store.

This document specifies the catalogue:
the index that carries the levels, the shape of its entries, the gates their documents pass, the rule it grows by, the slots its levels open under, how a level is sent in and how it is added by hand;
`public/js/format/catalogue.js` is its one reader and writer, and "Community levels" in [viewer.md](viewer.md) says what the page shows of it.

An intake that would add a level itself is designed and not built ([backlog item 37](../backlog/item-037-an-intake-that-runs-itself.md)).

## The catalogue

The catalogue is one JSON document in UTF-8, `public/community/index.json`, that carries every published record whole, a project or a bundle document as [editor.md](editor.md) specifies them, under an id, with the figures a tile shows beside it and the licence it is shared under.

```json
{
  "version": 1,
  "licence": "CC-BY-4.0",
  "entries": [
    {
      "id": 1,
      "kind": "level",
      "title": "Spiral",
      "author": "Ada",
      "notes": "A tight climb with one key.",
      "world": "HIRO",
      "playsAs": "Plays as an arcade level.",
      "blocks": 3,
      "licence": "CC-BY-4.0",
      "level": {
        "format": "kula-world-level",
        "version": 1,
        "title": "Spiral",
        "author": "Ada",
        "notes": "A tight climb with one key.",
        "world": "HIRO",
        "time": 99,
        "hidden": false,
        "invisibleFromAfar": false,
        "simon": false,
        "circuits": {},
        "blocks": [
          { "cell": [17, 17, 17], "kind": 0, "faces": { "0": { "type": 30, "facing": 3 } } },
          { "cell": [18, 17, 17], "kind": 0, "faces": { "0": { "type": 31 } } },
          { "cell": [19, 17, 17], "kind": 0, "faces": { "0": { "type": 7 } } }
        ]
      }
    },
    {
      "id": 2,
      "kind": "bundle",
      "title": "Spiral campaign",
      "author": "Ada",
      "notes": "",
      "world": "HIRO",
      "playsAs": "Plays as a bonus level since it has no key.",
      "blocks": 1,
      "licence": "CC-BY-4.0",
      "levels": [
        {
          "format": "kula-world-level",
          "version": 1,
          "title": "Spiral 1",
          "author": "Ada",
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
  ],
  "retired": [3]
}
```

| key | meaning | default on read |
| --- | --- | --- |
| `version` | the integer 1 | a `version` that is not a whole number is read as 1 with a line, and a higher one is read with a line saying the index is newer |
| `licence` | the licence every entry is shared under where it names no licence of its own, as its SPDX identifier, `CC-BY-4.0` | `CC-BY-4.0`, which an empty text takes too, and a longer text is cut to 80 with a line |
| `entries` | the published records, one an entry, in any order | `[]` with a line where it is missing or not a list |
| `retired` | the ids of records taken down, so that a link to one can be told from a link to a level that never was | `[]`, and a value that is not a positive whole number, an id named twice or an id an entry carries is left out with a line |

An entry's keys, in the order the index writes them:

| key | meaning | default on read |
| --- | --- | --- |
| `id` | a positive whole number of the record's own, unique in the index: the index of the slot a link names | none: an entry without one, with one that is not a positive whole number or with another entry's id is left out with a line |
| `kind` | `level` or `bundle`, which of the two documents the entry carries | told by which of `level` and `levels` the entry has, a word that is neither with a line, and an entry with neither document is left out with a line |
| `title`, `author` | the texts a tile shows, a title of up to 80 characters and an author of up to 2000 | the texts of a level's document, and `""` for a bundle, whose head these are, which an empty text takes too; a longer text is cut to its most with a line |
| `notes` | the author's notes, up to 320 characters, a cap sized for the page rather than the file's 2000 | a level's document's own cut to 320, and `""` for a bundle; a longer text is cut to 320 with a line |
| `world` | the disc world a tile names, one of the ten | the document's own world, for a bundle its first level's world, which also stands in for a world that is not one of the ten, with a line |
| `playsAs` | the checks' sentence for how the level plays, for a bundle its first level's sentence | recomputed from the document whatever the index says, so the page never trusts a stale figure, and the written one is for whoever reads the file |
| `blocks` | how many blocks the document places, summed over a bundle's levels | recomputed the same way |
| `licence` | the licence the entry is shared under, as its SPDX identifier, written on every entry and telling something only where it differs from the licence at the head | the licence at the head, which an empty text takes too, and a longer text is cut to 80 with a line |
| `level` | a level entry's project document, whole, as "The project file" in [editor.md](editor.md) specifies it | required on a level entry: one whose document is not a project is left out with a line, as is one whose document fails a gate below |
| `levels` | a bundle entry's levels in play order, each a project document, as "The bundle file" there specifies them | required on a bundle entry: one whose list is none, or holds no level, is left out with a line, and one with a level that is no project document or fails a gate below is left out whole, with a line naming the level's place and its reason and one saying the entry goes with it, since a link names a level by its place in the list |

**The index is written a key a line.**
The head's keys stand one a line, then the entries by id, each entry's keys one a line in the order of the table above and its document as `writeProject` writes it, indented inside the entry, then `retired` on one line, so a diff between two indexes is a diff between records, a document can be cut out of the index by taking its indent away, and an index read and written again is the same text.

**The documents stand whole.**
The index carries the documents themselves rather than the packed text a link carries:
after the host's compression a plain document is half the size on the wire, it needs no decompressor to read, and the picture a tile paints needs the parsed document anyway.

**The gates.**
A document stands in the catalogue only past the gates a link's level passes and one more:
read by `readProject` with no repair, where the link's reader repairs as the reader of a file does, its world one of the ten, under the game's caps as `overCaps` of `public/js/format/checks.js` counts them, the faces and the blocks among them where the reader is given the face table and the rest without it, and written by `writeKwl` without a refusal;
a document that fails is left out with a line saying why, so nothing of it reaches the renderer or the store.

**The growth rule.**
The index grows by the rule the project file grows by, as "The project file" in [editor.md](editor.md) states it, and `version` stays 1 for as long as that holds.

The index is one page while it holds under 200 entries; past that a later page hangs off a new head key, which an older reader passes over, so the first page stays whole for every reader.

A bundle in an entry holds as many levels as a bundle file does, 230 at most, `BUNDLE_MOST` of `public/js/format/bundle.js`, one for every slot of the disc, so a whole campaign is one entry.

**The slots.**
A community level opens under the pack `/COMMUNITY/COMMUNITY.PAK`, `COMMUNITY_PACK`, at the index of its record's id, so the link to the level of record 17 reads `#COMMUNITY/17/...`, and a bundle's levels open at `<id>-<n>`, `n` the level's place in the record's list counted from 1 as the record writes it, `#COMMUNITY/17-3/...` for the third level.

A published bundle never loses a level or changes its order, so a removal or a reorder is a new record under a new id with the old one retired, and a link once shared keeps its meaning.

A retired id covers every `<id>-<n>` under it, so a link to any level of a bundle taken down is told it was.

## Sending a level in

A level is sent in from the share box of its card, whose second part, "Send it to the community levels", offers two roads, an email to the contact address and an issue on the repository, once the level has no errors, names an author and is not refused as a copy ("Adding a level by hand" below).
Both carry the link that holds the level whole, so no file is sent, and the author's name travels inside the link.

`send it in as a GitHub issue (needs an account)` opens the repository's form for a level, `.github/ISSUE_TEMPLATE/level.yml`, with the title and the link filled in through the query keys `title` and `link`, the link's text area rendered as text so the form keeps the link as it is.

The form is filled only while its address stays within 3,500 characters, `ISSUE_MOST` of `public/js/editor/sendlink.js`, the room a signed-in visitor's request headers leave a URL;
past it the form opens bare, the box says to copy the link and paste it into the form's Link field, and it stays up for the copy.

A bundle has no link, so it is sent in as its file, by the same two roads from the share box of its card.
Either button saves the file first, since no address can carry one, and the sender attaches it to the email or to the form for a bundle, `.github/ISSUE_TEMPLATE/bundle.yml`, which opens with the title filled in.

Anything to put right first the box lists in place of the two buttons: no author, notes past the page's cap, or a level with errors, with such notes, by another author or too close to a game level.
It leaves the tool's other refusals to the tool.

What a sender states, by either road, is that the level is their own, not an edit of one of the game's levels, and that they share it under CC BY 4.0 with credit to the name in its Author field, and for a bundle the same of every level in it;
the statement is what the commit that adds the record points at, as "Adding a level by hand" says.

## Adding a level by hand

A level arrives as the link the share box writes or as the file the editor saves, by email to the contact address or as an issue on the repository, with the author's grant of CC BY 4.0 in the message, and nothing adds it to the catalogue but a person running the tool and committing what it wrote.

`node tools/community.js --add <link or file>` reads the level, the `s` segment of a link through `decodeSegment` or a project or bundle file, fills `author` and `notes` from `--author <name>` and `--notes <text>` only where the document's own author and notes are empty, holds it to every refusal below and to the other records, writes it as `catalogue/levels/<id>.json` under the id `catalogue/ids.json` names as `next`, the file as the editor saves it, bumps `next`, writes `public/community/index.json` again and prints the id.

`node tools/community.js` with no argument writes the index again from the records and the ledger, which is how a record corrected by hand or an id retired reaches the page, and prints every refusal in place of writing where there is one.

`npm test` then holds the committed index to the records and the ledger through the tool's own functions, so a stale index, a hand edit of it or a gap in the ledger fails there before it is pushed.

The record, the ledger and the index land in one commit whose body names the issue by its number, or says the level came by email and when, and says that the author granted CC BY 4.0 there, so `git log` on a record leads to the grant.

A level sent in again replaces its record under its id:
the new document is written over `catalogue/levels/<id>.json` as the editor saves it, the tool run with no argument and the commit made as the first was, so the id and every link to it keep their meaning.

Taking a level down deletes its record and lists its id under `retired` in `catalogue/ids.json` in the same commit, the tool run with no argument after, so a link to the level is told it was taken down rather than that there was no such level, and the id is never given again.

A level that is an edit of one of the game's levels cannot be granted under CC BY 4.0 by the player who edited it, so the catalogue takes levels of a player's own, while sharing such a level by its link stays as it is.

Whether a level is such an edit is judged by its blocks through `kinOf` in `public/js/format/kinship.js`, which the tool and the share box call, and not by the `from` key alone, since a player may copy a shipped level as scaffolding and rebuild it from nothing.

The share two levels have is the blocks they hold in common over the more numerous of the two, so a level that holds a small one whole is not its edit unless little else stands in it.

One bar decides a copy:
a level whose `from` names a shipped level, that disc's variant where `fromRelease` names a disc holding one, is refused where its share with that level is a half or more, `NEAR`, since the file records where the copy came from and a level at the bar still lays its source's own shape.

A level whose share with the level its `from` names is a fifth or more, `FROM_NOTE`, but under a half is admitted with a note naming that level, since a rebuild that kept part of its source is the call of the person adding it, and a share under a fifth passes the `from` over.

A level the rule does not refuse and the line above does not note, whatever its `from` says, is admitted with a note where its share with any level of the three discs is a half or more, `NEAR`, with at least eight blocks in common, `FLOOR`, so three plain blocks in a row name no level, the note naming the nearest such level.

A level that resembles a game level without a recorded source is noted and not refused because no count of blocks tells an honest simple level, a flat slab or a ring, which lie close to the game's simplest levels, from a copy whose `from` was stripped, so the person's look, which every level gets before it appears, is the backstop for a level whose provenance the file does not record.

The percent a note or a refusal gives is how much of the game level's blocks stand in the level, which stays true where the level has outgrown the game level it holds, and not the share the bars are set on.

A level its author sent in alone may stand in a bundle of theirs too, or the other way round, and the tool says so in a note, since taking down the level's own record would break the links to it.

The tool refuses, naming the record in one sentence each:

- a document that reads with a repair, since what the page would show would not be what was sent;
- a document the checks find an error in, judged with the face table of `public/objects.json` and the names of `public/annotations.json` as the editor judges a draft;
- a document the writer refuses, over the record cap or one `writeKwl` cannot write, and one over the game's caps as `overCaps` counts them;
- a level that is, byte for byte, a level one of the three discs ships or a level another record carries, a bundle's levels among them, since the catalogue holds no copies but a level alone that its author's bundle holds too;
- a copy whose share with the level its `from` names is a half or more, by the bar above;
- a bundle with no author, or with a level whose Author field names someone else, since the grant covers the sender's own levels;
- a title, an author or notes holding a control character, a line break in the notes aside, a bidi formatting character or a zero-width character, any of which could hide or reorder what the page shows;
- notes past 320 characters, the page's cap;
- a bundle of more than 230 levels, or of none;
- a record whose id the ledger retires or has not issued, an issued id that is neither a record's id nor retired, and a record file not written as the editor saves it.
