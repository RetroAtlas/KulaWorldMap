# The checks

Every check of the repo lives where what it checks is computed:
a unit test for what a module computes, a browser test for what only a browser shows, a pixel capture for a change meant to draw as before, a comparison of computed styles for a change to the stylesheet meant to show as before, and the Python suite for the tools, with the disc where a reading needs it.
[CLAUDE.md](../CLAUDE.md) states the rules under "Where a check lives";
this document says how each suite runs and what its pass cannot show, what holds a reading to its disc, how a test is added, and the budgets.
What a test file holds, the titles of its tests say, and no list here says it again.

## The suites

`npm test` runs the unit tests under `tests/unit` with Node's own runner, every file in its own process, in a few seconds;
they read the shipped levels, objects, annotations and releases through `tests/unit/fixtures.js`, and the synthetic disc image `tests/unit/synthetic.js` builds from the page's own writers.

A test that reads a disc, here or among the tools' tests, runs where that disc's variable is set ([tools.md](tools.md)) and is skipped where it is not, which is every run of CI.

The docs' tests hold a document's figures to what gives them, a shipped file, a module, a committed map or a tool's own table, and some to the disc where its variable is set;
a figure no test reads goes stale with nothing failing.

Of `docs/sound.md` no test reads the bank's figures that no shipped file holds, the decoder's shifts, its clamp and its filters' weights, which `adpcm.test.js` holds the decoder itself to through the fixture's vectors, and what `kula_sfx.py` alone measures or computes, nor the loop address every record gives, the SPU's interpolation or the page's own ramps, so a change to one of those is checked against what gives it by hand.

`npm run test:browser` runs the browser tests under `tests/browser` with Playwright in Chromium, at 1280 by 720, against the site served from `public/` on port 8480;
every test opens its own page, so the tests of one file run spread over the workers as the files do.

The site is served over HTTP/1.1, by `tests/browser/serve.py`, so that a page keeps its connections open:
at one connection a request, the server's default, a run leaves more connections closing than the machine has ports to open new ones from, and the tests late in it fail to reach the page.

One spec runs with its name after the command, `npm run test:browser -- play-hud`, and one test with `-g` and a piece of its title.

CI runs the browser suite in Playwright's own container image at the version `package.json` pins `@playwright/test` to, which carries the browser build that version expects with Node and Python beside it, so the job installs none of them.

CI draws the page in the image's fonts, WenQuanYi Zen Hei and its Mono face, so a browser test of layout and boxes can pass on a developer's machine and fail in CI.

CI stops each job the deploy waits on at a count of minutes the workflow names, several times what the job takes, so a check that never ends fails its job where the host would let it run for six hours.

`npm run pixels` renders the working tree and a ref, `HEAD` unless one is given, over the matrix in `tests/pixels/cases.js` with the clock held still, the ball stood on a level for the play cases, and names every capture that differs;
it proves a change meant to draw as before, a move or a re-wiring, and is not run for one meant to draw differently.

The matrix runs with the editor absent and again with it loaded by a level kept in storage, that side working Your levels open and scrolled into view so the level's tile paints before every capture, and a still paint that left the frame's view or its switches swapped would show in the map's hashes.

`npm run styles` opens the page at the working tree and at a ref, `HEAD` unless one is given, in each interface state of `tests/styles/states.js`, and compares the computed style of every element and of every `::before` and `::after` it draws, naming every state in which one differs, with the elements and the properties;
it proves a change to the stylesheet meant to show as before, a rule moved or a file cut, and is not run for one meant to show differently.

A state opens what it shows by its link, by what storage keeps or a file is answered with before the page loads, or by steps through the page's own controls, or through its modules or an event the browser would send where no control serves.
It names a selector that stands once what it shows is open and, but for the plain map's own states, is absent from the plain map, so a state that fails to open fails the run.
A new surface earns a state.

The states stand in a list for each subject beside `tests/styles/states.js`, which joins them.
A new state goes in the list of the surface it shows, and one that shows surfaces of two lists stands with the surface it names first.

A state that drives the ball holds the game's clock before its first step, as a browser test of play does.

Hover, focus and active are forced on every element one at a time and then all at once, since forced alone each rule under one of them shows, and only forced together do they show which of their rules stands over the rest.

A state's selector is one that stands with hover, focus and active forced on every element too, since it is looked for again as the last read leaves the page.

`npm run styles -- --unseen` names every rule of the stylesheet that no state puts on screen.

What the proof cannot read is a pseudo-element the browser gives no computed style for, the search box's cancel button and a fold's marker, and a rule whose element no state renders is compared only as far as an element with no box computes.

An animation is compared at one moment alone, at its first frame where reduced motion switches it off and at its end where it does not, so a change to another frame of its keyframes is not seen.

A declaration is compared only in a state where it decides, so one that another rule stands over in every state is compared in none, as the look a toast wears while it fades.

`npm run frame` and `npm run boot` are measurements, not checks: where a frame's time goes, and when the page's first paint and its first frames land over a throttled network.

The head of each script, under `tests/pixels`, `tests/styles`, `tests/frame` and `tests/boot`, says what else its command takes.

`python3 -m unittest discover -s tools/tests` runs the tools' tests;
`python3 -m compileall -q tools/` and `ruff check tools/` at the release [.github/workflows/ci.yml](../.github/workflows/ci.yml) pins complete the Python checks.

Without a disc the tools' tests run over fixtures, readings typed by hand and executables laid out from the committed maps' words, so none of them proves a reading:
what holds a reader to an executable is its tool's own run against the disc, as `python3 tools/kula_motion.py --release <id>` with that release's disc variable set, which stops at the first instruction that is not the one expected.

Some readers run in no test without a disc, the hall's reader in `tools/kula_motion_sound.py` and most of those in `tools/kula_skins.py` among them, so a change that breaks one passes the suite in CI and shows only where a disc is read.

A reading only the disc can hold is held by the tool's own check against each of the three discs, `python3 tools/kula_kwl.py --check` with `KULA_DISC` set and `--release eu` or `--release jp` with `KULA_DISC_EU` or `KULA_DISC_JP` set, or by a rebuild with `python3 tools/kula_build.py --all`, the three variables set, that changes nothing committed.

## Where a check lives

A unit test holds anything a module computes: the simulation and the pure modules under `play/`, the camera's arithmetic, the sentences, the formats and their readers and writers.

A browser test holds only what only a browser shows: layout and boxes, a pointer or a key reaching a control, focus, the lazy load, the canvas's pixels and the live region.
It asserts the wiring, that the strip says one thing after another, and never replays frame by frame what a unit test replays.

Two cases show the line.
The lethargy pill's pace is held pass by pass in `tests/unit/passes.test.js`, and the browser asserts once that a step of a sixtieth runs one game frame to the frame of the take and two run one from the frame after.
The sunglasses' spells are held frame by frame in `tests/unit/rules-under.test.js`, and the browser asserts that every invisible block shows while they last, blinks as they wear off and hides after, the strip saying so.

A game formula is never re-derived in a test; the test reads the table's word and the module's result.

## How a test is added

A spec file is one subject, named for it: a new browser test goes in the spec of its subject, and a new spec is made only for a subject no spec holds.
The helpers two specs need live in a helper module beside them:
`tests/browser/helpers.js` holds what the map's specs share, and each other module is named for its area, as `playhelpers.js` is for play;
a helper one spec needs stays at that spec's head.
Read a helper module's exports before writing a helper of your own.

A feature commit adds a unit test where the change is arithmetic, one assertion to the browser test of the same behaviour where it is wiring, and a new browser test only for a new behaviour the browser alone shows;
its body names the unit test, by file and title, that holds what the change computes.

A browser test that reads a point to click soon after the page opens waits through `still` in `helpers.js` for the page's transitions to end, since the sidebar slides in as the page opens, the canvas narrowing and the fitted view following it, and a point read on the way stands beside the thing once the slide has ended.

A test that something is not asked for reads so only once it would have been, since any sooner it passes whatever the page does:
past the page's idle, through `idled` in `soundhelpers.js`, for what the page leaves to its idle, and past the failure of the first ask for what a page would ask again.
`idled` is begun only once the page has asked for that idle, as after `textured` in `helpers.js` for the bank a visit or a link fetches ahead, which waits on the level's textures first.

A test of what the toasts say keeps each as it appears, through `keepingToasts` in `soundhelpers.js`, which counts a toast said again while it shows as its bar starts afresh, rather than counting the toasts standing, since each leaves on a timer of its own.

A browser test of a tile's repaint, as an update or a change of density gives a tile in view, reads it in the same step, since that paint is synchronous and a poll would pass a late one.

### Sounds

A browser test reads a short sound a frame at a time, through `firstSounds` in `soundhelpers.js` begun before what starts the sound, or through `firstTwo`, which steps the held clock itself, since it can start and end between two of Playwright's round trips.

What both read is `voices` in `js/viewer/chrome/sound.js`, the page's own record of what it handed its audio, so neither says that a sound comes out:
`heard.spec.js` holds that, the one spec that reads the page's output.

A test that reads through `voices` that a sound is hushed, cut or faded reads too, through `voicesOf` in `soundhelpers.js`, that its source's `stop` was called, since the page takes a voice off `voices` in a statement of its own, whether or not it stopped the source;
what is read is the call and not the source's end, which comes a fade later on the audio's clock.

A test that a voice's gains are asked to rise or fall, and are not set outright, reads through `voicesOf` the time constant each was asked to ease with beside its level, since a gain set outright would pass a read of its level alone.

A test that reads the sound of a pick, or of a press of a switch or an exit in the panel, awaits the bank through `banked` first, since such a sound is dropped past half a second, where Play sound waits for its bank however long.
A test of play's sounds awaits it before it steps the game to a one-shot, since one that play calls while the bank is on its way is dropped, or to a loop that must sound before play's frames stand, since a loop waits for the bank.

Sound effects stands on by default, so a test whose premise is the switch off, a visit that asks for no bank, a pick that plays nothing or a bank held back or lost, keeps it off through `soundOff` before the page loads, since a bank fetched ahead would disturb it.

The held clock holds no sound:
a voice leaves `voices` as its sample ends in real time, and what the page puts out is on the audio's clock, so a test that counts a run's voices steps the frames itself in one evaluate, and one that hears polls a frame at a time under a deadline and never waits a fixed time.

The test of a pick while the ball is on the level, in `play-sounds.spec.js`, picks with a plain click, since a right click is offered to no tool and so would sound though play took every click for itself.

The test of the level started again, in `play-sounds.spec.js`, steps no frame after the press, since the reaper's next pass takes the cut loop off play's bus whether or not the level's sound was made afresh, and counts the start's sources, since the first run's start may still sound on the bus as the level ends.

The test of a link that brings another disc to a page already open, in `boot.spec.js`, opens on no link and follows one to another level, so that a page that took the first link it hears for the one its visit opened on, or kept the bank anew on every `level-changed`, would fetch nothing and fail it.

The test of a link back to a disc whose textures have landed goes from the Japanese disc to the US disc within one world, so that no `atlas-loaded` follows the link, and a page that waited for one would fetch nothing and fail it.

The suite runs in Chromium, where Playwright grants the page activation and a context runs as it is made, so no browser test holds the unlock a press makes in a browser that starts a page's sound only from a press;
`js/viewer/ui/audio.js` keeps the unlock within the press, before anything is awaited.

The unit tests of `js/viewer/ui/audio.js` run in a browser of the test's own, so they say what the page asks of a browser and nothing of what a browser allows.

What the suite holds of the unlock is, for the presses that ask for the ball, the event it is made within, and for `p` among them that play is asked for first, which `makingContexts` and `askedAndBegun` in `soundhelpers.js` read;
no browser test reads the event of the unlock that a pick, Play sound or the Sound effects switch makes.

The tests of the level's start on a context yet to run, in `play-suspended.spec.js`, hold the clock before the press, since `js/viewer/ui/audio.js` counts a context as waking for three seconds of the page's clock from its press, and play's modules load on that press, over as long as the machine takes.

In `heard.spec.js` the page's output is heard where anything stands in the analysers' whole span, so that a look that comes late still finds a short sound, and silent where nothing stands in the newest sixth of a second, a stretch none of the bank's loops falls silent for.

Two looks at the two sides' analysers can fall a block of samples apart, so a test compares the sides by their peaks over the whole sound, through `loudest` at the head of `heard.spec.js`.
It begins `loudest` before it steps the frames to the sound, which can pass out of the analysers' span in a stall, and then holds the frames until `loudest` is done, since a later sound begun before the silence would be measured with it.

A test that hears play keeps the disc's bank back until play has drawn a frame, through `playUnheard` at the head of `heard.spec.js`, since the arcade's level opens on its start's sound, about two seconds long, which would be heard over the sound the test means, and a one-shot that play calls before its bank has landed is never heard late.

### Play

A browser test of play holds the page's clock before its first step of the game, through `frozen`, `onward` and `stepUntil` in `helpers.js`, opens its level through `drafted` or the play helpers' drafts, and reads the frames it means;
it waits on the wall clock only where the wall clock is its subject.
The live region, the toasts, the drawer and the hash's deferred write run on timers and animation frames the held clock does not drive, and a held-clock test awaits or flushes them, or installs Playwright's own clock before the page loads where a timer is what it waits for.

A browser test of play whose subject is not the view, and which reads the flat view's figures or a point the ball covers through the game's eye, turns Perspective off through `flatView` in `playhelpers.js` before play starts, since play opens through the game's eye.

A whole frame along a path the map takes only in Apple's WebKit is drawn in Chromium by a page that reads to the map as that engine, its init script defining `GestureEvent` before the modules load, so its test holds what Chromium paints along that path and nothing of what Apple's own painter makes of it.

With the page's clock running, a key tapped to move the ball while a level's opening holds the pad dead is pressed through `betweenFrames` in `playhelpers.js`, which holds the clock over the press:
Playwright sends a key's down and its up as two events, and a frame of the opening that runs between them takes the key as held, so the tap is not kept for the frame that reads the pad.

A browser test that reads what a pass drew while the passes wait more than one blank, under the lethargy pill or through a teleporter's flash, steps to that pass from the pass before it and reads on the step that reaches it, taking no step first:
the clock is held with the blanks the page's own draws left owed, up to a blank short of a pass, so the first step past a pass may be a blank or the next pass, and a draw that follows a pass with no pass of its own lays the ghost the pass kept, not the ghost it drew.

### Unit tests

A unit test of the simulation builds its level from the builders beside its file, `rules-level.js` or `hazards-level.js`, each of which sets the viewer's state from the fixtures as it is imported, or `ball-lattice.js`, which sets none;
a test of a project's document builds it from `project-doc.js`, which sets that state too.

A unit test that holds a lookup to the shipped table, as `sounds.test.js` does a few numbers' samples and three notes' rates, writes out the figures it gives, so that a rebuild that moves one of those entries fails there;
a move of any other entry fails nothing there.

A unit test that steps a run and is not about its opening puts the run past it through `opened` in `rules-level.js` or `standing` in `hazards-level.js`, its wait out and its holds over, since the holds stand the walkers, the hazards and the contact walk through most of the opening's frames.

A loop of a unit test that steps a run until something comes counts its own turns, through `until` or `bounded` in `rules-level.js` or a counted `for`, and never leans on the run's frame, which stands still once an outcome stands, so that a run that ends early fails its test where a loop with no bound would hang `npm test` with no test named.

A hand in a unit test that must time a press against the level, as on a crumbling block, is written against the run's state, a press as the ball lands or while it falls, and not as a table of frames, so a change to the rules' timing moves the hand's presses with it and fails no test for the timing alone.

A test that holds a sentence of a document reads the document through `docText` in `tests/unit/fixtures.js`, or through `doc` in `tools/tests/docs_fixture.py` where it is a tool's test, each paragraph on one line whatever lines the file breaks it over, so that a pattern runs on from one sentence into the next.

## The budgets

A module, a stylesheet partial, a spec or any other script under `tests/` but a unit test stays under 800 lines and a unit test or a tool under 1,000, held by `tests/unit/sizes.test.js`;
a file already over its cap stands in the test's table at the next hundred above its size, a row a commit may lower and none may raise, and the commit that brings the file under the cap takes its row out.
A change that would push a file past its cap or its row splits the file first, where its sections join, a subject to a file.

A browser test runs under five seconds on a developer's machine and ten in CI;
one that cannot carries `test.slow()` with a line saying what it waits for, and the suite's reporter names any other and fails the run.
The suite's wall time locally is its tests' time spread over the workers; in CI it is the sum over the workers of each shard, so only cheaper tests lower it.
