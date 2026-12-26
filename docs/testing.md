# The checks

Every check of the repo lives where what it checks is computed:
a unit test for what a module computes, a browser test for what only a browser shows, a pixel capture for a change meant to draw as before, a comparison of computed styles for a change to the stylesheet meant to show as before, and the Python suite for the tools, with the disc where a reading needs it.
[CLAUDE.md](../CLAUDE.md) states the rules under "Where a check lives"; this document says what each suite is, how it runs and how a test is added.

## The suites

`npm test` runs the unit tests under `tests/unit` with Node's own runner, every file in its own process, in a few seconds;
they read the shipped data through `tests/unit/fixtures.js` (`map_data.json`, `objects.json`, `annotations.json` and the release files under `releases/`, the US file's layout among them as `packs`), which also holds the few helpers the files share, and the synthetic disc image `tests/unit/synthetic.js` builds from the page's own writers.

`patch.test.js` holds the placer and the patch writers to the digests of `tests/fixtures/patch-digests.json`, and `patchread.test.js` the patch readers to the same digests, applying each patch the writers make over the synthetic image, naming the slots it changes and refusing a damaged window or a block check of another image;
a test of each runs over the disc where `KULA_DISC` names it and is skipped where it does not.

`adpcm.test.js` holds the viewer's decoder of the sound bank to the vectors of `tests/fixtures/adpcm-vectors.json`, which `python3 tools/kula_sfx.py --vectors` writes from synthetic blocks with the Python decoder, to every refusal of a bank or a sample out of its shape, and to every sample of the banks the release files name, each as the release's sound table ships it.

`sounds.test.js` holds the pure module `js/viewer/sounds.js` to the shipped sound tables and banks:
a number's sample, a note's rate, how long a voice sounds and what of its sample it plays when, a moment's level, its sides and a follow's sides, the moments a thing, a pick and a press play, a bank held to its table as it lands and the deadline a sound waits on its bank by, and what a draw does with a game's voice table through `voiced`, over voices the test lays.

`sounds.test.js` holds a number's sample and a note's rate to figures written out in it, the samples a few numbers take on the US disc and on the Japanese disc and the rates of three notes on each disc, so a rebuild that moves an entry of a table or a pitch fails there, and the test writes neither lookup again.

`sounds.test.js` also holds how long a sound started on a context that does not run gives the context to run in, through `graceOf`:
what is left of a pick's or a press's allowance, and no bound for a sound started on a context that runs or asked for by Play sound.

`sounds.test.js` also holds how a draw stops a sounding voice, through `stopOf`:
with no fade where the context has not run since the voice began, not at all for a one-shot begun on a context that did not run once the reaper's passes have freed it, and over the fade asked for every other voice.

`sounds.test.js` also holds which levels ring in the hall through `ringsHall`: one with a lethargy pill on any of its blocks, and none for any other thing a face can hold.

`audio.test.js` holds the wait `js/viewer/ui/audio.js` says through `waking` over a browser of the test's own, a clock it steps, the browser's word on whether it has counted a press, and a context that stands suspended and keeps each resume asked of it until the test turns its state:
a press's resume waking the context until `WAKE` has passed, a press that asks again beginning no second wait, a change of state or a resume that settles ending it, and a resume asked before the browser has counted a press beginning none.

`audio.test.js` holds the end of that wait as `wakeOver` promises it too, over timers the test keeps and runs itself:
settled already with no wait on, and settling as the resume settles or is refused, as the state changes, or by a timer of what is left of `WAKE`.

`audio-refused.test.js` holds what `js/viewer/ui/audio.js` does with a context the browser refuses, in a file of its own since a refusal stands for the module's life, over a browser of the test's own that refuses every context asked of it and keeps what listens on its window:
the unlock that meets the refusal says `sound-refused` once on the bus, after which `canSound` says no, no press is listened for and none asks for another context.

`audio-presses.test.js` holds the presses `js/viewer/ui/audio.js` listens for on the window, each walk in a browser `audio-browser.js` beside it stands:
wanting sound listens for no press and asks for no context until an unlock makes one, and from then each press `PRESSES` in `audio-browser.js` names, and no other, heard ahead of the page's own listeners, wakes the context while it does not run and sound is wanted.

`audio-presses.test.js` also holds where the page listens for no press:
after an unlock that makes the context while sound is not wanted, whatever the context then does, until sound is wanted;
and for a context that runs, whether it runs as it is made, which a walk asks of the browser through `born`, or a press finds it running with the browser having said nothing, and such a context is asked nothing.

`audio-presses.test.js` also holds that a press heard on the window counts as waking a context that has stopped, as an unlock does, which it reads through `waking` on the browser's standing clock.

`audio-hidden.test.js` holds what `js/viewer/ui/audio.js` does as its page hides and shows, each walk in a browser `audio-browser.js` beside it stands:
a hidden page suspends a context that runs and listens for no press, and shown again wakes it and listens for a press until it runs;
a page shown again while its context still runs listens for no press;
a page hidden while its context does not run suspends nothing and wakes nothing as it shows;
a page that wants no sound suspends and wakes its context the same way and listens for no press;
a page left suspends as a hidden page does;
an unlock and a press on a hidden page ask nothing of the context;
and a suspend or a resume the browser refuses raises no error.

`audio-made.test.js` holds how `js/viewer/ui/audio.js` asks the browser for its context, each walk in a browser `audio-browser.js` beside it stands:
the browser's audio session is set to mix with what else plays before the context is asked for, and a session that refuses its type leaves the context to be made all the same;
a browser that has its context under the prefixed name alone, which a walk asks of the browser through `under`, is asked for it there;
and with no Web Audio, `under` naming none, the page cannot sound, asks for no context and listens for no press, and every call does nothing.

`audio-browser.js` stands the browser of such a walk and imports `js/viewer/ui/audio.js` afresh into it, since a module makes its context once:
a window and a document that keep what listens on them, a listener once a type and a phase as a browser keeps one, a clock that stands, and an audio context that keeps what is asked of it, changes its state only as the test says, so that a walk reads what the page does between an ask and the browser's answer, and refuses what was last asked of it as the test says.

The tests of play's sounds, the pure module `js/play/sounds.js`, a subject to a file, run levels the rules' builders lay through `play-sounds-run.js` beside them, which steps each frame through the rules and then the sound as play does and reads the calls the frame made, every number and volume read from the shipped sound table.

`play-sounds-events.test.js` holds the calls each frame makes from its events and the run's words, what the ball takes and meets, its landings, a block marked and the level's start, and the gates no level reaches driven with events of the test's own.

`play-sounds-voices.test.js` holds the voices those calls take and free, the voice table's counts driven with events of the test's own, and a run started again starting its voices afresh.

`play-sounds-voices.test.js` holds a run's sound made past the run's first frame too, as where its frames were run unheard:
no voice taken and the level's start uncalled, and a block the run has breaking up sounding no break as it breaks on where one that stands whole as the sound is made sounds it, while `play-sounds-moving.test.js` holds a hum of the platforms' runs before the first frame uncalled there.

`play-sounds-voices.test.js` holds `stopOf` in `js/viewer/sounds.js` to the reaper too:
a one-shot begun on a context that did not run is stopped on every frame it stands in the table, and left to its source on the frame the reaper has freed it.

`play-sounds-voices.test.js` holds a cut voice the same way, the outcome's first frame cutting every tagged voice, a cut voice standing in the table until the reaper's next pass silences it, its entry taken by a call later in the frame of its cut under the US disc's table and held until its silence under the Japanese disc's table.

`play-sounds-voices.test.js` holds the time the voices are timed by over a run that takes the lethargy pill:
each frame's time runs on by what `blanksOf` in `js/play/passes.js` gave as the frame before left the run, one a frame to the take's frame, the pill's blanks from the frame after it and one again once the pill's screen has cleared.

`play-sounds-under.test.js` holds fire's and ice's loops the same way, each called and cut under its tag by the word for what the ball stood on as the frame before left it, on the ground and in the air, and fire's loop called only once the start's guard is down, under the Japanese disc's level words with Cross held through a restart.

`play-sounds-under.test.js` holds both loops through the opening's hold too, where the hazards are not run:
a ball that starts on ice or on fire calling its loop on the run's first frame and, stood onto the other inside the hold by `stand` in `js/play/rules.js` with the sound told through `restood`, keeping that loop and calling no other until the first frame past the hold, which `holds` in `js/play/rules.js` gives.

`play-sounds-under.test.js` holds each loop's wait for the ground by a ball that comes over its block in the air, a hop on fire and a jump from a plain block onto ice:
nothing is called while the ball is in the air over the block, and the loop on the first frame it is over it on the ground.

`play-sounds-under.test.js` holds the two loops through an ending too, the run ended by `end` in `js/play/rules.js` on the frame that first leaves fire or ice under the ball and the ending's passes sounded as play sounds them, with no frame of the rules run:
no pass calls the loop, which nothing would cut.

`play-sounds-moving.test.js` holds what moves the same way, its calls, follows and cuts from what travels as the rules step it, each frame handed what builds the game's view through `gameView` in `js/play/eye.js` as play hands it, the view built only on a frame the moving spikes sound, the sides read through `sidesOf` and `followedOf` in `js/viewer/sounds.js`, the frames through the walkers and `lands` in `js/viewer/motion.js`, the tags, where each is heard from and the spikes' moments through `tagOf`, `fromBall`, `fromEye` and `spikeMomentOf` in `js/play/sounds.js`, the hums of the platforms' runs before the first frame off the walker's `early` and the frames the opening holds off the run's `opening`, so nothing of the call's arithmetic is derived again in the test.

`play-sounds-moving.test.js` holds `tagOf` itself to the table's words:
a hum's tag is the table's `tag` at a level's first record and its `per.record` more for each record on, and a fast star's whirr's tag the same by its `per.entry`.

`play-sounds-moving.test.js` holds what the step is for over two platforms of one level and over two fast stars:
each sounds under a tag of its own, each voice is followed from its own mover alone, and a platform's arrival cuts its own hum and leaves the other platform's hum ringing.

`play-sounds-moving.test.js` holds what moves to the ball's centre as the frame began by a ball that rolls as it sounds, round the level's row or set rolling just before:
a platform's hum and its follows, a fast star's whirr and its follow, the wandering ball's dash and the corkscrew's landing are each at the sides heard from where the frame found the ball, and each test holds that the sides heard from where the frame left the ball differ.

`play-sounds-moving.test.js` holds the corkscrew's landing to where the move before left it the same way, the corkscrew beside the ball's row, where the sides heard from where its move leaves it differ.

`play-sounds-moving.test.js` holds the order of the two calls on a frame a platform hums and a corkscrew lands on, run to the first such frame of a level that lays both:
the hum takes the earlier voice.

`play-sounds-moving.test.js` holds a moving spike's rise to the hazards too, in each phase:
the ball stood on the spikes the frame before their rise is caught on the frame after it, as the hazards read the frame before, and not on the frame of the rise.

`play-sounds-moving.test.js` holds `spikeMomentOf` itself over a small table of the test's own, the retraction's frame with the rise's frame:
a spike's moment is its rise or its retraction on the frame of its phase's cycle the table gives each, round after round, and nothing on any other frame.

`play-sounds-moving.test.js` holds `fromEye` itself the same way: a cell is heard from its block's centre, the cell's own point by the table's shift as the view turns and moves it, in whole units.

`play-sounds-moving.test.js` holds `fromBall` itself by places of the test's own: a thing is heard from where it stands less the ball's centre along each of the level's axes, in whole units.

`play-sounds-moving.test.js` holds the hums through a level laid again under the run too, by `relevel` in `js/play/rules.js`:
a humming platform the level laid again leaves out leaving no hum, the cut taking no other voice, and one whose record it moves humming under its tag as it now is, and under no other, from the last frame of its next dwell.

`play-sounds-moving.test.js` holds the hum such an edit cuts to the sides it stood at too:
a platform whose record the edit leaves where it was is laid again under the same tag and moves on the first frame after it, and that frame's follow takes no cut voice.

`play-sounds-moving.test.js` holds the moving spikes through a level laid again the same way:
a spike the edit adds sounds its rise and its retraction through its next cycle, and one the edit takes away sounds no more.

`play-sounds-moving.test.js` holds what moves through an ending the same way, the run ended on the frame a platform's hum, a corkscrew's landing, a wandering ball's dash or a fast star's whirr is called:
no pass of the ending calls anything, though the walkers stand where that frame left them.

`play-sounds-moving.test.js` holds the module's own side of the moving spikes through an ending, each pass handed what builds the game's view, which play hands none of them:
no rise is called after an outcome on the frame of one.

`play-sounds-clock.test.js` holds the clock's last seconds over levels run down to them, on the US disc's and the PAL disc's tables, each tick's frame read off the drops of the HUD's count through `secondsOf` in `js/play/phrases.js` by the release's own rules, and its number, volume and tag off `tickOf` in `js/play/sounds.js`.

`play-sounds-clock.test.js` holds the tick due on the frame of an ending the ball is spared too, called as on any frame and left ringing under its tag, and the tick after it.

`play-sounds-endings.test.js` holds the Japanese disc's endings over levels ended and rooms played under that disc's sound table and rules, a way out at the end screen's perfect score and short of it, the lesson told by its pack's count, the clock run out and a Simon room done and lost, and the US and PAL discs' tables calling nothing at the same endings.

`play-sounds-endings.test.js` holds the game's end the same way on every disc's table, a death taking a run's total below nothing on an ordinary level of the arcade sounding it on the pass of its ending `overOf` in `js/play/sounds.js` gives, the outcome's first frame the first whether the death comes on the run's first frame or after others, and a death that leaves the total above nothing or at exactly nothing and a run with no game sounding none.

`play-sounds-endings.test.js` lays the total a death leaves at exactly nothing as that death's own penalty, read off what `conclude` in `js/play/game.js` settles on a run of its own, so it works no penalty out again.

`play-sounds-endings.test.js` holds the game's end to the level's word and the game's mode word over states no run reaches, each laid with the total below nothing and ended by the same death:
a level with no key, a hidden level and a Simon room sound none.

`play-sounds-hall.test.js` holds which voices play sends to the reverb, by the lethargy pill's mode word as each call reads it:
a voice keeping the mark for its life and one keyed on once the word has cleared unmarked, the pill's own take sent where a call of the ball's routine before it on that frame is not, and on the frame the screen's fade clears the word the clock's last seconds unsent where the ball's routine's calls are sent.

`play-sounds-hall.test.js` holds the rest of the frame the pill is taken on too:
the takes the contact walk makes after the pill's take sent and a crumbling block's break after them unsent, by events of the test's own, a moving spike's rise or retraction that falls on the frame sent, the ball set rolling so that it takes the pill on a frame a run at rest sounds the spike on, and fire's loop unsent under a ball that takes the pill standing on fire.

`play-sounds-hall.test.js` holds fire's loop sent on the frame the fade clears the word, called ahead of the frame's events by the word as the frame found it, which the test lays by hand.

`play-sounds-hall.test.js` holds a level that ends under the pill's screen too, its clock run out by the rules:
the ending's call and the game's end unsent where a call of the ball's routine on the outcome's first frame is sent, and the game's end a blank a pass on.

`play-sounds-hall.test.js` holds a death undone under the pill's screen too, by `revive` in `js/play/rules.js` with the sound told through `restood`:
the clock's tick on the frame of the death sent, and the frame after sending the ball's routine's calls and waiting the pill's blanks.

`play-sounds-spared.test.js` holds an ending the ball is spared, each frame run as play runs it with every death undone by `revive` in `js/play/rules.js` and the frame's sound told of an ending undone:
a fall off the level beside a running platform cutting no hum and skipping no call, held frame by frame to a run with no fall.

`play-sounds-spared.test.js` holds the ball stood again between two frames too, by `revive` and by `stand` in `js/play/rules.js`, the sound told so through `restood` in `js/play/sounds.js`:
a hum called and followed from where the ball is put back from the frame after a fall, either telling alone leaving that frame its calls, a corkscrew's landing on the frame after it catches the ball, and fire's loop on the first frame a ball put back or put on fire stands there.

`play-sounds-spared.test.js` holds the catch of a death that follows a death undone too:
a jump onto spikes with a key held, a death on every frame, calling the catch once, and again only after a frame with no death or for a ball put there by `stand`.

`reverb.test.js` holds the hall's response, the pure module `js/viewer/reverb.js`, to the registers the motion table ships:
each side's first sound at the delay they give and at the shares of the volumes it passes, the decay a round of the same-side reflection on, the end at the floor with nothing at it a turn of the ring past, the ring's clamp, and the response at the SPU's own rate and at another.

`reverb.test.js` also holds each later comb tap's first sound to a sample of its own, at the tap's own distance under the reflection it reads and at that tap's own volume's share, a volume under nothing turning it over.

`reverb.test.js` also holds the sample after a comb tap's first sound to what the reflection's low-pass keeps of the pass before, for a tap that reads the same-side reflection and for one that reads the different-side reflection.

`reverb.test.js` also holds the taps that take a response to the SPU's rate, over a response of the test's own with one sample alone in it:
the same taps either side of the sample wherever it stands, the first and the last among them, and nothing past their reach.

`reverb.test.js` holds the taps themselves, their values and their order, to psx-spx's table written out in the test, over such a sample with nothing either side of it as far as the taps reach, since the motion table ships none of them.

`community.test.js` holds the committed index of the community levels, `public/community/index.json`, to the records under `catalogue/levels/` and the ledger `catalogue/ids.json` through the functions of `tools/community.js`, a tool under `tools/` whose check runs under `npm test` rather than the Python suite, every id the ledger has issued to exactly one of a record and a retired id, the tool's refusals to hostile documents built in the test, its command over a scratch root, and the lines of `docs/tools.md` and `docs/community.md` that count the tools and say what this one refuses.

The unit tests also hold the repo to its conventions:
`imports.test.js` the layers, the preloads, the pure modules of play, the page's wiring to the boot, every wait on the page's idle to the one that bounds it and every module to parsing in older WebKit and in the Wayback Machine, `prose.test.js` the docs' lines to where `tools/prose.js` ends them, that tool to its rule, their paragraphs to a length and their possessives to their nouns, `sizes.test.js` every module, stylesheet partial, spec, unit test, other script under `tests/` and tool to a size, and `stylesheet.test.js` the stylesheet's partials to the two pages' links.

Of the other conventions, `docs.test.js`, `docs-releases.test.js`, `docs-sound.test.js`, `docs-sound-bank.test.js` and `counts.test.js` hold the README's and the docs' figures to the data, `hashes.test.js` that nothing cites a commit by its hash, `kinds.test.js` that every kind and type a script names is one `KIND` and `TYPE` hold, `site.test.js` what the site may say, `address.test.js` that the contact address stands whole in nothing the site serves, `backlog.test.js` the backlog's numbering and links, `ci.test.js` the image of CI's browser job to Playwright's pin and every job the deploy waits on to a time limit, and `frame.test.js` the frame tool's parts to the functions the viewer defines.

`docs-sound.test.js` holds a figure of `docs/sound.md` that the map computes to what the module computing it gives over the shipped tables, the clock's ticks through `tickOf` and the game's end's passes through `fullOf` and `overOf` in `js/play/sounds.js`, the sides of a call made from where a platform stands through `sidesOf` in `js/viewer/sounds.js` and a level's starting clock through `clockFilled` in `js/viewer/release.js`, so it derives none of their arithmetic again.

`docs-sound-bank.test.js` holds what `docs/sound.md` says of the bank to the banks the build ships and each release's sound table, in rows of a label, the value those files hold and the pattern of the sentence that gives it:
a bank's size, its count and where its first sample opens, a block's size, the ranges, the filters and the flags the blocks name and what a block decodes to, the one-shots and the loops with the flags each ends or repeats on, the note words, which disc plays the US bank and what the Japanese bank shares with it, changes and adds, each bank read through `bankOf` in `js/viewer/sounds.js` as the page holds it to its table and decoded through `js/viewer/adpcm.js`, and the wait of a pick's sound on its bank to `LATE` in `js/viewer/sounds.js`.

`docs-sound-bank.test.js` also holds the seconds `docs/sound.md` gives a press to run the context in to `WAKE` in `js/viewer/ui/audio.js`.

A figure of the bank that no shipped file holds takes no row there and stays prose:
the decoder's shifts, its clamp and its filters' weights, which `adpcm.test.js` holds the decoder to through the fixture's vectors, and what `kula_sfx.py` alone measures or computes.

How far the PAL voice plays the bank's words under the rate `kula_sfx.py` writes them at takes a row all the same, since the PAL table ships the pitch of every note:
the widest gap in hertz and as a share of that rate, the word it falls at and the one word with none, worked out against the rate equal temperament gives a word.

The loop address `docs/sound.md` gives every record stays prose as well, a reading of the executable that no shipped file holds.

`imports.test.js` holds its table of layers to an order of its own too, a row naming only itself and the rows beneath it, where a file a row names stands for its folder, so two rows that name each other fail there, a cycle through them named once, though no module yet imports along it.

`imports.test.js` holds every entry of the table to naming something as well, a row, the vendored library's folder or a module, so an entry spelt wrong fails there.

A module a row names is held to being imported from that row's folder, so a row lets in no file that nothing of it uses.

`imports.test.js` holds the page's wiring to the boot in two tests, each read off a parse of every module:
a top-level statement in a module other than `main.js` or one under `format/` fails the first, which first finds the boot's own statements so that a sweep matching nothing cannot pass, and the second takes every function a module exports under a name beginning `wire` or `boot`, declared at the export or listed by it, and fails one that is not called exactly once, is called outside `main.js` and outside a function so named, is imported under another name or is handed on as a value.

`stylesheet.test.js` holds the partials under `public/css` to their names, the stylesheet links of the page and of the page for a missing path to them, in name order and after the page's inline script, the list of partials in `docs/viewer.md` to the folder, and every custom property the page for a missing path reads to a partial it links.

`stylesheet.test.js` holds the blocks under a phone's width, in a short window and under reduced motion, any `@media` block that names `max-width` or `max-height`, writes `width <` or `height <`, or names `prefers-reduced-motion`, to the partial linked last too, since a rule under any of those queries wins a tie against the rule it narrows by coming later, and leaves a block for a pointer that hovers with its surface.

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

The ref is served straight from the repository, each file read as it is asked for on a port of its own, so nothing is checked out; `tests/public.js` serves both trees, a folder or a commit.

The matrix runs with the editor absent and again with it loaded by a level kept in storage, that side working Your levels open and scrolled into view so the level's tile paints before every capture, and a still paint that left the frame's view or its switches swapped would show in the map's hashes.

The matrix also stands levels on the other discs, such a case naming its disc in its id, `A/B1/jp/v1`, which the harness sets through the release model before it selects the level and puts back once the case is captured, so a ref from before that model runs those cases on the US disc.

The play cases stand the ball with Perspective on, through the game's eye, and a few with it off, in the flat view, their ids saying so, `play/L1/flat`.

`npm run styles` opens the page at the working tree and at a ref, `HEAD` unless one is given, in each interface state of `tests/styles/states.js`, and compares the computed style of every element and of every `::before` and `::after` it draws, naming every state in which one differs, with the elements and the properties;
it proves a change to the stylesheet meant to show as before, a rule moved or a file cut, and is not run for one meant to show differently.

A state is a size and kind of screen, what is kept in storage or answered for a file before the page loads, what the page is asked to open through its own controls, or through its modules or an event the browser would send where no control serves, and a selector that stands once it is open and is absent from the plain map, so a state that fails to open fails the run;
each is opened on a page of its own at both trees, and a new surface earns a state there.

The states stand in a list for each subject beside `tests/styles/states.js`, which joins them:
`viewerstates.js` for the plain viewer and the page for a missing path, `editorstates.js` for Your levels, the editor and its boxes, and `playstates.js` for play, a level carried in its link and the community levels, with what the lists share in `statehelpers.js`.

A new state goes in the list of the surface it shows, and one that shows surfaces of two lists stands with the surface it names first.

The page's clock is stopped before a state is read and every running animation put at its end, since a toast, an armed button and the note of a save leave by themselves;
a state that drives the ball holds the game's clock before its first step, as a browser test of play does.

The stopped clock does not hold a sound, which runs on the audio context's clock, and the panel takes the playing mark off a sound's button as the sound ends, so the state whose sound is playing keeps the page's audio context as it is made, through `keepingContext` in `tests/browser/soundhelpers.js`, and suspends it once the mark stands.

A state is read only where its selector still stands once the clock has stopped:
one whose selector has left by then, as the note of a save has where the machine stalled for a second, is opened again, and fails the run the third time.

The selector is looked for once more after the reads, and a state whose selector left under them, by a clock the stop does not hold, is opened again within the same three tries, so its loss fails the run by the state's name the third time and does not show as a difference between the trees.

That look is made as the last read leaves the page, with hover, focus and active forced on every element, so a state's selector is one that stands under them too.

Each state is read as it stands under reduced motion, then with motion allowed and every animation held at its first frame, so the transitions and animations reduced motion switches off are compared too, and then with hover, focus and active forced on every element.

Hover, focus and active are forced one at a time and then all at once, the focus both as a click leaves it and with `:focus-visible` as a key gives it:
forced alone, a rule under one of them is held wherever its element stands, where forced only together a later rule of equal weight under another would hide it, and forced all at once they show which of their rules stands over the rest.

A property list is sorted by name before it is hashed, since the browser lists custom properties in an order that differs from one load of a page to the next.

`npm run styles -- --unseen` names every rule of the stylesheet that no state puts on screen, a rule that hides its element counting where the element would be drawn without it, `--only` runs the states whose names hold a word, and `--dump` writes each state's reads at both trees to a folder.

`--unseen` counts by rule, and a rule is shown where any one selector of its list is, so after the rules it names every selector of a shown rule that no state puts on screen by the same test, the list cut at its top-level commas alone.

What the proof cannot read is a pseudo-element the browser gives no computed style for, the search box's cancel button and a fold's marker, and a rule whose element no state renders is compared only as far as an element with no box computes.

An animation is compared at one moment alone, at its first frame where reduced motion switches it off and at its end where it does not, so a change to another frame of its keyframes is not seen.

A declaration is compared only in a state where it decides, so one that another rule stands over in every state is compared in none, as the look a toast wears while it fades.

`npm run frame` and `npm run boot` are measurements, not checks: where a frame's time goes, and when the page's first paint and its first frames land over a throttled network.

`npm run frame -- --play` stands the ball on the level and lets the view come round behind it before it measures, so the frames are those of play, the level running at rest.

`npm run frame -- --engine webkit`, or `firefox`, opens the views in that engine, whose CPU the tool cannot slow and whose frames it cannot profile, and prints for each view its frames a second, the mean of its frames' script and the mean of the map's draw with the canvas read back after it, the time of the script and of the raster together, since an engine that paints off the main thread keeps the raster out of the frame's script.

Those engines' clock reads whole milliseconds, so the tool sums the frames' script over the run and times the draws as one span, which holds a figure to a few per cent where a single reading is a whole number.

Among the tool's views `hidden10` is HIDDEN 10, the level with the most blocks, which with `--play` is where the game's eye lays the most faces.

`python3 -m unittest discover -s tools/tests` runs the tools' tests without the disc, the motion reader's tests one file a module, `test_kula_motion_<subject>.py`, over the shared `motion_fixture.py`, the atlas writer's tests and the build's artwork tests over the worlds `tgi_fixture.py` builds, the aligner's tests in `test_kula_align.py` and the map writer's tests in `test_kula_map.py` over the executables `align_fixture.py` lays out, a few routines and copies of them laid out as another release lays out the same code, the tests of the level writer's disc check in `test_kula_kwl_check.py` beside the writer's own `test_kula_kwl.py`, and the sound bank reader's tests in `test_kula_sfx.py` over the banks it lays out itself;
`python3 -m compileall -q tools/` and `ruff check tools/` at the release [.github/workflows/ci.yml](../.github/workflows/ci.yml) pins complete the Python checks.

The motion reader's tests run over a hand-typed fixture of the readings, `motion_fixture.py`'s `GAME` for the base's executable and `GAME_EU` and `GAME_JP` for the PAL and the Japanese executables where they differ, a reading an executable has no instruction for None, which covers most of the readings' keys, so each module's table functions and the relations they hold run over all three and a relation false on any executable's readings fails without a disc.

`test_kula_motion.py` composes the whole table over each of the three and holds the ball's breath in it, the cap the time is taken against, its divisor and the ticks of a second, to the figures the release files under `public/releases/` ship for that executable, the base's `public/objects.json` where a release ships no entry of its own, so a figure that moves in the fixture or in a shipped file fails there.

The same file holds what each of the three makes of the table's `sound`, of its `play`, of the moving platform's kind and of the ball's type to what the site ships for that executable, the release's committed motion laid over the base's table by the build's own `kept`, with the bank, the rate and the samples the build adds to the sound left out, so a figure of those parts that moves in the fixture, in a reader or in a shipped file fails there, naming where the two tables part.

The places of the registry's names the fixture carries for a release are read off its map whatever the map has pending, since the fixture's readings are typed by hand and not read through the map.

What holds the readers to an executable is each tool's own run against its disc, `python3 tools/kula_motion.py --release <id>` and `python3 tools/kula_skins.py --release <id>` with that release's disc variable set, which stop at the first instruction that is not the one expected, and the tool's table against the disc, which the build compares.

`test_kula_motion_releases.py` holds the fixture's PAL and Japanese readings to the relations the map writer accepts for each release:
each is the base's reading, a rate or a count scaled by the two frame rates in either direction of truncation where the rates differ, an offset the fixture's own words give, a key the hand table lists as tuned, None where it lists the reading as absent, a reading the release alone has where the base reads None and the reader keys it by that release, the map's places for the registry's names, the hand table's words for the end screen's pairs, an address of its own, a table read by hand as long as the keyed reading that counts it gives on the release, or a word of its data in the base's shape, and a reading that fits none fails naming it.

The same file holds the hiding sets the PAL and the Japanese readings give to the base's sets, the Japanese paths folding kinds the base tests one by one into ranges.

`test_kula_release.py` holds the release reader the same way, to a fixture of each release's executable's words, every stretch the readings match at its own address in a blob of that executable's size, with the release's committed map beside it where it has one for the word the end screen letters a perfect level with, and to a changed word at any reading stopping it.

`test_kula_motion_moments.py` holds the calls a release alone makes the same way, to the Japanese executable's words at its own addresses beside its committed map's rows for the base's instructions they are held to, a changed word stopping the reading, and to none read on the base's executable or the PAL one.

`test_kula_motion_run.py` holds the gate a release alone sets on the start's guard's count the same way, to the Japanese executable's words at its own addresses between its committed map's places for the clock's call and the count, a changed word or a clear placed past the gate's target stopping the reading, and to none read on the base's executable or the PAL one, whose counts follow the clock's call straight, a count placed off it with no gate stopping the reading too.

`test_kula_motion_jump.py` holds the Japanese executable's reading of the face buttons for the jump and its hop's lay the same way, to that executable's words at its own addresses where its committed map places the base's reading of Cross held and the hop's branch for a ball that rides no platform, a changed word, another store to the press kept or a map's place moved stopping the reading, and to none read on the base's executable or the PAL one, whose readings of Cross read no state of the ball and whose hops call nothing on that branch, one that does stopping the reading too.

`test_kula_motion_moments.py` holds the end screen's count as a level's start lays it the same way, to what the reset stores at the count, the reset called by the routine the game loop calls just ahead of the start, over an executable that lays the two calls, the store and the end screen's read of the count, a store of another constant read as that constant and a call of another routine or a store to another word stopping the reading, and over the PAL and the Japanese executables as their committed maps' rows lay them, a row placed off its place stopping it.

The same file holds the bound [sound.md](sound.md) gives the end screen's count, and the count it has the pause screen lay, to the bound each committed map holds for the US disc and for its own disc.

`test_kula_motion_calls.py` holds the count of the sound routine's calls the same way, over an executable of each release's size that makes that release's calls, the read ones at the checks' addresses or where its committed map places them with the map's own words, the named ones, and the rest in a routine of their own past those:
one more call in a routine where a read call stands, or where a named call stands alone, stops the reading though the count stands, as do a call more or fewer among the rest, a read or a named call that is not made, a jump to the routine, a word holding its address and a lui with its addiu or its ori building it, with the address's top bit or without.

The same file holds what the count lets by:
a call between two addresses calls are made to, with no read or named call between them, is left to the count, a pair building another address is passed over and a read call the release's map says it has no instruction for is none of its calls.

The same file holds the counts [sound.md](sound.md) gives under "The silences" to the counts the reader keeps.

`test_kula_motion_sound.py` holds the library routines the sound's reader reads at an executable's own addresses the same way, over the US executable's words where the root and the tabled version of the note to pitch stand, with the call of each and the pair that builds the sound call's table, and over the PAL executable's words where the stepped version stands, the call of it laid where the PAL's committed map places it:
with the tables they reach laid from the fixture's halfwords, each routine and the call's table read as the fixture types them, the pitches at every whole note among them, another instruction wherever a routine is matched stops the reading, and so do a reading one off where the routine holds it to another and a table that runs a byte past the executable.

The same file holds the two walks the hall's reader makes, each over an executable that lays a few words:
the writer of the reverb's registers reads as its loads, each with the store after it, as far as its return, and every call of the reverb's switch as one that turns the reverb on but the one the Japanese reset makes just ahead of the loader, where a call that hands the switch another word, a reset that turns the reverb on and a reset that does not stand just ahead of the loader each stop the reading;
the hall's reader itself, which matches ten routines of the library, is left to the tool's run on a disc.

`test_kula_motion_maps.py` holds the readers to every committed map the same way, over an executable of that release's size laid from the map's own words at the map's places:
every row's word decodes to its text, every keyed row's value reads through `Code` by the row's US address alone, every registered instruction with a pattern is read by the map's pattern at its place whatever row stands there too, one the map keeps no pattern for by the pattern the reader gives whatever row stands there, an absent row reads None through every reader asked for it once the instruction it names stands there, a changed word at a keyed row's or an absent row's place stops the reader naming the place, every registered constant has its value in the map in the registry's shape, and a map with a pending row is refused, what it has pending read off its file without building it.

A committed map that still has pending rows is held the same way by the rows and the names it has, every registered name it lacks being among what it has pending, and loading it as a reader would is refused.

A reading only the disc can hold is held by the tool's own check against each of the three discs, `python3 tools/kula_kwl.py --check` with `KULA_DISC` set and `--release eu` or `--release jp` with `KULA_DISC_EU` or `KULA_DISC_JP` set, or by a rebuild with `python3 tools/kula_build.py` that changes nothing committed.

`test_kula_kwl_check.py` holds the check the same way, a class for each release that runs where that release's variable is set and holds every level of its disc, rebuilt, to the disc in play and to that release's tables of the words the rebuild writes differently and of the levels whose records it does not keep one for one.

`test_kula_sector.py`'s disc class runs per release the same way, each where its variable is set, holding the pack, directory and sampled sectors it rebuilds to that image's counts.

`test_kula_sfx.py`'s disc classes run per release the same way, each where its variable is set, holding that disc's bank to the readings `python3 tools/kula_sfx.py --check` holds, its count and its loops, and the PAL bank to the US bank's digest.

`test_kula_sfx.py` holds the committed `tests/fixtures/adpcm-vectors.json` to what `python3 tools/kula_sfx.py --vectors` writes, needing no disc, so the vectors the viewer's decoder is held to are those the Python decoder writes.

The release files are held the same way, each to its own disc:
`test_kula_build.py`'s class for each runs where the release's variable is set and holds the committed file to what the build writes for that disc, and `python3 tools/kula_build.py --all` with the three variables set changes nothing committed.

The sheets a release file names are held by the same class to files under `public/tex/<id>/` of the atlas's size, none lying there unnamed, and by the rebuild, which writes them again byte for byte.

The bank a release's sound names is held by the same class to that disc's own bank byte for byte, the PAL disc's bank to the US file it names, with nothing else lying under `public/sfx/<id>/`, and `releases.test.js` holds the files under `public/sfx/` to the banks the release files name without a disc.

The release reader's table of addresses is held to the three executables by its own run, `python3 tools/kula_release.py --release <id>` with that release's disc variable set, which stops at the first instruction that is not the one expected.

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
The helpers two specs need live in a helper module beside them, `tests/browser/helpers.js` for what the map's specs share and `playhelpers.js`, `drafthelpers.js`, `patchhelpers.js`, `communityhelpers.js` and `soundhelpers.js` for their areas;
a helper one spec needs stays at that spec's head.
Read a helper module's exports before writing a helper of your own.

A browser test of the game's sounds, in `sounds.spec.js`, reads what sounds through `voices` in `js/viewer/chrome/sound.js`, frame by frame through `firstSounds` in `soundhelpers.js`, since a short sound can start and end between two of Playwright's polls, and holds that a source was started, and nothing past its start, by one spy on `AudioBufferSourceNode.prototype.start`, which `listening` installs before the page loads.

`voices` is the page's own record of what it handed its audio, so neither it nor the spy says that a sound comes out: `heard.spec.js` holds that, the one spec that reads the page's output.

What the page's audio joins a voice to, and whether it asked the voice's source to stop, are read off the audio's own nodes:
`hearing` in `soundhelpers.js` keeps, from before the page loads, every connection the page makes, by the node it leaves, the node it enters and the output and the input it joins, what each source is started with, the level each gain was last asked to ease to and the time constant it was asked to ease with, and every source whose `stop` the page calls.

`voicesOf` in `soundhelpers.js` gives each voice the page has made of a sample, in the order made, found by the buffer the page keeps of that sample on the bank `landing` settles to:
its source's playback rate, the seconds into its buffer it was started from, the seconds its loop runs between or nothing for a one-shot, whether its stop was asked, the gain that reaches each of its merger's two inputs, and the gain its hall comes out at, or nothing where its merger reaches no convolver whose output joins what its bus joins.

A test compares a gain with `Math.fround` of the side `voices` says, an `AudioParam` holding a 32-bit float.

A gain `voicesOf` gives is the level the page last asked it to ease to, or the level it holds where the page has asked none, so a test reads a rise, a move or a fade in the task that asked it and waits on nothing of the audio's clock.

`voicesOf` gives too the time constant each of a voice's two gains was last asked to ease with, or nothing where the page has eased it to no level, so the test of a loop begun late reads that its gains were asked to rise, and the test of leaving play that the gains of the loop it stops were asked to fall to nothing, each over a time that is not nothing, where a gain set outright would pass a read of its level alone.

A test that reads through `voices` that a sound is hushed, cut or faded reads too that its source's `stop` was called, since the page takes a voice off `voices` in a statement of its own, whether or not it stopped the source;
what is read is the call and not the source's end, which comes a fade later on the audio's clock.

A test that expects a sound and reads it through `firstSounds` reads a thing's moment through `momentOf` where it names one, begins the look and only then presses, picks or lets a bank it held back land, awaiting the look after, since a sound as short as a switch's throw can end over Playwright's round trips between a press and a look begun after it.

`banked` in `soundhelpers.js` awaits the bank's response and then the page's own landing of it through `landing` in `js/viewer/chrome/sound.js`, since the response comes in before the page has read the bank, and a sound wanted in between finds no bank to play from.

A test of a browser with no Web Audio takes it from the page through `unheard` in `soundhelpers.js` before the page loads.

The test of a browser that refuses the page a context has the constructor throw through `refusing` at the head of `sounds.spec.js`, from before the page loads, and presses Play sound itself, since the page asks for its context only within a press that has a sound due and offers its sound until then.

A test that wants Sound effects on keeps it on through `soundOn` before the page loads, awaits the bank through `banked` where a pick or a press must not wait on it, since such a sound is dropped past half a second, and picks a thing at the point `pickable` finds, where the pick reads the thing's own face.

`pickable` waits through `still` in `helpers.js` for the page's transitions to end before it reads the point, since the sidebar slides in as the page opens, the canvas narrowing and the fitted view following it, and a point read on the way stands beside the thing once the slide has ended.

The test of Play from here in `play-sounds.spec.js`, which reads the point of a block's side for its own click, waits through `still` the same.

Sound effects stands on by default, so a test whose premise is the switch off, a visit that asks for no bank, a pick that plays nothing or a bank held back or lost, keeps it off through `soundOff` before the page loads, since a bank fetched ahead would disturb it.

The test that the speaker is struck through, in `sounds.spec.js`, reads beside the button's `aria-pressed` whether the strike and the waves are each drawn, since a rule of the stylesheet draws one or the other by that attribute, and the attribute stands as the switch leaves it whatever the stylesheet draws.

A test that lets one sound end before its next press waits through `quiet` in `soundhelpers.js`, which fails where anything still sounds past its deadline rather than leave the test to run out its time.

The test that turning Sound effects off hushes the sound playing reads what sounds, turns the switch off and reads again in one evaluate, through `hushing` in `soundhelpers.js`, since a sound that ended by itself over Playwright's round trips between those steps would leave the test passing whatever the switch did.

A test of what the toasts say keeps each as it appears, through `keepingToasts` in `soundhelpers.js`, which counts a toast said again while it shows as its bar starts afresh, rather than counting the toasts standing, since each leaves on a timer of its own.

A browser test of play's sounds, in `play-sounds.spec.js`, reads play's bus through `voices` and a source's start through the same spy, awaits the bank through `banked` before it steps the game to a one-shot it reads, or to a loop that must sound before play's frames stand, since a one-shot play calls while the bank is on its way is dropped and a loop waits for it, and steps the game through the shared helpers with the page's clock held.

`firstTwo` in `soundhelpers.js` steps the held clock itself, a game frame at a time, and reads a sound's voice on the frame it first sounds and on the frame after, since a short sound can end between two of Playwright's round trips, and fails where it does not sound within the frames it is given.

`mostAtOnce` at the head of `play-sounds.spec.js` steps the held clock the same way and counts the most voices of one sound on play's bus at once, from the frame the sound first sounds through the frames it is given, for a sound a run of frames must call once, since a voice leaves the page's list as its sample ends in real time, whatever the held clock says.

The test of a pick while the ball is on the level, in `play-sounds.spec.js`, reads the previews' bus alone, through `firstPreviews` in `soundhelpers.js`, a look begun before the pick as `firstSounds` is, since the level's start sounds on play's bus meanwhile and a look over every bus would end on that.

Its pick is a plain click at the point `pickable` finds, since a right click is offered to no tool and so would sound though play took every click for itself.

`risen` at the head of `play-sounds.spec.js` plays beside moving spikes until their rise first sounds, for the test of the sides `voices` says and the test of how the voice is wired, which reads the rate through `momentOf`, as `rateOf` in `js/viewer/sounds.js` gives it for the sample's note.

The test of the fire's loop reads the seconds its source repeats between against `repeatOf` at the head of `play-sounds.spec.js`, the loop `decodeSample` in `js/viewer/adpcm.js` gives the bank's bytes of that sample, over the table's rate.

The test of the pill's take reads the gain its hall comes out at against `hallDepth` at the head of `play-sounds.spec.js`, the depth `depthOf` in `js/viewer/reverb.js` gives the shown disc's table.

`pillTaken` at the head of `play-sounds.spec.js` rolls the ball onto a lethargy pill a block ahead of the start, for the test of the take's hall and the test that the switch fades the hall out.

The test that the switch hushes play's bus reads through `hushing` too, so that what it reads after the click is what the click itself left.

The tests of a level's ending in `play-sounds.spec.js` step to the frame the level ends by the strip's line, `ENDED` in `js/play/phrases.js`, whatever word the death shows.

The test of the ending's passes counts the passes that silence a cut voice from the table's `sound.passes.silent`.

The test of the level started again presses Space on that frame, the cut loop still sounding, and reads with no frame stepped that the loop has left play's bus with its source asked to stop, and that the page has made one more source of the sample the level's start plays than it had before the press.

That test counts the start's sources and does not look for the start on play's bus, since the first run's start sounds or not as its bank lands, and where it sounds it may still sound as the level ends.

That test steps no frame after the press, since the reaper's next pass takes the cut loop off play's bus whether or not the level's sound was made afresh.

The tests of the hall's lay in `play-sounds.spec.js` keep every convolver the page makes through `convolving` at its head, and through `bounding` beside it how the page asked for the callback each was made in, at its idle or on a timer, with the bound it gave, which they hold under the wait a level opens with as the page's table gives its frames;
`bounding` with its `idle` off takes the idle callback from the page, as a browser without one has none.

The test that a level with no lethargy pill has no hall laid draws a frame that would ask for one and then waits out the page's idle through `idled` in `soundhelpers.js` before it reads that no convolver was made, since an idle callback asked after the page's own runs after it where its bound is no shorter, and `idled` gives the longest bound the page gives.

The test of a bank lost in play sets the browser to save data before the page loads, as the tests of `boot.spec.js` that want nothing fetched ahead do, since with Sound effects on a plain visit asks for the bank at the page's idle, and the ask the test counts is to be the one play makes.

That test draws the frames that must not ask again only once the toast of the lost bank is said, awaited through a poll of `toastsSaid`, since until its request fails the bank is on its way and no frame would ask again whatever the page did.

The test of a link that brings another disc to a page already open, in `boot.spec.js`, follows the link only once the page has asked for its own disc's bank, since the fetch ahead reads the disc shown at the page's idle and would itself ask for the link's disc's bank where the link came sooner.

That test opens the page on no link, so that the link it follows is the first the page hears, and a page that kept no bank until its first link would fetch nothing.

Its link names another level than the one shown, so that the page says `level-changed` ahead of `link-opening`, and a page that kept the bank anew on every `level-changed` would fetch nothing.

That test keeps the atlas of the link's world back until the link is followed, and the sheets the link's disc draws over it for longer, so that the page says `atlas-loaded` for the world before the disc's atlas of it is ready, and a bank asked for as the page first says so, ahead of the sheets, is caught.

The test of a link that brings back a disc whose textures have landed opens on a link to the Japanese disc and follows one to the US disc in the same world, where the world's atlas landed as the visit opened, so that no `atlas-loaded` follows the link, and a page that waited for one would fetch nothing.

The test of such a link in a browser set to save data waits for the textures of the link's level through `textured` in `helpers.js` and then for the page's idle through `idled` before it reads that no bank was asked for, since the link's bank is asked for only then.

The tests of a page that never idles, in `boot.spec.js`, take the browser's idle from the page through `neverIdle` at the spec's head, which runs an idle callback only as its timeout passes and one without a timeout never, as a machine too slow for a level's frames leaves it, so that what the page leaves to its idle with no bound is caught.

A test that suspends the page's sound keeps the page's audio context as it is made, through `keepingContext` in `soundhelpers.js`, and suspends and resumes it from the page, since `js/viewer/ui/audio.js` hands its context to nothing.

The tests of play's sounds on an audio context that does not run stand in `play-suspended.spec.js`, apart from `play-sounds.spec.js`:
the coin taken while the page's sound is suspended, and the level's start on a visit's first press.

`play-suspended.spec.js` holds how a voice begun on such a context stops as well, read off the audio's nodes through `voicesOf`:
the level's start, begun on the context `yetToRun` stands, is stepped through `freedIn` at the head of the spec to the frame play's table has freed its voice by, once the context's own clock has moved, and its source's `stop` is never called;
a coin's take, begun on a context the test suspends, every resume asked of it left unsettled, before the press that rolls the ball onto the coin, is stepped as far with Motion on, so that play's frames run with the ball at rest, and is stopped with both gains set to nothing over no time.

The test of a pick's sound dropped on a context that does not run, in `sounds.spec.js`, suspends the context once a first pick has made it, and has the browser run it no more through `holding` at the head of the spec, which refuses every resume asked from then on, since the press of the pick it reads would otherwise wake the context and the sound would play.

That test waits through `quiet` for the page to say the sound no more and then reads that the context is still suspended, so that the sound was dropped and did not end by playing.

The test of a pick's sound that waits on a waking context has `holding` leave each resume unsettled, as a browser slow to answer a press does, and installs Playwright's clock, which it moves on past the pick's allowance to read the sound still standing and then past `WAKE` to read it dropped, so it waits out neither on the wall clock;
`pickedThenHeld` at the head of the spec stands both tests on their held context.

The suite runs in Chromium, where Playwright grants the page activation and a context runs as it is made, so no browser test holds the unlock a press makes in a browser that starts a page's sound only from a press;
`js/viewer/ui/audio.js` keeps the unlock within the press, before anything is awaited.

The unit tests of `js/viewer/ui/audio.js` hold what the page decides there, when it asks for its context, which presses it listens for and what it does as the page hides and shows, each in a browser of the test's own that does only what the test says, so they say what the page asks of a browser and nothing of what a browser allows.

What the suite holds of the unlock is the event it is made within:
`makingContexts` in `soundhelpers.js` keeps, from before the page loads, the type of the event each audio context is made within, read off `window.event`, and nothing for a context made outside any listener, as one made after an awaited import is, and `contextsMade` reads them.

The tests of the presses that ask for the ball, p, the corner's button and a panel's Play from here, each the first press of its visit with a sound due, expect one context, made within the press's own keydown or click, so an unlock that waited for play to load fails them.

The test of p holds the order the press works in as well:
`makingContexts` keeps when the making of each context began, `askedAndBegun` reads the first beside when the page asked for `js/play/play.js`, off the page's resource timing, and the test expects the ask to come no later than the making, so a press that makes its context before it asks for play fails it.

The test of a pan as a visit's first press with Sound effects on, in `sounds.spec.js`, and the test of play with Sound effects off, in `play-sounds.spec.js`, expect no context made.

The test of the level's start on a visit's first press stands the page in a browser that runs a context some time after the press that makes it, through `yetToRun` at the head of `play-suspended.spec.js`, which has the page's audio context say it is suspended and leave its resume unsettled, from before the page loads, and the test presses nothing before p, so p's own press is what makes the context.

`yetToRun` also keeps the page from hearing the context's `statechange`, since Chromium tells of a context's running a moment after it makes one, which would end the wait `js/viewer/ui/audio.js` keeps for a waking context.

That test holds the clock before the press, since `js/viewer/ui/audio.js` counts a context as waking for three seconds of the page's clock from its press, and play's modules load on that press, over as long as the machine takes.

The tests that hear the page, in `heard.spec.js`, read what its audio puts out through `hearing` in `soundhelpers.js`, which wraps `AudioNode.prototype.connect` before the page loads and hangs a `ChannelSplitterNode`, and behind it an `AnalyserNode` a side, on whatever the page joins to its context's destination.

`hearing` gives each side's peak over the analysers' span, the longest an analyser keeps, about two thirds of a second, or over the newest samples of the span a caller asks for, through `window.__heard`, left then right, a peak under its floor read as nothing.

Those reads are on the audio's clock, which no held clock drives, so a test that hears polls a frame at a time under a deadline and never waits a fixed time:
`audible` and `silent` at the head of `heard.spec.js` say whether the output comes to be heard, or to silence, within the deadline.

The output is heard where anything stands in the whole span, so that a look delayed that long still finds a short sound.

The output is silent where nothing stands in the newest sixth of a second of the span, a stretch none of the bank's loops falls silent for, so a test of silence takes at least that long past the stop it waits for, and a sound that outlasts the deadline fails it.

`loudest` at the head of `heard.spec.js` gives the most each side reaches over one sound, from the first look that hears it to the first after it that finds the output silent, since two looks at the two analysers can fall a block of samples apart and only the peaks over the whole sound are peaks of the same samples.

The test of the sides holds the game's frames after the sound it reads, so that nothing else sounds before `loudest` has heard it out.

The test of the sides begins `loudest` before it steps the frames to the sound, since the rise can end and pass out of the analysers' span over a round trip that stalls between the step and a look begun after it.

A test that hears play keeps the disc's bank back until play has drawn a frame, through `playUnheard` at the head of `heard.spec.js`, since the arcade's level opens on its start's sound, about two seconds long, which would be heard over the sound the test means, and a one-shot that play calls before its bank has landed is never heard late.

A browser test of play holds the page's clock before its first step of the game, through `frozen`, `onward` and `stepUntil` in `helpers.js`, opens its level through `drafted` or the play helpers' drafts, and reads the frames it means;
it waits on the wall clock only where the wall clock is its subject.
The live region, the toasts, the drawer and the hash's deferred write run on timers and animation frames the held clock does not drive, and a held-clock test awaits or flushes them, or installs Playwright's own clock before the page loads where a timer is what it waits for.

A browser test of play whose subject is not the view, and which reads the flat view's figures or a point the ball covers through the game's eye, turns Perspective off through `flatView` in `playhelpers.js` before play starts, since play opens through the game's eye.

A path the map takes only in Apple's WebKit is drawn in Chromium by a page that reads to the map as that engine:
the test of a frame laid beneath holes, in `play-view.spec.js`, opens a second page whose init script defines `GestureEvent` before the modules load, draws the same frame on both and reads the two canvases against each other, so it holds what Chromium paints along that path and nothing of what Apple's own painter makes of it.

With the page's clock running, a key tapped to move the ball while a level's opening holds the pad dead is pressed through `betweenFrames` in `playhelpers.js`, which holds the clock over the press:
Playwright sends a key's down and its up as two events, and a frame of the opening that runs between them takes the key as held, so the tap is not kept for the frame that reads the pad.

A browser test of play that reads the frame the map draws at, through `frameAt` in `playhelpers.js` or a `frame` of `stepUntil`, counts on from the run's own frame by `ahead` in `playhelpers.js`, since the map draws a run at the game's frames, the frames play's opening leaves out ahead of it.

A browser test that reads what a pass drew while the passes wait more than one blank, under the lethargy pill or through a teleporter's flash, steps to that pass from the pass before it and reads on the step that reaches it, taking no step first:
the clock is held with the blanks the page's own draws left owed, up to a blank short of a pass, so the first step past a pass may be a blank or the next pass, and a draw that follows a pass with no pass of its own lays the ghost the pass kept, not the ghost it drew.

A browser test of play that holds the run's log reads it through `logged` in `playhelpers.js`, the frames it has taken, where it was cut and how its run began, which `log` in `js/play/play.js` hands a test.

A browser test that holds what Keep handed the planner reads the route's recording through `recording` in `playhelpers.js`, the frames it runs and the stops and the outcome it closes on, as `unpack` in `js/play/recording.js` reads the route's bytes, and nothing where the route carries none.

A browser test that rolls the held ball a block on, turns it or waits for it to move does so through `rolledTo`, `turned` and `moved` in `playhelpers.js`, the first two stepping the level to the station each names and `moved` until the ball moves, and one that wants a way kept from a level's start, LEVEL 1's start unless it names another, opens through `keeping` there, which leaves Keep pressed and the clock held.

The tests of a replay, in `play-replay.spec.js`, read how the level started again off the opening of the run's log, through `logged`, which is the kept run's opening where the replay began as that run began, and step a replay by the frames `recording` gives for the route's recording, so one that runs on past the kept run's last frame fails its test.

The test of a replay on from a stop, in `play-replay.spec.js`, reads the level as the kept run had it at that stop through `cameTo` at its head, which steps the kept run a frame at a time, Keep on, until the route's recording closes on the stop, and answers the frames that recording runs with the ball's station and the HUD's clock and points as that frame left them.

The same test reads a block gone from the frame through `atTopOf` at the spec's head, the cell the hit test finds under the middle of the block's top, in the flat view, which keeps the block's place in sight from every stop where the game's eye leaves a block behind the ball out of it.

The same test holds the view framed above the strip with the replay's line on it through `fitted` in `helpers.js`, which answers the zoom the view is at beside the zoom a fit taken then gives:
the two differ where the fit was taken before the line made the strip taller.

Where a test compares two reads of the frame after the ball has taken a thing, it takes them again until they agree on what stands under both, since the take's burst joins the frame only once its sheet has landed, which can be between the two.

A tile's picture is painted from an intersection observer's callback, which the browser runs on a frame of its own once the tile has come within a screen of showing, so a browser test of the tiles awaits the paint with a poll rather than reading it after the step that scrolled the tile in, and reads a repaint an update or a change of density gives a tile in view in the same step, since that paint is synchronous.

The list of your levels and the Level card stand one at a time, so a browser test that uses the list once a level of your own is on screen brings it back through `toList` in `drafthelpers.js`, and one that then wants the card stands it through `toCard`;
`settle` does neither, since which of them stands follows the level on screen.

A bundle's card stands in the list's place too, which a test stands from the list through `toBundle` and leaves through `toList`.

A tile of the list is not painted while the card stands in the list's place, so a test of a tile's picture brings the list back before it awaits the paint.

A unit test of the simulation builds its level from the builders beside its file, `rules-level.js`, `ball-lattice.js`, `hazards-level.js` or `project-doc.js`, which also set the viewer's state from the fixtures.

A unit test that steps a run and is not about its opening puts the run past it through `opened` in `rules-level.js` or `standing` in `hazards-level.js`, its wait out and its holds over, since the holds stand the walkers, the hazards and the contact walk through most of the opening's frames.

A loop of a unit test that steps a run until something comes counts its own turns, through `until` or `bounded` in `rules-level.js` or a counted `for`, and never leans on the run's frame, which stands still once an outcome stands, so that a run that ends early fails its test where a loop with no bound would hang `npm test` with no test named.

The test that holds `runOn` in `public/js/play/recording.js` to the level's ending counts the turns of the loop, which the module keeps, where the loop asks its driver for a word, the driver's `pad` wrapped in `bounded`, so a loop that ran on past the ending fails that test the same way.

A unit test that holds two runs to each other frame for frame reads what each frame leaves of a run through `digest` in `rules-level.js`, the ball, the words, the walkers and the world's live sets, lays a hand's pad words from spans of them through `held`, and names the first frame the two part on through `parts`.

A unit test that holds a recording run again to the run that made it reads that run's way off each frame's events itself, not through `stopOf` and `stopped` in `public/js/play/recording.js`, so the stops the module makes are held to a second spelling of the rule, written apart from the module.

A unit test that holds a run run on unseen builds the level play holds as a start again lays it, the run begun as the recording's opening says with its log, the first stop of its way, no rests, no blocks broken and the replay's driver, and holds what `runOn` in `public/js/play/recording.js` leaves of it to a replay run from its first frame through `rerun`, the run on `digest` and the rests by a second spelling of their rule, written apart from the module.

The hand of such a test turns the ball at rest on a stop before the first it goes on from, since the rests keep a station by the heading the ball last rested on it with, which a hand that never turns at rest leaves unheld.

A hand in a unit test that must time a press against the level, as on a crumbling block, is written against the run's state, a press as the ball lands or while it falls, and not as a table of frames, so a change to the rules' timing moves the hand's presses with it and fails no test for the timing alone.

A unit test of a lens stands its view through `lensed` in `tests/unit/lens-view.js`, which turns and pans the view off the orbit's rest, hands the frame the test's lens, and puts the camera, the target, the view and the lens back as the test found them once it is done.

A unit test of a mark drawn through a lens stands the eye a depth before the mark's point through `eyeBefore` in the same file, reads a block's pixels at a depth before that eye through `blockAt`, and draws into the context `recorder` hands it, which keeps each stroke's width, dashes and dash offset and each arc's radius.

A unit test that measures a run against a cycle the game's draw steps, a moving spike's cycle, a vanishing block's cycle or the frame a mark or a flip is stamped with, reads the run's frame as the game's frame through `drawnAt` in `public/js/play/world.js`, which neither helper puts back, and one that measures the corkscrew reads the captivators' moves the run's world counts.

A test that holds a sentence of a document reads the document through `docText` in `tests/unit/fixtures.js`, or through `doc` in `tools/tests/docs_fixture.py` where it is a tool's test, each paragraph on one line whatever lines the file breaks it over, so that a pattern runs on from one sentence into the next.

A feature commit adds a unit test where the change is arithmetic, one assertion to the browser test of the same behaviour where it is wiring, and a new browser test only for a new behaviour the browser alone shows;
its body names the unit test, by file and title, that holds what the change computes.

## The budgets

A module, a stylesheet partial, a spec or any other script under `tests/` but a unit test stays under 800 lines and a unit test or a tool under 1,000, held by `tests/unit/sizes.test.js`;
a file already over its cap stands in the test's table at the next hundred above its size, a row a commit may lower and none may raise, and the commit that brings the file under the cap takes its row out.
A change that would push a file past its cap or its row splits the file first, where its sections join, a subject to a file.

A browser test runs under five seconds on a developer's machine and ten in CI;
one that cannot carries `test.slow()` with a line saying what it waits for, and the suite's reporter names any other and fails the run.
The suite's wall time locally is its tests' time spread over the workers; in CI it is the sum over the workers of each shard, so only cheaper tests lower it.
