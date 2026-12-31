# The viewer

What the map under `public/` does for whoever is looking at it, control by control, and how it is built.

The readings it draws are in [level-format.md](level-format.md), [tgi.md](tgi.md), [ggi.md](ggi.md) and [motion.md](motion.md), the game's camera, at a level's start, in play and at an ending, in [camera.md](camera.md), and the names it shows in [annotations.md](annotations.md).

What Your levels and the editor keep, read and write is specified in [editor.md](editor.md), and what the disc holds for a level written back onto it is set out in [disc.md](disc.md).

Each control is given briefly, with the choices behind it;
what a control says, greys or waits for, and the steps a mechanic of play runs through, are held by the browser and unit tests, whose titles say them ([testing.md](testing.md)).

## Turning, panning and zooming

**Drag to turn the level.**
A lattice has no side that is the right one to look from, so dragging orbits the camera around it rather than sliding the view, the eye anywhere from straight above the level to straight below it;
`q` and `e` snap the swing to 45°.

The tilt stops straight above and straight below, where the level lies as a floor plan seen from either side:
tilted on past either, the picture would stand upside down and a drag would turn it against the hand, and a view free to turn any way round would need a third angle, a roll, in every link.

A level opens framed to fit the window and stays fitted as the window changes, until you turn, pan or zoom it or go to a find; `f`, or the button at the map's bottom right, frames it again.

Once a search has centred the view on a find, dragging turns about the find for as long as it stays selected.

**Pan** with Shift-drag, a right-drag, two fingers or the arrow keys, and `d` makes a plain drag pan rather than turn.
With Shift held an arrow pans about three times as far at a press.

**Zoom** with the wheel or a pinch, anchored wherever the pointer is, or with `+` / `-`, about the middle of the view.

Tab brings the keyboard's focus to the map, which a ring round it shows, and a press on the map takes the ring away until Tab moves the focus again, so a key pressed while dragging lights nothing.

## The slice, the textures and the lines

**Slice** the level with `,` and `.`, which lower and raise a ceiling so you can see inside a stack.
`\` puts the whole level back, and `h` leaves what the slice takes off on the map, faint.

`t` puts the game's own block textures on and off;
with them off, and until a world's textures arrive, the lattice draws in the world's own colour, the mean of the textures its plain blocks wear, which the swatch beside the world in the sidebar shows too.

`b` puts on the lines the map draws over the blocks, none of which the game draws:
their edges, the broken outline of a block that is not solidly there, the route a moving platform runs, and a laser's beam while it is switched off.

`g` lays a faint grid under the level's lowest layer.

## The panel

**Point** at a block and a tip beside the pointer gives its cell, its kind's name where it has one, and what stands on it and on which face.
The readout at the map's bottom right gives the cell too, with the zoom and the turn.

**Click** a block or an object for what the game stores about it:
its lattice cell, its kind and type, and the raw fields its record carries, each by its word in the slot and, where what it holds is known, by name.
Where a click has another meaning, a right click or a long press selects all the same, and `Esc` or the panel's × clears.

A switch's panel has a button that presses it as the ball would, turning every laser, teleporter and switch of its colour over, what travels finding the beams' cells open or shut, until you leave the level.

The panel of an exit, or of a hidden exit, has one that opens every exit of the level as taking its last key would, and shuts them again, until you leave the level;
a level with no key has no last key to take, and no button.

Where a level has more than one exit, or more than one hidden exit, the button opens them all, as the last key does in play, where the game opens only the last exit and the last hidden exit it loads ([motion.md](motion.md)).

A teleporter's panel names the teleporter it sends the ball to, which the map draws an arrow to while it is selected, and a click on the name goes there as a find does;
a teleporter's facing is the way the ball faces as it comes out of it.

Under a thing the game makes a sound for, and under the block's name where its kind makes one, Play sound plays the game's own sound for it, the one the ball's meeting with it makes, the one it makes as it moves or a platform's hum as it sets off, from the disc shown ([sound.md](sound.md)).

A thing with more than one sound has a button for each; a thing the game is silent for has none.

Where the browser cannot play sound the panel has no Play sound.

With Sound effects on in Settings, a pick that opens the panel, a click no tool takes, a right click or a long press, plays the first sound of the thing on the face picked, for a switch the throw its next press would make, or, where no thing there sounds, the block's own sound where its kind sounds, in play as well, and nothing while a level is edited.

With Sound effects on, a switch's button sounds the throw it makes, from the state the switch stands in, and the exits' button sounds the last key as it opens them and nothing as it shuts them;
Play sound plays whatever the switch says.

The panel folds to its title line, and stays folded from block to block until it is opened again.

## The legend

The sidebar's "On this level" lists what the level holds, by name and count:
the objects first, then the kinds of block the level uses and the things that are paint on a face rather than standing on it, fire, ice and the clock among them.

A row of objects hides and shows its kind on the map, the light a device casts and the paint it puts on its face with it, and Shift-click shows that kind alone;
a row of blocks only counts, and the heading's reset puts every kind back.

## The compass

The block at the map's bottom right is a compass, turned as the level is and shaded as the map shades a face, so the brightest side on it is the brightest on the level.

It names each face turned to you, a side by the way it faces (`+x`, `-y`) and the top and the underside by name, and beyond the block the ways it leaves unnamed, `-z` up and `+z` down since `z` counts downward:
the words the panel and the search use for the side a thing stands on (`on the +x side`) and the way it faces (`facing=-y`).

The ways beyond the block are named along the lines they point in, so one that points straight at you or straight away has no line to be named on and is left out:
from straight above the compass names the top and the four ways round it, and from straight below the underside and the same four.

## The objects

`m` switches the objects between the game's own meshes and markers, a diamond with its type number, hollow where it stands for a device that is off, and `o` hides them with the shadow the game paints into the face under a pickup, leaving what a device, an exit or the clock paints on its face.
The level's settings have no mesh, so among the meshes their marker shows only on the selected block.

A thing on a face turned away from you is hidden by its own block wherever the block covers it, as in play, and `x` shows what the blocks cover faintly through them;
what stands on the selected block always shows through.

`l` labels each object by its name, and `n` adds the face it stands on.

## What moves

What moves in play moves here, as the game moves it:

- The platforms, the stars, the wheel and the wandering ball travel.
- What stands in place turns, bobs, tilts and breathes.
- The spikes, the vanishing blocks, the fire and the beams run their cycles.
- A gem's facets glint white, the same facets on every gem of its colour.
- A teleporter or a switch that is on, or an exit opened from the panel, casts a light of its colour over the faces round it.
- A boost button sinks under the ball, the pointer and the selection, beside which an invisible block lights up as it does beside the ball, or on the few levels that show them from afar, fades away.

`v` switches Motion off and holds the level still, every thing where and as the level starts it, except that the moving spikes stand up, a vanishing block shows as it does when it starts to go, there and seen through, a beam and an invisible block shine at their brightest, the invisible block unlit, and a moving platform stands at home, where the level lays it, though the game never shows it there.
Switching it on again starts the level afresh, and a system set to reduce motion opens the map with it off.

## The switches and Settings

The reset beside the sidebar's Display heading puts the switches under it and the slice back as a first visit has them, and leaves the switches in Settings as they are.

The gear at the top of the sidebar, or `Shift-s`, opens Settings, for the switches used less.

The boxes the map opens, Settings among them, close on `Esc`, on their ×, on a click beside them and on the browser's Back, and where the sidebar overlays the map `Esc` closes the sidebar before it clears anything.

Among them, `c` draws where the game's camera comes to rest at the level's start, behind the ball and above it, and the wedge it sees ([camera.md](camera.md)), and the compass at the map's bottom right can be put away.

Invisible blocks, on by default so that the map shows the whole level, draws every invisible block in the look it has beside the ball;
off, one is drawn only where the game would show it, beside the ball or beside the selected block or the pointer, which stand in for the ball on the map, while the sunglasses in play still show them all.

Under Audio, Sound effects, on by default, gives a pick, a switch's button and the exits' button their sounds ("The panel" above), and play the sounds the game makes in a level ("What play sounds" below).

The speaker under the menu button turns Sound effects on and off as its switch does, drawn with its waves while the switch is on and struck through while it is off.

The speaker stands at the map's top left with the page's own controls rather than at the bottom right with the level's and the ball's controls, where the level line and play's HUD start clear of it.

Where the browser has no Web Audio the speaker is not there, as the panel has no Play sound.

Under Play, Perspective, on by default, shows play through the game's own camera, in perspective from where the game stands its eye behind the ball;
off, play keeps the map's flat view, turned to stand behind the ball ("Rolling the ball" below).

Under Play too, the golden dust the ball leaves can be put away.

Play from here, off by default so that the map opens as a map, gives a block's panel a button of that name, which stands the ball on the face you clicked.

Level progression gives the ball the game's own run, off by default so that a level plays on its own ("A run through the levels" below).

Hold to hop, off by default, lets a held jump repeat on the Japanese disc, as the US and PAL discs' games repeat it ("The jump, the fall and the dust" below).

Turning Hold to hop over while the ball is on the level takes effect from the game's next frame.

`s`, or the menu button at the map's top left, shows and hides the sidebar itself.

A key that closes the sidebar while the keyboard's focus is on a control inside it hands that focus to the menu button, since the closed sidebar's controls can hold none and the browser would drop it.

Only the keyboard's focus is handed on, since the button that holds it takes Enter, which at a level's ending would otherwise start the level again.

Where the sidebar overlays the map, as on a phone, a press on the map beside it closes it, and so does going to a find.

`?` opens the list of the keys and gestures.

`about this map`, at the sidebar's foot, opens the About, which says what the map is, whose work it draws on and how to get in touch.

The list and the buttons' tooltips name Ctrl and Alt as the keyboard in front of you does, Cmd and Option on an Apple one, and the map takes Ctrl and Cmd alike in the chords it lists.

## Search

**Search** with `/` for a level (`level 42`, `bonus`, `final 7`), a world (`inca`), a cell (`17,12,17`), an object by name or type (`key`, `type 34`), or a block by the name or number of its kind (`ice block`, `kind=2`), where `block` alone finds every block named for its kind and none of the plain ones.

A space means every term must match and a comma or `or` means any (`coin, key`), and a field is searched as `name=value` (`starts=off`, `facing=+x`, or `type 34 f10=2` for the raw fields the panel shows).

A search for objects or blocks lists every one the game places, those on this level first, then the rest of those in its world, then those in the other worlds;
Enter or a click goes to one and selects it, and the list stays for the next.

Enter goes to the marked find, which is the first until the up and down arrows move the mark, through the list and round its ends.

A long group lists its first few finds, with a row under them that shows the rest.

`Esc` empties the box, sets the bar under it back to All and gives the keys back to the map, and the × in the box does the same but keeps the keys there for another search.

The bar under the box narrows a search to the world or the level in hand, or, by level, lists the levels that hold the thing with the one holding most of it first.
`search everywhere`, beside the count of a search so narrowed, widens it again.

A search is of the disc shown.

## The level line and the order of the levels

The line at the top of the map names the level and counts what it holds, with the level's note under it where there is one.

Its time is the figure the disc shown's HUD counts as the level opens, once its clock has ticked, one more than the whole seconds the clock holds in the ticks that HUD counts a second, so a level whose file gives 99 reads 83 under the US disc, whose clock runs 82.5 seconds, 99 under the PAL disc and 119 under the Japanese.

The game's HUD draws its digits only once the clock is down to 50 ([motion.md](motion.md)), and the map shows the figure from the start, on the line and in play's HUD.

Where the disc shown is not the US one, the line and the HUD's title carry its tag, EU or JP, after the title, and the level as it is spoken puts the game's name first, while under the US disc none of them names it.

A click or a tap on the line folds the note away and back, and the map keeps the fold as it was left, from level to level and from one visit to the next.

On a level of your own the note is the level's overview, editing or not, brought up to date at every change:
how it plays, its counts against the room the game has, amber past any level on the disc and red past the room, and everything the checks find, each at a cell a click on it selects, so the panel is right there.

The sidebar lists a world's levels in the order of its pack, then its two finals, then the Simon room the game's Simon mode plays in it on its first round, and `[` and `]` step through them in that order, on from one world into the next.

The sidebar heads each world with its id on the disc, the directory its pack lies in, except ATLANT, which it heads ATLANTIS, the name `public/annotations.json` gives the one directory the disc cuts short ([annotations.md](annotations.md));
the map names a world the same way wherever it names one, and the search answers to the id too.

The Japanese disc's Simon rooms, the US rooms byte for byte, are listed under the worlds the US release plays them in on its first round, since that disc's game fixes no world for a room.

## The three discs

Beside the Worlds heading stand three buttons, US, EU and JP, one for each disc the game shipped on, Roll Away in North America, Kula World in PAL territories and Kula Quest in Japan, and the one pressed is the disc whose levels the map shows.

A press shows the level on screen as that disc ships it, most levels being the same on all three, keeps the view where it was turned by hand and frames the level afresh where it was fitted, since a slot's level on another disc may have another extent, and keeps the selected block where that disc's level still has its cell.

A level that differs on the disc shown carries that disc's own note under the line, saying what its level there has or lacks.

A level that is the same on the disc shown keeps its note, and carries that disc's own note where the note speaks for the US release alone or that disc has no way into the level.

The line reads the disc's best score where one is known for that disc, and the whole total otherwise.

In the sidebar a level button carries a dot after its title where its slot holds another level on any of the discs, the same whichever disc is shown, since differing is a fact of the slot, and its tooltip names the discs it differs on.

The buttons are titled by the level each slot holds on the disc shown, so HIRO's slot 19, the Lesson on the US and Japanese discs, reads OBJ LEVEL under EU, where the PAL disc has a copy of the object catalogue instead.

The choice is kept from one visit to the next, so a visit with no link opens on the disc chosen last, while a link that names a level opens it on the disc the link gives it ("Permalinks" below).

A press is a history entry, so Back returns to the level as the other disc ships it.

While the ball is on the level the bar is disabled, since play holds the level it started on.

A level of your own stays on screen under any disc, since it belongs to none until it is put on one.

The artwork follows the disc too:
a world the chosen disc paints otherwise is drawn in that disc's own textures ([tgi.md](tgi.md)), and its colour, which its swatch, its untextured blocks and the dust the ball raises take, is that disc's own colour.

The objects follow the disc too: a thing the chosen disc models otherwise is drawn, on the map and in the legend, with that disc's own model ([ggi.md](ggi.md)).

The PAL disc's jump is lower and over fewer frames, landing where the US one does, and a planned route's jump and the ball's jump in play follow it.

The motion follows the disc too:
the PAL disc runs fifty frames a second, in play and in what moves on the map, with the frame counts its game was compiled for, and play runs by the tables and the rules of the disc shown ([motion.md](motion.md)).

Play's clock follows the disc shown, filled as that disc's game fills it and counted as its HUD counts it ([motion.md](motion.md)).

Play's HUD opens a 99-second level at 82 on the US disc, 98 on the PAL and 119 on the Japanese, where the game's clock stands as play's shorter opening begins ("The clock and the opening" below), and by the ball's first move it reads what the game's clock does then, 82, 98 and 118, a second under the level line's figure on every disc.

Play's strip gives an ending in the word the disc shown's end screen letters for it, so the Japanese disc's words are in Japanese, with that disc's Perfect! where its end screen shows one.

The sounds follow the disc too:
each disc's own bank at its own pitches, the PAL disc's clock ticking its last seconds by figures of its own, and the endings only the Japanese disc sounds ([sound.md](sound.md)).

## Your levels

The sidebar's "Your levels", after the worlds, lists the levels of your own this browser holds, in a fold that opens by itself when one of them is made, copied, opened or followed to, and otherwise stays as it was last left, across visits.

Under its heading the section shows one part at a time: the list of your levels, the Level card of the level of your own on screen, or the card of one bundle.

A level of your own coming on screen stands its card, whether by its tile or row, `new level`, `copy this level`, a file, a link, the browser's Back or Forward or the key `w`.

`edit` on a bundle's bar stands that bundle's card, whatever level is on screen.

The bundle's title on the Level card of a level in a bundle stands that bundle's card too.

Either card's first line is the way back, `your levels` behind a chevron pointing back, which stands the list.

While the list stands with a level of your own on screen, its first line, above `new level`, is the On screen line, which reads `On screen` and the level's title before a chevron pointing on and stands that level's card.

The browser's Back goes from level to level, since two parts changing places adds no entry to the history.

Which part stands is in no link and is not kept across visits, so a visit opens on the Level card of a level of your own and on the list under any other level.

`new level` makes a level of one plain block and a start in the world on screen and opens it editing, and `copy this level` makes one out of the level on screen, a shipped level as the game loads it and a level that came by its link or from the community levels as its own document, its author and notes kept;
either is a draft at once, drawn as the game would load it.

A copy of a level that is the PAL or the Japanese disc's own carries that disc's tag after its title, `BONUS 30 (EU)`, so copies of one slot from two discs are told apart among your levels.

A level of your own marked a Simon room is shown as the game shows the rooms, with its world's artwork and not the bonus artwork a level with no key wears, and the ball plays it as one;
a key on it makes it an arcade level all the same, since the game decides that from the keys.

Each level of your own is a tile:
a picture of the level, turned as the social card shows a level, its title, its world, whether it is saved to a file and, once there are changes, how many;
choosing one shows it, as choosing a level does.

The picture is flat in its world's colour until that world's textures land, and flat for good where the browser is set to save data.

A link to a level of your own (`#DRAFT/3/...`) opens it on the device that holds it, and anywhere else gives way to the view on screen, saying that the level is kept in another browser.

Once this browser holds two levels or more, a row above them offers `list` and `tiles`, a sort and a filter by title or world.

The view and the sort are kept from one visit to the next, the view starting as tiles, or as the list on a phone, and the filter starts empty on every visit.

A bundle of your levels stands among them as a group under the bundle's title, its author and how many levels it holds, the groups first in the order the bundles were made, each with its levels in the bundle's order whatever the sort.

The count wears a dot while a level of the bundle is not saved to a file, one never saved or one changed since its save, so a folded group does not hide it.

Under the bundle's title a bar holds three buttons, `save`, `edit` and `share…`, short since the title stands over them, each saying the rest in its tooltip and naming its bundle to a screen reader.

A group opens when one of its levels comes on screen, or when it comes to hold the level on screen, so the shown level never disappears into a closed group, and nothing of the groups' folds is kept across visits.

`[` and `]` step through your levels as they step through the game's levels, in the order the list shows them:
a bundle's levels in the bundle's order, on from one bundle into the next, then the levels in no bundle in the sort chosen.

A step keeps the part that stands: the list and a bundle's card stay, and a level's card gives way to the card of the level stepped to.

Levels this browser holds that could not be read are kept as they are, and a row under the drafts counts them and offers to remove them.

For the shown draft a Level card edits its title, author, notes and world, its time as its file holds it with what the clock stands at on each disc as the level opens under it, whether it is a hidden level or shows invisible blocks from afar, and whether a level with no key plays as a bonus level or a Simon room.

The name typed into Author is remembered in this browser and given to every level `new level` makes and to every copy of one of the game's levels, while a copy of a draft, of a level that came by its link or of a community level, and a level opened from a file, keep the author they have.

The card's time, Plays as, its two switches and Circuits fold under one line after World, `How it plays`, since most visits change none of them.

The fold is closed until it is pressed and then stays as it was left, for every level and from one visit to the next.

Last in the fold Circuits lists the four colours, whether each starts on or off, which its button turns over, and how many switches, teleporters and lasers of it the level has, so a colour's starting state is set beside the level's other settings.

The card's buttons stand in rows named by a caption: File, Share, Game and Bundle.

`save as .json`, `share…` and `patch the game's disc…` are filled and the card's other buttons are quiet, so the only filled buttons of the card are ways out of this browser.

`save as .kwl` is quiet beside `save as .json`, so the map's own file reads as the one to keep.

`duplicate` and `delete` close the rows in a row of their own, and `delete` asks to be pressed again.

The Share row's `share…` opens a box with the link that carries the level whole, as Permalinks says, which holds the level as it is now and opens it framed to fit any window and turned as the map was turned when the box opened, with the slice kept and no block selected.

The box copies the link, hands it to the system's share sheet where the browser has one, emails it, or saves the file instead.

The box's second part says that a level sent in is shared under CC BY 4.0 with credit to its author and that a person looks at every level before it appears, and sends the level in by email to the map's makers, the message carrying the sender's statement that the level is their own with the grant of the licence, or as a GitHub issue.

A level with no author is asked for one before it can be sent in, since the name in the Author field is the name the level is credited to.

A level with notes over 320 characters is asked for shorter ones, since the community levels show no more.

A level that names an author but is a copy of one of the game's levels by the rule [community.md](community.md) states under "Adding a level by hand" cannot be sent in, the part saying so in place of the offer and naming the level it came from, with its disc where that is not the US one, while its link and its file work as for any level.

A level the checks find errors in gets no link until they are fixed, only the file.

A level whose link would run past 8,000 characters has the file put first, the box saying the level is too large for a link.

The File row's `save as .json` writes the draft as the map's own file and `save as .kwl` as the file the game loads.

A bundle is saved from its group: the bar's `save` writes the bundle as one file, its levels in order.

`open a file…`, under `new level`, opens either file, or a level file from elsewhere, read for what it holds rather than by its name, as a new draft, saying what it had to repair, in full in a fold above the Level card's heading until another draft is shown, and a bundle file as new levels of your own gathered into a bundle.

It takes one of the game's packs too, which asks which of its levels to open and opens it in the world on screen, since a pack does not say which world it is from, and a disc image, which asks for the pack and the level and opens it in the world the map lists the level under, or the one a patch shows it in, named as the disc its boot line names names it, or as the disc the map shows where it names none of the three.

It takes a level saved by the community's level viewer too, read in the world on screen.

It takes a patch the disc box made too, a PPF or an xdelta, which asks for the disc image it was made for, since a patch carries only what it changes and its levels come back whole only over that image, and opens the levels the patch puts on the disc as drafts on their slots, each in the world whose artwork the patched game shows there.

`open a link…` beside it makes a level of your own out of a link that carries a level, the map's own link or one shared from the community's level viewer, where following the map's link shows the level without keeping it.

The Bundle row's `add to a bundle…` puts the level last in a bundle this browser holds or in a new one, a level standing in one bundle at most, and `take out` leaves it in none.

On a level that is in a bundle the button reads `move to another bundle…`, and its box is worded as a move and says which bundle the level leaves.

A bundle's card holds the bundle's title, author and notes, buttons that save and share it as the bar's buttons do, and its levels in play order, each to show, to move up or down or to take out, and last `take apart`, which asks to be pressed again and then forgets the bundle and leaves its levels among your levels.

The bundle's `share…` opens a box that saves the bundle's file, and sends the bundle in to the community levels by email or as a GitHub issue.
Either way saves the file first, and the box stays up and says to attach it.

A bundle that cannot be sent in yet, as one with no author or with a level that has errors, has what is to be put right listed in place of the two buttons, level by level, since a campaign may have many to go through.

Your levels stay in this browser, written a moment after each change, and travel only as a file or as a link that carries one whole; a browser that cannot keep them says so.

### Patch the game's disc

A draft goes onto the disc from the Game row of its Level card, whose `patch the game's disc…` opens "Patch the game's disc", three steps in one box, and the box takes several of your levels as one patch.

The box puts your levels in the game, in place of levels you choose, and makes a patch for your own disc image, or a patched copy of it, to play on an emulator.

The levels:
a row for each, the draft the box was opened for first, with `add a level…` under them for another level this browser holds, or `a file…`, which takes what the sidebar's `open a file…` takes and adds a row for each level it opens;
a row's `take out` drops it, and `take all out` drops every row.

A row shows the level's title, how it plays and what the checks find, and a level with errors cannot go on the disc until they are fixed.

A row's slot is one of any of the ten worlds' packs or their finals packs, or one of the ten Simon rooms' slots, named as the pause screen names the level there, with whose place the level takes and how the game reaches it.

A level shows its own world's artwork, light and music in whatever slot it takes, and its row says so where the slot belongs to another world.
In a Simon room's slot it wears the artwork of the world the game plays that room in, as it wears its slot's artwork over an image whose program something else has changed, and the row says that instead.

The game decides how a level plays by where it lies, so a row says where the level and its slot disagree:
a level that is not a Simon room is played in Simon mode in a room's slot, and a Simon room in any other slot as a bonus level.

A row opens on the slot its file names, else the slot its title names, else the slot its copy came from, else the first slot no other row takes, a Simon room's slot where the level plays as one, and the choice stays with the draft and in its file.

So levels that name no slot take LEVEL 1, LEVEL 2 and on in the rows' order, and play one after another from a new game, whatever their worlds.
Everything the game counts goes by the slot, as the number the pause screen shows, what a lost ball costs and where a save is offered.

Under the rows, while they fill LEVEL 1 and the slots after it with none left out, a tick ends the game after the last of them, with the game's ending and the scores, where it would go on to the disc's next level.
It stands ticked where a level keeps another world's artwork and unticked where none does, so that a patch of levels in their own worlds changes nothing but the levels, and a tick given by hand stays for as long as the page lives.

A row shows its fit, whether the level fits the slot's own bytes, needs the pack rebuilt or moves the pack into the disc's free sectors, each level fitted after the rows above it, worked out from the chosen disc until the image is given and read from the image after.

The disc:
the image, dropped onto the box or chosen, read in the browser and sent nowhere, anything about it that differs from the disc said as a warning rather than a refusal, and then the downloads, a PPF patch, an xdelta patch, and the patched disc with its cue sheet, the disc saved through the browser's own picker where it has one.

Above the image's file control stands the bar `US · EU · JP`, the disc the patch is for, which stands on the disc the map shows until one is pressed, titles the slots and works out the fits as that disc would, and once the image is read is locked to the disc its boot line names.

Playing it, which appears once there is a patch, says where each emulator wants the patch, or that it plays the patched disc instead.

Before any download is offered the plan is read back through the patched disc, the directory, the packs and the slots read as the game reads them and every written sector checked, so a level the browser cannot place is said so on its row and gets no patch.

The box follows its drafts while it is open, and keeps its levels and the image once it is closed, for as long as the page lives.

## Community levels

The sidebar's "Community levels", after Your levels, lists the levels players made and sent in, folded under its heading as Your levels is.

The levels are read from this site when the fold is first opened, or once the map has drawn where the fold was left open, or at the start where the link names one of them, and never on a plain visit;
nothing of them is kept in this browser until one is copied.

Where the list does not arrive, or cannot be read, the fold says so in a line of its own and holds nothing, so the next opening fetches it again, and the same line says where the page could not fetch the code that lists them.

Each is a tile as a level of your own is, its picture, its title, its author and its world, newest first, and a bundle of levels is one tile, with its first level's picture, its title, its author and how many levels it holds;
choosing a tile shows the level, or the bundle's first level, marked "Community" on the level line.

Once there are two or more, a row above them offers a sort, newest first, by title, by author or by world, and a filter, which start afresh on every visit.

Under the level line the note names the author, the bundle's author for a level of a bundle that names none, gives the notes as written and offers `copy this level`, which makes a level of your own out of it with its author and notes kept, and `save the file`, which saves it as the map's own file, or for a level of a bundle the whole bundle.

Under a level of a bundle the note also says where the level stands in the bundle and lists the bundle's levels as links, so the rest of the bundle is a step away wherever the level was opened from.

The levels are their authors' work, shared under CC BY 4.0 with credit to the name in the Author field, which the fold's sentence and the About say, and [community.md](community.md) has the catalogue they are read from and how a level is added to it.

## The editor

On a draft, `w` or the strip's Edit button turns editing on and off, and on a shipped level `w` makes a copy and opens it editing in one step;
choosing a shipped level turns it off, and editing is never in the link, never stored and not a Display switch.

Turning editing on turns the Ground grid on with it, so the floor that blocks are laid against is shown.

### The tools

The strip at the map's bottom left holds the tools:

- Place (`a`) lays the brush's block in the cell across the face you click, a plain block until a palette row is pressed.
- Erase (`z`) takes what stands on the face you click, or the block with everything on it where nothing does, a platform or a laser whole.
- Select (`i`) is the viewer's own click, with a rectangle for several blocks at once, below.
- Turn (`r`) turns the selected thing a quarter turn where its kind faces, or else what the next placement will face, Shift-`r` the other way.

Shift-click erases and a right click selects from any tool, and `Esc` clears the selection without leaving the mode.

While Place or Erase is the tool the face under the pointer is washed and outlined, Place stands a ghost in the cell it would fill, red where the click would be refused, with the tip saying what a click would do.

With the Ground grid on the grid spans the whole floor under the level and a click lays a block there, so a first floor has somewhere to land.

While the slice is lowered the grid follows the slice instead, under the topmost layer still shown, so `,` and `.` choose the height a floor is built at.

What the game would not forgive is refused and changes nothing, the strip saying why:
nothing is built past the edge, a cell is not filled twice or across a platform's run or a laser's beam, a face is not given what it holds already or what it cannot take, and a level keeps its last block.

What was laid is selected, so the panel is right there, and a block laid above the slice raises the slice to show it.

### Undo and redo

`Ctrl-Z` undoes the last change to the draft on screen and `Ctrl-Shift-Z` or `Ctrl-Y` takes it again, as the strip's Undo and Redo do, letters typed into the title close together joining one step, and `Delete` or `Backspace` erases what is selected.

The steps belong to this visit alone, kept for each draft until the page is left, and a form field keeps the browser's own keys.

### Several blocks at once

With Select, a drag that begins on no block draws a rectangle, and the blocks whose middles lie in it are selected together, a platform or a laser whole, what the slice has taken off staying out of it.

Dragging one of the set moves it whole, across the floor at its own height or, with Shift held as the drag begins, up and down, with what stands on its blocks, as one step, its ghosts standing where it would land, red where the game's rules would refuse it.

With a set selected, Shift with the arrow keys moves it a cell along the ground, Shift-PageUp and Shift-PageDown a cell up and down, and `Delete` or `Backspace` erases it.

A drag that begins on a block outside the set turns the level as ever, so a set is always begun from empty space.

A set is made with a mouse or a pen, since a finger's drag turns the level, though once a set is made its keys work by touch as anywhere.

### The palette and the brush

The palette floats above the strip while editing, and the strip's Palette button puts it away and brings it back.

Its tabs are the groups a player meets and its rows every kind of block and every thing the game places, by name and with the legend's icon, each colour or worth a row of its own and the fruit one row, since the game shows the player's next fruit whichever is placed.

The pressed row is the brush, which Place lays, a thing in place of whatever stood on the face you click, and choosing a row makes Place the tool, so the next click lays what was chosen.

`1` to `9` press the shown group's rows and `j` and `k` step through every row across the groups; Alt-click takes whatever is under the pointer as the brush.

### Laying a run

A moving platform or a laser is a run, laid in two clicks:
the first sets the run's own block, against the face you click or on the floor through the grid, the pointer then previews the run along whichever way it leaves the block by most, every cell tinted by whether the run may go there, and the second click lays it;
`Esc` cancels a waiting run.

A click with a platform or laser brush on a run's own block takes that block as the first click, so the second re-lays its run in one step and the run keeps its own kind and colour, and Erase on a run's block takes the run whole.

### The panel's form

While editing, the panel that opens on a selected block of the draft is also its form, standing above the block's own rows, which fold under "Block information".

A row of six buttons, Faces, stands for the block's faces, and under it the block's kind, a vanishing block's phase, a platform's length and speed and a laser's colour can be changed, and what the chosen face holds, faced, coloured or given its worth.

A switch, a teleporter and a laser show the circuit of their colour in the row the Level card shows for all four.

"Place a key here", worded for whatever the brush is, lays what a click on that face would, and "Build against this face" lays a plain block across it whatever the brush, so a level can be built from the keyboard, and with a platform or a laser for the brush there is no Place button, since a run is laid on the map in two clicks.

The panel keeps to the block and its face: how the level plays, its counts and what the checks find are the level line's note, so they are read once rather than on every block.

Every change is one step that undo takes back, and a change the game would not forgive is refused and put back, as the tools refuse it.

### Touch screens and phones

On a touch screen there is no hover, so Place and Erase take two taps, the first marking the face as the hover would and the second, on the same face, doing it, and a run takes two such pairs;
on a phone the strip keeps a row for the prompt, so nothing moves under the second tap.

A long press selects whatever is under the finger from any tool, as a right click does with a mouse.

On a phone the palette and the panel open as sheets at the foot of the map, one at a time, the strip standing above whichever is open and the map still turning above that.
The × on either puts it away, as `Esc` does.

What a tap places or clears is selected as with a mouse, but the panel's sheet stays down, through every redraw of the draft, so a floor is built without a sheet to put away at every block;
a long press, or a tap with Select, opens it.

## Planning a route

`r`, or Route planner among the Display switches, turns the planner on.

While it is on, a click or a tap on a block's face adds a stop there, and the stops are joined by a golden route drawn over the faces;
the first click on a level that has a start begins the route there, heading the way the ball faces as the level opens, so the route starts where the game does.

A right click, or a long press on a touch screen, opens a block's panel as it does with the planner off.

A stop is joined to the last by the shortest way the ball could roll there by the game's own rules for a step, over the faces, up a wall where a block stands ahead and round an edge where one ends, and where no roll reaches it, by a dashed leap.

With Shift held a click adds a jump from the last stop instead, two blocks on along the face it leaves, over a gap or down onto a lower block, drawn as a solid golden arc, and is refused where the blocks let no jump come down on the face clicked.

The planner knows nothing of a platform's leave, after which the game's jumps rise into a block above until one ends on a block, so it refuses such a jump under a block above and draws one the ball made as a dashed leap, as it does every jump with a block in its arc ([backlog item 42](../backlog/item-042-routes-off-a-moving-platform.md)).

The route knows the blocks and nothing of what stands on them or of ice, so it runs through a laser's beam and over spikes as readily as over a coin, and what it says is where the blocks let the ball go, not whether the ball would live or how long it would take.

A face that looks into another block, or a moving platform's block, takes no stop, and though the shortest way may run over a platform at rest, the route is not drawn across it.

A click on the last stop takes it back, and the strip at the map's bottom left counts the stops, the jumps and the leaps, undoes and redoes the route's changes, clears the route and copies a link that carries it.

`Backspace` takes the last stop back too, while no block is selected, and `Ctrl-Z` undoes the route's last change and `Ctrl-Shift-Z` or `Ctrl-Y` takes it again.

The strip's line ends in `recorded` where the route carries the recording of a run, which Keep hands the planner with the ball's way, as Rolling the ball below says;
the word says that the route carries one and nothing of whether it still plays, since the planner holds a recording without reading it.

A change is a stop added or taken back, the route cleared, the ball's way kept as the route or a link's route opened over it, and the changes are kept while the level is shown.

A stop added or taken back by hand leaves the route without its recording, the route being no longer the way the run went, and the strip says so on the change that let it go, with what Undo does;
Undo and Redo put back a route as it stood, with the recording it carried or with none.

While editing, the editor's tools take the clicks and `r`, and the planner waits until editing ends.

The route is kept with its level in this browser, its recording with it, for levels of your own as well, and it rides in the link, so a link copied with it opens with it wherever it is opened;
a link without one leaves the kept route as it is.

A route is kept by the level shown, its slot and, where that is another disc's level, its disc, so a route planned on the PAL BONUS 30 never stands over the US one, while a level the discs share keeps one route whichever disc is shown.

The switch itself is not kept from one visit to the next, and a route stays on the map with the switch off.

A level of your own edited under a route keeps the route as it was, a stop whose face no longer stands a dashed ring and a step the blocks no longer allow a dashed leap, so an undo of the edit makes the route whole again.

## Rolling the ball

`p` or the ball at the map's bottom right stands the ball on the level at its start, where the game puts it, and once Play from here is turned on in Settings a block's panel stands it on the face you clicked;
while the ball is on the level the start's own ball is not drawn, so the level shows one ball wherever play began.

Either way the map takes the ball's view: the camera stands behind the ball and above it, looking the way it faces, with the face it stands on for the floor.

With Perspective on in Settings it is the game's own camera, seeing as much as the game's screen, which fills the map's width or the height the strip leaves, the map showing more beyond it at the sides or above and below ([camera.md](camera.md)).

With Perspective off the view is the map's own flat one, a little to one side so that the blocks keep their depth.

Through the game's camera the ball holds its place on the screen as it rolls, as it does in the game;
the flat view comes after the ball a moment behind it with Motion on, and catches it up as it rests.

A level with no start stands the ball on the first face it could, and says so.

### The keys, the pad, the strip and the HUD

The arrow keys move the ball, up rolling it onto the next block for as long as it is held and left and right turning it a quarter turn each way;
play asks nothing of Down, as the game's ball asks nothing of it.

On a touch screen a pad does the same, a bar for the roll over the two turns at the map's bottom left and the jump at the bottom right, so one thumb can hold the roll while the other taps the jump, both lying over the view without moving it.

The strip at the map's bottom left says which block and face the ball stands on and which way it faces, and on a phone it is a bar at the foot of the screen.

The strip's Pad button shows the pad and puts it away.

While the ball is on the level a HUD at the top of the map takes the level line's place, naming the level and showing in the middle the clock as the game's HUD counts it, the points at its left and the keys still to take at its right, with the run's total and the Simon rooms' figures under them where they apply.

### The jump, the fall and the dust

Space jumps the ball two blocks on, from rest with up held or while it rolls, and standing still hops it in place;
a ball that falls off the level is lost, which ends the level as the clock running out does.

Space held hops the ball again as each hop ends, as the US and PAL discs' games do, and on the Japanese disc too while Hold to hop is on in Settings.

With Hold to hop off, as it is by default, the Japanese disc plays as its game does:
each jump and each hop takes a new press, a press made while the ball is in the air is kept for the landing and sends it on again there where Space is still held, a hop that follows another at once starts from the face rather than a little lower, and a move in a Simon room takes a new press as well.

The map does not follow that disc's turns pressed away from rest:
it takes a turn pressed while the ball hops, jumps or rolls as it does on the other two discs, so a hop is turned in the air there, which that disc's game allows only under the bouncy pill ("Not settled" in [motion.md](motion.md)).

Nor does the map follow that disc's measure of the ball's rise:
a hop turned in the air beside a block one above the ball's level throws the ball down through its floor there as on the US disc, where that disc's game drops the ball where it stands ("Not settled" in [motion.md](motion.md)).

The ball leaves golden dust behind it, which comes from the map and not from the game, until Settings puts the dust away.

### Keep and Follow

Keep on the strip hands the way the ball has come to the planner as the level's route, a jump the ball made kept as a jump, and goes on handing it over as the ball goes on, so the route grows under the ball until it is pressed again.

With the way Keep hands the planner the run's recording, the pad as it was held on every frame since the run began, however late in the run Keep is pressed, so the planner's line says `recorded`.

Keep hands both over once more as it is pressed off, as the level ends, which lets Keep go, and as Follow or Replay is pressed while it is on, so the recording runs up to that press, a turn or a wait since the last stop with it, or through the frame that ended the level, with how it ended;
a first press of Replay that only asks hands nothing over.

Pressed once the level has ended, Keep hands the way and the recording of the whole run.

The recording ends early where something that is no press of the pad reached the run, the ball put on a face, by Play from here or by Follow starting from the route's first stop, a death forgiven, the level edited under the ball, a switch pressed in a block's panel or Hold to hop switched on the Japanese disc, and where the run has grown as long as a link can carry;
the route goes on growing past it, and play says why, once as it happens while Keep is on and again whenever Keep is pressed after it.

A Simon room keeps no recording, its round depending on the match carried into it, so Keep there hands the way alone and says so.

On a route that carries a recording the strip's Follow button reads Replay, and pressed it starts the level again and replays the kept run, the pad held on every frame as it was held then, so the ball goes where the run went at the pace it went, its waits among them.

A replay so passes what the run passed and no step of a route spells:
a fall through a crumbling block, a turn made in the air, a ride on a moving platform, a teleporter's send, a boost button's launch and a jump under the bouncy pill.

Replay throws away the run under way, so where that run holds a press, made by a key, by the pad or by a route followed, and the level has not ended, the first press of the button starts nothing and asks to be pressed again within a moment, as the planner's Clear does;
at a level's start and at an ending it acts at once, and an ending does not dim it as it dims Follow.

Before anything is started again the recording is tried, run through from its first frame apart from the level on the map, and where it is not to be replayed the level under way is left as it stands, play says why, in the live region and in a toast, and the ball follows the route by its stops, as below;
at an ending, where no ball is left to follow, play says why and no more.

A recording is not replayed where it was kept on another disc than the one shown, in a Simon room, where its bytes cannot be read, as those of a later version of the map cannot, and where it no longer plays as it was kept:
its run cannot begin on the face it began on, comes to a stop the route does not have next, ends the level before its last frame, or ends on another count of stops or another ending than it was kept with.

A recording plays again only by the level, the disc and the rules it was kept under, so a level of your own edited since, and a change to how the map moves the ball or what moves about it, leaves a recording stale wherever the edit or the change reaches what the run met.

The level starts again as the kept run began, whatever stands on screen:
the ball on the station that run began on, heading as it did, the level opened as one entered or as one started again after an ending, as that run's level was, laid with the fruit that run had, Hold to hop as it was then, the switches as the level loads them and the keys let go.

A replay plays the level on its own ("A run through the levels" below), and the run it starts keeps the Hold to hop it was kept under to its end, under the keys too, for as long as the switch in Settings is left alone, while the start after it takes Hold to hop from Settings again.

Pressed while the ball rests on a stop of the route, short of its last, that the recording runs on past, Replay goes on from that stop:
the level starts again as above, the run is run through unseen to the frame the kept run first came to that stop, and the kept run replays on from there at the pace it went, so the last part of a long run is tried again without the whole of it.

The ball need not have rolled to that stop:
with Play from here on in Settings a block's panel stands it on the face clicked, and Replay then goes on from that stop as the kept run came to it, whichever way the panel left the ball facing.

While the kept run replays nothing is forgiven, whatever Forgive shows ("What harms the ball" below), so a death the kept run died ends the level again as it ended it.

A replay of a recording that ends early at a death forgiven runs up to that death with nothing forgiven:
where Forgive undid the death as the level ended, as it undoes a fall off the level, the level ends there under the death's verdict, and where it undid the death as the countdown began, the replay is done with the countdown running and Forgive decides again from there.

An arrow, Space, the pad or the button again takes the ball back at any frame, with nothing started again: the level goes on from that frame under the keys, and Forgive decides again from it.

The replay ends on the frame that finds the level otherwise than the kept run left it, as after a switch pressed in a block's panel, which is no press of the run, or Hold to hop switched away from the run's choice on the Japanese disc, the one disc the switch changes:
the strip then says that the kept run no longer plays as it was kept, and the keys have the ball from there.

A level that ends otherwise than the kept run's level ended, before that run's last frame or on it, keeps its verdict on the strip, and play says after the verdict, and in a toast, that the kept run no longer plays as it was kept.

At the recording's last frame the replay is done, however far the route goes on past it:
the strip says so and the keys have the ball, or, where the level ended on that frame as it ended the kept run, the verdict stands as at any ending.

The run a replay starts is logged as any run is, from its first frame through the replayed frames and the frames the keys give after them, so once the route is cleared Keep hands over the whole of it;
while the kept route stands Keep is dim, as under any route the run did not make.

On a route with no recording, and on a recorded route that is not replayed, Follow rolls the ball along the route by its stops, as a player would, coming to rest only where the route turns or jumps, and stops at the route's end or at a leap, which no roll or jump follows;
an arrow, Space, the pad or the button again takes the ball back.

Following by the stops starts nothing again:
the ball follows from the stop it stands on, or from the route's first stop, where it is put, where it stands on none or on the last, in the level as it stands, whatever has gone from it.

A stop the route comes to more than once counts as the first of them, as it does for a replay that goes on from it, so on a route that comes back through a stop Follow from its later visit goes round the loop again.

Where the route leaves an arrow's block any way but the way the arrow points, by a roll or a jump, Follow stops there as at a leap, the ball at rest on the arrow, since the planner draws a route across an arrow whichever way it points.

Follow takes a jump under a block above that the planner draws as a leap where the game would take it, the ball having come off a platform since a jump last ended on a block, and stops there otherwise, as it does after putting the ball on the route's first stop.

A route followed by its stops stops short of what the route spells as a leap and the level does to the ball of itself:
on a crumbling block before it falls, on a teleporter before it sends the ball and, where the route leaps from the stop before a boost button, on that stop, since the follower waits for nothing and is done where the ball rests before a leap ([backlog item 47](../backlog/item-047-the-follower-by-stops-at-a-fall.md)).

A route leaps from the stop before a boost button where the button launched the ball before the roll had passed the middle of its block;
where the roll passed the middle first, as the frames of the roll decide, the button's block is a stop of the route, and the follower rolls the ball onto the button as a step of the route, is launched with it and goes on from the landing.

Where the route leaps on from a boost button the ball lands on, off a jump of the route or off another button's launch, the ball rests there for the frame before the launch, so Follow stops there as at a leap, and the button launches the ball all the same, the keys having it.

A route followed by its stops stops on a moving platform:
at a jump the route makes straight off it, which it judges by the platform's own blocks while the ball rides, and as soon as the platform carries the ball off the stop the way kept on it;
a kept run replayed rides the platform and leaves it as the run did ([backlog item 42](../backlog/item-042-routes-off-a-moving-platform.md)).

### Round an edge and up a wall

Where the block ahead ends and nothing stands beside it the ball rolls round the edge onto the side below, and where a block stands in its way it climbs onto that block's face, and either way the whole level tumbles with it until the face it now stands on is the floor again;
the compass turns with it and goes on naming the world's own ways, so it always says where the world's up has gone.

Where a block comes between you and the ball, as the one it has just climbed from does, the ball shows through it faintly rather than vanishing behind it.

The ball rolls at the game's own pace, turns and tumbles over the game's own frames and spins as the game spins it, all read from the game's code as the rest of what moves is.

### What the ball takes

The ball takes what the game's ball takes, in the game's own burst of sparks, and a pill or the hourglass does what it does in the game, by the rules of the disc shown.

The last key opens the exits, which turn green and faster and cast their light as they do from the panel, and rolling onto an open exit, or landing on one, leaves the level.

The hidden exit stands unseen while a key remains and appears as the last key opens the exits, as in the game; the map itself shows it from the first, turning slowly, a thing to find.

On a level with no key, the Simon rooms apart, the HUD counts the blocks still to roll onto instead, each block taking the game's colour as the ball first stands on it, and the level is done with the last of them.

The tip and the panel still list a thing the ball has taken, and say it is taken.

### A run through the levels

By default a level plays on its own: it starts again after any ending, and no total is kept or shown.

With Level progression on in Settings the ball plays a run as the game does:
a level done banks its points into the run's total, a death costs what the game takes for it, a total below nothing is the game's end, and a way out goes on to the level the game loads next.

Each level of a run holds the first fruit the run has not banked, as in the game, where the map otherwise draws a level's fruit by its number.

A level of your own and the Simon rooms keep no total.

Leaving play ends the run, and so does turning the switch off while the ball is on the level, at the level's next ending, while turning it on begins a run as the level next starts again or the ball is next put on a level.

A replay of a kept run ends the run through the levels as it starts and plays its level on its own, whatever the switch says, and with the switch on a run begins afresh as the level next starts again.

### The devices under the ball

Rolling over a switch throws it, as in the game, turning its colour over as the panel's button does.

A teleporter that is on sends the ball to the one it leads to, facing the way that one faces, the view cutting there with it rather than tumbling, and the way the ball has come takes a leap there.

### What harms the ball

What harms the ball in the game harms it here ([motion.md](motion.md)).

The strip says in red what is killing the ball while the game's countdown runs, and the ball reddens with heat, greens in acid and flashes as the spikes or a captivator take it, though it does not swell as it burns.

Forgive on the strip, off until it is pressed and kept for the visit, undoes each death as it comes, putting the ball back at rest where it last rested, a lost ball too and a ball that was riding a platform set down in the level, and saying what would have happened;
the clock running out is not forgiven.

A death on the frame the clock runs out, where the lethargy pill's tick of the clock ends it after the death has begun, is not undone either: the level ends by time whole, as it does with Forgive off.

### What is under the ball

What is under the ball acts as it does in the game ([motion.md](motion.md)).

A jump off a platform, and every jump after it until one ends on a block, rises into a block above rather than dropping under it, as the game's jump does, the ball drawn inside the block as the game draws it and showing through it faintly, as through any block that covers it.

A hop off a moving platform that comes down on it again is one ride with the one it left, by the map's choice:
the strip goes on saying the ball rides, nothing is said, no dust is laid and the way the ball has come takes no stop for it, while the landing sounds as the game's landing does.

A crumbling block that has gone is gone from the map, with a burst of dust where it stood, which is the map's own addition.

### The Simon rooms

A Simon room, one of the game's rooms or a level of your own marked one, is played as the game plays it, one move at a time:
each round asks again for the moves made in the round before and two more, and a move unlike the one made before ends the room with the round lost.

By default a room plays alone that way, and no one scores.

With Level progression on in Settings the rooms play the game's match, two players at one keyboard taking the rounds in turn, the HUD saying whose turn it is and the two players' points, and once the match names its winner it starts afresh with the points at nothing, since the game goes back to its menu there and the map has none.

### The clock and the opening

The level's clock counts down as the game's clock does while the ball is on the level, and the level opens with the view coming to the ball and the keys live after the game's own short hold, with no fly-in ([camera.md](camera.md)).

As the game holds its moving platforms, its captivators and what lies under the ball through its fly-in, play holds them through most of its short opening, so that when the keys come live the platforms and the captivators stand where they stand in the game as its keys come live.

On the Japanese disc, Space down from the frame before the keys come live on a level of the arcade that starts again, or follows another in a run, holds the ball still, taking nothing and harmed by nothing but a captivator, until Space is let go, as that disc's game does with any of its pad's four buttons on the right.

The keys are let go as any level starts again, the press that starts it among them, so on that disc it is Space pressed again as the level opens that holds the ball.

### The ending

When the time runs out, the ball is lost or the level is done, the level has ended:
the ball is gone, the keys and the pad move nothing, the strip says how the level ended, in the word the game's end screen shows for a death or the clock running out, and the view lets go of the ball and turns about the middle of the box round the level's blocks, as the game's view turns at an ending about the middle of the box it measures ("The view at an ending" in [camera.md](camera.md)).

The ending lasts near six seconds on any level, or until Space, Enter or a tap on the pad, and the level then starts again from its start, as the game loads a level after an ending, unless a run goes on to the level the game picks.

With Motion off the view cuts to the level and stands, and the ending waits for the key.

A level of your own and a final start again from their own start after every ending, run or no run, as do the last world's last level and the bonus or hidden level it leads to, the game having no world to go on to.

### The view, leaving play and Motion

Dragging turns the view about the ball, the wheel zooms, and `f` frames the ball again.

The view pans as it does on the map, but the arrow keys pan only with Shift held, since play takes them without it.

With Perspective on the wheel, a pinch and `+` and `-` bring the eye nearer the ball or take it further, the ball holding its place on the screen and the game's field of view kept.

With Perspective on `f` takes the eye back to the game's distance behind the ball, keeping the turn a drag gave the view.

While an ending's view turns, every frame stands the eye where the game's ending has it, so the wheel does not move it, nor zoom the flat view.

Turning Perspective on or off while the ball is on the level takes the other view, easing round behind the ball with Motion on, from the view on screen.

While a level of your own is edited with the ball on it, play keeps the flat view, which the editor's tools draw in, and takes the game's eye again as editing ends.

As editing starts the view cuts to the flat view, with Motion on too, since the editor's grid and its tools read the view as flat from their first frame, and an ease still taking the game's eye away after Perspective was turned off is cut the same way.

An edit of a level of your own with the ball on it lays every platform again where the level's start puts it.

An edit that takes away the block the ball stands on, or the one it left while it is in the air, leaves play, but not while the ball rides a platform or a hop off one carries it, nor where that block's cell lies along a platform's run.

An edit that takes a platform's block from under a ball riding it, cutting the platform short or taking it away, sets the ball down in the level where it stood, riding no longer:
with nothing under it there play is left, or, where the cell under it lies along a platform's run, the ball drops, as any ball over nothing does.

`Esc` leaves play with the view and the slice as they were before, or with the ball's view where the run has gone on to another level since, and choosing a level, opening a link, going to a find on another level or a click on the name a teleporter's panel gives for where it leads leaves play too, keeping the view it goes to;
a find on the level shown selects its block while play goes on.

The strip's Leave does as `Esc` does, and so do `p` and the ball at the map's bottom right pressed again; with a block selected `Esc` clears that first.

Where the view does not go back, a turn the game's eye gave it is not kept:
the map takes the turn it had before play, since the eye's turn, from straight behind the ball, would show a level head-on, the sides along `x` edge-on, while a turn the flat view gave stays as it is.

With Motion on the level runs as the game's level does while the ball rests, and the view eases round behind the ball as play starts and back as it leaves;
with Motion off the view cuts, the ball jumps from one block's middle to the next and the level waits between moves.

With Motion off the level runs only while the ball moves, a self-roll runs or a boost button stands under it, which move the ball of the game's own accord, a key is held, a driver has the ball or the start's guard waits, so a level whose guard no count clears runs its opening by itself.

Through the game's eye the ease brings the eye in from afar as play starts, the perspective deepening as it comes, and takes it away again as play leaves, the map flat once more.

### What play sounds

With Sound effects on in Settings, play sounds what the ball takes and meets, what moves about it, the clock's last seconds and the endings the disc shown sounds, each as the game does, with the game's own samples at its pitch and volume ([sound.md](sound.md)).

A few of the game's sounds are left out of play, and "What the map plays" in [sound.md](sound.md) says which.

While a lethargy pill lasts play's sounds echo as the game's sounds do ("The hall in play" in [sound.md](sound.md)).

Turning the switch off, leaving play or starting the level again cuts what play sounds, and a sound play makes while the game's sounds are still on their way, or while the browser holds the page's sound back, as a phone does through a call, is not heard late.

## Permalinks

The URL is a permalink:
`#INCA/11/45,35/0.90/17,17,17/0,0/33` is the level by its pack and its slot in it (LEVEL 42, the numbering the cheat in [level-format.md](level-format.md) takes), the yaw and pitch it is turned to, zoom, the cell it orbits around, the pan away from that cell, and the slice, and after those the selected block where there is one, and a planned route, which rides at the tail as one word lettered `r` that the planner reads back and every earlier version of the map passes over.

Where the route carries a run's recording the route's word carries it too, behind the route, past the mark at which a reader that knows of no recording stops reading the word, so a version of the map that knows of none opens such a link with the route alone.

The disc rides at the tail too, as `d-eu` or `d-jp`, the US release writing none, so a link with no disc opens the US level for everyone, whatever disc the browser kept, and a code the map does not know opens the US level as a link with no disc does.

A level can travel whole in its link:
a segment lettered `s` at the tail carries it, under a slot of its own, `#SHARED/L3K9ZQ2/...`, whose index stands for the level's text, and the link opens the level on any device, marked "Shared" on the level line, with the author and the notes it carries under the line and `copy this level` there, which makes a level of your own out of it;
nothing of it is kept in the browser until it is copied.
[editor.md](editor.md) has the segment's codec.

A link whose segment will not read, or one to that slot that carries no segment, cut short on its way, gives way to the view on screen and says so once, whether it opens the page or arrives while the page is up.

A community level opens under a slot of its own, `#COMMUNITY/17/...`, the id of its record in the catalogue, which is read from this site before the link is, so the link opens the level on any device, marked "Community" on the level line with its note under it;
[community.md](community.md) has the slots, a bundle's levels among them.

A link to a community level taken down, to one the catalogue never held or arriving while the catalogue could not be read gives way the same way, saying which in one toast.

While the level is framed to fit the window, the link says `fit` in place of the zoom, the cell and the pan (`#INCA/11/45,35/fit/33`), so it opens framed to whatever window it is opened in, as one that stops at the turn does;
a link that names the zoom, the cell or the pan holds the view there, and one that names the zoom alone opens at that zoom centred on the blocks, as a fit is.

While the ball is being rolled the link keeps the view the ball was first put down from, so a link copied then opens the level as it looked before, or, once a run has gone on to another level, opens that level in the same view, and no link opens with the ball on the level:
of playing it carries only a way Keep handed the planner, with the run's recording.

Turning, panning, zooming, slicing and picking bring the entry up to date once the view has rested;
choosing a level, a disc or a find makes a history entry at once, with what waits written onto the entry beneath it first, so Back returns to where you were;
and Back and Forward read the bar rather than write it.

A segment never changes what it means, and what a link carries grows at its tail, which the reader takes by shape and passes over where it does not know it.

## How it is built

`js/main.js` boots, `js/viewer/state.js` holds shared state and the camera, and modules talk through the `emit`/`on` pair in `js/viewer/ui/dom.js` rather than importing each other both ways.

### The stylesheet

The stylesheet's links stand after the page's inline script, since a script that follows a stylesheet still loading waits for it, and the world's textures the script asks for would wait with it.

`72-play.css` is linked after `70-chrome.css`, which holds the rules the three strips share, so that a rule of play's own strip wins a tie against a shared one.

The page for a missing path links `10-base.css` alone, since it draws on the tokens, the reset of box-sizing and the body's rule and on no other rule of the stylesheet.

Its link is a path from the root, since the host answers a missing path at any depth with the page.

### How a level reaches the screen

Every level reaches the screen through one funnel in `js/viewer/chrome/navigate.js`, the disc's levels by their place in the data, the release shown choosing the level installed at that place, and any other through `showLevel`.
A level from elsewhere installed again is an update, as is a level installed again at its own slot where its caller asks, which keeps the hidden kinds, the slice and the selection where the level still has its cell.

A draft reaches the screen as `toLevel` in `js/format/project.js` makes it, the level the reader in `js/format/kwl.js` makes of the bytes the writer there writes for the draft, so what the frame draws is what the game would load of it, drawn as a disc level is.

A level `toLevel` makes carries a tag naming its origin, `Draft` for a level of your own, `Shared` for one that came by its link and `Community` for one of the community levels, which the level line shows as a pill after the title and the level as it is spoken says before the title.

The world of a level a link carries cannot be read off the link before the level is decoded, so that world's textures are fetched once it is, as a draft's textures are.

### Drawing the frame

A level painted still for a tile is framed as the social card's levels are, and unlike the card it draws none of the outlines, the lines `b` puts on, since the broken outlines among them lie thick at a tile's size.

Under a lens ("The camera, the depth and the light" below) a textured face is drawn in pieces, each landing its share of the texture by an affine transform of its own, as the PlayStation's own primitive does, in more of them the larger the face stands on the screen and the more its depth varies over it.

Where a face stands whole before the near plane each cell of the grid it is cut in is laid by one transform, which lands each corner of the cell as far from where the corner stands, a quarter of how far the fourth corner stands off the parallelogram the other three corners make, and no point of the cell further from true perspective than a quarter of the cell's longer diagonal times the log of how the depths of its corners range, the bound two triangles a cell reach along the diagonal they share, so a face is cut no finer for it and is laid in half the pieces.

With the ball at rest on any open top of the disc's levels, a face cut in fewer than the most pieces lands its texture within three pixels of true perspective, and one cut in the most, five a side, the floor under the ball and the faces nearest the eye among them, within 12 on a canvas of 1280 by 720 and 19 on a phone of 412 by 915 held upright.

A face the near plane cuts takes the most pieces whatever its size, and its texture strays furthest from true perspective, a dozen pixels at the median and more than 80 at the worst, where a wall stands beside the eye on the wider canvas, so it bends where its pieces meet.

A face the near plane cuts is drawn in triangles, two for a cell that stands whole and as many as its part before the plane takes for a cell the plane cuts, each laid by the transform that lands its three corners where the eye sees them, since one transform over a cell beside the plane would be pulled by a corner that lands far off the canvas and would stray over the part of the cell that shows.

Under a lens an opaque texture's pieces each stand one of the canvas's own pixels past their edges, every edge moved out along its own normal, so every pixel an edge shared by two of them crosses lies whole inside one of the two, and under a hundredth of what was drawn before the face shows through it.

A whole pixel is as far as a pixel the face's outline crosses reaches past the outline along a side of the canvas, so the pieces fill the clip to the face to its rim and the clip alone settles how much of such a pixel the face takes, where pieces half a pixel past the outline would take a little less and let more of what is behind show along the edge between two faces.

A piece's corner stands where its two moved edges meet, and where they would meet further from it than a face may reach past the canvas, as at the tips of the slivers a foreshortened face is cut in, the corner is cut square a canvas pixel past it instead, since a corner held back along the line to that meeting would leave both its edges short of their reach toward it.

The overlap is held to one CSS pixel, half of what a face's pieces and outline may reach past the canvas, so that a corner cut square stays within that reach:
on a canvas with less than one of its pixels a CSS pixel, as on a page zoomed out on a plain screen, the pieces stand less than a canvas pixel past their edges, and what is behind can show between them, the more the fewer pixels the canvas has.

A layer added to what is behind it, an invisible block's texture and its light and a device's glow, is laid in pieces that do not overlap, since it would show twice where they did, and shows no seam, since what two pieces add to a pixel they share sums to the whole.

A texture that shows what is behind it, as a hidden level's glass and a vanishing block do, is filled in pieces that do not overlap, since it would show twice where they did, and what is behind shows a little more along their edges, where a pixel two of them share lets more through than one alone would.

A plain texture's pieces are filled from it as a pattern read through each one's own transform, inside one clip to the face, which costs a canvas far less than a clip for every piece.

In Apple's WebKit a plain texture that is not added is laid without the pattern:
a hole is cut for its face in what the canvas holds, and beneath it each piece's share of the texture, its tile, is laid in whole texels through the piece's transform.

No tile is clipped, nothing of what is behind shows between two, and a texture that shows what is behind it shows it evenly.

Each tile reaches past every side of its cell, since one that left a side to the tile beside it would leave a pixel bare wherever that tile is not laid, as a cell beside the canvas's edge whose neighbour stands wholly off the canvas, or reaches less far, as a cell nearer the eye whose texels are larger than its neighbour's texels.

That engine paints a canvas through CoreGraphics, which builds a tile afresh for every fill from a pattern at a cost that grows with the fill, and lays an image under a clip to a path, or a part of one cut between its texels, at ten times the cost of whole texels of a canvas laid under no clip, which cost it what a fill of one colour does, so a frame of play through the hole is several times as cheap there as one through the pattern and no dearer than the flat view's frame.

The hole rests on the canvas hiding all that is behind it where the face is drawn, as the frame's canvas does once its ground is filled;
on a canvas that showed what is behind it the texture would be laid wherever a tile reaches.

The engine is told by the gesture events that only Apple's WebKit ships, since nothing cheaper tells it from the others: timing a canvas costs a frame and varies with the machine's load.

A texture that is added, a shaded face's layers, a glow and a face the near plane cuts are drawn in that engine as in every other, and what an added texture costs it on a level of invisible blocks is [backlog item 46](../backlog/item-046-an-added-texture-through-the-games-eye-in-webkit.md).

Laid beneath a hole a texture is smoothed between its texels as the flat view smooths it, where that engine's pattern shows the texels of a face near the eye as squares.

Under a lens a cell is painted, and laid on the pick canvas, only where a sphere about its middle that holds its block and what stands on it reaches inside each of the four planes through the eye and a side of the canvas, since a circle about the middle's point on the screen would not hold that sphere:
off the view's axis a sphere's picture reaches further toward the screen's middle than its radius at its depth, by one over the cosine of its angle off the axis, and on a canvas much wider than it is high a circle leaves out a block at the side while a corner of it shows.

`js/viewer/data.js` hands out a type's models and the jump's arc from the file of the release shown where that file carries them and from the base's file otherwise, the file's own objects every time, which the caches keyed by a model rest on.

The caches keyed by a level or its index, the light sets in `js/viewer/data.js`, the invisible block's light in `js/viewer/draw/blocks.js` and the devices' takes in `js/viewer/draw/lights.js`, are keyed first by the table they read, so a slot the discs share never serves another disc's sets or takes after a change of disc.

### Playing a sound

A pick's or a press's sound dropped because the page's audio context has not come to run in time is stopped while the context's clock stands rather than as the context says it runs, since a browser renders a block or two of a source, some 5 ms in Chromium and Firefox, before it tells the page that the context runs, and a stop made then would let that much of a stale sound out.

Laying the hall ([sound.md](sound.md)) is one piece of work on the page's main thread, the formula run to its floor, its response taken to the context's rate and a convolver given it, and no frame is drawn while it runs, a few frames' time on a desktop and several times that at a phone's speed.

The lay is therefore asked for at the page's idle with a short bound, so that it falls about the wait a level opens with, the ball standing, where play is entered with its sounds ready, and not on the frame of the lethargy pill's take.

`js/viewer/chrome/detail.js` hears `sound-refused`, which says within a press that the browser refuses the page its sound, and takes the rows of sounds off the panel as it stands, leaving the rest of it as it is, so that a press on another of the panel's buttons that met the refusal still lands.

### The seams

What draws over the map from outside it registers with the frame's four hooks through `overlayWith` in `js/viewer/draw/render.js`, one run before any block where the ground grid is drawn, which may skip the grid by returning true, one on each block once it is drawn and before the things standing on it, one after each block with what stands on it, and one once the see-through layer is laid, which may ask for another frame by returning true.

A module may also hand the frame travellers of its own through `movingWith`, each keyed as the level's own walkers are, by a cell and a face, or by a name of its own, and drawn, sorted and picked as they are, or sorted at a depth of its own where it hands one, reckoned as a block's depth is, from the corner of the unit cube about it, standing in for the thing whose cell and face its key names where it names one.

A traveller that asks to show through the blocks that cover it is drawn again on the see-through layer, without its shadow, as a thing on a face turned away is while `x` is on.

A traveller that hands a body, a rotation by rows relative to the axes the thing is laid on, across, forward and up, is turned by it in place of the thing's own spin, its squash and its shadow laid as before.

A module may tint a traveller it hands by three numbers, one a channel, which the thing's colours are drawn through.

A module may give the things on the blocks the points its ball stands at in place of the level's starts through `ballsWith` in `js/viewer/draw/things.js`, so the invisible blocks light and the boost buttons sink under a ball that moves.

A module may cast a light on the blocks through `lightsWith` in `js/viewer/draw/lights.js`, from a cell and a face in a colour of its own, on the faces a device there would light and at the same levels.

A module that paints a level still, outside the frame, may run its paint through `stillWith` in `js/viewer/draw/things.js`, under which the things on the blocks read the level's own starts and not the points a module stands through `ballsWith`, so a ball that moves on the map lights and sinks nothing in a paint outside the frame.

It may ask `deviceLights` in `js/viewer/draw/lights.js` for the devices' light alone, with `cast` off, under which the lights a module hands through `lightsWith` are neither asked for nor cast, so a burst on the map reaches the frame's own paint and no other.

It may run its paint through `apart` in `js/viewer/motion.js`, under which the boost buttons' counts, the orbits and the glint generator are fresh stores of its own and the frame's own stores are back once the paint returns or throws, so a paint of another level, or of the level shown at another frame, steps nothing the frame keeps.

A module that runs the level may hand the frame, through `runWith`, the clock it draws at, the index of cells and things it draws from, shaped as the level's own index with a thing only on a block it holds, and what travels, each standing in for the frame's own counterpart while it is registered, and may say that every invisible block is seen;
the comment on `runWith` in `js/viewer/draw/render.js` gives what else the run may hand.

So what is gone from the level as it runs is neither drawn nor picked, the walkers stand where the module has stepped them and no invisible face is lit while every one is seen, while the hover, the tip and the panel read the level as installed and the frame's own clock, index and walkers are in use again once it stops.

A run may hand, as `since`, the frame that a boost button's count and an orbit count from where they are first drawn after it, and, as `orbits`, a `Map` of its own for the frame to keep the orbits it draws in, so an orbit the frame's own store holds already is counted from `since` too, and that store stands as the module found it.

A platform's walker in `js/viewer/travel.js` keeps the step its last stepping took, in the game's units, as `step` and the routine's runs before the level's first frame as `early`, for a module that steps the walkers or sounds them.

A step in `js/viewer/travel.js` lays a walker's place, `pos`, in a list of its own where it moves the walker and never writes into the list the walker stood at, so a module that sounds the walkers keeps where a walker stood before a step by keeping that list, uncopied.

A module that runs the level may read and turn the level's circuits over a map of presses it names, through `circuitsOver` in `js/viewer/data.js`:
whether a switched device is on, whether a beam is lit and a press of a circuit on a frame, by the arithmetic the map's own circuits read and turn the map's presses by, the map asked of its caller afresh each time, so the circuits follow a map that is replaced.

What listens to the pointer registers with `js/viewer/chrome/interaction.js` for a click through `onCellClick`, for a drag through `dragWith`, which what registers may take from the camera at the press, and through `hoverBy` for what about the cell under the pointer matters to the hover.

A module may add lines of its own to the tip through `tipWith` in `js/viewer/chrome/interaction.js`, under what the tip says of the cell.

A module may fill the panel through `onShow` in `js/viewer/chrome/detail.js` and stand a note of its own under the level line through `noteWith` in `js/viewer/chrome/navigate.js`, which asks what is registered before it falls back to the level's own note.

A module may take the panel down through `clearDetail` and build it again for the cell it shows through `refreshDetail`, both in `js/viewer/chrome/detail.js`.

A module may reinstall the slot shown in place through `reshow` in `js/viewer/chrome/navigate.js`, which keeps the selection where its cell stands and frames the level afresh where it was fitted.

A module may keep a segment of its own at the link's tail through `tailWith` in `js/viewer/chrome/navigate.js`, written with the view and handed back to its `read` when a link opens, and may be told the segment through a `before` beside `read`, before the slot is resolved, so that what it names is installed once.

A module may answer a link's slot with a level of its own through `provideLevels` in `js/viewer/chrome/navigate.js`, each source asked with the slot the link names, in upper case, and answering with a level or nothing;
a link to a slot a source answers installs the level where that slot is not the one shown, whatever level is on screen, which is a change of level, or an update where the level's own slot is the one shown, while a link to the slot shown installs nothing and lays its view on the level there.

A module that keeps the game's voices may hand them to `js/viewer/chrome/sound.js` through `voicing`, once a draw, a table of its voices in the game's frames, each marked where it rings in the hall, a cut one with the passes left until its silence, with the time it stands at and its frames a second, on a bus of its own naming, saying whether its frames are held, and with no table stops every voice it handed.

A press that begins such a module's voices may unlock the sound within itself through `soundDue` in `js/viewer/chrome/sound.js`, before anything is awaited, since a browser starts a page's sound only from a press.

`js/main.js` asks for play's import first and calls `soundDue` after it:
a browser makes its first context since its launch on the main thread, so play's first module is on its way meanwhile, and on a press that makes that context play stands sooner by the shorter of that module's round trip and the context's making.

Once play is up its own listener takes `p` and calls nothing of the sound:
where the switch stood on as play loaded, the press that loaded play made the context, and where it stood off, the press that turned it on did.

A module may answer `[` and `]` on a level that is not among the disc's levels through `stepWith` in `js/viewer/chrome/navigate.js`, each one registered asked with the step until one says the level on screen is its own;
a level no module answers for stays where it is.

A module may read what the link writes for the level shown through `viewParts` in `js/viewer/chrome/navigate.js`, the view a module parked or the camera and the target as they stand, whether the level is framed to fit, the slice and the selected cell.

The route planner is built on the same seams and loads with the boot, since a linked route must draw on the first frame.

The course's codec in `js/viewer/walk.js` spells a course's recording behind its route in the same word:
the route's nibbles end at a pad nibble, which fills the last byte where their count is odd, and the recording's bytes follow from the next byte's edge, behind a byte of two pads where the count is even, so the text of a course that carries none says nothing of a recording, and a reader that stops at the pad reads either text as the route alone.

The planner hands play the route standing through `current` in `js/viewer/chrome/course.js` and takes the way the ball has come as the route through `adoptCourse` there.

The route `adoptCourse` takes may carry a `recording`, bytes within `RECORDING_CAP`, which the planner copies onto the route it makes of it, hands back on the route `current` gives, keeps in its store and writes in its link through the course's codec, and never reads:
what the bytes hold is for the module that handed them.

The planner measures the editor's strip again for a module that frames the view above the strips, through `measureTools` in `js/viewer/chrome/course.js`, since a strip's own observer answers a change of its height only once the frame is laid out.

### What the bus carries

The viewer tells the editor, the planner and play what has changed through the `emit`/`on` pair, and they tell it and each other there, by these events:

- `level-changed` and `level-updated`, which the funnel says with the level's place as it installs a level, the second where the install is an update.
- `link-opening`, which the funnel says as a link opens, once the link's level is installed and before its view is laid.
- `selection-changed`, which the panel says as it is built for a cell, the one it already shows included, and as it closes.
- `picked`, which the pointer says with the cell and the face picked as a pick opens the panel on it, a click no tool takes, a right click or a long press, and never for a click a tool takes, a find, a go-to or the panel built again.
- `go-to`, which the panel says with the cell a click on a name in it leads to.
- `show-changed`, which the sidebar says with a switch's key as it is turned and the level line as its note folds.
- `density-changed`, which the frame says once the canvas is sized again for a change in the screen's pixel density.
- `atlas-loaded`, which `js/viewer/draw/atlas.js` says with the world as that world's textures land, and again as the disc's own textures are drawn over them.
- `slice-changed`, which whatever moves the slice says, play among them as it takes the view and gives it back.
- `release-changed`, which the disc's bar says with the disc as a press chooses another and never for a disc a link brings.
- `course-changed`, which the planner says with the route as it changes.
- `editing-changed`, which the editor says as editing turns on or off.
- `drafts-moved`, which the editor says with the ids it moves drafts from and to.
- `play-changed`, which play says as the ball is put on the map or taken off.

### How the page is wired

A module of the page declares as it is imported, and whatever it has to register, subscribe or set as the page boots it does in a function it exports, named `wire…`, so that the order the page is wired in is a list in `js/main.js` and never the order the import graph happens to be evaluated in.

`js/main.js` wires the page in two parts:
before anything is awaited it calls the wiring function of each module of the plain viewer, stands the sidebar, restores the switches and wires Settings, and once the data is in it wires what reads the data, then the entries that load the editor and play, and last the community levels' fold.

The order of the calls is behaviour:
listeners on one target hear an event in the order they were registered, so the calls are the order the modules answer `level-changed`, `atlas-loaded`, a key and the rest in, and the order each seam's list is filled in.

Nothing derives that order from what each module needs:
the first part's order is the one the import graph once evaluated its modules in, and no order within it is known to show, since two of its modules that hear one event each answer it over state of their own.

The order is known to decide three things on the page, none within the first part.

- `wireRelease` leads the second part: it takes the release kept from the last visit where the link names no level, and the worlds' list, built behind it, is titled as that release has it.
- `wireCourse` follows `wireDisplay`: the planner listens on its own switch and on the reset beside the switches, and reads there the state their own listeners, registered first, have just set.
- The segments at a link's tail are written in the order their modules registered them, the release's segment and then the route's segment, with a carried level's own segment behind them where the community layer arrived after the boot and ahead of them where the page opened on its link;
  a link is read by the shape of its segments, in any order.

A primitive with nothing to hear until it is first used wires itself on that use and has no function for the boot to call.

`wireSound` stands behind the restore of the switches, since it reads Sound effects as the restore left it, and ahead of the reading of the link, since it reads the disc shown from the first level's `level-changed` on;
where it stands by `wireRelease` and by `wireDisplay` decides nothing, the latter only while it hears the switch's `show-changed`, which the switch's own listener says once it has set the switch, and not the switch itself.

Off the page its place decides one thing more:
`warmOthers`, wired after it, hears `atlas-loaded` after it, and with the switch on as the page opens each queues a fetch for the page's idle as the shown world's textures land, so the bank is asked for just ahead of the first of the other worlds' textures, both at a low priority, which no visitor meets.

### Loading the editor and play mode

The editor, pako included, loads when a level of your own is first made, opened or linked to, or when this browser already holds one, and play when the ball is first asked for, and neither on a plain visit, which carries their markup and styles alone.

### Pad words

The log of a run in `js/play/recording.js` takes four keys of each frame's pad word, Up, Left, Right and Cross, which are all a rule reads of a word that holds none but the keys of `PAD` in `js/play/ball.js`:
no rule reads Down, and the three face buttons the Japanese disc's table names besides Cross in its `jump.pressed` are no keys of the map's pad, so a driver that gave one of them could hop the ball on a frame the log holds no press for.

A log counts the presses its run makes of each circuit, through `flipped`, and `turnedOutside` answers whether the map's presses turn a circuit otherwise than those turn it, each circuit's count odd or even, since whether a circuit is turned is all a run reads of the presses and all the map keeps of them when it settles them.

A log notes as `pressed` that its run was handed one of the four keys, by any word `take` is handed that no replay gave, a word handed after the log's cut among them, since a run whose log was cut before its first press still holds the presses made after.

A word `take` is handed as one a replay gave, by `logged` while a driver that replays has the ball and by `runOn`, is no press, since a kept run replayed holds nothing that starting the level again would lose.

A recording is how the run began, its pad words in runs of one word, each with the frames it was held, and a closing of two numbers:
the stops the run has made, the station it began on among them, and the outcome's code as the last frame left the level, nothing while the level goes on.

A recording's bytes, which `pack` writes and `unpack` reads, are these, in order:

- The version, a byte, which changes with the layout of the bytes alone and never with the rules.
- The station's cell as the lattice indexes it, in two bytes.
- A byte whose low three bits are the station's face, the next two its heading, counted in quarter turns as `tangent` in `js/viewer/walk.js` counts a face's four headings, and the top three the guard, Hold to hop and whether a fruit word follows.
- The fruit word, a byte, where that bit is set.
- The disc's id behind its length in a byte, one to fifteen of the lower-case letters, digits, `-` and `_` a link spells a disc with.
- The closing, the stops in two bytes and the outcome in one, signed.
- The runs to the end, a byte opening each:
  its high four bits the keys in an order of the bytes' own, Up, Left, Right and Cross from the lowest, so that a renumbering of the pad's bits changes no byte stored, the next bit whether more bytes follow, and the low three bits the low bits of the frames less one.
- Each further byte of a run, which holds seven more bits of that count under a bit that says whether another follows.

The bytes are no longer than `RECORDING_CAP` in `js/viewer/walk.js` and run no more frames than `CEILING` in `js/play/recording.js`, and `pack` answers null for a recording it cannot spell within them.

`unpack` answers null, and never throws, for what is no bytes, for bytes past the cap, of a version it does not know or cut short, and for bytes out of shape, which is whatever `pack` would not have written:
a cell off the lattice, a face a block has not, a disc's id of other letters, two runs running of one word, a count not in its shortest spelling and frames past the ceiling.

So a recording `unpack` reads is one `pack` writes back as the same bytes.

The closing's two numbers tell what the stops cannot:
a run whose timing has drifted can end otherwise, the ball caught or lost between two stops, with every stop it makes still the one the route has next.

A run started again through `restart` in `js/play/rules.js` with its `guard` off, on the station and with the heading, the fruit word and the choice of Hold to hop an entered run began with, plays that run's pad words as that run played them, frame for frame, outside the Simon rooms and where the circuits stand as that run found them.

`pressesOnce` in `js/play/rules.js`, whether a turn held on presses once alone, answers by the table alone, so in a Simon room under the Japanese disc's table the route's driver gives a turn as a new press too;
play takes a room's turn held under every table, so there the turn is taken a frame later at most than a turn held on would be.

### The ball on the map

`js/play/play.js` stands the ball on the map as one of the frame's travellers, built by `js/play/traveller.js`, and keeps the log of its run:

- It cuts the run's log where something that is no pad word reaches the run, before the stop that thing makes is walked.
- A put of the ball on a station that does not leave the run as it began cuts the run's log even before the run's first frame, with no word taken:
  a run stood on a station need not be the run begun on it, since nothing is ticked off the clock of a run that begins on a clock face, so a log begun afresh there could open a recording of another run.
- It cuts the run's log on a frame that finds in the map's presses a press the run did not make, which is how a switch pressed in a block's panel is heard, there being no event for it:
  the `flip` it hands the run with its circuits counts the run's own presses in the log.
- An edit of the level and a switch of Hold to hop cut nothing once the level has ended, the run's last frame being in the log.
- On each draw, once the frames the draw owes have run, it has `curtailed` in `js/play/route.js` say where Keep is on that the kept run ends where the log was cut, so a cut is said from one place whichever path made it, a full log's cut among them, and behind the sentences of the frame that made it.

### The camera behind the ball

Leaving without the view going back gives the orbit the parked view's yaw and pitch where the game's eye gave the orbit its turn, since the eye's own yaw and pitch count from the ball's frame and show the level head-on once the frame is let go.

Which view gave the orbit its turn is noted as the game's eye or the flat view first frames the view behind the ball, and the note stands where another level's fit or an ending's view frames in its place, since neither gives a turn, so a turn the flat view gave stays where editing ends by a change of level, and a turn the eye gave is still taken away where Perspective was turned off at an ending.

Through the game's eye a mote of the dust nearer the eye than half the depth the view's target stands at grows no more and fades as it nears, and is left out from a third of that depth on, so that the trail the eye swings through as the ball climbs out of an inner corner neither covers the picture nor flashes across it.

### The way the ball has come

The way play keeps and the stops a recording run again makes are both derived through `stopOf` and `stopped` in `js/play/recording.js`, so the two cannot differ in what makes a stop.

After each frame that a driver drove, `js/play/play.js` has `driven` in `js/play/route.js` answer the frame, handing it the driver as it stood when the frame began, since an ending lets the driver go among the frame's events.

With Forgive on, a ball that jumps onto spikes with Up held and starts to roll dies moving on the block it last rested on, is put back there and dies again on every frame while Up is held, which is left so.

### What the game's events do on the map

`js/play/events.js` is the game's events as play answers them:

- It cuts the run's log at a death Forgive undoes, before the ball is put back and its stop walked, so the log's closing keeps the outcome the death's frame left.
- For a start again it asks the level's own probe, as the viewer reads the level, where the level's start stands, and never the run it replaces, whose blocks may have gone.
- At a start again it empties the map's presses before it lays the run, so the run reads its cells with the circuits as the level loads them.
- Once the run, its log, the first stop of its way, its rests and its broken blocks are laid afresh, a start again handed a replay sets it through `replay` in `js/play/route.js`, which runs the run on unseen to the frame the replay goes on from, and only then reads the ball for what it shows and says:
  the ball as it last stood, the camera's frame, the fit, the strip's line and the HUD, and the sentence that the level starts again, which names where the ball then stands.

### The camera, the depth and the light

The camera is a plain orbit: a yaw and a pitch give three unit vectors, and every point is projected orthographically onto two of them with the third as depth.

A module may hand `js/viewer/state.js` a frame, a rotation in world coordinates, and the three are then turned about it, so the yaw and pitch count from the frame's axes rather than the world's axes and the compass turns with them;
and a module may park the camera, the target, the framing and the slice as they were and frame the view in the fit's place through `fitWith` in `js/viewer/chrome/navigate.js`, so that `f`, the button and a resize go through it, the button is dim while it holds the view, and a link written meanwhile carries the parked view rather than the one on screen.

A module may hand `js/viewer/state.js` a lens, one over the eye's distance from the target's depth and how far the view's middle stands below the canvas's middle, its drop, and every point is then projected through an eye that far before the target along the view and moved by the pan, so a point at the target's depth lands where the orbit puts it, moved down by the drop, a nearer one further off the middle and a further one nearer, and through a lens with no depth and no drop exactly where the orbit puts it.

Cubes are drawn back to front by that depth, which is exact for equal cubes on a lattice, and a face is drawn only when its outward normal turns toward the camera and no block the game hides that face behind stands against it.

Under a lens cubes are drawn back to front by the distance from the eye to their middles, which is exact for equal cubes on a lattice too:
one cube can hide another only where every plane between them along the axes leaves the eye on its side, which puts it nearer the eye along every axis they differ on.

Under a lens every thing on a face sorts as the cell it stands in, whichever way the face turns, which an eye so near the blocks asks of the order.

Under a lens a thing that travels sorts as the cells it stands in over the blocks its footprint overlaps, leaving out any a block fills, so a wall beside it nearer the eye paints over it and neither the block it leaves nor the one it rolls onto does.

Under a lens what stands before the eye is cut at the near plane, a sixteenth of a block before it:
a face at that plane, a line where it crosses it, and a thing's polygon that reaches past it is left out.

Under a lens a block's face is left out whole, and not cut, where a corner of it stands at or behind the eye's plane and the eye stands nearer the face's own plane than three eighths of a block:
the eye skims such a face or is about to pass through it, and what the cut would leave of it spreads over as much as the whole canvas, for a frame or two as the eye passes through a face and for as long as the ball rests before a block the eye stands over.

The game leaves out every face a corner of which stands behind its eye's plane, however far the eye stands off the face, and cuts none ([camera.md](camera.md));
the map follows it only that near a face's plane, and cuts a face the eye stands further off.

Left out by the game's rule alone, the floor under the eye, a block and a quarter below it, would go from the foot of a phone held upright in four views in ten along a roll, over as much as a fifth of a canvas that shows more than the game's screen, and a wall beside the ball's lane, half a block off the eye, from the side of any canvas for as long as the ball rests beside it.

Three eighths of a block stands past the quarter of a block by which the eye stands over the top of a block one up behind the ball, which is left out, and short of the two fifths to which the lethargy pill's rock brings the eye toward that wall, the nearest face a ball at rest keeps beside the eye.

Under a lens a block's pixels are what the zoom gives at the target's depth and more nearer, so the scale bar, which no one length would hold, is not drawn.

Under a lens a platform's route is as wide, and its dashes as long, as a block's pixels at the middle of each cell it runs through make them, and where that middle stands nearer the eye's plane than half a block, or behind it, as a block's pixels half a block before the plane make them:
half a block is as far as a cell's stretch of the route reaches from the middle, so the bound holds wherever the eye's plane can cut the stretch, where the middle's own scale would draw the line hundreds of pixels wide as the eye passes through a route.

Under a lens the dashes of a laser's beam while it is switched off, the plain line a lit beam is without the game's table for it, and the dot at the start camera's eye take the same bound, the scale half a block before the eye's plane where the middle of the beam's cell or the camera's eye stands nearer the plane, or the middle behind it:
the dot's own scale would draw it hundreds of pixels across as play's eye comes up behind the start, and the dashes' own scale would draw the beam solid just before the plane and finely dotted behind it.

Under a lens the pick paints a block's faces as the frame draws them, leaving out a face behind a neighbour, which an eye inside that neighbour would otherwise pick, and a thing past the eye is not picked.

A face toward a block the index holds as breaking up is drawn all the same, the game making the faces toward a breaking block active at the break, a platform's faces apart, and a breaking block's own faces are drawn whole as it shrinks about its middle, hidden by no neighbour.

Lighting comes from a fixed direction in the world rather than from the screen, so a face keeps its brightness as the view turns and the solid goes on reading as solid.
