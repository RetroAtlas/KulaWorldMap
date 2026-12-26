# CLAUDE.md

Guidance for AI agents working in this repo.
Read [README.md](README.md) first: what this is, how to run and rebuild it, and which document holds what.

This file is rules.
What the game does is in [docs/](docs/), and the addresses a reading of it rests on are in the tools under `tools/`.
The viewer's controls and modules are in [docs/viewer.md](docs/viewer.md), and the argument for a reading is in the commit that landed it.
A new finding goes to those places and not here.

## Before touching the parser, the viewer's axes or the artwork

Read [docs/level-format.md](docs/level-format.md) before changing anything under `tools/` that reads a level, or anything in the viewer that turns a cell into a point on the screen.

Four readings in it cost more than the rest to get right, and none can be settled from the disc alone, since a mirror image or a shifted framing reads as cleanly as the truth and a kind is named by what the game shows:

- The lattice is 34 x 34 x 34, indexed `x*1156 + y*34 + z`.
  `z` counts downward, so the smallest `z` in a level is its highest block, and seen from above with `x` to the right, `y` counts down the page.
- The cell closes a record; it does not open the next one.
  The build's cross-check passes under both framings, so it cannot tell them apart.
- The six slots of a record are the six faces of its block, in the order top, `+x`, `+y`, `-y`, `-x`, underside.
  A slot has no position of its own: 51 records are zeroed past the first slot, and a range test on slots once read 255 objects out of them.
- The five lattice styles and a record's kind word are one enumeration of block kinds; what stands on a block is named by its type alone.

Keep the cross-check in `tools/kula_build.py` fatal: it holds the readings to the disc.

A points value changes only with the arithmetic in [docs/level-format.md](docs/level-format.md), which a unit test holds it to.

Do not re-derive the lattice from file sizes.

Read [docs/camera.md](docs/camera.md) before touching the start camera the viewer draws or the view it takes in play and at an ending, [docs/tgi.md](docs/tgi.md) before touching `tools/kula_tgi.py`, `tools/kula_tex.py` or `tools/kula_skins.py`, or anything in the viewer that picks a texture for a face, [docs/ggi.md](docs/ggi.md) before touching `tools/kula_ggi.py`, and [docs/sound.md](docs/sound.md) before touching `tools/kula_sfx.py`, `tools/kula_motion_sound.py` or `tools/kula_motion_moments.py`, or anything in the viewer that plays a sound.

Read [docs/community.md](docs/community.md) before touching the catalogue of community levels, its records or the tool that joins them, the share codec or the intake's design.

[docs/viewer.md](docs/viewer.md) says what every control of the viewer does, so a change to one brings it up to date in the same commit.

[docs/testing.md](docs/testing.md) says how each suite of checks runs, what its pass cannot show and how a test is added, so a change to one of those brings it up to date in the same commit.

## Before a commit

- `npm test` (the unit tests pin the README's and the docs' figures to the data, so a rebuild that moves a count fails there rather than going stale in silence).
- `npm run format:check`.
- `npm run lint`.
- `python3 -m unittest discover -s tools/tests`.
- `python3 -m compileall -q tools/`.
- `ruff check tools/` at the release [.github/workflows/ci.yml](.github/workflows/ci.yml) pins, which `pipx run ruff==<release> check tools/` runs without installing it.
- `npm run test:browser` when the viewer or its tests changed.

A change to the viewer that is to draw exactly as before, a move, a re-wiring or a speed-up, is proven with `npm run pixels`, which renders the working tree and `HEAD` over the matrix in `tests/pixels/cases.js` with the clock held still, with the editor absent and with it loaded, and names every capture whose map, pick, hit test or animation differs, or whose strip and HUD say something else with the ball on a level, and passes when it names none.
A change meant to draw differently does not run it: most captures show the thing it changes, so the list says nothing its browser test and a look in the viewer do not.

The matrix also stands the ball on a level, so a move inside play is proven by `npm run pixels` as a move inside the viewer is.

A change to the stylesheet that is to show exactly as before, a rule moved, a file cut or a selector regrouped, is proven with `npm run styles`, which opens the page at the working tree and at `HEAD` in the interface states of `tests/styles/states.js`, each waiting for what it opened to stand, and compares the computed style of every element and of every `::before` and `::after` it draws, read as the state stands under reduced motion, with motion allowed and every animation held at its first frame, and with hover, focus and active forced on every element, each alone and all at once, and names every state in which one differs, with the properties, and passes when it names none.
A change meant to show differently does not run it.

A new surface earns a state in the list of its subject beside `tests/styles/states.js`, and `npm run styles -- --unseen` names every rule of the stylesheet no state shows.

Where a change is about speed, `npm run frame` says where a frame's main-thread time goes, part by part, at a phone's size with the CPU slowed, and given a ref measures that ref beside the working tree, and `npm run boot` opens the page over a throttled network and says when its first paint, its first frame and its first textured frame land, given a ref beside that ref's paint and frames;
both are there to reach for, not checks a commit must pass.

No commit message reports what a test found, a test of its own or any other: every commit passes them all.

## Conventions

- [`backlog/`](backlog/) holds the open questions, one file per question, with what has been ruled out.
  Read it before starting anything large.
  A question earns a file when the gap between finding it and answering it is long enough for the reasoning to be forgotten; the commit that answers it deletes the file and says what was decided.
- A doc holds what the code cannot show: a rule, a trap, what the game does, where the map departs from it and why, what a control does for the visitor, where to look.
  It lists nothing that exists, as a folder's modules, a file's exports, what a test asserts or a count a test or a tool gives, but where a rule here asks for the list.
- A reading of the disc that a tool under `tools/` or a map under `tools/maps/` holds stands in its doc as what the game does, without the addresses, which stand in the tool beside what each does;
  an address neither holds stays in the doc, since nothing else keeps it.
- A paragraph or a bullet of the docs, the backlog, the README or this file makes one point: what one control does, one module's job, one rule, or one reading and what it rests on.
  A new point is a paragraph or a bullet of its own beside the one it qualifies, never one more clause on one that makes a point already, and one that would pass 1,000 characters is cut where its sentences or clauses join, in the commit that grows it.
  The unit tests hold each to that length, whatever lines it runs over.
- The prose of the docs, the backlog, the README and this file breaks by sentence, never at a width:
  a line ends with its sentence, and in a sentence of more than 200 characters with each semicolon or colon that ends a clause too.
  No line ends inside a code span, a link, a quotation or a parenthesis, a list item's further lines are indented to its text, and a heading, a table, a code block and a quote keep the lines they have.
  `node tools/prose.js` does the breaking, in the files it is named or in all of them, and the unit tests fail a file it would change.
- A possessive keeps its noun, in the docs, the backlog, the README, this file, the site's text, a comment and a test's title:
  "as the game's eye does", never "as the game's does", and "the pick's sound never", never "the pick's never", since one left bare reads as a slip.
  A list's possessives may share the noun that follows the last of them, a possessive may stand before the code span that names its noun, and "of its own" stands.
  The unit tests fail a line of the docs whose possessive meets a stop, a verb or a word that opens a clause.
- A `##` title is renamed only in a commit that updates every citation of it, since the docs cite their own sections and each other's sections by title.
  A long section takes `###` subsections at its own turns, in its own words, repeating no heading of its document, unless its readings open on bold leads, which head them already;
  `docs/annotations.md` takes none, since its tests read every `###` as an entry and end a section at any heading.
- The deployed site is `public/`, and the host serves that directory, so repo artefacts (`README.md`, this file) cannot ship by accident.
- The Pages deploy is the last job of [.github/workflows/ci.yml](.github/workflows/ci.yml) and `needs` every check job in it, so a push to `main` publishes only what passed;
  a check that lands in a workflow of its own would gate nothing.
  The job is the one OddworldMap runs, action versions included.
- CI runs the browser suite in Playwright's own container image at the version `package.json` pins `@playwright/test` to, the image carrying the browser build that version expects, so the job installs none;
  a bump of the pin moves the image's tag in [.github/workflows/ci.yml](.github/workflows/ci.yml) in the same commit, which the unit tests hold.
- What the site says, anything under `public/` a visitor can read or hear, is for someone looking at the map.
  Take out how the project knows a thing: the evidence for a reading, the counts and cross-checks that prove it, and what is or is not decoded yet.
  Keep anything a player would miss, curiosities and the other releases' differences included, even where the model or the legend shows part of it.
  The site never names this repo's scripts or files, a path on anyone's machine, an address or a date, and the walkthrough is credited in the About and named nowhere else, on the site or in the code.
- A finding goes to `docs/` while it is being made and reaches the site once it is settled.
- A change to what the map draws or counts searches the site's text, the notes first, for anything that describes it, and brings it up to date in the same commit.
- The contact address is never written out under `public/`: the About joins it from its parts when it opens, out of reach of scrapers that read the source.
- Dependency-free ES modules, no build step, no framework.
  The page must work when opened from a plain static server.
  The one exception is pako's deflate under `public/js/vendor/`, vendored unchanged with its licence beside it, because the browser's own compressor writes different bytes in every engine and whether a level fits a slot on the disc is decided by the byte;
  nothing else is vendored, and the linters and the hash test leave that directory alone.
- The modules under `public/js` lie in layers, and the unit tests hold a module to importing only its own layer and those beneath it:
  - `viewer/` is what a plain visit loads, its root the model, with no DOM and no canvas.
  - `viewer/ui/` is the page's primitives, which know nothing of the map.
  - `viewer/draw/` is what paints a canvas.
  - `viewer/chrome/` is what stands beside the map and speaks for it.
  - `format/` is the readers and writers of the level, the project, the pack, the disc image, the patch, the store, the link that carries a level and the community catalogue, which touch no DOM and nothing of the viewer, and hold the lattice every layer lays a level in.
  - `editor/` and `play/` are what load only through the boot's dynamic import, the editor when a level of your own is wanted and play when the ball is.
  - `community/` is what loads only through the boot's dynamic import when a level comes by its link or the community levels are wanted, and reaches nothing of the editor.
  - `main.js` is the boot.
- A new module goes in the lowest layer its imports allow, and where that leaves a choice, with what uses it.
- A module of the page declares as it is imported and wires in a function it exports, named `wire…`, which its owner calls once:
  `main.js` for a module of the plain viewer, and for a module of a layer that loads later the layer's `boot…`, which `main.js` calls on the layer once it is in.
- The calls stand in the order the page is wired in, which is behaviour, since listeners on one target hear an event in the order they were registered:
  a call moves, or a new one joins, only with a look at every event its module shares with those it passes, and "How the page is wired" in [docs/viewer.md](docs/viewer.md) says what the order is known to decide.
- The unit tests hold every module but `main.js` and the readers and writers under `format/` to no top-level statement, and every exported `wire…` and `boot…` to one call, in `main.js` or in another of them.
- A wait on the page's idle goes through `idle` in `viewer/ui/dom.js`, which bounds it, since a page too slow for the frames of a level whose things move never idles;
  the unit tests hold every other module to asking the browser for none.
- The game's number for a kind of block or a type of thing the annotations name is read from `KIND` or `TYPE` in `format/lattice.js`, named as the annotations and [docs/level-format.md](docs/level-format.md) name it, and no module keeps a constant of its own for one.
- A set of kinds or types that more than one layer reads sits beside `KIND` and `TYPE`, so no two modules keep a copy of it.
- The stylesheet is the partials under `public/css`, each named `NN-word.css`, a two-digit rank and one lowercase word, and linked from `index.html` in name order, which is the cascade;
  the unit tests hold the page's links to the folder's listing.
- A new rule goes in the partial of the surface it styles, and a rule two surfaces share stands with the surface it names first;
  "How it is built" in [docs/viewer.md](docs/viewer.md) lists what each partial holds, and a commit that adds or moves a surface, or adds a partial, brings the list up to date.
- A rule under reduced motion, under a phone's width or in a short window goes in `90-narrow.css`, which is linked last so that the rule wins a tie against the rule it narrows.
- The unit tests hold the blocks under reduced motion, under a phone's width and in a short window to the partial linked last.
- A new partial takes a free rank between the partial it must follow and the one that must follow it, a multiple of five where one is free;
  none is renamed to make room, and no rank is under 10, which leaves room ahead of the base.
- Every module under `public/js`, partial under `public/css`, spec under `tests/browser`, file under `tests/unit`, other script under `tests/` and tool or test under `tools/` is held under a size by the unit tests:
  1,000 lines for a unit test or a tool and 800 for a module, a partial, a spec or any other script under `tests/`.
- A file already over its cap stands in the size test's table at its allowance, the next hundred above its size;
  a commit that shrinks it lowers the row, none raises one, and the commit that brings it under the cap takes its row out.
- A change that would push a file past its cap or its row splits the file first, in a commit of its own, where its sections join, a subject to a file.
- A module without section comments gains them before it is split.
- A partial takes no section comments: its selectors mark where its surfaces join, and it is split there.
- What `tools/kula_build.py` writes under `public/`, which the README lists, is generated and committed.
  Never hand-edit it; change the tool and rebuild.
- The maps under `tools/maps/`, which `tools/kula_map.py` writes from the discs and the hand table `tools/kula_map_hand.py`, are generated and committed the same way, never hand-edited, and regenerated when a reader gains a row;
  the size test does not read them.
- `public/community/index.json`, which `node tools/community.js` writes from the community level records, is generated and committed the same way, never hand-edited:
  change a record or the ledger and run the tool, and the unit tests hold the committed index to them.
- `public/annotations.json` is the opposite: hand-curated, never generated.
  It is where names for the game's numbered kinds and types go, and under `fields` names for what their records' raw fields hold, and the viewer treats a missing name as normal rather than as an error.
  A type whose one varying field is a colour or a tier names each value under `variants` with `by` saying which field;
  one whose field is a direction says so with `facing`;
  one a switch turns on and off says which field holds whether it starts on with `state`;
  and `points`, with a level's `score` where the disc holds more than can be collected, and `hazard`, on a kind or type that can cost the ball its life, are the things curated there that are not names, because the levels hold none of them.
  An entry may carry `releases`, a release's own `note`, `score` or `points` under its id, read in place of the entry's own values under that release, `null` taking a score away, each reasoned in the entry's section.
- Every entry's note is for someone looking at the map, in a sentence or three, each short and ending in a full stop rather than clauses chained with colons and semicolons.
  What the entry rests on is its section in [docs/annotations.md](docs/annotations.md), and the unit tests hold both:
  a section for every entry, and a note that stays short and names nothing the rule above keeps off the site.
  A name that rests on a guess goes in neither.
- The community level records under `catalogue/levels/` and their ledger `catalogue/ids.json` are hand-kept:
  a record is the canonical text of one project or bundle document as the editor saves it, added through the tool's `--add`, corrected under its id and taken down by deleting it and listing its id under `retired` in the same commit, as [docs/community.md](docs/community.md) says.
- Images are compressed on the way out, never in a follow-up commit:
  `tools/png.py` writes RGB wherever the alpha says nothing and runs `oxipng` over what it wrote, and `tools/ogcard.js` and `tools/icons.js` do the same to the card and the icons they render.
  Without `oxipng` on PATH the build still produces a correct file, only a larger one, so do not commit one built that way.
- The disc is never committed, and `.gitignore` keeps `*.bin` and `*.cue` out.
- A permalink, once shared, is read by every later version of the map.
  What a link carries grows at its tail, which the reader takes by shape and passes over where it does not know it, and a segment never changes what it means:
  the unit tests hold one link to where it puts the lattice on the screen, so a change to the zoom's scale or the camera's axes fails there rather than moving every link in the wild.
- A segment at a link's tail is lettered for the module that keeps it, through `tailWith` in `navigate.js`, and a letter once taken is never given to another module or another meaning.
- Nothing in the repo cites a commit by its hash, which an autosquash or a reworded message changes: where a commit must be named, name it by its subject.

### The editor, the route planner and play mode

No module of the viewer but the planner's own asks whether the editor, the route planner or play is on:
a module that must act otherwise while one of them is on hears so from that one's event, and the unit tests hold the viewer to importing nothing of the editor or of play.

Where one of them needs the viewer to call it back or to tell it what has changed, the viewer offers a seam any caller could use, a registration or an event;
"How it is built" in [docs/viewer.md](docs/viewer.md) lists the seams, and a commit that adds one adds it there.

The parser and the build carry no branch for any of them either: what one of them needs of the disc, the build writes as data any caller can read.

The editor draws a draft as the viewer draws a disc level and in no other way:
a draft is a level object of `map_data.json`'s shape that never enters `state.data` and reaches the screen through the one funnel in `public/js/viewer/chrome/navigate.js`, as every level does.

Play's simulation is pure, every count and threshold read from `objects.motion` and no wall clock in it.

What play computes without the page, the simulation among it, lives in a pure module under `play/` with a unit test of its own and a place on the list of pure modules in `tests/unit/imports.test.js`, which holds each to importing the model, the lattice and the others alone.

`play/ball.js` and `play/landings.js` never ask their probe what kind a block is and carry none of the mode's policy, so a lost ball says so and stays where it fell.

The project file grows by one rule:
keys are only added, a published key never changes its meaning or its type, every optional key has a default on read and a reader ignores keys it does not know, with [docs/editor.md](docs/editor.md) as the specification.

After any change to the level writers, whoever holds the discs runs `python3 tools/kula_kwl.py --check` on each disc, as "What holds the writers to the disc" in [docs/editor.md](docs/editor.md) says.

### Where a check lives

- A check lives where what it checks is computed.
- A unit test holds anything a module computes: the simulation, the camera's arithmetic, the sentences, the formats and their readers and writers.
- A browser test holds only what only a browser shows: layout and boxes, a pointer or a key reaching a control, focus, the lazy load, the canvas's pixels and the live region.
- A browser test asserts the wiring, that the strip says one thing after another, and never replays frame by frame what a unit test replays.
- A game formula is never re-derived in a test; the test reads the table's word and the module's result.
- A new browser test is one behaviour; a test that would assert a second is cut in two, the second taking the first's setup through a helper.
- A browser test of play holds the page's clock before its first step of the game and steps the game through the shared helpers, reading the frames it means;
  it waits on the wall clock only where the wall clock is its subject.
- The live region, the toasts, the drawer and the hash's deferred write run on timers and animation frames the held clock does not drive, and a held-clock test awaits or flushes them.
- A browser test runs under five seconds on a developer's machine and ten in CI;
  one that cannot carries `test.slow()` with a line saying what it waits for, and the suite's reporter names any other and fails the run.
- A spec file is one subject, named for it; a new test goes in the spec of its subject, and a new spec is made only for a subject no spec holds.
- A spec at its cap splits by the behaviours it holds, each file named for them.
- A helper two specs need moves to a helper module beside them, named for what it serves; a helper one spec needs stays at that spec's head.
- A feature commit adds a unit test where the change is arithmetic, one assertion to the browser test of the same behaviour where it is wiring, and a new browser test only for a new behaviour the browser alone shows.
- A commit that adds a browser test names in its body the unit test, by file and title, that holds what the change computes.
- A reading only the disc can hold is held by the tool's own check against the disc, or by a rebuild that changes nothing committed.

## Naming

A level is titled by the number the game's pause screen gives it, which the build ships as `shown` wherever the engine computes one, and where the disc's own name differs the level's note says so.
**The pack path plus the index inside it is the key on every release**, since a name is not unique.

World ids are the disc's directory names, which is all the game has;
a friendlier name is a curated override in `annotations.json` under `worlds`, with a source outside the disc, and the viewer falls back to the id rather than inventing one.

## Code comments

Default to none, comment only where the code is genuinely hard to follow, and never reference the history of the code.

A comment must not need editing when a constant is tuned or a kind is added, so do not enumerate kinds or restate values in prose.
