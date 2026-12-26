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

**Zoom** with the wheel, a pinch, or `+` / `-`, anchored wherever the pointer is.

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

**Click** a block or an object for what the game stores about it:
its lattice cell, its kind and type, and the raw fields its record carries, each by its word in the slot and, where what it holds is known, by name.
Where a click has another meaning, a right click or a long press selects all the same, and `Esc` clears.

A switch's panel has a button that presses it as the ball would, turning every laser, teleporter and switch of its colour over, what travels finding the beams' cells open or shut, until you leave the level.

The panel of an exit, or of a hidden exit, has one that opens every exit of the level as taking its last key would, and shuts them again, until you leave the level;
a level with no key has no last key to take, and no button.

Where a level has more than one exit, or more than one hidden exit, the button opens them all, as the last key does in play, where the game opens only the last exit and the last hidden exit it loads ([motion.md](motion.md)).

A teleporter's panel names the teleporter it sends the ball to, which the map draws an arrow to while it is selected, and a click on the name goes there as a find does;
a teleporter's facing is the way the ball faces as it comes out of it.

Under a thing the game makes a sound for, and under the block's name where its kind makes one, Play sound plays the game's own sound for it, the one the ball's meeting with it makes or a platform's hum as it sets off, from the disc shown ([sound.md](sound.md)).

A thing with more than one sound has a button for each, a key's last key as it opens the exits, a switch's throw as it turns its colour off and on, the two in that order whatever the switch stands at, the moving spikes' rise and retraction, the fast star's whirr at the ends of its swing, the corkscrew's landing and the wandering ball's dash;
a thing the game is silent for has none.

Every button of a thing with more than one sound names the moment it plays, as Play sound: taking and Play sound: last key, or Play sound: turning off and Play sound: turning on.

A screen reader hears each sound button with its thing after it, as Play sound, Fire block or Play sound: last key, Key, so a block's own sound and that of the thing on it are told apart.

A sound plays centred at the game's volume and pitch for it, one at a time, a press cutting the sound before it, and a loop plays once round with a short fade.

Where the browser cannot play sound the panel has no Play sound.

A pressed button waits, dimmed, until its sound starts, as the first press of a disc's sounds fetches them, a second press meanwhile doing nothing more, and is marked while its sound plays, until it ends or something cuts it;
where the sounds do not arrive the map says so once, and the next press tries again, as turning Sound effects on does.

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

`m` switches the objects between the game's own meshes and markers, a diamond with its type number, and `o` hides them with the shadow the game paints into the face under a pickup, leaving what a device, an exit or the clock paints on its face.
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

The gear at the top of the sidebar, or `Shift-s`, opens Settings, for the switches used less, whose keys work from the map as the others do.

Among them, `c` draws where the game's camera comes to rest at the level's start, behind the ball and above it, and the wedge it sees ([camera.md](camera.md)), and the compass at the map's bottom right can be put away.

Invisible blocks, on by default so that the map shows the whole level, draws every invisible block in the look it has beside the ball;
off, one is drawn only where the game would show it, beside the ball or beside the selected block or the pointer, which stand in for the ball on the map, while the sunglasses in play still show them all.

Under Audio, Sound effects, on by default, plays the game's own sound for a thing as it is picked, though not while a level is edited, and as the button in its panel throws a switch or opens the exits ("The panel" above).

With Sound effects on, play makes the sound effects the game makes in a level, and while a lethargy pill lasts they echo as the game's sounds do ("Rolling the ball" below).

A few of the game's sounds are left out of play, and "What the map plays" in [sound.md](sound.md) says which.

The speaker under the menu button turns Sound effects on and off as its switch does, drawn with its waves while the switch is on and struck through while it is off, and lit only under the pointer or the keyboard's focus, as the menu button is.

The speaker stands at the map's top left with the page's own controls rather than at the bottom right with the level's and the ball's controls, where the level line and play's HUD start clear of it.

In a window 520px tall or less the speaker stands beside the menu button rather than under it, no lower than the menu button, so the pad, the strips and the sheets that stack up from the map's foot reach it only once they reach the menu button too.

There the level line, and play's HUD on a phone, start clear of the speaker, a button's width further along.

Where the browser has no Web Audio the speaker is not there, as the panel has no Play sound.

There Sound effects stands greyed in Settings, on or off as it was left, and the line under it says that the browser cannot play the game's sounds.

A browser that has Web Audio and still refuses the page its sound does so only at the press that first asks for it, and from that press the map stands the same way:
the speaker and the panel's Play sound leave, and Sound effects is greyed as it stands.

Under Play, Perspective, on by default, shows play through the game's own camera, in perspective from where the game stands its eye behind the ball;
off, play keeps the map's flat view, turned to stand behind the ball ("Rolling the ball" below).

Under Play too, the golden dust the ball leaves, which comes from the map and not from the game, can be put away.

Play from here, off by default so that the map opens as a map, gives a block's panel a button of that name, which stands the ball on the face you clicked.

Level progression gives the ball the game's own run, off by default so that a level plays on its own ("A run through the levels" below).

Hold to hop, off by default, lets a held jump repeat on the Japanese disc, as the US and PAL discs' games repeat it;
off, the Japanese disc asks a new press for every jump, forward, in place or in a Simon room, as that disc's game does, and the other two play as before ("The jump, the fall and the dust" below).

Turning Hold to hop over while the ball is on the level takes effect from the game's next frame.

`s` shows and hides the sidebar itself.

The speaker rides the drawer's edge with the menu button, under it or beside it, and stands over the scrim where the menu button does, so it is in reach while the drawer lies over the map.

A key that closes the sidebar while the keyboard's focus is on a control inside it hands that focus to the menu button, since the closed sidebar's controls can hold none and the browser would drop it.

Only the keyboard's focus is handed on, since the button that holds it takes Enter, which at a level's ending would otherwise start the level again.

A focus counts as the keyboard's focus where, as it lands, the browser marks it as one to show (`:focus-visible`):
one that Tab reached is marked, and one that a click or a tap has just put on a button or a switch is not, and that focus is dropped as the sidebar closes.

In a browser that has no such mark no focus counts as the keyboard's focus, so none is handed on.

The search box's focus is marked however the box was reached, a click or a tap included, so where the sidebar overlays the map, as on a phone, and going to a find closes it, Enter on a find hands the focus on however the search began.

A focus that the map puts on a control after a key may be marked though a click chose that control, as when Settings gives the focus back to the gear as `Esc` closes it, or "On this level" keeps the focus on a row while a key builds its list anew, and it is then handed on, in the browsers that mark it.

After a click or a tap that closes the sidebar the map moves no focus.

The menu button takes no press from the repeats of a key that was down as it was handed the focus, so Enter held on a find closes the sidebar once.

`s` held still shows and hides the sidebar at every repeat, since the map takes `s` itself.

`?` opens the list of the keys and gestures.

The list and the buttons' tooltips name Ctrl and Alt as the keyboard in front of you does, Cmd and Option on an Apple one, and the map takes Ctrl and Cmd alike in the chords it lists.

## Search

**Search** with `/` for a level (`level 42`, `bonus`, `final 7`), a world (`inca`), a cell (`17,12,17`), an object by name or type (`key`, `type 34`), or a block by the name or number of its kind (`ice block`, `kind=2`), where `block` alone finds every block named for its kind and none of the plain ones.

A space means every term must match and a comma or `or` means any (`coin, key`), and a field is searched as `name=value` (`starts=off`, `facing=+x`, or `type 34 f10=2` for the raw fields the panel shows).

A search for objects or blocks lists every one the game places, those on this level first, then the rest of those in its world, then those in the other worlds;
Enter or a click goes to one and selects it, and the list stays for the next.

The bar under the box narrows a search to the world or the level in hand, or, by level, lists the levels that hold the thing with the one holding most of it first.

A search is of the disc shown, and a list on screen is built anew when the disc changes, so it never names a cell the disc shown lacks.

## The level line and the order of the levels

The line at the top of the map names the level and counts what it holds, with the level's note under it where there is one.

Its time is the figure the disc shown's HUD counts as the level opens, once its clock has ticked, one more than the whole seconds the clock holds in the ticks that HUD counts a second, so a level whose file gives 99 reads 83 under the US disc, whose clock runs 82.5 seconds, 99 under the PAL disc and 119 under the Japanese.

Play's HUD comes to the ball's first move a second under that figure on every disc, as The three discs below says.

The game's HUD draws its digits only once the clock is down to 50 ([motion.md](motion.md)), and the map shows the figure from the start, on the line and in play's HUD.

While the ball is on the level a HUD stands in the line's place, naming the level and showing the clock, the points and the keys, as Rolling the ball below says, and the line is back when play is left.

Where the disc shown is not the US one, the line and the HUD's title carry its tag, EU or JP, after the title, and the level as it is spoken puts the game's name first, while under the US disc none of them names it.

A click or a tap on the line folds the note away and back, and the map keeps the fold as it was left, from level to level and from one visit to the next.

On a level of your own the note is the level's overview, editing or not, brought up to date at every change:
how it plays, its counts against the room the game has, amber past any level on the disc and red past the room, and everything the checks find, each at a cell a click on it selects, so the panel is right there.

The overview widens the line as far as the map allows, to the map's width on a phone, so that it takes fewer rows.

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

The choice is kept from one visit to the next, so a visit with no link opens on the disc chosen last, while a link that names a level opens it on the disc the link carries, the US release where it carries none, whatever is kept.

A press is a history entry, so Back returns to the level as the other disc ships it.

While the ball is on the level the bar is disabled, since play holds the level it started on.

A level of your own stays on screen under any disc, since it belongs to none until it is put on one.

The artwork follows the disc too:
a world the chosen disc paints otherwise is drawn in that disc's own textures ([tgi.md](tgi.md)), and its colour, which its swatch, its untextured blocks and the dust the ball raises take, is that disc's own colour.

The objects follow the disc too: a thing the chosen disc models otherwise is drawn, on the map and in the legend, with that disc's own model ([ggi.md](ggi.md)).

The PAL disc's jump is lower and over fewer frames, landing where the US one does, and a planned route's jump and the ball's jump in play follow it.

The motion follows the disc too:
the PAL disc runs fifty frames a second, in play and in what moves on the map, with the frame counts its game was compiled for, and play runs by the tables and the rules of the disc shown ([motion.md](motion.md)).

Play's clock follows the disc shown, filled as that disc's game fills it and counted as its HUD counts it, so a 99-second level's clock runs 82.5 seconds on the US disc, its 99 on the PAL disc and 119 on the Japanese disc, where every 99-second level runs 119.

Play's HUD opens a 99-second level at 82 on the US disc, 98 on the PAL and 119 on the Japanese, where the game's clock stands as play's shorter opening begins ("The clock and the opening" below), and by the ball's first move it reads what the game's clock does then, 82, 98 and 118, a second under the level line's figure on every disc.

Play's strip gives an ending in the word the disc shown's end screen letters for it, so the Japanese disc's words are in Japanese, with that disc's Perfect! where its end screen shows one.

The sounds follow the disc too:
each disc's own bank at its own pitches, the PAL disc's sounds a little flat, the PAL disc's clock ticking its last seconds by figures of its own, and the endings only the Japanese disc sounds, for a way out, a perfect one, the clock run out and a Simon room failed ([sound.md](sound.md)).

## Your levels

The sidebar's "Your levels", after the worlds, lists the levels of your own this browser holds, in a fold that opens by itself when one of them is made, copied, opened or followed to, and otherwise stays as it was last left, across visits.

The editor loads only when it is wanted, so a plain visit loads none of its code ("Loading the editor and play mode" below).

Under its heading the section shows one thing at a time: the list of your levels, the Level card of the level of your own on screen, or the card of one bundle.

The parts that do not stand are hidden whole, out of the Tab order and of what a screen reader reads.

The sentence that closes the section stays under whichever part stands.

A level of your own coming on screen stands its card, whether by its tile or row, `new level`, `copy this level`, a file, a link, the browser's Back or Forward or the key `w`.

A level that is not your own coming on screen, a level of the game, one that came by its link or a community level, stands the list where a Level card stood.

`edit the bundle` on a bundle's bar stands that bundle's card, whatever level is on screen.

The bundle's title on the Level card of a level in a bundle stands that bundle's card too.

A bundle's card is about no level, so it stays while a level that is not your own comes on screen, and gives way to the Level card of a level of your own that does.

Either card's first line is the way back, `your levels` behind a chevron pointing back, named `Back to your levels` for a screen reader, which stands the list.

Either card keeps its heading, `Level` or `Bundle`, under the way back.

While the list stands with a level of your own on screen, its first line, above `new level`, is the On screen line, which reads `On screen` and the level's title before a chevron pointing on and stands that level's card.

Pressing the tile or row of the level already on screen stands its card too.

So does pressing that level's name on the card of its bundle.

An edit, a save, another tab's change to the level on screen, a change of disc and a level moved to a new number leave whichever part stood.

A change to a bundle or to its levels, here or in another tab, leaves whichever part stood too, that bundle's card brought up to date where it stands.

A level deleted, here or in another tab, gives way to the disc's level, so the list stands in its card's place.

A bundle taken apart, here or in another tab, gives the place of its card to the list.

When two parts change places and the one hidden held the keyboard's focus, the focus goes to the one that then stands, and otherwise it stays where it was.

On either card the focus goes to the card itself, a group named by its heading that takes the focus by script alone, so Enter and Space press nothing there and Tab goes on to the way back.

A bundle's card is named `Bundle` whichever bundle it is, so whatever stands it also has the page say `Spiral campaign, the bundle's card.` to a screen reader.

In the list the focus goes to the tile or row of the level on screen, its bundle's group opened for it, to the On screen line where the filter hides that level, and to `new level` where no level of your own is on screen.

From a bundle's card the focus goes to that bundle's `edit the bundle` instead, its group opened for it, unless the bundle is gone or the filter hides its group.

On the same condition and no other the sidebar scrolls to show the part that then stands, by its nearest edge as for a level's button, or from its top where the part is taller than the sidebar.

So a press on a tile, on `new level` or on an opener whose box has closed takes the keyboard and the sidebar's view to the card, while the key `w` pressed on the map, Back, Forward and a link leave both where they were.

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

The tile of the level on screen is filled with the accent colour, as its row in the list and a level's button under its world are, where another tile under the pointer only lights its border, so the two are told apart.

The picture is painted from the level itself as the tile comes into view, never fetched or stored, flat in its world's colour until that world's textures land, and flat for good where the browser is set to save data.

A link to a level of your own (`#DRAFT/3/...`) opens it on the device that holds it, and anywhere else gives way to the view on screen, saying that the level is kept in another browser.

Once this browser holds two levels or more, a row above them offers `list` and `tiles`, a sort and a filter by title or world.

The view and the sort are kept from one visit to the next, the view starting as tiles, or as the list on a phone, and the filter starts empty on every visit.

A bundle of your levels stands among them as a group under the bundle's title, its author and how many levels it holds, the groups first in the order the bundles were made, each with its levels in the bundle's order whatever the sort.

The heading of a group gives the bundle's title and its count of levels on one line and, where the bundle has an author, `by Ada` on a line of its own under them, and no button stands in it.

The count wears a dot while a level of the bundle is not saved to a file, one never saved or one changed since its save, and says so in words for a screen reader, so a folded group does not hide it.

Under the heading, inside the group and so out of sight while the group is folded, a bar holds two quiet buttons, `save the bundle` and `edit the bundle`.

A group opens when one of its levels comes on screen, or when it comes to hold the level on screen, so the shown level never disappears into a closed group, and nothing of the groups' folds is kept across visits.

`[` and `]` step through your levels as they step through the game's levels, in the order the list shows them:
a bundle's levels in the bundle's order, on from one bundle into the next, then the levels in no bundle in the sort chosen.

The filter narrows what the two keys step through as it narrows the list.

From a level of your own the filter hides, `]` goes to the first level listed and `[` to the last.

A step keeps the part that stands: the list and a bundle's card stay, and a level's card gives way to the card of the level stepped to.

While the list stands, the level stepped to has its tile or row brought into the sidebar's view, as a level of the game has its button.

A step taken with the keyboard on a control of the Level card leaves it on the same control of the next level's card, or on the card itself where the next card has no such control in sight.

Levels this browser holds that could not be read are kept as they are, and a row under the drafts counts them and offers to remove them.

For the shown draft a Level card edits its title, author, notes and world, its time as its file holds it with what the clock stands at on each disc as the level opens under it, whether it is a hidden level or shows invisible blocks from afar, and whether a level with no key plays as a bonus level or a Simon room;
a level with a key plays as an arcade level, since the game decides that from the keys.

The name typed into Author is remembered in this browser and given to every level `new level` makes and to every copy of one of the game's levels, while a copy of a draft, of a level that came by its link or of a community level, and a level opened from a file, keep the author they have.

The card's time, Plays as, its two switches and Circuits fold under one line after World, `How it plays`, since most visits change none of them.

The line sums them up in dim words after its name, how the level plays in the words Plays as offers, `hidden` before them on a hidden level, and the level's time as the level line gives it for the disc shown:
`bonus level · time 83`.

The fold is closed until it is pressed and then stays as it was left, for every level and from one visit to the next.

Last in the fold Circuits lists the four colours, whether each starts on or off, which its button turns over, and how many switches, teleporters and lasers of it the level has, so a colour's starting state is set beside the level's other settings.

A circuit's button is named for a reader by its colour, "green circuit", with whether it starts on in whether it is pressed, since "starts on" is the state and not the name, and the swatch is there for the eye alone.

The card announces none of its changes to the level's settings, where the panel does, so a change made from it clears what the panel last said.

Under its title the card says what the level's tile says, the level's world and whether it is saved to a file with its count of changes, so "not saved to a file" stands beside the button that answers it.

For two seconds after each write to this browser that line ends in `Kept in this browser`, its words giving way to the note rather than wrapping, so nothing under the line moves while the note shows.

The count of the errors the checks find stands under that line, in sight of `share…`, since a level with errors gets no link.

The card's buttons stand between those lines and the card's other fields, in rows, each a group named by a caption in the fields' own column: File, Share, Game and Bundle.

`save as .json`, `share…` and `patch the game's disc…` are filled and the card's other buttons are quiet, with no fill and dim words, a circuit's button among them, so the only filled buttons of the card are ways out of this browser.

`save as .kwl` is quiet beside `save as .json`, so the map's own file reads as the one to keep.

`duplicate` and `delete` close the rows in a row of their own between two thin rules, `delete` at its far end and as wide as the `delete?` it reads while it asks to be pressed again, so arming it moves nothing.

`delete` leaves the keyboard on `new level`, in the list that stands once the level is gone.

The Share row's `share…` opens a box with the link that carries the level whole, as Permalinks says, which holds the level as it is now and opens it framed to fit any window and turned as the map was turned when the box opened, with the slice kept and no block selected.

The box copies the link, hands it to the system's share sheet where the browser has one, emails it, or saves the file instead.

The box's second part says that a level sent in is shared under CC BY 4.0 with credit to its author and that a person looks at every level before it appears, and sends the level in by email to the map's makers, the message carrying the sender's statement that the level is their own with the grant of the licence, or as a GitHub issue.

The part adds that the community levels take levels of your own, not edits of the game's levels, the rule [community.md](community.md) states under "Adding a level by hand", so a sender reads it before either road opens.

A level with no author is asked for one before it can be sent in, since the name in the Author field is the name the level is credited to.

A level that names an author but is a copy of one of the game's levels by that rule cannot be sent in, the part saying so in place of the offer and naming the level it came from, with its disc where that is not the US one, while its link and its file work as for any level.

A level the rule only notes, as resembling one of the game's levels or keeping part of the one it was copied from, is offered the send-in as any other, since the catalogue's tool notes it for the person who adds it.

A level the checks find errors in gets no link until they are fixed, only the file.

A level whose link would run past 8,000 characters has the file put first, the box saying the level is too large for a link.

The File row's `save as .json` writes the draft as the map's own file and `save as .kwl` as the file the game loads.

A bundle is saved from its group: the bar's `save the bundle` writes the bundle as one file, its levels in order.

The button wears the dot the count wears.

It is greyed while the bundle holds no level, since a bundle file with no level would open as nothing.

The bundle's card saves the bundle too, by a button of the same words in a row captioned File, filled there as the Level card's `save as .json` is, with the same dot and greyed on the same condition.

`open a file…`, under `new level`, opens either file, or a level file from elsewhere, read for what it holds rather than by its name, as a new draft, saying what it had to repair, and a bundle file as new levels of your own gathered into a bundle.

It takes one of the game's packs too, which asks which of its levels to open and opens it in the world on screen, since a pack does not say which world it is from, and a disc image, which asks for the pack and the level and opens it in the world the map lists the level under, named as the disc its boot line names names it, or as the disc the map shows where it names none of the three.

It takes a level saved by the community's level viewer too, read in the world on screen.

It takes a patch the disc box made too, a PPF or an xdelta, which asks for the disc image it was made for, since a patch carries only what it changes and its levels come back whole only over that image, and opens the levels the patch puts on the disc as drafts on their slots.

`open a link…` beside it makes a level of your own out of a link that carries a level, the map's own link or one shared from the community's level viewer, where following the map's link shows the level without keeping it.

The Bundle row's `add to a bundle…` puts the level last in a bundle this browser holds or in a new one, a level standing in one bundle at most, and `take out` leaves it in none.

On a level that is in a bundle the button reads `move to another bundle…`, and its box is worded as a move and says which bundle the level leaves.

The Bundle row of such a level opens on the bundle's title and the level's place in it, `Spiral campaign · level 2 of 3`, over `take out` and `move to another bundle…`.

The title in that line is a link-like button that stands the bundle's card, named for a screen reader by where it leads, `Spiral campaign, the bundle's card`, and the level's place after it stays plain words.

The bar's `edit the bundle` stands the bundle's card in the list's place, as a level's tile stands the Level card.

The card reads in the Level card's order:
the bundle's title, a line of state under it, the File row, its author and notes, then its levels in play order under the caption `Levels, in play order`, each row opening on the level's place before its name, to move up or down or take out, and last `take apart`, which forgets the bundle and leaves its levels among your levels.

A level's name in those rows is a link-like button that shows that level, and so stands its Level card.

The name of the level on screen is marked as the current one, for a screen reader and by heavier letters.

The line of state says how many levels the bundle holds and how many of them are not saved to a file, counted as the heading's dot counts them, `3 levels · 1 not saved to a file`, or `3 levels · saved to a file` where none is, and the count alone for a bundle with no level.

`take apart` stands alone at the far end of a row of its own between two thin rules, as wide as the `take apart?` it reads while it asks to be pressed again, as the Level card's `delete` does.

`take apart` leaves the keyboard on `new level`, in the list that stands once the bundle is gone.

Your levels stay in this browser, written a moment after each change, and travel only as a file or as a link that carries one whole; a browser that cannot keep them says so.

### Patch the game's disc

A draft goes onto the disc from the Game row of its Level card, whose `patch the game's disc…` opens "Patch the game's disc", three steps in one box, and the box takes several of your levels as one patch.

Under its heading the box says what it does: it puts your levels in the game, in place of levels you choose, and makes a patch for your own disc image, or a patched copy of it, to play on an emulator.

The levels:
a row for each, the draft the box was opened for first, with `add a level…` under them for another level this browser holds, or `a file…`, which takes what the sidebar's `open a file…` takes and adds a row for each level it opens.

A row shows the level's title, how it plays and what the checks find, and a level with errors cannot go on the disc until they are fixed.

A row's slot is one of any of the ten worlds' packs or their finals packs, or one of the ten Simon rooms' slots, named as the pause screen names the level there, with whose place the level takes and how the game reaches it, and a note that the level will wear that world's artwork where it is not the draft's own artwork.

The game decides how a level plays by where it lies, so a row says where the level and its slot disagree:
a level that is not a Simon room is played in Simon mode in a room's slot, and a Simon room in any other slot as a bonus level.

A row opens on the slot its file names, else the slot its title names, else the slot its copy came from, else the first slot no other row takes, a Simon room's slot where the level plays as one, and the choice stays with the draft and in its file.

A row shows its fit, whether the level fits the slot's own bytes, needs the pack rebuilt or moves the pack into the disc's free sectors, each level fitted after the rows above it, worked out from the chosen disc until the image is given and read from the image after.

The disc:
the image, dropped onto the box or chosen, read in the browser and sent nowhere, anything about it that differs from the disc said as a warning rather than a refusal, and then the downloads, a PPF patch, an xdelta patch, and the patched disc with its cue sheet, the disc saved through the browser's own picker where it has one.

Above the image's file control stands the bar `US · EU · JP`, the disc the patch is for, which stands on the disc the map shows until one is pressed, titles the slots and works out the fits as that disc would, and once the image is read is locked to the disc its boot line names.

Playing it, which appears once there is a patch, says where each emulator wants the patch, or that it plays the patched disc instead.

Before any download is offered the plan is read back through the patched disc, the directory, the packs and the slots read as the game reads them and every written sector checked, and the patches are then the stretches where those sectors differ from the image, so a level the browser cannot place is said so on its row and gets no patch.

The box follows its drafts while it is open, and keeps its levels and the image once it is closed, for as long as the page lives.

## Community levels

The sidebar's "Community levels", after Your levels, lists the levels players made and sent in, folded under its heading as Your levels is.

The levels are read from this site when the fold is first opened, or once the map has drawn where the fold was left open, or at the start where the link names one of them, and never on a plain visit;
nothing of them is kept in this browser until one is copied.

Each is a tile as a level of your own is, its picture, its title, its author and its world, newest first, and a bundle of levels is one tile, with its first level's picture, its title, its author and how many levels it holds;
choosing a tile shows the level, or the bundle's first level, marked "Community" on the level line.

Once there are two or more, a row above them offers a sort, newest first, by title, by author or by world, and a filter, which start afresh on every visit.

Under the level line the note names the author, gives the notes as written and offers `copy this level`, which makes a level of your own out of it with its author and notes kept, and `save the file`, which saves it as the map's own file, or for a level of a bundle the whole bundle.

Under a level of a bundle the note also says where the level stands in the bundle and lists the bundle's levels as links, so the rest of the bundle is a step away wherever the level was opened from.

A link to a community level (`#COMMUNITY/17/...`) opens it on any device, the levels read before the link is, and a link to a level of a bundle (`#COMMUNITY/17-3/...`) opens that level, the third of record 17, which is what the links under the line are.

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

While Place or Erase is the tool the face under the pointer is washed and outlined, Place stands a ghost in the cell it would fill, red where the click would be refused, and the tip says what a click would do.

With the Ground grid on the grid spans the whole floor under the level and a click lays a block there, so a first floor has somewhere to land.

While the slice is lowered the grid follows the slice instead, under the topmost layer still shown, so `,` and `.` choose the height a floor is built at.

What the game would not forgive is refused and changes nothing, the strip saying why:
nothing is built past the edge, a cell is not filled twice or across a platform's run or a laser's beam, a face is not given what it holds already or what it cannot take, and a level keeps its last block.

What was laid is selected, so the panel is right there, and a block laid above the slice raises the slice to show it.

### Undo and redo

`Ctrl-Z` undoes the last change to the draft on screen and `Ctrl-Shift-Z` takes it again, as the strip's Undo and Redo do, letters typed into the title close together joining one step, and `Delete` or `Backspace` erases what is selected.

The steps belong to this visit alone, kept for each draft until the page is left, and a form field keeps the browser's own keys.

### Several blocks at once

With Select, a drag that begins on no block draws a rectangle, and the blocks whose middles lie in it are selected together, a platform or a laser whole, what the slice has taken off staying out of it.

Dragging one of the set moves it whole, across the floor at its own height or, with Shift held as the drag begins, up and down, with what stands on its blocks, as one step, its ghosts standing where it would land, red where the game's rules would refuse it.

With a set selected, Shift with the arrow keys moves it a cell along the ground, Shift-PageUp and Shift-PageDown a cell up and down, and `Delete` or `Backspace` erases it.

A drag that begins on a block outside the set turns the level as ever, so a set is always begun from empty space.

A set is made with a mouse or a pen, since a finger's drag turns the level, though once a set is made its keys work by touch as anywhere.

### The palette and the brush

The palette floats above the strip while editing, and the strip's Palette button puts it away and brings it back.

The palette stops short of the menu button and of the speaker where it stands under it, over the same edge of the map, so a window too short for its rows scrolls them.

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

"Place the brush here" and "Build against this face" lay what a click on that face would, so a level can be built from the keyboard, and with a platform or a laser for the brush there is no Place button, since a run is laid on the map in two clicks.

The panel keeps to the block and its face: how the level plays, its counts and what the checks find are the level line's note, so they are read once rather than on every block.

Every change is one step that undo takes back, and a change the game would not forgive is refused and put back, as the tools refuse it.

### Touch screens and phones

On a touch screen there is no hover, so Place and Erase take two taps, the first marking the face as the hover would and the second, on the same face, doing it, and a run takes two such pairs;
on a phone the strip keeps a row for the prompt, so nothing moves under the second tap.

A long press selects whatever is under the finger from any tool, as a right click does with a mouse.

On a phone the palette and the panel open as sheets at the foot of the map, one at a time, the strip standing above whichever is open and the map still turning above that.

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

The strip's line ends in `recorded` where the route carries the recording of a run, which Keep hands the planner with the ball's way, as Rolling the ball below says;
the word says that the route carries one and nothing of whether it still plays, since the planner holds a recording without reading it.

A change is a stop added or taken back, the route cleared, the ball's way kept as the route or a link's route opened over it, and the changes are kept while the level is shown.

A stop added or taken back by hand leaves the route without its recording, the route being no longer the way the run went, and the strip says so on the change that let it go, with what Undo does;
Undo and Redo put back a route as it stood, with the recording it carried or with none.

A link that spells the route standing, its recording with it, is no change: the route stands as it was, with nothing for Undo to take back.

While editing, the editor's tools take the clicks and `r`, and the planner waits until editing ends.

The route is kept with its level in this browser, for levels of your own as well, and it rides in the link, so a link copied with it opens with it wherever it is opened;
a link without one leaves the kept route as it is.

A route's recording is kept and linked with it, in the one text that spells both, so a kept way is still recorded after a reload, through Back and Forward and wherever its link is opened.

A route is kept by the level shown, its slot and, where that is another disc's level, its disc, so a route planned on the PAL BONUS 30 never stands over the US one, while a level the discs share keeps one route whichever disc is shown.

The switch itself is not kept from one visit to the next, and a route stays on the map with the switch off.

A level of your own edited under a route keeps the route as it was, a stop whose face no longer stands a dashed ring and a step the blocks no longer allow a dashed leap, so an undo of the edit makes the route whole again.

While the ball is on the level, Follow on the play strip rolls it along the route, and where the route carries a recording the button reads Replay and replays the kept run, from the run's start or on from the stop the ball rests on, as Rolling the ball below says.

## Rolling the ball

`p` or the ball at the map's bottom right stands the ball on the level at its start, where the game puts it, and once Play from here is turned on in Settings a block's panel stands it on the face you clicked;
while the ball is on the level the start's own ball is not drawn, so the level shows one ball wherever play began.

Either way the map takes the ball's view: the camera stands behind the ball and above it, looking the way it faces, with the face it stands on for the floor.

With Perspective on in Settings it is the game's own camera, its eye a block and a quarter behind the ball's centre and a block above it, looking down as the game's camera does and seeing as much as the game's screen, which fills the map's width or the height the strip leaves, the map showing more beyond it at the sides or above and below ([camera.md](camera.md)).

With Perspective off the view is the map's own flat one, a little to one side so that the blocks keep their depth.

Through the game's camera the ball holds its place on the screen as it rolls, as it does in the game;
the flat view comes after the ball a moment behind it with Motion on, and catches it up as it rests.

A level with no start stands the ball on the first face it could, and says so.

### The keys, the pad, the strip and the HUD

The arrow keys move the ball, up rolling it onto the next block for as long as it is held and left and right turning it a quarter turn each way;
play asks nothing of Down, as the game's ball asks nothing of it.

On a touch screen a pad does the same, a bar for the roll over the two turns at the map's bottom left and the jump at the bottom right, so one thumb can hold the roll while the other taps the jump, both lying over the view without moving it.

The strip at the map's bottom left says which block and face the ball stands on and which way it faces, and on a phone it is a bar at the foot of the screen.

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

Keep hands both once more as it is pressed off and as the level ends, so the recording runs up to the press, or through the frame that ended the level, with how it ended;
pressed once the level has ended, it hands the recording of the whole run.

The recording ends early where something that is no press of the pad reached the run, the ball put on a face, by Play from here or by Follow starting from the route's first stop, a death forgiven, the level edited under the ball, a switch pressed in a block's panel or Hold to hop switched on the Japanese disc, and where the run has grown as long as a link can carry;
the route goes on growing past it, and play says why, once as it happens while Keep is on and again whenever Keep is pressed after it.

A Simon room keeps no recording, its round depending on the match carried into it, so Keep there hands the way alone and says so.

On a route that carries a recording the strip's Follow button reads Replay, and pressed it starts the level again and replays the kept run, the pad held on every frame as it was held then, so the ball goes where the run went at the pace it went, its waits among them.

A replay so passes what the run passed and no step of a route spells:
a fall through a crumbling block, a turn made in the air, a ride on a moving platform, a teleporter's send, a boost button's launch and a jump under the bouncy pill.

Replay throws away the run under way, so where that run holds a press, made by a key, by the pad or by a route followed, and the level has not ended, the first press of the button starts nothing and asks to be pressed again within a moment, as the planner's Clear does;
at a level's start and at an ending it acts at once, and an ending does not dim it as it dims Follow.

The keys a kept run gives as it replays are no press of the run under way, so Replay pressed again after a replay left to run, or let go by the button, acts at once.

Pressed while Keep is on, the button first has Keep hand the way and the recording over once more, as Keep pressed off hands them, so what is replayed is the recording as it stands at that press, a turn or a wait since the last stop with it;
a first press that only asks hands nothing over.

Before anything is started again the recording is tried, run through from its first frame apart from the level on the map, and where it is not to be replayed the level under way is left as it stands, play says why, in the live region and in a toast, and the ball follows the route by its stops, as below;
at an ending, where no ball is left to follow, play says why and no more.

Where the ball would be put on the route's first stop and that stop has nothing to stand on, play says why the run is not replayed and nothing of following, and the strip says that the first stop has nothing to stand on.

A recording is not replayed where it was kept on another disc than the one shown, in a Simon room, where its bytes cannot be read, as those of a later version of the map cannot, and where it no longer plays as it was kept:
its run cannot begin on the face it began on, comes to a stop the route does not have next, ends the level before its last frame, or ends on another count of stops or another ending than it was kept with.

A recording plays again only by the level, the disc and the rules it was kept under, so a level of your own edited since, and a change to how the map moves the ball or what moves about it, leaves a recording stale wherever the edit or the change reaches what the run met.

The level starts again as the kept run began, whatever stands on screen:
the ball on the station that run began on, heading as it did, the level opened as one entered or as one started again after an ending, as that run's level was, laid with the fruit that run had, Hold to hop as it was then, the switches as the level loads them and the keys let go.

A replay plays the level on its own ("A run through the levels" below), and the run it starts keeps the Hold to hop it was kept under to its end, under the keys too, for as long as the switch in Settings is left alone, while the start after it takes Hold to hop from Settings again.

Pressed while the ball rests on a stop of the route short of its last, Replay goes on from that stop:
the level starts again as above, the run is run through unseen to the frame the kept run first came to that stop, and the kept run replays on from there at the pace it went, so the last part of a long run is tried again without the whole of it.

The ball need not have rolled to that stop:
with Play from here on in Settings a block's panel stands it on the face clicked, and Replay then goes on from that stop as the kept run came to it, whichever way the panel left the ball facing.

The level then stands as the kept run had it on that frame:
the clock, the points and the keys, what was taken, the blocks gone and the block breaking, the switches thrown and everything that moves where that frame left it, and the ball on the stop, heading as it headed then and rolling on where it rolled on.

A stop the route comes to more than once counts as the first of them, the first time the kept run came there, as following by the stops takes the first such stop.

The replay starts from the run's first frame, as above, where the ball rests on no stop of the route, on its first or on its last, where the ball moves and where the level has ended, and also on a stop the recording ends short of or makes on its last frame, there being nothing of it left to replay from there.

The frames passed over are neither drawn nor said nor heard and lay no dust:
play says that the level starts again, naming where the ball then stands, and that the kept run replays on from the stop, the view cuts to the ball where another start eases round to it, and what play sounds starts afresh there ("What play sounds" below).

The button asks to be pressed again by the same rule wherever the replay goes on from, and the recording is tried whole first either way.

While the kept run replays nothing is forgiven, whatever Forgive shows, so a death the kept run died ends the level again as it ended it.

A replay of a recording that ends early at a death forgiven runs up to that death with nothing forgiven:
where Forgive undid the death as the level ended, as it undoes a fall off the level, the level ends there under the death's verdict, and where it undid the death as the countdown began, the replay is done with the countdown running and Forgive decides again from there.

An arrow, Space, the pad or the button again takes the ball back at any frame, with nothing started again: the level goes on from that frame under the keys, and Forgive decides again from it.

The replay is watched as it runs and ends on the frame that finds the level otherwise than the kept run left it:
at a stop the route does not have next, at a switch pressed in a block's panel, which is no press of the run, at Hold to hop switched away from the run's choice on the Japanese disc, the one disc the switch changes, and at its last frame where the stops made or the level's ending are not those it was kept with;
the strip then says that the kept run no longer plays as it was kept, and the keys have the ball from there.

A level that ends otherwise than the kept run's level ended, before that run's last frame or on it, keeps its verdict on the strip, and play says after the verdict, and in a toast, that the kept run no longer plays as it was kept.

At the kept run's last frame the replay is done: the strip says so and the keys have the ball, or, where the level ended on that frame as it ended the kept run, the verdict stands as at any ending.

While a death's countdown runs the strip goes on saying in red what is killing the ball, so a replay done on such a frame, or ended there as no longer playing as it was kept, says so in the live region alone.

Where the recording ended early, the replay is done at the recording's last frame, and where the route went on growing past the recording nothing follows the stops it grew by.

The run a replay starts is logged as any run is, from its first frame through the replayed frames and the frames the keys give after them, so once the route is cleared Keep hands over the whole of it;
while the kept route stands Keep is dim, as under any route the run did not make.

The frames a replay passes over on its way to a stop are logged as the frames it replays are, in the kept run's own words, so the run still hands over whole from its first frame.

A way Keep handed over is followed by its stops, as below, where no replay reaches it:
in a Simon room, which keeps no recording;
once the route is changed by hand, which leaves it with none;
and where its recording is not replayed.

On a route with no recording, and on a recorded route that is not replayed, Follow rolls the ball along the route by its stops, as a player would, coming to rest only where the route turns or jumps, and stops at the route's end or at a leap, which no roll or jump follows;
an arrow, Space, the pad or the button again takes the ball back.

Following by the stops starts nothing again:
the ball follows from the stop it stands on, or from the route's first stop, where it is put, where it stands on none or on the last, in the level as it stands, whatever has gone from it.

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

Leaving play ends the run, and so does turning the switch off while the ball is on the level, at the level's next ending, while turning it on begins a run as the ball is next put on a level.

A replay of a kept run ends the run through the levels as it starts and plays its level on its own, whatever the switch says:
no total stands in the HUD, the level is laid with the fruit the kept run had, and its ending banks nothing, costs nothing and goes on to no level, the level starting again after it as a level played alone does;
with the switch on a run begins afresh at that start.

### The devices under the ball

Rolling over a switch throws it, as in the game, turning its colour over as the panel's button does.

A teleporter that is on sends the ball to the one it leads to, facing the way that one faces, the view cutting there with it rather than tumbling, and the way the ball has come takes a leap there.

### What harms the ball

What harms the ball in the game harms it here:

- A lit laser beam kills it in the cell it is in, on the ground or in the air.
- A fire block heats it while it stands or rolls on fire, and burns it once it is hot enough.
- The acid block dissolves it in a moment.
- The spikes kill it at once and the moving spikes while they are up or just about to rise.
- A captivator catches it as it comes within reach, as the hedgehog does in its brown form.

The strip says in red what is killing the ball while the game's countdown runs, and the ball reddens with heat, greens in acid and flashes as the spikes or a captivator take it, though it does not swell as it burns.

Forgive on the strip, off until it is pressed and kept for the visit, undoes each death as it comes, putting the ball back at rest where it last rested, a lost ball too and a ball that was riding a platform set down in the level, and saying what would have happened;
the clock running out is not forgiven.

A death on the frame the clock runs out, where the lethargy pill's tick of the clock ends it after the death has begun, is not undone either: the level ends by time whole, as it does with Forgive off.

A death Forgive undoes cuts no voice as an ending would, a fall off the level too, so a platform under way hums on until it arrives and the clock's last seconds tick on through it.

A ball Forgive puts back where it dies again on the next frame, as after a jump onto spikes with a key held, sounds the catch of its first death alone, until a frame passes with no death.

### What is under the ball

What is under the ball acts as it does in the game:

- Ice slides the ball on to the first block that is not ice.
- An arrow lets the ball roll off its block the way it points alone.
- A crumbling block breaks the moment the ball stands on it and is gone a third of a second later, dropping a ball still on it.
- A vanishing block carries the ball while it is there and drops it as it goes.
- A moving platform carries a ball that comes down on it from a jump or a fall, and a jump or a hop is the only way off.
- A hop off a moving platform is carried along with it and comes down on it again, as the game's hop does.
- A hop that comes down on its platform again is one ride with the one it left, by the map's choice:
  the strip goes on saying the ball rides, nothing is said, no dust is laid and the way the ball has come takes no stop for it, while the landing sounds as the game's landing does.
- A jump or a hop under a moving platform's run is stopped as under a block above where the ball lies along the platform, or a little past either end of it, wherever the platform is drawn at that moment, as it is in the game.
- A jump off a platform, and every jump after it until one ends on a block, rises into a block above rather than dropping under it, as the game's jump does, the ball drawn inside the block as the game draws it and showing through it faintly, as through any block that covers it.
- A boost button launches the ball three blocks on, with the game's sound and without the pad's shudder.

A block that has gone is gone from the map, with a burst of dust where it stood, which is the map's own addition.

### The Simon rooms

A Simon room, one of the game's rooms or a level of your own marked one, is played as the game plays it, one move at a time:
each round asks again for the moves made in the round before and two more, and a move unlike the one made before ends the room with the round lost.

By default a room plays alone that way, and no one scores.

With Level progression on in Settings the rooms play the game's match, two players at one keyboard taking the rounds in turn, the HUD saying whose turn it is and the two players' points, and once the match names its winner it starts afresh with the points at nothing, since the game goes back to its menu there and the map has none.

### The clock and the opening

The level's clock counts down as the game's clock does while the ball is on the level, and the level opens with the view coming to the ball and the keys live after the game's own short hold, with no fly-in ([camera.md](camera.md)).

As the game holds its moving platforms, its captivators and what lies under the ball through its fly-in, play holds them through most of its short opening, so that when the keys come live the platforms and the captivators stand where they stand in the game as its keys come live.

The clock stands where the game's clock does as the keys come live, so play's HUD reads the game's figure then, a second under the level line's figure ("The three discs" above).

What the game goes on drawing through its fly-in, the moving spikes, the vanishing blocks, the turning pickups and exits, the lights and the glints, play runs on the game's frames rather than its own, and the corkscrew's bounce, which the game holds with its captivators, it holds with them, so when the keys come live those stand where they stand in the game too.

On the Japanese disc, Space down from the frame before the keys come live on a level of the arcade that starts again, or follows another in a run, holds the ball still, taking nothing and harmed by nothing but a captivator, until Space is let go, as that disc's game does with any of its pad's four buttons on the right.

The keys are let go as any level starts again, the press that starts it among them, so on that disc it is Space pressed again as the level opens that holds the ball.

### The ending

When the time runs out, the ball is lost or the level is done, the level has ended:
the ball is gone, the keys and the pad move nothing, the strip says how the level ended, in the word the game's end screen shows for a death or the clock running out, and the view lets go of the ball and turns about the middle of the box round the level's blocks, as the game's view turns at an ending about the middle of the box it measures.

The two middles are one on every level but those the game's box differs on ("The view at an ending" in [camera.md](camera.md)).

With Perspective on the ending's eye stands off the middle the view turns about, at the game's field of view, the level's radius standing in for the game's own distance, and swings nearer and further as the game's eye does;
in the flat view the zoom stands in for it.

The verdict stands on the strip until the level starts again, whatever else the frame that ended the level brought, a stop the ball came to on that frame among it.

The ending lasts until Space, Enter or a tap on the pad, or the time one of the slower swings takes, near six seconds on any level, and the level then starts again from its start, as the game loads a level after an ending, unless a run goes on to the level the game picks.

A level started again stands the ball where the level has its start as it loads, or on the first face it has for the ball where it has none, whatever the run that ended left of the blocks there.

Where the route carries a recording, Replay on the strip is not dimmed by an ending, and pressed there it starts the level again at once and replays the kept run from the run's start ("Keep and Follow" above);
Follow, on a route with none, stays dim until the level starts again.

A recording that is not to be replayed starts nothing there: Replay says why, and the verdict stands.

With Motion off the view cuts to the level and stands, and the ending waits for the key.

A lethargy pill's ghosted screen and its half pace end as the level does, as in the game, so the ending's view turns at its own pace with no ghost.

A level of your own and a final start again from their own start after every ending, run or no run, as do the last world's last level and the bonus or hidden level it leads to, the game having no world to go on to.

### The view, leaving play and Motion

Dragging turns the view about the ball, the wheel zooms, and `f` frames the ball again.

With Perspective on the wheel, a pinch and `+` and `-` bring the eye nearer the ball or take it further, the ball holding its place on the screen and the game's field of view kept.

With Perspective on `f` takes the eye back to the game's distance behind the ball, keeping the turn a drag gave the view.

Through an ending's swing the eye stands each frame where the swing puts it, so the wheel does not move it, nor zoom the flat view.

Turning Perspective on or off while the ball is on the level takes the other view, easing round behind the ball with Motion on, from the view on screen.

While a level of your own is edited with the ball on it, play keeps the flat view, which the editor's tools draw in, and takes the game's eye again as editing ends.

As editing starts the view cuts to the flat view, with Motion on too, since the editor's grid and its tools read the view as flat from their first frame, and an ease still taking the game's eye away after Perspective was turned off is cut the same way.

As editing ends the view eases round to the game's eye with Motion on.

A view play takes at once, as editing starts, with Motion off as Perspective turns or as editing ends, or at an ending whatever Motion says, is said to have changed as a view an ease lands on is, so the corner's readout and the fit button show it.

An edit that takes away the block the ball stands on, or the one it left while it is in the air, leaves play, but not while the ball rides a platform or a hop off one carries it, nor where that block's cell lies along a platform's run.

An edit that takes a platform's block from under a ball riding it, cutting the platform short or taking it away, sets the ball down in the level where it stood, riding no longer:
with nothing under it there play is left, or, where the cell under it lies along a platform's run, the ball drops, as any ball over nothing does.

`Esc` leaves play with the view and the slice as they were before, or with the ball's view where the run has gone on to another level since, and choosing a level, opening a link, going to a find on another level or a click on the name a teleporter's panel gives for where it leads leaves play too, keeping the view it goes to;
a find on the level shown selects its block while play goes on.

Where the view does not go back, a turn the game's eye gave it is not kept:
the map takes the turn it had before play, since the eye's turn, from straight behind the ball, would show a level head-on, the sides along `x` edge-on, while a turn the flat view gave stays as it is.

With Motion on the level runs as the game's level does while the ball rests, and the view eases round behind the ball as play starts and back as it leaves;
with Motion off the view cuts, the ball jumps from one block's middle to the next and the level waits between moves.

Through the game's eye the ease brings the eye in from afar as play starts, the perspective deepening as it comes, and takes it away again as play leaves, the map flat once more.

### What play sounds

With Sound effects on in Settings, play sounds what the ball takes and meets as the game does, with the game's own samples at its pitch and volume:
a thing's take, the last key as it opens the exits, a switch's throw, a teleporter's send, a boost button's launch, a crumbling block's break, the spikes' and a captivator's catch, every landing, a block marked on a level with no key, the level's start, and the loops fire and ice play while the ball is on them, which an ending cuts as the game's ending does while the rest ring on.

Play sounds what moves about the ball as the game does too:
a platform's hum from the moment it sets off until it arrives, the fast star's whirr at the ends of its swing, the corkscrew's landing, the wandering ball's dash and the moving spikes as they rise and retract.

Each of those falls off with its distance from where the game hears it and leans to the side it stands on, a platform's hum and the fast star's whirr moving as the thing moves:
the platforms and the captivators heard from the ball, along the level's own axes, and the moving spikes from the game's eye behind the ball, by the screen's right, whatever the map shows and however the view has been turned.

The captivators fall silent while one of them holds the ball, as they stand still in the game, and while an ending's view turns the moving spikes are not heard, since the game hears them through that view, which is not read ([sound.md](sound.md)).

An edit of a level of your own with the ball on it lays every platform again where the level's start puts it, and play's next frame cuts every hum, so a platform is silent from then until it next sets off.

Play sounds the clock's last seconds too, a tick each time the HUD's count drops in them, louder as the time runs out and some a semitone low, as the game plays them on the disc shown, and none once the level has ended;
the first ones are silent on the US and Japanese discs, as in the game.

On the Japanese disc play sounds the level's ending as the game does, the moment the level ends:
a way out a sound of its own, another where the end screen calls the way out Perfect!, the clock running out a third, and a Simon room the wrong move's sound as its round is lost;
the US and PAL discs make none of those sounds as a level ends, and neither does play on them.

On every disc play sounds the game's end as the game does, where a death with Level progression on takes the run's total below nothing:
a second and a half or so into the ending, as the game's end screen turns from the death's word to Game Over!, unless a key cuts the ending short first;
with Motion off the ending stands and nothing sounds.

While a lethargy pill lasts every sound play starts rings in the game's hall as well, the pill's own take among them, as the game's reverb takes it, and rings in it for as long as it sounds, while a sound started once the pill's screen has faded rings without it.

A level's ending and the game's end ring without the hall, since the pill's screen ends as the level does ("The ending" above).

What the game leaves silent stays silent: a jump, a turn and a roll, the hedgehog in both its forms, the slow star and the wheel as they move, and the laser, acid and fire as they kill the ball.

The game plays its sounds on 24 voices, each free again soon after its sound ends, and play counts them as the game does, so a sound the game would find no voice for is not heard.

Turning the switch off, leaving play or starting the level again cuts what play sounds, and a sound play makes while the game's sounds are still on their way, or while the browser holds the page's sound back, as a phone does through a call, is not heard late.

A replay that goes on from a stop sounds nothing of the frames it passes over:
neither the level's start nor what the kept run took and met on the way there is heard, a crumbling block it broke on the way sounds no break again, fire's and ice's loops start as the ball is found on them, and a platform under way is silent until it next sets off, as after an edit.

What rings in the hall runs out by itself once the sounds sent to it are cut, as in the game, and turning the switch off fades it out with them.

A loop still playing as the switch is turned on, as the game's sounds arrive or as the page's sound runs again, is heard from then, and while play's frames stand, as with Motion off once the ball rests or while an ending waits for a key, its loops fade out and come back as the frames run again.

## Permalinks

The URL is a permalink:
`#INCA/11/45,35/0.90/17,17,17/0,0/33` is the level by its pack and its slot in it (LEVEL 42, the numbering the cheat in [level-format.md](level-format.md) takes), the yaw and pitch it is turned to, zoom, the cell it orbits around, the pan away from that cell, and the slice, and after those the selected block where there is one, and a planned route, which rides at the tail as one word the planner reads back and every earlier version of the map passes over.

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

A segment never changes what it means, and what a link carries grows at its tail, which the reader takes by shape and passes over where it does not know it;
a unit test holds one link to where it puts the lattice on the screen.

## How it is built

`public/` is the deploy artefact:
dependency-free ES modules, no build step, but for pako's deflate under `js/vendor/`, vendored with its licence, which writes a zlib stream byte for byte as zlib does where the browser's own compressor does not, so that a level fits a slot on the disc the same in every browser.

`js/main.js` boots, `js/viewer/state.js` holds shared state and the camera, and modules talk through the `emit`/`on` pair in `js/viewer/ui/dom.js` rather than importing each other both ways.

### The layers

The modules lie in layers, and a module imports only its own layer and those beneath it:

- Under `js/viewer/`, what a plain visit loads, the root is the model, which touches neither the page nor a canvas, `ui/` the page's primitives, which know nothing of the map, `draw/` what paints the canvases and `chrome/` what stands beside the map and speaks for it.
- `js/format/` reads and writes the level, the project, the pack, the disc image, the patch, the store, the link that carries a level and the community catalogue, judges whether a level is a copy of one of the game's levels or resembles one, touches no DOM and nothing of the viewer, and holds the lattice, its side, the key of a cell, the cells a span fills along its axis, the six faces in the game's order, the game's numbers for the kinds of block and the types of thing and the sets of them the layers share, which every layer imports.
- `js/editor/` is what loads when a level of your own is wanted.
- `js/play/` is what loads when the ball is wanted.
- `js/community/` is what loads when a level comes by its link or the community levels are wanted, decoding the segment or reading the catalogue and standing the levels beside the map, and reaches nothing of the editor.

`js/viewer/ui/tiles.js` lays a list of items out as tiles, each a button with a picture, and knows nothing of levels:
whoever mounts it hands each item a key, a stamp, its words and a function that paints its picture into the tile's canvas, and hands the items anew as they change, the tiles keeping the picture of an item whose stamp stands and the focus where it was.

A tile's picture is painted as the tile comes within a screen of showing, again when its item's stamp changes or the screen's density does, and on request, at once for a tile within that screen and when it next nears for one farther off, and a paint that says it was not whole is asked again the next time the tile nears, so a long list paints only what shows.

`js/viewer/ui/twice.js` makes a button ask to be pressed again within a moment before it acts, reading its label with a question mark, under a title that says to press again, until the press comes or the moment passes, and knows nothing of the map:
whoever wires it hands it the button, its label and its title, what the second press does and, where not every press is to ask, a function that says whether this one does, and is handed back what disarms the button and what names it afresh;
the planner's Clear and play's Replay ask through it.

### The stylesheet

The stylesheet is the partials under `css/`, each linked by its own `<link>` from `index.html` in name order, and that order is the cascade:
where two rules of equal specificity set one property of one element, the rule of the later partial wins.

A partial is named `NN-word.css`, a two-digit rank and one lowercase word, so the folder listed by name is the order the page links the partials in;
`tests/unit/stylesheet.test.js` holds the page's links to that listing, each partial once and no other stylesheet.

The ranks start at 10 and leave numbers free between them, and a new partial takes a free rank between the partial it must follow and the one that must follow it, a multiple of five where one is free, so none is renamed to make room.

The links stand after the page's inline script, since a script that follows a stylesheet still loading waits for it, and the world's textures the script asks for would wait with it.

The partials are named for what they hold, and the page links them in this order:

- `10-base.css` holds the tokens, the resets, the body, `.sr` and `.mono`, which any surface may wear, and the frame the sidebar and the map stand in.
- `20-sidebar.css` holds the sidebar:
  its head, its sections, whose class is `.panel`, the small button of a heading and the link-like button, which the count line and the level line's notes wear too, the worlds and their levels, the folds, the switches, the keys' caps, the slice, the legend and the foot.
- `25-search.css` holds the search box, whose wrapper's class, `.field`, the rows of the panel's form and the fields of the import picker and of the paste, share and bundle boxes wear too, the scope bar, whose look the release's buttons and the palette's tabs wear, the count line and the results.
- `27-yours.css` holds Your levels:
  the On screen line, a level's row, a bundle with its bar, the Level card and the bundle's card with their way back, and the tiles and the row that stands above a list and sorts and filters it, both worn by the community levels too.
- `30-map.css` holds the map and its canvas.
- `40-readouts.css` holds the readout, the corner with its buttons and the compass, the tip and the toasts.
- `50-panels.css` holds the panel, which a click on a block opens, with its form and its rows of sounds, and the tags.
- `70-chrome.css` holds the menu button and the column under it with the speaker and the column's foot, which the palette reads, the scrim, the level line with its notes, the rules the three strips share and the planner's strip.
- `72-play.css` holds play's strip, the HUD, the pad and the jump.
- `75-palette.css` holds the palette.
- `80-dialogs.css` holds the dialogs' shell, the list of the keys, Settings and the editor's boxes: the disc box, the import boxes and the paste, share and bundle boxes.
- `90-narrow.css` holds the rules under reduced motion, under a phone's width and in a short window.

A new rule goes in the partial of the surface it styles, and a rule two surfaces share stands with the surface it names first.

The rules under reduced motion, under a phone's width and in a short window stand in `90-narrow.css`, linked last:
where one restates a selector another partial writes at the same specificity, the later rule wins.

`72-play.css` is linked after `70-chrome.css`, which holds the rules the three strips share, so that a rule of play's own strip wins a tie against a shared one.

The page for a missing path links `10-base.css` alone, since it draws on the tokens, the reset of box-sizing and the body's rule and on no other rule of the stylesheet.

Its link is a path from the root, since the host answers a missing path at any depth with the page.

A unit test holds every custom property that page reads, in its own rules or through the base, to a partial it links and to none it leaves out.

### What the page fetches

The page itself starts what the boot will ask for before any of its modules has arrived:
every module the boot imports, so they load in one round rather than as each is found in the last, the data files, and the textures of the world the link's pack names, or the first world's textures where there is no link, so everything is on its way together.

The page fetches the three release files beside the data, one a release, each carrying only what its disc changes, the levels, the artwork, the models and the motion and skins tables that differ from the US one, and a file that cannot be loaded leaves that release out.

The US release is built into the model, so the map shows it under its own name where its file cannot be loaded.

Once that world's textures have landed and the page is idle, the other worlds' textures are fetched one at a time behind whatever the page asks for itself, from the next world on, unless the browser is set to save data, so a change of world finds them here;
`js/viewer/draw/atlas.js` keeps every atlas for the visit, and a frame redraws for a landing only when it is the shown world's atlas.

What the page leaves to its idle waits on it two seconds at most where it names no shorter bound, since a machine too slow for the frames of a level whose things move may never idle, and what waited would never come.

A disc that draws a world otherwise names sheets of the atlas's size, transparent but for the cells its textures change, which the page does not preload:
they are fetched with the world's atlas when a level of that world is first drawn on that disc, or ahead behind the atlas as the other worlds' sheets are, and composited over the atlas once all have landed, while a world the disc names no sheet for draws the atlas itself, with no canvas and no extra fetch.

A module may ask `js/viewer/draw/atlas.js` whether a world's textures have landed on the disc shown, the sheets drawn over them where the disc names any, without starting their fetch, so what paints a world's blocks before its textures arrive can draw them flat and wait on `atlas-loaded` rather than put the atlas ahead of whatever the page asks for itself.

Beside the worlds' atlases under `tex/` the build lays the sheet of the seven sprites the game's effects draw, for play alone, which the page does not preload.

A disc's sound bank under `sfx/`, the game's own bank as the disc stores it and named by the disc's sound table, is fetched the first time a sound of that disc is pressed, picked or played in play, where the fetch ahead has not brought it already, and never where the browser cannot play sound, the US and PAL discs sharing one.

A browser that refuses the page its sound does so only at a press, so the bank fetched ahead may have come by then, and none is fetched after.

A bank that does not arrive, or does not hold to its disc's sound table as it lands, is said once in a toast and fetched again only by Play sound or by turning Sound effects on, never by play, a pick, the fetch ahead or a change of disc meanwhile.

With Sound effects on as a visit opens, by default or as an earlier visit kept it, the shown disc's bank is fetched ahead once that world's textures have landed and the page is idle, at a low priority, behind whatever the page asks for itself, unless the browser is set to save data.

Turning Sound effects on fetches the shown disc's bank at once, as does choosing another disc while it is on, unless that disc's bank did not arrive.

Where the browser is set to save data, choosing another disc fetches no bank, since no sound has asked for it yet, and that disc's bank comes with its first sound pressed, picked or played, or as Sound effects is turned on.

With Sound effects on, a link that brings another disc to a page already open fetches that disc's bank behind the textures of the link's level, once they have landed and the page is idle, at a low priority, unless the browser is set to save data or the disc shown before the link plays from the same bank.

The link's bank waits on no textures where they have landed already or the textures are turned off, and is fetched at the page's idle.

The link a visit opens on fetches no bank as it opens, whichever disc it names, since no disc was shown before it, and leaves its disc's bank to the fetch ahead.

A link that carries a level fetches the community module and what it imports beside the data, since the level comes whole in the link;
the page cannot read the world off the segment before the decode, so that world's textures are fetched once the level is decoded, as a draft's textures are.

The community levels' index, `community/index.json`, is fetched with the module that reads it when their fold is first opened or once the map has drawn where the fold was left open, and at the start, once the data has come and before the first link is read, where the link names one of them, and never on a plain visit;
an index that did not arrive is said in the fold and fetched again the next time the fold is opened.

### How a level reaches the screen

Every level reaches the screen through one funnel in `js/viewer/chrome/navigate.js`, the disc's levels by their place in the data, the release shown choosing the level installed at that place, and any other through `showLevel`, and a module may provide levels for a link to name beyond the disc's slots through `provideLevels`, or keep a segment of its own at the link's tail through `tailWith`, written with the view and handed back to it when a link opens;
a level from elsewhere installed again is an update, as is a level installed again at its own slot where the module asks, which keeps the hidden kinds, the slice and the selection where the level still has its cell.

A draft reaches the screen as `toLevel` in `js/format/project.js` makes it, the level the reader in `js/format/kwl.js` makes of the bytes the writer there writes for the draft, so what the frame draws is what the game would load of it, drawn as a disc level is.

A level `toLevel` makes carries a tag naming its origin, `Draft` for a level of your own, `Shared` for one that came by its link and `Community` for one of the community levels, which the level line shows as a pill after the title and the level as it is spoken says before the title.

A level under the drafts' pack carries its store id as `draft` beside the tag, the mark the editor reads, and a level drawn under another pack carries no `draft` at all.

### Drawing the frame

`js/viewer/draw/render.js` draws the frame:
it keeps the pick canvas that turns a point on the screen into a cell, lays what shows through the blocks over the map, and draws again while anything moves.

`js/viewer/draw/cells.js` puts the cells in the painter's order, back to front, and paints them in it, each block with what stands on it and the frame's block and cell hooks run on it, handing back what is to show through the blocks and whether anything it drew is moving, so the one loop can paint a level into any canvas.

`js/viewer/draw/still.js` paints a level frozen at its first frame into any canvas through the cell painter, the frame's camera, view, slice, switches, hidden kinds, circuits, selection and hover swapped for those of the still and given back once the paint returns or throws, with the stores and the registrations the frame keeps set aside through the seams, so a tile has a picture and the frame none of the paint.

A still is framed as the social card's levels are, turned to the card's yaw and pitch with a slim margin, the labels, the grid, the camera and see-through off, and unlike the card it draws none of the outlines, the lines `b` puts on, since the broken outlines among them lie thick at a tile's size.

A still draws the world's textures where they have landed and the world's flat tint otherwise, never starting a fetch of its own, saying which it drew so what asked can paint again once the textures land.

The frame draws the blocks through `js/viewer/draw/blocks.js`, which lays each world's textures from `js/viewer/draw/atlas.js` and the light a device casts on them from `js/viewer/draw/lights.js`, which casts a light a module hands it through `lightsWith` as it casts a device's light, from a cell and a face in a colour of the module's own, on the faces a device there would light and at the same levels, so that nothing on the blocks changes until a module hands one.

Under a lens a textured face is drawn in pieces, each landing its share of the texture by an affine transform of its own, as the PlayStation's own primitive does, in more of them the larger the face stands on the screen and the more its depth varies over it, up to five a side.

A face that stands whole before the near plane takes one piece for each cell of its grid, the cell's four corners where the eye sees them, and its share of the texture laid by the one transform that lands the cell's middle on the middle of those corners and each of its sides on the average of the two sides that run its way.

That transform lands each corner of its cell as far from where the corner stands, a quarter of how far the fourth corner stands off the parallelogram the other three corners make, and no point of the cell further from true perspective than a quarter of the cell's longer diagonal times the log of how the depths of its corners range, the bound two triangles a cell reach along the diagonal they share, so a face is cut no finer for it and is laid in half the pieces.

With the ball at rest on any open top of the disc's levels, a face cut in fewer than five a side lands its texture within three pixels of true perspective, and one cut in five, the floor under the ball and the faces nearest the eye among them, within 12 on a canvas of 1280 by 720 and 19 on a phone of 412 by 915 held upright.

A face the near plane cuts takes five a side whatever its size and strays furthest, a dozen pixels at the median and more than 80 at the worst, where a wall stands beside the eye on the wider canvas, so its texture bends where its pieces meet.

A face the near plane cuts is drawn in triangles, two for a cell that stands whole and as many as its part before the plane takes for a cell the plane cuts, each laid by the transform that lands its three corners where the eye sees them, since one transform over a cell beside the plane would be pulled by a corner that lands far off the canvas and would stray over the part of the cell that shows.

Under a lens an opaque texture's pieces each stand one of the canvas's own pixels past their edges, every edge moved out along its own normal, so every pixel an edge shared by two of them crosses lies whole inside one of the two, and under a hundredth of what was drawn before the face shows through it.

A whole pixel is as far as a pixel the face's outline crosses reaches past the outline along a side of the canvas, so the pieces fill the clip to the face to its rim and the clip alone settles how much of such a pixel the face takes, where pieces half a pixel past the outline took a little less and let more of what is behind show along the edge between two faces.

A piece's corner stands where its two moved edges meet, and where they would meet further from it than a face may reach past the canvas, as at the tips of the slivers a foreshortened face is cut in, the corner is cut square a canvas pixel past it instead, since a corner held back along the line to that meeting would leave both its edges short of their reach toward it.

The overlap is held to one CSS pixel, half of what a face's pieces and outline may reach past the canvas, so that a corner cut square stays within that reach:
on a canvas with less than one of its pixels a CSS pixel, as on a page zoomed out on a plain screen, the pieces stand less than a canvas pixel past their edges, and what is behind can show between them, the more the fewer pixels the canvas has.

A layer added to what is behind it, an invisible block's texture and its light and a device's glow, is laid in pieces that do not overlap, since it would show twice where they did, and shows no seam, since what two pieces add to a pixel they share sums to the whole.

A texture that shows what is behind it, as a hidden level's glass and a vanishing block do, is filled in pieces that do not overlap either, since it too would show twice, and what is behind shows a little more along their edges, where a pixel two of them share lets more through than one alone would.

A plain texture's pieces are filled from it as a pattern read through each one's own transform, inside one clip to the face, which costs a canvas far less than a clip for every piece;
a shaded or glowing face's other layers are drawn a piece at a time, each in a clip of its own.

A face that stands in one piece, as most faces far from the eye do, takes no clip: its own outline is filled from the pattern through the piece's transform.

The pattern is the texture on a canvas of its own with its edge texels carried on 32 texels further round it, so a piece whose transform reads a little past the texture's edge, as the one transform of a whole cell does toward two of its corners, reads the edge and not the texture's far side.

In Apple's WebKit a plain texture that is not added is laid beneath a hole cut for its face in place of the pattern:
the face's outline is filled out of what the canvas holds, by the face's opacity times as much of each pixel as the outline covers, and each piece's share of the texture's canvas is then drawn under what is left, in whole texels through the piece's transform.

The hole takes of a tile only what it lacks, so a tile reaches two pixels and the most the face's pieces miss their corners by past every side of its cell, the texture's carried edge filling what lies past the texture, and holds every pixel its cell's sides cross whatever the tiles beside it hold;
no tile is clipped, nothing of what is behind shows between two, and a texture that shows what is behind it shows it evenly.

A tile that left a side to the tile beside it would leave a pixel bare wherever that tile is not laid, as a cell beside the canvas's edge whose neighbour stands wholly off the canvas, or reaches less far, as a cell nearer the eye whose texels are larger than its neighbour's texels.

That engine paints a canvas through CoreGraphics, which builds a tile afresh for every fill from a pattern at a cost that grows with the fill, and lays an image under a clip to a path, or a part of one cut between its texels, at ten times the cost of whole texels of a canvas laid under no clip, which cost it what a fill of one colour does, so a frame of play through the hole is several times as cheap there as one through the pattern and no dearer than the flat view's frame.

The hole rests on the canvas hiding all that is behind it where the face is drawn, as the frame's canvas does once its ground is filled;
on a canvas that showed what is behind it the texture would be laid wherever a tile reaches.

A face too thin on the canvas for the texture's carried edge to reach that far past it, one under about four of the canvas's pixels thick, has what is left of the hole along its rim stroked, under what the canvas holds, in the texture's mean colour.

The engine is told by the gesture events that only Apple's WebKit ships, since nothing cheaper tells it from the others: timing a canvas costs a frame and varies with the machine's load.

A texture that is added, a shaded face's layers, a glow and a face the near plane cuts are drawn in every engine as the pattern and the clips draw them.

Laid beneath a hole a texture is smoothed between its texels as the flat view smooths it, where that engine's pattern shows the texels of a face near the eye as squares.

Under a lens a face, or a part of a textured face, that would land wholly off the canvas is not drawn, which leaves the picture as it was and spares the canvas the pieces it would throw away, most of them where the eye stands among the blocks.

Through a lens a frame of play costs Chromium from about what the flat view's frame costs it to twice that, level by level, and its blocks take between two thirds of what the flat view's blocks take and twice that:
twice on the disc's largest level, HIDDEN 10, where the game's eye sees two and a half times the faces the flat view shows from behind the ball, 350 to 143 at a phone's size.

In Firefox a frame through a lens costs as much as the flat view's frame to twice as much, and in Apple's WebKit less than it, but for a level of invisible blocks, whose added textures keep the pattern and cost that engine three times the flat view's frame ([backlog item 46](../backlog/item-046-an-added-texture-through-the-games-eye-in-webkit.md)).

`npm run frame -- --play` measures a frame through the lens, with `--show perspective=false` the flat view's frame behind the ball, and with `--engine` either of them in Firefox or WebKit ([testing.md](testing.md)).

Under a lens a cell is painted, and laid on the pick, only where a sphere of a block and a half about its middle, which holds its block and what stands on it, reaches inside each of the four planes through the eye and a side of the canvas.

A circle about the middle's point on the screen would not hold that sphere:
off the view's axis a sphere's picture reaches further toward the screen's middle than its radius at its depth, by one over the cosine of its angle off the axis, and on a canvas much wider than it is high a circle leaves out a block at the side while a corner of it shows.

A cell whose sphere stands wholly behind the plane the lens cuts at, a sixteenth of a block before the eye, is not painted.

A cell beside the eye, or with its middle behind the eye's plane, is held to the four planes as a cell further off is, since the planes bound all that the canvas shows of the space before the eye, so nothing within a sphere that stands clear of one of them shows.

`js/viewer/draw/atlas.js` keeps its atlases by disc and world, a disc's atlas of a world being the US atlas with that disc's sheets drawn over it at the origin in the order its file names them, built once all have landed and said with `atlas-loaded` as the atlas's own landing is, so `js/viewer/draw/blocks.js` and whatever else paints a face asks for the world's atlas alone and carries no branch for the disc.

Where the index the frame draws from marks a block, with the frame of its mark, `js/viewer/draw/blocks.js` hands `faceSkin` in `js/viewer/skins.js` the frames since the mark for each of the block's faces, or with Motion off a count past the whole fade, and `faceSkin` paints such a face as the game paints a block the ball has rolled onto, faded in from grey, so play's marks reach the faces with no branch for play in either module.

It draws what stands on them through `js/viewer/draw/things.js`, a laser's beam through `js/viewer/draw/beams.js`, and what is neither, from a platform's route and the ground grid to the scale bar and the lettering of a label, through `js/viewer/draw/overlays.js`, which draws the arrow to where a teleporter leads with `js/viewer/draw/arrow.js`, a link drawn as OddworldMap draws its links and knowing nothing of either map.

A disc's models reach `js/viewer/draw/things.js`, the legend's icons and play through `js/viewer/data.js`, which hands out each type's model list and the jump's arc from the release shown's file where that file carries them and from the base's file otherwise, the file's own objects every time, so what draws a thing carries no branch for the disc and its caches keyed by model hold.

A disc's motion and skins tables reach the frame, the legend and play the same way, through `js/viewer/data.js`, which composes a release's file over the base's tables by the release's id, the disc shown's file for the frame, the legend and play and any disc's file for the editor's card, an entry of the motion table's types and kinds whole and every other key whole, once per release, so what reads a table carries no branch for the disc and an entry the file does not carry stays the base's own object, which the caches keyed by an entry rest on.

The caches keyed by a level or its index, the light sets in `js/viewer/data.js`, the invisible block's light in `js/viewer/draw/blocks.js` and the devices' takes in `js/viewer/draw/lights.js`, are keyed first by the table they read, so a slot the discs share never serves another disc's sets or takes after a change of disc.

The frame's run keeps the time the level's clock started at and reads its frame from the time since at the rate of the table shown, the time the page was hidden added to the start, so a change of disc keeps a level's elapsed time and counts its frames at the new rate, and lays what travels afresh where it was laid from another table.

`js/viewer/travel.js` lays a platform's walker as the level's start lays the platform, its dwell at the count the disc's load lays and the routine's runs before the level's first frame taken through the platform's own step, no other walker stepping, so the frame's run and play both start every platform where the game's start leaves it, the frame's run holding nothing after.

### Playing a sound

`js/viewer/adpcm.js`, at the model's root, reads a bank's header and decodes a sample as the SPU plays it, holding both to the shapes the bank's reader under `tools/` holds, and reads how a voice plays a sample off its blocks undecoded through `shapeOf` ([sound.md](sound.md)).

`js/viewer/sounds.js`, at the model's root too, reads the sound table of the disc shown through `soundTable` in `js/viewer/data.js`, which lays a release's table over the base's table as the rest of the motion table is laid:
the sample a number names, the rate a note plays at, how long a voice sounds and what of its sample it plays when, at the SPU's output rate the table ships as `sound.rate`, a moment's level and its gain, and the moments a thing or a block's kind sounds, in the table's order, through `momentsOf`.

`js/viewer/sounds.js` also gives the two sides the sound call plays a moment at from where it is heard, by libgte's root as the table ships it, `sidesOf`, the sides a follow sets, `followedOf`, and a voice's sides as gains, `gainsOf`.

`js/viewer/sounds.js` also decides what a draw does with a game's voice table through `voiced`, from what the draws before left sounding, whether Sound effects is on, the bank has landed, the context runs or is waking and the caller's frames are held:
the voices to start, each at its gains and its rate, as far into its sample as the table's frames since its call have taken through `heardAt` but a one-shot from its sample's beginning where those frames are fewer than `sound.passes.ended` ([sound.md](sound.md)), the voices to stop, gone from the table, silenced after a cut or every one sounding while the switch is off, the loops to fade while the frames are held, and the sounding voices to move to the gains the table has set since;
a one-shot new while sound cannot start is never heard late, a loop starting once it can, and a cut voice sounds on until its silence and never starts.

`js/viewer/sounds.js` says through `stopOf` how a draw stops a sounding voice:
with no fade where the context has not run since the voice began, not at all where the voice is a one-shot begun on a context that did not run and the reaper's passes have freed it after its sound's end, and over the fade asked otherwise ([sound.md](sound.md)).

`voiced` starts nothing for a voice that carries no tag and stands at both sides nothing, a call the game plays silent that no follow can raise, so the page builds no source for it and decodes no sample;
a voice under a tag starts at whatever its sides are, nothing among them, since a follow may raise it.

`js/viewer/sounds.js` also says whether a level rings in the hall through `ringsHall`, which is whether it holds a lethargy pill, the one thing whose take sends voices there ([sound.md](sound.md)).

`js/viewer/sounds.js` also says what a pick plays, read off the index the panel reads, the moment of the thing on the face picked that `meetingOf` gives, its first or a switch's next throw, else the first of the block's kind, and what a press of the panel's button plays, a switch's throw from its state and the last key's take as the exits open.

`js/viewer/sounds.js` also holds a bank as it lands to its disc's table through `bankOf`, its count and each sample's note word and shape, and keeps a sound waiting on its bank:
`LATE`, how long a pick's or a button's sound may wait, `deadlineOf`, the deadline a sound asked keeps, raised where a later ask of the same moment may wait longer, and `inTime`, whether it still starts.

`js/viewer/sounds.js` gives through `graceOf` how long a sound started under a deadline gives a context that does not run to run in, what is left to the deadline, and nothing to wait out where the context runs or the sound waits as long as it takes.

`js/viewer/reverb.js`, at the model's root too, runs the SPU's reverb by psx-spx's formula over the hall the motion table ships as `sound.reverb`:
`responseOf` gives its true-stereo response to the floor of a 16-bit step at the reverb's rate, the SPU's own that its caller hands it from the table over `DOWN`, `responseAt` that response at another rate, by the SPU's interpolation and then linearly, `depthOf` its depth as a gain, and `ring` what the formula gives out over any number of passes ([sound.md](sound.md)).

`js/viewer/ui/audio.js`, a primitive that knows nothing of the map, holds the one audio context, made or woken by `unlock` within a press, a master with headroom into a limiter, the named buses into the master, buffers at the rate their caller gives, the SPU's own rate as the sound table ships it, and the voices, each a source at its pitch's playback rate into two gains, its left and its right, merged into its bus, its gains eased with `setTargetAtTime`, rising from nothing with a time constant of 2 ms where the voice starts past its buffer's start, and stopped with a short fade.

A voice of `js/viewer/ui/audio.js` says through `stands` whether the context's clock still stands where the voice began, nothing of the voice heard yet.

`js/viewer/ui/audio.js` lays a send as a voice is first sent to it, or ahead of that through `laySend`, a bus into a convolver of the true-stereo response its caller gives at the context's rate, normalisation off, joined to the master at the gain it gives, and `hushSends` fades every send out until a voice is next sent to it.

`js/viewer/ui/audio.js` suspends the context while the page is hidden and wakes it as the page shows where it was running, and with no Web Audio, or a context the browser refuses, it makes none and every call does nothing, which `canSound` says;
`running` says whether the context runs, so that a voice started now sounds now.

`js/viewer/ui/audio.js` asks the browser for its context once, at the first press that unlocks it, and says a refusal on the bus as `sound-refused` within that press, whichever module's press it is, so that whatever offers sound on the page can leave at once.

`js/viewer/ui/audio.js` keeps the context awake while a module wants sound through `wantSound`, once `unlock` has made it:
a press anywhere on the page, heard on the window ahead of every other listener, wakes the context until it runs, and again whenever it stops running, as a phone leaves one interrupted after a call.

`wantSound` makes no context, and until `unlock` has made one it listens for no press:
making the first context of a browser since its launch holds the press that makes it, about a twentieth to a fifth of a second, so only a press that has a sound due pays for it, and a press that sounds nothing, a turn or a pan of the level among them, runs nothing of the sound.

`js/viewer/ui/audio.js` says through `waking` that a press has asked the context to run and it has yet to, so that a voice started meanwhile sounds as the context comes to run:
the wait begins with the first resume `unlock` asks since the context was made or its state last changed, and ends as that resume settles, the state changes or `WAKE`, three seconds, has passed.

`js/viewer/ui/audio.js` promises the end of that wait through `wakeOver`, settled already where no wait is on, with a timer of its own for what is left of `WAKE`, set only as the promise is asked for.

A resume `unlock` asks before the browser has counted any press as activating the page, as on a click a script makes, begins no wait, which `navigator.userActivation` says where the browser has it, so the wait is left for the press that can wake the context.

A press that asks again of a context that has not run begins no second wait, so a context that never runs, as one a phone holds through a call, counts as waking once and not for as long as presses keep coming.

`js/viewer/chrome/sound.js` fetches a disc's bank as a press first wants one of its sounds, never where `canSound` says the browser cannot sound, keeping the promise by the bank's path, decodes a sample as it first plays and keeps its buffer, and plays a preview through `preview`, which hands the press a promise of the sound, whose `ended` settles as the sound stops, done or cut, the same promise, its deadline raised, for a press of the moment on its way.

`js/viewer/chrome/sound.js` holds a bank to its disc's table through `bankOf` as it lands, and forgets one that does not land, does not hold or holds a sample that does not decode, saying so once in a toast and asking for it again only as Play sound is pressed or the switch turned on;
a game's voice that throws as it starts is dropped alone.

`js/viewer/chrome/sound.js` says what sounds now through `voices`, each voice by its bus, the number it plays, its sample, whether that loops, whether it rings in the hall and its two gains, which the browser tests read.

`js/viewer/chrome/sound.js` hands the landing of the shown disc's bank through `landing`, settled once the page has read the bank's bytes and laid its samples out, which the browser tests await rather than the bank's response, which comes in first.

The bank `landing` settles to holds the bank's bytes, its samples laid out and the buffer of each sample decoded so far, off which the browser tests read a sample's bytes and find the source that plays its buffer.

`js/viewer/chrome/sound.js` plays a pick's sound as it hears `picked` and a press's sound through `aloud`, each only while Sound effects is on and its bank was not lost, and dropped where the bank keeps it waiting past `LATE`, the pick's sound never while editing, which it hears from the editor's `editing-changed`;
turning the switch off cuts what the previews' bus plays.

`js/viewer/chrome/sound.js` sets a timer of the length `graceOf` gives as it starts a pick's or a press's sound on a context that does not run, and where the context still does not run as the timer ends, and still does not once `wakeOver` settles where a press's wait on the context is on then, it stops the sound with no fade at the time the context's clock stands at, the time the sound starts at where the context has not run since, so that nothing more of it plays whenever the context runs, and `voices` says it no more;
a sound started on a context that runs sets no timer.

The stop is made while the clock stands rather than as the context says it runs, since a browser renders a block or two of a source, some 5 ms in Chromium and Firefox, before it tells the page that the context runs, and a stop made then would let that much of a stale sound out.

`js/viewer/chrome/sound.js` unlocks the sound through `soundDue` for a press whose sounds come on the draws after it, as a game's voices do, only while Sound effects is on.

`js/viewer/chrome/sound.js` wires the speaker under the menu button:
a press clicks Sound effects in Settings, so the switch's own listener sets it, keeps it and says it through `show-changed`, on which the module unlocks the sound within the press as it does for a click on the switch, and the speaker stands pressed as the switch stands, set as the module is wired and again on every `show-changed` for the switch, and hidden where `canSound` says, as the module is wired, that the browser cannot sound.

`js/viewer/chrome/sound.js` greys Sound effects in Settings where it hides the speaker as it is wired:
it disables the switch as the restore left it, so what a visit kept stays kept, and writes into the line that describes the switch that the browser cannot play the game's sounds.

`js/viewer/chrome/sound.js` hides the speaker and greys the switch on `sound-refused` too, the switch as it stands by then:
on where the press that met the refusal found it on or was the press that turned it on, and off where Play sound met the refusal with the switch off.

`js/viewer/chrome/sound.js` sounds a game's voice table through `voicing`, once a draw, on the bus its caller names, carrying out what `voiced` in `js/viewer/sounds.js` decides:
it starts a voice at its sides' gains and its rate, as far into its sample as the decision says, a loop playing its first pass and then its repeat over and over, ramps a voice it stops down over 5 ms and fades a held loop over 30 ms;
turning the switch off decides on the last table handed with the switch off, which stops them too, and `voices` says them with the preview's voices.

`js/viewer/chrome/sound.js` stops a game's voice as `stopOf` in `js/viewer/sounds.js` says, keeping whether the context ran as the voice began and reading the voice's `stands` as it stops:
a one-shot left to its source stays on `voices` until its sample ends, and is stopped at once where the switch is turned off, another table is handed or none is.

`js/viewer/chrome/sound.js` starts a voice the table marks as sent to the reverb into the hall as well, a send of `js/viewer/ui/audio.js` whose response it makes through `js/viewer/reverb.js` from the shown disc's table, every disc's response the same, and turning the switch off fades the hall out with the voices.

`js/viewer/chrome/sound.js` lays the hall ahead of the first voice sent to it, once a game's voices can sound, the switch on, the bank landed and the context running, where the level shown holds a lethargy pill, and where a voice is sent sooner the send is laid then, in that voice's frame.

`js/viewer/chrome/sound.js` lays none ahead on a level with no lethargy pill, where nothing rings in the hall, which it reads off the level as the viewer holds it through `ringsHall` in `js/viewer/sounds.js`, once each time a level is installed and not on every draw, so a pill laid on the level in play is met on the next draw.

Laying the hall is one piece of work on the page's main thread, the formula run to its floor, its response taken to the context's rate and a convolver given it, and no frame is drawn while it runs, a few frames' time on a desktop and several times that at a phone's speed.

The lay is therefore asked for at the page's idle with a bound of a twentieth of a second, or on a timer of that length where the browser has no `requestIdleCallback`, so that it falls about the wait a level opens with, the ball standing, where play is entered with its sounds ready, and not on the frame of the pill's take.

`js/viewer/chrome/sound.js` moves a sounding voice's gains with `setTargetAtTime` on a draw that finds the table has set its sides again since, as a follow does.

`js/viewer/chrome/sound.js` never suspends the context for a caller's frames, so a voice started rings on while the frames that called it stand, but while its caller says those frames are held it fades the caller's loops over 30 ms, and starts them again as far into their repeat as the table's time takes them once the frames run.

`js/viewer/chrome/detail.js` lays a thing's row of sounds, none where `canSound` says the browser cannot sound, each button named for its moment where the thing has more than one and given an `aria-label` that adds the thing, and keeps the moment pressed last, on its way and then playing until its sound's `ended` settles, so a panel built again marks its button and keeps the focus on a sound button it held.

`js/viewer/chrome/detail.js` hears `sound-refused` and takes the rows of sounds off the panel as it stands, leaving the rest of it as it is, so that a press on another of the panel's buttons that met the refusal still lands.

### The seams

What draws over the map from outside it registers with the frame's four hooks through `overlayWith` in `js/viewer/draw/render.js`, one run before any block where the ground grid is drawn, which may skip the grid by returning true, one on each block once it is drawn and before the things standing on it, one after each block with what stands on it, and one once the see-through layer is laid, which may ask for another frame by returning true.

A module may also hand the frame travellers of its own through `movingWith`, each keyed as the level's own walkers are, by a cell and a face, or by a name of its own, and drawn, sorted and picked as they are, or sorted at a depth of its own where it hands one, reckoned as a block's depth is, from the corner of the unit cube about it, standing in for the thing whose cell and face its key names where it names one.

A traveller that asks to show through the blocks that cover it is drawn again on the see-through layer, without its shadow, as a thing on a face turned away is while that switch is on.

A traveller that hands a body, a rotation by rows relative to the axes the thing is laid on, across, forward and up, is turned by it in place of the thing's own spin, its squash and its shadow laid as before.

A module may give the things on the blocks the points its ball stands at in place of the level's starts through `ballsWith` in `js/viewer/draw/things.js`, so the invisible blocks light and the boost buttons sink under a ball that moves.

It may tint a traveller it hands by three numbers, one a channel, which the thing's colours are drawn through.

A module that paints a level still, outside the frame, may run its paint through `stillWith` in `js/viewer/draw/things.js`, under which the things on the blocks read the level's own starts and not the points a module stands through `ballsWith`, so a ball that moves on the map lights and sinks nothing in a paint outside the frame.

It may ask `deviceLights` in `js/viewer/draw/lights.js` for the devices' light alone, with `cast` off, under which the lights a module hands through `lightsWith` are neither asked for nor cast, so a burst on the map reaches the frame's own paint and no other.

It may run its paint through `apart` in `js/viewer/motion.js`, under which the boost buttons' counts, the orbits and the glint generator are fresh stores of its own and the frame's own stores are back once the paint returns or throws, so a paint of another level, or of the level shown at another frame, steps nothing the frame keeps.

A module that runs the level may hand the frame, through `runWith`, the clock it draws at, the index of cells and things it draws from, shaped as the level's own index with a thing only on a block it holds, and what travels, each standing in for the frame's own counterpart while it is registered, and may say that every invisible block is seen.

The handed index may carry the blocks breaking up with the size of each in the game's units, which the frame draws as cubes of that side about their middles, every face turned to the camera drawn and the faces of the blocks beside them toward them shown, a platform's faces apart, the pick following the shrunk cube.

The handed run may shift the whole scene by a vector of canvas pixels, under which everything from the ground grid to the frame hooks is drawn and the scale bar is not, and the pick follows it, so a point of the screen finds the cell drawn under it.

The handed run may give, as `moved`, the frame a bouncing thing is posed at, in place of the frame's own clock.

It may give, as `since`, the frame that a boost button's count and an orbit count from where they are first drawn after it, in place of the frame each is first drawn at, through the argument `orbit` and `press` in `js/viewer/motion.js` take for it;
the frame steps both between draws.

It may give, as `orbits`, a `Map` of its own for the frame to keep the orbits it draws in, in place of the frame's own store, through the argument `orbit` in `js/viewer/motion.js` takes for its store, so an orbit the frame's own store holds already is counted from `since` too, and that store stands as the module found it.

So what is gone from the level as it runs is neither drawn nor picked, the walkers stand where the module has stepped them and no invisible face is lit while every one is seen, while the hover, the tip and the panel read the level as installed and the frame's own clock, index and walkers are in use again once it stops.

A platform's walker keeps the step its last stepping took as `step` in `js/viewer/travel.js`, three numbers in the game's units, which a module that steps the walkers reads for what the platform carries.

A platform's walker keeps the routine's runs before the level's first frame as `early`, each where the platform stood as it began and the dwell it left, which a module that sounds the walkers reads for a hum those runs call.

A step in `js/viewer/travel.js` lays a walker's place, `pos`, in a list of its own where it moves the walker and never writes into the list the walker stood at, so a module that sounds the walkers keeps where a walker stood before a step by keeping that list, uncopied.

A module that runs the level may read and turn the level's circuits over a map of presses it names, through `circuitsOver` in `js/viewer/data.js`:
whether a switched device is on, whether a beam is lit and a press of a circuit on a frame, by the arithmetic the map's own circuits read and turn the map's presses by, the map asked of its caller afresh each time, so the circuits follow a map that is replaced.

What listens to the pointer registers with `js/viewer/chrome/interaction.js` for a click through `onCellClick`, for a drag through `dragWith`, which what registers may take from the camera at the press, and through `hoverBy` for what about the cell under the pointer matters to the hover, which is how the editor draws its grid, washes and ghost and takes its clicks and drags.

A module may add lines of its own to the tip through `tipWith` in `js/viewer/chrome/interaction.js`, under what the tip says of the cell, which is how the editor and the planner say what a click there would do and play says what the ball has taken from it.

A module may fill the panel through `onShow` in `js/viewer/chrome/detail.js` and stand a note of its own under the level line through `noteWith` in `js/viewer/chrome/navigate.js`, which asks what is registered before it falls back to the level's own note, and those two seams are how the editor's form, a draft's overview and the notes under a level that came by its link or from the community levels come in.

A module may take the panel down through `clearDetail` and build it again for the cell it shows through `refreshDetail`, both in `js/viewer/chrome/detail.js`, which is how play keeps what the panel says true as the level runs.

A module may reinstall the slot shown in place through `reshow` in `js/viewer/chrome/navigate.js`, which keeps the selection where its cell stands and frames the level afresh where it was fitted, and may register a segment of the link's tail with `before` beside `read`, told the segment before the slot is resolved, so that what it names is installed once.

A module may answer a link's slot with a level of its own through `provideLevels` in `js/viewer/chrome/navigate.js`, each source asked with the slot the link names, in upper case, and answering with a level or nothing;
a link to a slot a source answers installs the level where that slot is not the one shown, whatever level is on screen, which is a change of level, or an update where the level's own slot is the one shown, while a link to the slot shown installs nothing and lays its view on the level there.

A module that keeps the game's voices may hand them to `js/viewer/chrome/sound.js` through `voicing`, once a draw, a table of its voices in the game's frames, each marked where it rings in the hall, a cut one with the passes left until its silence, with the time it stands at and its frames a second, on a bus of its own naming, saying whether its frames are held, and with no table stops every voice it handed, which is how play's sounds reach the page with nothing of the sound asking whether play is on.

A press that begins such a module's voices may unlock the sound within itself through `soundDue` in `js/viewer/chrome/sound.js`, before anything is awaited, since a browser starts a page's sound only from a press:
`js/main.js` calls it within each press that asks the boot for the ball, the key until play is up, the corner's button and a block's panel, so the level's start is heard on the press that loads play.

`js/main.js` asks for the import first and calls `soundDue` after it:
a browser makes its first context since its launch on the main thread, so play's first module is on its way meanwhile, and on a press that makes that context play stands sooner by the shorter of that module's round trip and the context's making.

Once play is up its own listener takes the key and calls nothing of the sound:
where the switch stood on as play loaded, the press that loaded play made the context, and where it stood off, the press that turned it on did.

A module may answer `[` and `]` on a level that is not among the disc's levels through `stepWith` in `js/viewer/chrome/navigate.js`, each one registered asked with the step until one says the level on screen is its own, which is how the editor steps through your levels in its list's order;
a level no module answers for stays where it is.

A module may read what the link writes for the level shown through `viewParts` in `js/viewer/chrome/navigate.js`, the view a module parked or the camera and the target as they stand, whether the level is framed to fit, the slice and the selected cell, which is how the editor's share box writes its link with the turn the map has.

The route planner is built on the same seams and loads with the boot, since a linked route must draw on the first frame:

- `js/viewer/walk.js` is the model, pure and testable without a page, the ball's three moves and the side rule over a probe of the lattice, the shortest walk between two faces, the course's codec and its pieces.
- `js/viewer/draw/ribbon.js` paints a block's pieces, the leaps and the rings and nothing of the page.
- `js/viewer/chrome/course.js` is the planner's chrome, the clicks, the strip, the store and the link, drawing through the block hook and listening through the pointer lists and the link's tail.

The course's codec spells a course's recording behind its route in the same word:
the route's nibbles end at a pad nibble, which fills the last byte where their count is odd, and the recording's bytes follow from the next byte's edge, behind a byte of two pads where the count is even, so the text of a course that carries none says nothing of a recording, and a reader that stops at the pad reads either text as the route alone.

The codec reads the bytes back onto the course as `recording` where the route's reading ended at such a pad and no more than `RECORDING_CAP` bytes follow, and reads a course with none where more follow or where the route's reading broke off short of a pad, at a step off the lattice, at a jump cut short or at a station it cannot read.

It never looks into the bytes, and `recordingOn` in `js/viewer/walk.js` gives the recording a course carries under the same cap, by which `encode` writes it.

`spelledAlike` in `js/viewer/walk.js` answers whether two courses are spelled alike, the route and the recording, by comparing their texts.

The planner hands play the route standing through `current` in `js/viewer/chrome/course.js` and takes the way the ball has come as the route through `adoptCourse` there.

The route `adoptCourse` takes may carry a `recording`, bytes within `RECORDING_CAP`, which the planner copies onto the route it makes of it, hands back on the route `current` gives, keeps in its store and writes in its link through the course's codec, and never reads:
what the bytes hold is for the module that handed them.

A route the planner makes itself, with a stop added or the last taken back, is a new route that carries none, and Undo and Redo put back the very route that stood, so a recording leaves a route changed by hand and comes back with the route by no rule of the planner's own.

The planner's read of a link leaves the route standing as it is where `spelledAlike` says the link spells it, the same route with nothing kept for Undo and nothing said on the bus, and takes the link's route otherwise, as a change Undo takes back.

The planner measures the editor's strip again for a module that frames the view above the strips, through `measureTools` in `js/viewer/chrome/course.js`, since a strip's own observer answers a change of its height only once the frame is laid out;
the call does nothing until the planner's strip is wired.

### What the bus carries

The viewer tells the editor, the planner and play what has changed through the `emit`/`on` pair, and they tell it and each other there, by these events:

- `level-changed` and `level-updated`, which the funnel says with the level's place as it installs a level, the second where the install is an update, and which the editor, the planner and play follow as the chrome beside the map does, the search building a list narrowed to the level anew on either.
- `link-opening`, which the funnel says as a link opens, once the link's level is installed and before its view is laid, on which play lets the ball go and the Level card gives the level's time in the fold's line as the link's disc counts it.
- `selection-changed`, which the panel says as the cell it shows changes or it closes, and which the editor follows.
- `picked`, which the pointer says with the cell and the face picked as a pick opens the panel on it, a click no tool takes, a right click or a long press, and never for a click a tool takes, a find, a go-to or the panel built again, on which the sound plays what the pick plays while Sound effects is on.
- `go-to`, which the panel says with the cell a click on a name in it leads to, on which the search finds that cell and play centres the view there and lets the ball go.
- `show-changed`, which the sidebar says with a switch's key as it is turned and the level line as its note folds, on which play puts the dust away as its switch goes off and takes the game's eye or the flat view as Perspective turns.
- `density-changed`, which the frame says once the canvas is sized again for a change in the screen's pixel density, on which whatever paints an icon or a tile paints it again.
- `atlas-loaded`, which `js/viewer/draw/atlas.js` says with the world as that world's textures land, and again as the disc's sheets are drawn over them, on which the editor draws its palette, its icons and the tiles of that world's levels among your levels again.
- `slice-changed`, which whatever moves the slice says, play among them as it takes the view and gives it back, and which the slice's control follows.
- `release-changed`, which the disc's bar says with the disc as a press chooses another and never for a disc a link brings, on which the Level card gives the level's time in the fold's line as that disc counts it.
- `course-changed`, which the planner says with the route as it changes, on which Follow, a replay and Keep let go of a route that no longer stands, and play names the route's button afresh.
- `editing-changed`, which the editor says as editing turns on or off, on which the planner drops the refusal its strip shows, the sound plays nothing for a pick while editing is on, and play takes the flat view while the ball is on the level being edited, and the game's eye again after.
- `drafts-moved`, which the editor says with the ids it moves drafts from and to, on which the planner moves the routes it keeps for those drafts to their new ids.
- `play-changed`, which play says as the ball is put on the map or taken off, on which the editor ends editing and the disc's bar is disabled.

### How the page is wired

A module of the page declares as it is imported, and whatever it has to register, subscribe or set as the page boots it does in a function it exports, named `wire…`, so that the order the page is wired in is a list in `js/main.js` and never the order the import graph happens to be evaluated in.

`js/main.js` wires the page in two parts:
before anything is awaited it calls the wiring function of each module of the plain viewer, stands the sidebar, restores the switches and wires Settings, and once the data is in it wires what reads the data, the release buttons, the switches, the planner and the sound, then the entries that load the editor and play, and last the community levels' fold.

A layer that loads later is wired by its boot, which `js/main.js` calls on the layer once it is in and which calls the wiring functions of the layer's own modules:
`bootEditor` behind the planner where the boot waits for the editor and as the editor arrives otherwise, `bootPlay` as play arrives, and `bootCommunity` as the community layer arrives, which on a link to one of its levels is with the data, ahead of the second part.

The order of the calls is behaviour:
listeners on one target hear an event in the order they were registered, so the calls are the order the modules answer `level-changed`, `atlas-loaded`, a key and the rest in, and the order each seam's list is filled in.

Nothing derives that order from what each module needs:
the first part's order is the one the import graph once evaluated its modules in, and no order within it is known to show, since two of its modules that hear one event each answer it over state of their own.

The order is known to decide three things on the page, none within the first part.

- `wireRelease` leads the second part: it takes the release kept from the last visit where the link names no level, and the worlds' list, built behind it, is titled as that release has it.
- `wireCourse` follows `wireDisplay`: the planner listens on its own switch and on the reset beside the switches, and reads there the state their own listeners, registered first, have just set.
- The segments at a link's tail are written in the order their modules registered them, the release's segment and then the route's segment, with a carried level's own segment behind them where the community layer arrived after the boot and ahead of them where the page opened on its link;
  a link is read by the shape of its segments, in any order.

What a module does as it is imported is declare and look things up, none of which changes the page:
a handle on a static element through `$`, a canvas's context and a canvas of its own, a media query, the hash the page opened on, a collator, a set or a table built from the lattice.

`js/format/sectors.js` fills its three tables in loops as it is imported, as a reader or writer may, reaching no page.

A primitive with nothing to hear until it is first used wires itself on that use and has no function for the boot to call:
`js/viewer/ui/dialog.js` its key trap and its popstate listener as the first dialog opens, `js/viewer/ui/keycap.js` its keyup and blur as the first cap is lit, and `js/viewer/ui/audio.js` its visibilitychange, pagehide and statechange listeners as its context is first made, and its listeners for a press on the window whenever sound is wanted of a context it has made that is not running.

`wireSound` stands in the second part, after `wireDisplay` and `wireCourse`:
as it is wired it reads Sound effects as the restore left it and whether the browser can sound, to press the speaker as the switch stands and, where the switch stands on, to keep the context awake and to wait on the shown world's textures, behind which it fetches the bank ahead.

It reads the sound table of the disc shown only later, in what it hears, from the first level's `level-changed` on, and as it fetches a bank, so of the order it needs the restore ahead of it and the reading of the link behind it, and nothing of where `wireRelease` stands.

It hears the switch's `show-changed`, which the switch's own listener says once it has set the switch, so its place by `wireDisplay` decides nothing.

Off the page its place decides one thing more:
`warmOthers`, wired after it, hears `atlas-loaded` after it, and with the switch on as the page opens each queues a fetch for the page's idle as the shown world's textures land, so the bank is asked for just ahead of the first of the other worlds' textures, both at a low priority, which no visitor meets.

### Loading the editor and play mode

`js/editor/editor.js` and what it imports, pako included, load when a level of your own is first made, opened or linked to, or when this browser already holds one, after the map's first frame unless the link names one of them, which waits for the editor, and never on a plain visit, which carries the editor's markup and styles alone.

Play mode loads the same way, under `js/play/`, when the ball is first asked for by its key, the corner's button or a block's panel, and never on a plain visit.

The community layer's `js/community/community.js` loads when a link carries a level, with the data where the page opens on such a link, so the level is decoded before the first link is read, and on the hashchange that brings one, after which the link is read again once the level is decoded, the last link asked for winning where another arrives within one decode;
it never loads on a plain visit, nor for a link to the shared slot that carries no segment.

The same module loads for the community levels, when their fold is first opened or once the map has drawn where the fold was left open, and with the data where the link names one of them, `#COMMUNITY/17/...`, which waits for the index as a carried level waits for its decode;
a module that could not be fetched is said in the fold and fetched again at its next opening.

### The ball's motion

`js/play/ball.js` is the ball's motion, pure and testable without a page, one game frame at a time by the executable's rules, in two halves a caller may come between, the pad read into the ball's requests and the frame run from them.

The frame run clears the last frame's landing as it begins.

The frame run says, on a landing on a block, the speed the ball came down at along the normal, which a landing on a platform leaves unsaid.

The frame run lays a landing on a block the ball's radius off the face plane nearest the centre once it has lifted the centre its radius along the normal, as the game does, so a centre that lands deep in a block is laid inside it and dropped on the frame after where no block lies under its cell.

On a face whose normal points the positive way along its axis the frame run stands a centre that lands that deep on the block's face, where the game's lay would hold it inside the block ([motion.md](motion.md)).

The frame run says a hop's end on a block, and what the ball met where it throws a jump back off a wall, or off a way that differs, and where a block above drops it.

The frame run holds the ball's state, its move and its landings still while the ball is frozen, a ramp, the look and the spin going on.

The frame run drops a ball at rest, or one rolling between the roll's bounds, where its last read of the cells found no block under it, which is the frame after the block has gone.

The frame run tries the landings after its move step, by the state the frame has left, so a ball it drops at rest, rolling or at a hop's end is landed on the frame it drops, a platform tried before a block, and the words it leaves for the next frame are read before the landings, about the centre where it stood.

The frame run's roll runs on past its drop, the speed the drop put at nothing growing by the roll's gain and the centre moving on by it, as the game's roll does.

The frame run rolls on over an edge beside a neighbour where the probe says the block under is slick.

The frame run holds a rolling ball on a block its last read found brittle short of its free edge, the forward request and the speed dropped from the table's progress and the centre set back from its further mark.

The frame run comes down on a platform's body before a block where the probe names one a block under its centre, riding it, its position kept relative to the platform and the platform's own blocks all the probe calls solid while it rides, so that it never drops off one, and leaves the platform by the forward jump or the hop alone, its position in the level again where the probe names the platform after this frame's move.

The frame run carries a hop that leaves a platform by the step the probe names the platform taking this frame, added to the centre each row.

The carried hop's rows under the table's catch try that platform alone, on its body or against its end and never on a block, and the frame run says of the ride a landing there starts that it is a ride again.

The frame run stands a hop's end on a block alone:
where the rules have a ride and the probe names a platform at the cell under the ball's cell, whatever the probe calls solid there, it drops the ball as over nothing, and the frame's landings try it for the platform.

The frame run lets a carried hop go where the hop's end stands the ball on a block, where it drops the ball once that frame's landings have run and ridden nothing, under a block above, whose drop falls uncarried, and at a jump's start.

The frame run lays the centre the height a caller gives off its face as a hop starts where the ball rides no platform, as the Japanese disc's hop's start does, and lays nothing where none is given.

`js/play/ball.js` measures a carried hop's height for the shadow off the platform's own block under it, in the platform's frame, so the shadow holds where the hop runs a step ahead of the body as it is drawn.

The frame run drops a jump or a hop under a cell over the ball the probe names a platform at where the centre lies within the end landing's slack of the platform's body along its run, whatever the probe calls solid there, and under any other cell over the ball the probe calls solid.

The frame run measures the centre in its cell once its state has run and again where a landing lays it, as the game does, and tries the block above only where the measure along the normal has risen by nothing or more since the last, setting the ball back by twice that rise, so a hop or a jump is tried at no rise, on the frame its centre drops back out of the cell over its own, and on the frame a centre that held hops have sunk crosses down into the cell of the block under it.

On those last two frames the frame run reads the cells ahead of and behind the cell the centre has just left as on any other frame, from the wall's progress and to the ball's radius, so the eighth held hop throws a ball down through its floor where the ball rests that far along its cell before a block at its level, and a hop turned in the air throws one that stands as far off its cell's middle beside a block one above its level, as the game's instructions do ([motion.md](motion.md)).

A bounce off a wall starts the ball's fall at the bounce's speed only where that measure has risen since the last, and leaves the fall's speed as it stood elsewhere, as the game's bounce does.

The frame run tries a jump for a wall, and for a way that differs, only where the centre's progress has changed by nothing or more since the last measure, and a bounce sets the ball back by twice that change and drops it at the change reversed, as the game's bounce does, so the first frame of a jump off a platform reads the change against the measure the ride took on the platform, and a way stands through a frame the wall is not tried on.

The frame run marks the ball as the forward jump or the hop leaves a platform and drops no jump under a block above while the mark stands, the hop's test for one, the wall, the landings and the fall as they were, until a jump's end lands the ball on a block, which clears it, a landing on a platform there leaving it standing.

The frame run throws a jump back as off a wall from the wall's progress where a way a caller set differs from its heading and clears the way where it lies along.

The frame run reads a skip the table has none of as no skip, the arc's count falling to nothing by one, and a hop's fall start the table has none of as the last frame's change along the normal, the height of the row the hop reached less the row before it, as the game reads their absence.

The frame run leaves a lost ball where it fell, saying so.

The frame run tells the probe the ball between its state and its move step, where the game reads the cells about it.

A caller may place the ball at rest on any face, its ramp and its look gone, and it keeps the body's turn as a rotation of its own in the world, turned about the side by the spin and straightened each frame, which a turn in place, a wall and an edge leave where it stands while the frame turns under it, the edge's arc turning it a frame behind, and which placing lays aligned again.

Placing the ball clears the mark of a platform's leave, and placing it with the body kept, as a teleporter's send does, keeps the mark as it stood.

`js/play/landings.js` is the ball's landings and its ride, pure too:
the landing on a platform, on its body or against its end, and else on a block, the drop under a block above, the ride a landing on a platform starts, a ride again on the platform a hop's carry names, and its end, by the forward jump or the hop, which mark the ball as having left, or as a caller asks.

`js/play/landings.js` also tries a platform's landings alone, on its body or against its end, through `aboard`, which is all a carried hop's last rows try.

`js/play/landings.js` picks the landings the frame run tries by the state the frame has left, through `landings`:
the jump's landings, a platform or a block in the arc's last rows, the wall and the block above, the hop's landings, a platform alone in its last rows and the block above, and the fall's landings, a platform and then a block, and the hold off a block at the ball's level where neither takes it.

`js/play/measure.js` is what the ball's motion and its landings both read, pure too:
the ball's states, the cell a point of the ball lies in, its centre in the level, with the platform's travel added while it rides one, how far into its cell the centre has come along its heading, its side and its normal, the game's measure of the centre in its cell, with the measure along the normal's rise since the last, the centre laid at a progress into its cell along the heading and off the face plane nearest it along the normal, the jump's rows as the long jump's word scales them, and the vector arithmetic they rest on.

`js/play/ball.js` hands on what the modules over the ball read of those two, the states, the measures and `alight`, so they import the ball's motion from one module.

### The level as play holds it

`js/play/world.js` is the level as play holds it, pure as well, the lattice's words and kinds by cell, the faces' types, where each pickup stands with its points and the angles the draw gives it, the devices, the crumbling blocks, the platforms, the blocks a level with no key counts, what travels and the dice, laid once from the level and its index, and the count of the captivators' moves, which the rules step.

`js/play/world.js` is the probe the ball's rules ask of it, which answers the lattice as the last frame's step left it, the one the frame drawn before showed, as the game's read of the cells about the ball does, a vanishing block there on the frame after each it is drawn there, a block that has gone never and a platform's body where the platform stands now, its home cell empty while it is away, and names a platform at every cell of its run, wherever its body stands, the later record's platform where a draft's runs cross, with how far it has carried it, and what the ball stands on by the game's own word.

`js/play/world.js`'s probe names a platform by its key too, through `carrier`, with how far it has carried it and the step its walker took this frame, which is what a hop the platform carries is carried by.

`js/play/world.js` lays a platform's run as the loader fills it, from the record's two ends and its count of blocks through `cellsAlong` in `js/format/lattice.js`, which the editor's checks lay a run by too, and the run names the platform to the landings, the test for a block above and a hop's end alone, an empty cell of it neither filled nor solid.

`js/play/world.js` gives the frame of the game's draw a run's frame stands at through `drawnAt`, the frames the game's first read comes after play's first read added from the run's `opening`, by which the probe, the hazards, the contact walk, the sounds and the frame drawn read what the draw steps, and `frameShown` is the last frame run, at that frame.

`js/play/world.js` holds the store the contact walk keeps an orbiting pickup's angle in, empty as the world is laid, so a run, a run started again and a level laid again under a run each count the angle afresh from the level's first frame, and nothing the frame draws, before the ball stands on the level or while it does, is kept in it.

`js/play/world.js` is what the ball has taken and marked, each mark with the frame it is first drawn on, the blocks breaking up with the size of each, and the blocks that have gone.

`js/play/world.js` is the index the frame draws, the level's own index less what is taken and the blocks gone with what stood on them, carrying the marked blocks with their frames and the blocks breaking up with the size of each as it stands, and, until the level's outcome stands, less the starts, whose ball the ball on the level is, the start the game takes leaving the clock's own marker where it stands on one.

### The game's frame

`js/play/rules.js` is the game's frame over the ball's motion and the level as play holds it, pure too, one game frame in the order the executable runs it:

- The screen's shake stepped, which the game's loop draws before the level's routine, and which is all the frame runs once the outcome stands, the draw's part going on in the ending's view.
- The level's clock.
- The guard a level that follows an ending opens with, counted in the modes the disc shown counts it in.
- That guard cleared, in a mode the disc shown does not count it in, on the frame after those the opening holds where the ball stands off a boost button and Cross is up, without a read of the pad, as the game's input routine, which runs only with the ball off a boost button and first on the frame after those its fly-in holds, tests the guard before it asks whether the ball is live, which it is not yet.
- The wait that holds the pad off and clears the ball's requests.
- The pad read, a press a key held now and not on the frame before, whose word is kept whether or not that frame read the pad, as the game's loop keeps it.
- The walkers stepped on the game's draw's frames and the captivators' moves counted, except on the frames the opening holds them.
- What is under the ball on the ground, the block a level with no key marks or the exit the ball leaves by with no key left.
- The pills' words run down.
- The devices under the ball and a riding ball's travel taken afresh from its platform's travel.
- The ball run, reading what it stands on where the game does.
- The screen's shake started by a block landing at the fall's top speed, with the ball's `fall.shake`, along the screen's y axis alone.
- The ball's contact with what stands about it.
- The endings, with a run's start, its start again after an ending and the return of a lost ball, the game carried through the start again.

The module has every count and threshold read from the motion table, the clock's fill from the rules of the disc shown, Hold to hop's choice from the run, and no wall clock and nothing of the page's state in it, so a run of pad words replays frame for frame.

`js/play/rules.js` ends the lethargy pill's screen with the level:
a frame that writes the outcome clears the screen's mode and its fade last, once the draw has stepped them, as the game's loop clears the mode word on an ending's first pass, so the pill's take, the pill's end and the draw's step that follow an outcome written earlier in the frame all run first.

An outcome written between frames, through `end`, clears them at once.

`js/play/rules.js` keeps what that clears in the run's words, and `revive` puts it back where the ending it undoes had been written, so a death Forgive undoes leaves the pill's screen as the frame of the death left it, and a countdown undone, no outcome written, puts nothing back.

`js/play/rules.js` answers through `undoable` whether a death the frame just run began can be undone, its caller saying which endings can be:
not where the frame left standing an ending that cannot, so a frame that ends by time ends whole.

`js/play/rules.js` holds a run's opening to the game's opening under the fly-in through `openingOf`, which runs the game's countdown frame by frame under the flight's table and play's countdown under the start's wait alone:
the walkers, what is under the ball, the pills' words and the devices stand on the frames from the opening's second frame to short of the frame before its first read of the pad, which the run keeps as its `opening` and `holds` answers for, so that by that read the platforms and the captivators have run as often as they have in the game by its own read, and a Simon room, which opens with no flight, holds nothing.

`js/play/rules.js` holds the contact walk on the frames of the opening the game's ball is not live on, which `openingOf` follows through the game's and play's countdowns as the run's `asleep` and `wakes`, so the walk runs on a run's first frame and from its first read of the pad, as the game's walk runs on its first frame and from its own first read after the fly-in.

`js/play/rules.js` keeps in the run's `opening` the frames the game's first read comes after play's first read as well, none in a Simon room, and lays the walkers at the game's frame they give as a run starts and starts again, so what the draw steps stands at the game's frames from the first.

A run's clock starts where the game's clock stands at its first read: as the run starts, the frames the game's read comes after play's read are ticked off the fill.

Nothing is ticked off on a clock face or in a Simon room, where the clock stands, and the ticking stops a tick short of running out a clock the flight would run out.

`js/play/rules.js` starts a run with the ball on the station it is put on, where Play from here puts it, before it reads the cells the clock face is judged by, the run keeping the level's start, or the station a level with none stood the ball on, as where it starts again.

A run started again after an ending takes such a station too, as `restart`'s `put`, where Play from here is pressed while the ending stands, so the clock face is judged under the ball there as it is where the press starts play.

A run started again opens with the guard set unless its caller turns `restart`'s `guard` off, and then opens with the guard clear, as a run entered opens.

A run started again with the guard off, on the station and with the heading, the fruit word and the choice of Hold to hop an entered run began with, plays that run's pad words as that run played them, frame for frame, outside the Simon rooms and where the circuits stand as that run found them.

`startRun` sets the guard where its caller turns its `guard` on, so a run can open as one started again opens with no run before it.

A run is laid with the fruit word its caller names as `fruit`, to `startRun` or to `restart`, whether or not a game stands, its fruit lying as the level's records have them where the word named is null;
where its caller names none the word is the one the game carries, and null with no game.

A run keeps the fruit word it is laid with as its `fruit`, and `relevel` places the fruit by it, so a level laid again under a run keeps the fruit the run was laid with.

`js/play/rules.js` lays the level again under a run where a level of your own is edited with the ball on it, through `relevel`:
the world laid anew from the edit, its walkers laid as the level's start lays them, at the game's frame the run stands at, and the captivators' moves counted afresh, while what was taken, marked, broken and gone stands where it still names the same thing, the ball rides on where the edit took neither its platform nor the block of the platform's body under it, a carry by a platform the edit took away is dropped, a hop the platform still carries is moved by the platform's change of place, its saved centre with it, as a riding ball's travel follows its platform, the opening's hold and the clock run on as they stood, and the keys and the blocks left are counted again.

`relevel` sets a riding ball down in the level where it stood, the carry a hop that rode the platform again left it cleared, where the edit took its platform away or the probe no longer calls solid the block the ball holds under it.

`js/play/rules.js` tells the route's driver and the frames that run with Motion off whether the guard waits, standing in a mode the disc shown does not count it in, so that only a frame with Cross up clears it, the frame after those the opening holds or one that reads the pad.

`js/play/rules.js` reads the jump, in the arcade and for the Simon rooms' latch, by a new press of the face buttons the table's `jump.pressed` names, through `pressed` in `js/play/game.js`, and hands the ball the height its hop starts from as the table's `jump.laid`, where the table has them and the run's `hold` is off, which `js/play/play.js` sets from the Hold to hop switch as the run starts and again as the switch turns, and which a start again carries on, so that turning it takes effect from the next frame.

A run started again takes the choice its caller names as `restart`'s `hold` in place of the one carried on, and `startRun` takes one named as its `hold`, off where none is named.

`js/play/rules.js` tells the route's driver too whether the coming frame asks a new press for the jump, through `asksPress`.

`js/play/rules.js` answers through `readsHold` whether Hold to hop's choice changes a run at all:
its table has a jump of its own for the choice to stand down, a new press asked for or a hop laid, as the Japanese disc's table has and the US and PAL discs' tables have not.

`js/play/rules.js` tells the route's driver whether a turn held on presses once alone, through `pressesOnce`:
the table of the disc shown counts no repeat for a held turn, as the Japanese disc's table counts none.

`pressesOnce` answers by the table alone, so in a Simon room under the Japanese disc's table the driver gives a turn as a new press too;
play takes a room's turn held under every table, so there the turn is taken a frame later at most than a turn held on would be.

`js/play/contact.js` is that contact, pure too, the walk over the cells about the ball that takes a pickup within reach of its centre, each type by its own case, the key count, the last key's opening of the exits and the hourglass's turn of the clock by the disc's rules among them.

`js/play/contact.js` places a pickup that circles through `orbit` in `js/viewer/motion.js`, handing it the world's own store and the level's first frame to count from, so the walk finds the pickup at the same place on the same frame of every run, whatever the map has drawn of it.

`js/play/hazards.js` is what that routine runs under and about the ball, pure too:

- What harms it, a lit beam in its own cell by the last frame's read of the cells about it, on the ground or in the air, fire under it on the ground, heating it a frame and by the landing's measure on the frame after a landing, and cooling off fire, acid on the ground, the spikes, and the moving spikes on the frames the table says their flag held the deadly value, read as the game's hazards read it, what the last frame's step left, each death the countdown the game sets, with its ending and its wait and the type of the thing that caught the ball where a thing did, the ball frozen and marked where the game freezes and marks it and its speeds dropped where the game drops them, refused while a wait runs or the invincibility pill stands, with the burning ball's swell and the acid's melt growing in the wait's slot.
- The arrow under the ball, on the ground or in the air, whose way is laid from its facing as the start's heading is and which drops the forward request where the ball's heading differs from it, the strip told where the ball is at rest, the way standing for the jump's wall test while the ball is in the air over an arrow and cleared on the ground.
- Ice under the ball, which makes the forward request and drops a turn's request on every frame and on the ground cools the heat by the chill and grows the cold, set back past its top, the cold waning off ice.
- The crumbling block under the ball on the ground, scored while its word is whole and written broken on every frame, and the frame's last part, where the game's draw runs the crumbling blocks, which breaks a broken block, starting the screen's shake afresh with the table's figures, shrinks a breaking one a frame, keeping its size for the frame to draw it at, and empties its cell as the size goes negative, so that nothing stands or rolls on it and the frame draws it no longer.
- The captivators' hit test that follows the routine every frame the pill does not stand, over each walker where the rules have stepped it and each other entry where the loader stands it, the corkscrew's point risen with its bounce as the captivators' moves have stepped it, which the frame draws, a ball rolling under it while it is up and a jump over it caught then, from the ball's position words as they stand, so that a ball riding a platform is caught by nothing, as in the game, which catches the ball over any countdown but its own countdown, the captivators standing while it stands.
- The switch thrown as the ball comes within the table's band of its middle along and across, which turns its circuit over through the map's own presses as the panel's button does.
- The teleporter that is on counting its frames while the ball stands within its band, the wait held and the ball's requests cleared, and then placing the ball at rest on the face its slot names, facing as that teleporter does.
- The marker that keeps a device from acting twice in one visit, cleared where the ball has left the middle by more than the table's reach, read between the ball's state and its move step where the game reads it.

`js/play/game.js` is the game's words, pure too:
the mode a level is played in and where it stands in the game's count, the run's total and its fruit, settled on the frame an ending stands, whether the disc's end screen calls the ending perfect, the slot the game loads next, and the Simon rooms' match, its rounds, its two players' turns and points, the room it goes on to and the moves the rooms read from the pad, pack and hold to the sequence.

`js/play/game.js` is the jump a new press of the face buttons asks as well, a press made in the air kept for the first frame out of it, where a button held asks it, which the arcade's reading and the rooms' latch share.

`js/play/passes.js` is the draw's passes, pure too:
the lethargy pill's screen, its mode moved on and its fade stepped as each pass ends, the effects' rows, each burst a pickup or the teleporter starts drawing the row of its frame count and a world effect's light in the colour its particles sum to, the flash a send and a level with no key start, waning by its step as each pass ends, the level's flash waned as it starts through the passes the game's draw runs before the run's first frame, the blanks the frame loop waits before a pass while the pill's screen or the teleport's flash stands, the view's roll by the pill's word, the invincible ball's glow by its counter, and whether every invisible block is seen, while the sunglasses' word stands and in the on spells of their blink.

`js/play/passes.js` also paces a draw's passes on the clock `pace` makes, which holds the blanks owed:
`clocked` owes it the blanks a draw's time brings, and `due` answers whether they pay for the draw's next pass and takes the pass off them, once they reach the blanks the pass waits, and a share of a blank sooner where the pass is the draw's first or the draw's own time, less what its passes have taken, comes within that share of what the pass waits.

The screen's shake is among its words too, which a break and the thud landing start with the table's figures, its timer losing one a frame and its shift along each axis of its mask drawn from the game's dice, the draw less the magnitude times the timer over the frames added to the display's origin, the sum clamped at nothing and the origin taken off again, let go as the timer passes nothing.

`js/play/sounds.js` is the game's sounds in play, pure too:
each frame's sound calls, made from the frame's events and the run's words as the game makes them for every moment heard at the ball, a landing on a block only on a frame the game's ball is live on, which `awake` in `js/play/rules.js` answers for as it does for the contact walk, with no teleporter's mark and the start's guard down, and the level's start as the run's sound is made, in the arcade's mode alone.

`js/play/sounds.js` sounds the clock's last seconds after the moving spikes and ahead of the cut on the outcome's first frame, the endings and the game's end, from the run's clock weighed against the clock it kept the frame before, which a run starts at its level's own start, each tick tagged and its volume grown by the table's figures, and none once an outcome stands.

`js/play/sounds.js` keeps the game's voices in the game's frames:
a call takes the first free voice for as long as its sample sounds at its note's rate, none where its number takes no sample or no voice is free, and a voice is freed the reaper's passes after its sound ends, the time on by the blanks each frame waited, every count read from the motion table's sound and the whole made afresh with each run.

`soundsOf` makes that whole for a run past its first frame too, as where a replay has run the run on unseen:
every voice free, neither the level's start nor a hum of the platforms' runs before the first frame called, what the next frame reads read off the run as its last frame left it, and the crumbling blocks the run's world holds as breaking up kept as having sounded their break, so one that breaks on under the ball sounds none.

`js/play/sounds.js` keeps fire's count and ice's flag as the game keeps them, from the word for what the ball stood on as the frame before left it, on the frames whose hazards run, calling and cutting each loop under its tag, and cuts every tagged voice on the outcome's first frame, a cut voice sounding on until the reaper's passes the table gives silence it, its entry free at once or with its silence as the table gives, so a call made after the cut may take it.

`js/play/sounds.js` sounds the endings the table ships after that cut, by the outcome's code, a way out perfect by `perfectOf` in `js/play/game.js` over the levels of the pack the run's sound is made with, and a Simon room's wrong move ahead of the frame's other calls as its verdict becomes the room's ending, calling nothing where the table ships them null, as the US and PAL tables do.

`js/play/sounds.js` sounds the game's end on every disc where a death on an ordinary level of the arcade has put the run's total below nothing, counting the ending's passes from the outcome's first frame and calling on the one `overOf` gives from the table's count, fade and lag, the pass `fullOf` gives the fade's full on before it.

`js/play/sounds.js` sounds what moves from what travels as the rules step it, ahead of the hazards' calls:
a platform's hum by its dwell, the fast star's whirr by its sway's angle, the corkscrew's landing by `lands` in `js/viewer/motion.js` over the captivators' moves and the wandering ball's dash by the frame its walker keeps for its shake's end, the captivators standing while a catch's ending stands and nothing of it while the opening holds the walkers or once the outcome stands, a hum the routine's runs before the first frame call called as the run starts, from where the platform stood less the vector the load hands the routine, and each other heard from the ball's centre as the frame began, a platform where it stood as the frame began, before the rules stepped it, the fast star where the frame's step laid it, and a platform followed on the frame it arrives on before its cut.

`js/play/sounds.js` sounds the moving spikes after the calls of the frame's events and ahead of the clock's last seconds, on the game's frames of their cycle the table gives their phase, heard from the game's view, which it builds through what the caller hands it with the frame on a frame they sound alone, and none while an ending's view turns.

`js/play/sounds.js` keeps the run's world and tells a level laid again under the run, as `relevel` in `js/play/rules.js` lays it where a level is edited with the ball on it, by the world a frame finds being another:
on that frame it cuts every hum left uncut, each platform laid afresh, so a platform the edit took away, or whose record it moved, leaves no hum behind, and lays the moving spikes it sounds again from the level as it now is.

`js/play/sounds.js` reads a frame's ending as none where its caller says the ball is spared it, an ending Forgive is to undo:
it makes no cut, calls the clock's tick where one is due and keeps no outcome, so no call of the frame after is passed over for an outcome kept.

`js/play/sounds.js` takes afresh through `restood`, which its caller calls once the ball stands again between two frames, by `revive` or `stand` in `js/play/rules.js`, what the frame to come reads of the ball as the frame before left it:
the outcome, whether a captivator holds it, the word for what it stands on, whether it is in the air and its centre.

Through `restood` it takes afresh the pill's screen's word and the blanks the frame to come waits too, the frame's sound having read the screen cleared before `revive` put it back, and on a frame whose ending the ball is spared it marks the clock's tick by the word the frame's end cleared.

Told through `restood` that the ball was spared a death, `js/play/sounds.js` calls no catch for a death on the frame to come, so a ball put back where it dies again on every frame sounds the catch of its first death alone, and a catch again only for a death that follows a frame with none or a ball put on a face.

`js/play/sounds.js` marks each voice it calls as sent to the reverb where the lethargy pill's mode word stands as the game's call reads it:
as the frame found it for the ball's routine's calls, standing from the pill's take on in the contact walk and for the moving spikes, and as the frame leaves it for the clock's last seconds, the endings and the game's end, the voice keeping the mark for its life.

The frame a level's outcome is written on leaves that word cleared, by `js/play/rules.js`, so the endings and the game's end are never marked.

`js/play/sounds.js` gives every call the sides the sound call gives it from where it is heard, the zero vector for what is heard at the ball, and a follow sets a voice's sides again, halved, a call that comes out silent taking its voice all the same.

### Pad words

`js/play/drive.js` gives pad words per frame, pure too:

- The keys as they are pressed, each press down on a frame of its own and read up for a frame first where the frame before had its key down, so that no two presses read as one key held on, a key down as a frame that does not read the pad runs sampled by that frame as the game's loop samples the pad on every frame, so that it is no press when the pad is read again, and a key tapped over such frames, which the game never sees, kept for the first that reads the pad, one a key.
- A planned route followed, which reads the ball's block, face and heading off the ball each frame and, with the ball at rest and no turn asked or running, asks the turn the route's next step wants, by the shorter way, or the roll, which it holds while the ball rolls and the step on from the station it has come to is a roll the way it heads, so the ball rests only where the route turns, jumps, leaps or ends, and is done at the route's end, at a leap, which no roll or jump follows, a roll or a jump the lattice as it stands no longer allows counting as one, as the planner draws it, read through the probe the rules ask of the level, or where the ball stands on none of the route's stations.
- A turn the route makes where the rules say a turn held on presses once alone, with nothing in the turn's place on the frame after it did not take, so that the frame after gives it as a new press:
  a turn first given to a frame that does not read the pad, as through a level's opening, or after a frame whose word held the same turn, is no press, and held on would never be one.
- A jump the route makes, Up and Cross together for the one frame that takes the ball off its station from rest, with nothing in their place on the frame after they did not take while the guard waits, so that a frame with Cross up clears it and the frame after asks the jump again.
- A jump the route makes where the rules ask a new press for it, with nothing in place of Up and Cross on the frame after they did not take, so that the frame after gives them as a new press.
- A jump the route makes judged as play makes it, the blocks over the ball's cell and over the cell ahead read as empty where a platform's leave has marked the ball, since from a station's middle no test of the jump meets them but the drop under a block above the mark spares, so it takes a jump the planner's search, which knows nothing of the mark, draws as a leap.
- A step the route makes off an arrow against its way, a roll or a jump, counted as a leap, by the way `arrowWay` in `js/play/hazards.js` gives for the arrow under the ball, against which the hazards drop the forward request on every frame, so that Up held there would roll nothing and Up and Cross would hop the ball where it stands.

A driver, the route's follower or a replay, is asked for its word before each frame, handed the run, and, once the frame's events are answered, whether it is done, handed the run, the stops of the way the ball has come and whether the map's presses hold a press the run did not make;
the route's follower reads the run for its word and nothing to answer whether it is done, and a replay's driver can be told between frames, through its `reached`, that its run was reached from outside.

`js/play/recording.js` is a run's recording, pure too:
the log of the pad word play hands every frame of a run from its first, the recording a log gives at a moment, a recording's bytes with their reader, the driver that replays one and watches the replay, whether a press to replay one asks first, the frame a replay goes on from, the stops a run's events make on its way and the rests it keeps, a recording run again without the page, the trial that says whether one still plays as it was kept, and the frames a replay runs unseen.

A log opens with how its run began, read off the run before its first frame through `logOf`, since two runs that begin differently differ from their first frame:
the station the ball stands on with its heading, whether the guard is set, as a start again sets it, the fruit word the level is laid with or none, Hold to hop's choice, and the id of the disc, which its caller hands it.

No log is kept of a run in a Simon room, whose round depends on the match carried into it, nor of one whose beginning the bytes cannot spell.

A log takes a frame's word through `take` as the four keys of it the rules read, Up, Left, Right and Cross, a frame at a time from the run's first frame, and holds the words as runs, each a word and the frames it held, counting the bytes its recording takes as it grows.

Those four are all of a word a rule reads while the word holds none but the keys of `PAD` in `js/play/ball.js`:
no rule reads Down, and the three face buttons the Japanese disc's table names besides Cross in its `jump.pressed` are no keys of the map's pad, so a driver that gave one of them could hop the ball on a frame the log holds no press for.

A log is cut once, with why, a word of `CUT`, and takes no word after:
by its caller through `cut`, where something that is no pad word reaches the run, by a word for a frame that is not the one after the last taken, and by the word that would take its bytes past their cap or its frames past their ceiling.

The cut keeps the closing handed with it, the stops the run has made and how the last frame left the level, so a recording given after the cut ends at the cut and closes as the run stood there.

A log counts the presses its run makes of each circuit, through `flipped`, and `turnedOutside` answers whether the map's presses turn a circuit otherwise than those turn it, each circuit's count odd or even, since whether a circuit is turned is all a run reads of the presses and all the map keeps of them when it settles them.

A log notes as `pressed` that its run was handed one of the four keys, by any word `take` is handed that no replay gave, a word handed after the log's cut among them, since a run whose log was cut before its first press still holds the presses made after.

A word `take` is handed as one a replay gave, by `logged` while a driver that replays has the ball and by `runOn`, is no press, since a kept run replayed holds nothing that starting the level again would lose.

`logged` and `severed` are `take` and `cut` as play makes them, over the level play holds:
`logged` writes the word of the frame the run comes to, cutting the log first where the presses it is handed hold one from outside the run, and `severed` cuts the log for the reason named, each closing a cut by the stops of the way the ball has come, the station it began on among them, and by the outcome as the last frame left it.

`recorded` gives the bytes of the recording play's level gives at a moment, `pack` of what `recordingOf` gives closed by the stops of the way the ball has come and the outcome as the last frame left it, and nothing where the level keeps no log;
that is what Keep hands the planner with the way.

`begins` answers whether standing the ball on a station leaves a log's run as it began, which it does before the run's first frame on the station the run began on, heading as it began.

The recording a log gives through `recordingOf`, sharing nothing with the log, is how the run began, the runs taken and a closing of two numbers:
the stops the run has made, which its caller counts, and the outcome's code as the last frame left the level, nothing while the level goes on.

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

The bytes are no longer than `RECORDING_CAP` in `js/viewer/walk.js` and run no more frames than the module's `CEILING`, and `pack` answers null for a recording it cannot spell within them.

`unpack` answers null, and never throws, for what is no bytes, for bytes past the cap, of a version it does not know or cut short, and for bytes out of shape, which is whatever `pack` would not have written:
a cell off the lattice, a face a block has not, a disc's id of other letters, two runs running of one word, a count not in its shortest spelling and frames past the ceiling.

So a recording `unpack` reads is one `pack` writes back as the same bytes.

`unpack` keeps a run as a run however many frames it holds, and the replay walks the runs, so nothing lays out a frame apiece.

`replayDriver` makes a driver of the shape `js/play/drive.js` gives its drivers, which gives the recording's word for the frame the run comes to and nothing past its last frame.

That driver is done once the run has run the recording's frames, in a word of `REPLAYED`:
`kept` where the level then stands as the recording's closing left it and `stale` where it does not, and `stale` before that where the level has ended on an earlier frame.

Made over the stations of the recording's route and handed the stops of the way the ball has come, the driver watches the stops as well:
it is `stale` at a stop the route does not have next, each stop held to the route once, and at its last frame where the way holds another count of stops than the closing, `stale` on any frame its caller says the map holds a press the run did not make, and `stale` on every frame after its caller tells it, through `reached`, that something else that is no pad word reached its run.

The driver says of itself, as `replays`, that it replays a kept run, by which play knows it from the route's follower.

The driver also says, as `from`, the frame of the run its replay goes on from, which its maker hands it and which is nothing where the replay begins at the run's first frame;
it gives the word of any frame it is asked for, the frames before that one among them.

`asksTwice` answers whether a press to replay a route's recording is to ask first:
the route carries a recording, the level play holds goes on with no driver on the ball, and its run's log is `pressed`.

`stopAt` finds a station among a route's stops, the first of them, short of the last, that is that station, by its place in the route, which is where following by the stops begins and where a replay goes on from.

`onwardFrom` answers the frame a replay goes on from, given what the trial's re-run answered, the route's stops and the level play holds:
the frame after the one that first brought the run to the stop the ball rests on, as `stopAt` finds it, and the run's first frame where the level has ended, where the ball moves or rests on no such stop, and where the re-run made no such stop or made it on its last frame.

`stopOf` reads the stop an event makes on the way of the run whose frame has just said it:
for a stop the ball has come to, rolling or landing, the station the ball stands on as the frame left it, and for a teleporter's send the station the ball is sent to, which a leap joins, and none for a stop the frame says again, as a ride again says its landing, nor for any other event.

`stopped` takes a station as a way's next stop, joined to the stop before by the roll or the jump that reaches it, or by a leap where its caller says so or where no step joins the two, and takes nothing where the way ends on that station already.

The way play keeps and the stops a recording run again makes are both derived through those two, so the two cannot differ in what makes a stop.

`rested` keeps on the level play holds the last two stations the ball rested on, read off the ball's rest once a frame has run, the heading the latest at each, which is what a forgiven ball is put back by.

`rerun` runs a recording again without the page:
a run of the level it is handed, with the level's index and the tables, begun as the recording's opening says, on that station and heading with that guard, fruit word and choice of Hold to hop, on circuits of its own, which `circuitsOver` in `js/viewer/data.js` gives over a map of presses nothing else holds, and stepped through the recorded words, nothing forgiven, until they run out or the level ends.

It answers the stops the run made, in order, each a station with the frame that made it, the station the run began on first with the frame before the run's first frame, so that a stop's frame and one more are the frames that bring the ball to it, and with them the frames it ran and the outcome its last frame left.

It answers null, and never throws, for what is no recording, for one the bytes could not spell and for one that begins on no face of the level the ball can stand on, as `probeOf` in `js/viewer/walk.js` reads the level, and it runs no frame past the recording's last word, which the ceiling bounds.

It hands the run and what each frame said, once that frame has run, to a function its caller may give it.

`tried` tries a route's recording where it is to be replayed, given the recording's bytes, the route's stations, the level with its index, the tables and the id of the disc shown, and answers why it is not replayed, a word of `UNFIT`, or null where it still plays as it was kept, with the recording it read and what the re-run answered, each null where the trial ended short of it.

The words, in the order they are tried, are `simon` for any recording in a Simon room, `unread` for bytes `unpack` does not read, a later version's bytes among them, `disc` for a recording kept on another disc than the one shown, and `stale` for one that no longer plays as it was kept.

A recording is stale where its run cannot begin, where the run makes a stop the route does not have next, where the level ends before the last recorded word, and where the run makes another count of stops than the recording's closing or its last frame leaves another outcome than that closing holds.

The trial judges what the re-run answered through the replay's own driver, made over the route's stations and handed the re-run's stops, frames and outcome, so the trial before a replay and the watch during it cannot differ in what makes a recording stale.

A stop past the end of a route cut at the planner's `CAP` is no difference, the route holding the first of the way's stops alone, nor is a route that goes on past the recording's stops, as a route goes on growing past a log's cut.

The closing's two numbers tell what the stops cannot:
a run whose timing has drifted can end otherwise, the ball caught or lost between two stops, with every stop it makes still the one the route has next.

`runOn` runs the run of the level play holds on, unseen, to the frame its driver replays on from, or to the level's ending where that comes first:
each frame's word, which the driver gives, is taken into the log through `take` and run through the rules, and what the frame leaves beside the run is laid as play lays it, the stops in the way through `stopOf` and `stopped`, the rests through `rested` and the blocks broken, with nothing said, sounded or drawn.

So a run started again as a recording's opening says and run on to a frame stands as a replay played from the run's first frame stands on that frame, and its log holds the recorded words to it.

### The ball on the map

`js/play/play.js` stands the ball on the map as one of the frame's travellers, built by `js/play/traveller.js`:

- It steps the game's frames from the frame's `under` hook by the wall clock, each through the rules with the pad as the keys give it, the words of a driver that follows the planner's route by its stops or replays the run it carries, the route read through an export of its chrome, added to it while one runs and the driver let go on an arrow, Space or a press of the pad, the level running while the ball rests with Motion on and only while the ball moves, a key is held, a driver runs or the guard waits without it, so that a level whose guard no count clears runs its opening by itself.
- It runs a game frame for the blanks the clock owes, up to a share of a blank before a frame is owed with the debt left owed, as `due` in `js/play/passes.js` answers:
  a draw's first frame, and a later frame where the draw's own time, less what its frames have taken, comes within that share of paying for it.
- A draw a whole count of the game's frames on from the last so takes that count however its time strays, one on a display at the game's rate, two where the page draws every second frame of that display and as many as the display's frames a draw spans where the page misses some, where a draw a hair early would take one fewer and the next draw one more;
  over time the frames run stay those the clock owes, at any rate of draws.
- It runs no game frame on a draw that brings no time, so a clock held still holds the level still.
- It keeps a log of the run in `js/play/recording.js`, begun as the ball is put on the map, and writes into it, through `logged` there, the pad word it hands each frame, whoever gave it, the keys, the pad or a driver, before the frame runs, so the log holds every frame of the run with Motion on or off;
  a Simon room keeps none.
- It cuts the log where something that is no pad word reaches the run, before the stop that thing makes is walked:
  the ball put on a face with the level under way, by Play from here or by Follow putting it on the route's first stop, a level laid again under the ball, and Hold to hop switched where `readsHold` in `js/play/rules.js` says the choice changes the run.
- A put that `begins` in `js/play/recording.js` says leaves the run as it began cuts nothing, as where Play from here is pressed while an ending stands, which starts the level again on that station and then stands the ball there.
- Any other put cuts the log even before the run's first frame, with no word taken:
  a run stood on a station need not be the run begun on it, since nothing is ticked off the clock of a run that begins on a clock face, so a log begun afresh there could open a recording of another run.
- It cuts the log on a frame that finds in the map's presses a press the run did not make, which is how a switch pressed in a block's panel is heard, there being no event for it:
  the `flip` it hands the run with its circuits counts the run's own presses in the log.
- An edit of the level and a switch of Hold to hop cut nothing once the level has ended, the run's last frame being in the log.
- Hold to hop switched where the choice changes the run, while a kept run replays, tells the replay's driver, through its `reached`, that its run was reached from outside, so the replay is done as stale on the frame after.
- On each draw, once the frames the draw owes have run, it has `curtailed` in `js/play/route.js` say where Keep is on that the kept run ends where the log was cut, so a cut is said from one place whichever path made it, a full log's cut among them, and behind the sentences of the frame that made it.
- It hands the way and the run to the planner once more, through `hand` in `js/play/route.js`, at the foot of the frame that ends the level where Keep was on as the frame began, once every event of the frame is answered:
  the ending lets Keep go among the frame's events, so a hand-over made there would leave out a stop the same frame makes after it, and the hand-over at the last stop before it holds neither the frame's word nor its ending.
- It makes that hand-over too, where Keep is on, as Follow or Replay is pressed with no driver on the ball, before it reads the route, so the route the press tries, replays or follows carries the way and the recording as they stand at the press, the frames since the last stop with them.
- Follow or Replay, pressed, lets the ball go where a driver has it, and else, where the route carries a recording, has `tried` in `js/play/recording.js` try the route's bytes on the level, the index and the tables of the run under way and the disc shown.
- Where the bytes still play as kept it asks `onwardFrom` in `js/play/recording.js` for the frame the replay goes on from, of the level as it stands before anything starts again, hands the start again of `js/play/events.js` the route, the recording and that frame, and tells the live region that the kept run replays, which the start again has written on the strip.
- Where they do not it says why, in the live region and in a toast, starts nothing again and, while the level goes on, follows the route by its stops as it follows a route with no recording, the ball put on the first stop where it stands on none.
- It asks `followFrom` in `js/play/route.js` where following begins before it says why a kept run is not replayed, so that sentence says that the ball follows the route only where it does:
  at an ending it says why alone, and where the ball would be put on a first stop with nothing to stand on it says why alone and the strip says so of that stop.
- After each frame a driver drove it has `driven` in `js/play/route.js` answer the frame, handing it the driver as it stood when the frame began, since an ending lets the driver go among the frame's events, and whether the map's presses hold a press the run did not make, which `turnedOutside` in `js/play/recording.js` answers.
- It parks the panel's presses with the view and gives the level its circuits as the game loads them while the ball is on it, and as it leaves, where the level shown is the one they were parked on, gives the presses back, and the view with them unless choosing a level, opening a link or a click on the name a teleporter's panel gives for where it leads is what leaves play.
- It hands the run the circuits `circuitsOver` in `js/viewer/data.js` gives over the map's presses, read as they stand each time, so a switch the ball throws and a press in a block's panel turn the one map, and the map a start again empties is the map the run reads from then on.
- Where a click on the name a teleporter's panel gives for where it leads leaves play, it centres the view there as it leaves, since the click's find is drawn before play hears of it, with the view still following the ball, and writes the history entry the find opened at once, which the find wrote with the view from before play.
- It draws the ball, its dust and the view's target where a platform has carried it.
- It stops saying on the strip that the ball rides on the frame the ball neither rides a platform nor is carried by a hop off one.
- It jolts the picture by the game's shake, through the shift it hands the frame, as a crumbling block breaks under the ball and as the ball lands from the fall's top speed, the hit test following the picture.
- It shows the cause of a death in red on the strip while its countdown runs.
- It runs the run's sound of `js/play/sounds.js` on every game frame it steps, the frames of the ending's view among them, made afresh as each run starts with the levels of the run's pack, handing it on each frame the rules run what builds the game's view of `js/play/eye.js`, which the sound asks for only on a frame the moving spikes sound, and hands its voices to `js/viewer/chrome/sound.js` through `voicing` on each draw, on play's own bus, saying that its frames are held while the level stands, which leaving play hushes.
- It tells the run's sound with each frame the rules run whether Forgive is to undo the frame's ending, which `spares` in `js/play/events.js` answers.
- It tells the run's sound through `restood` in `js/play/sounds.js` that the ball stands again once it has put it on a face, as Play from here and the route's first stop have it do.
- It asks for the next frame through the frame hook while the level runs, the ending's view turns or something moves.
- It fills the panel through `onShow`.
- It ends editing through an event the editor listens to.
- It has the planner's module measure the editor's strip again as it hears `editing-changed`, before it frames the view, since the turn has just changed that strip's height and the strip's own observer answers only once the frame is laid out, while at a phone's width the play bar stands on that strip.
- It draws, behind a switch of Settings, the dust of `js/play/dust.js`, born over a block and drawn in its cell hook, on by default and neither born nor kept while its switch is off, `js/play/dust.js` checking the switch itself as it is asked for dust.
- It draws in the frame hook, ahead of the game's bursts, the dust over a block that the burst of a gone block is kept over, on every frame no cell hook has drawn it, since that burst stands a block or more off the block and a frame may leave the block out with the burst in view.
- It draws the game's bursts through `js/play/effects.js` in the frame hook, before the pill's screen, from the rows the rules resolved, each particle a sprite of the sheet on a square turned by its angle and added to the frame, a world effect's particles where the camera puts its place and the teleporter's particles at its point of the game's screen scaled to the canvas, the sheet fetched as the first burst needs it, which casts a world effect's light on the faces about the pickup through `lightsWith` in the colour the rules summed.
- Through the game's eye it sizes a world particle by the screen's distance over its depth and leaves out one nearer the eye than the table's near, as the game does, and stands the teleporter's particles on the game's screen as the lens lays it, where the ball stands.
- Through the game's eye it sizes a mote of the dust at the mote's own depth, larger the nearer the eye, down to half the depth the view's target stands at from the eye, where the mote is drawn at twice the target's scale.
- A mote nearer the eye than that half grows no more and fades as it nears, and is left out from a third of the target's depth on, so that the trail the eye swings through as the ball climbs out of an inner corner neither covers the picture nor flashes across it.

### The ball as the frame draws it

`js/play/traveller.js` is the ball as the frame draws it, pure too:
the ball as one of the frame's travellers, keyed as nothing on the level is and handed the body's turn relative to the axes the frame lays it on, what the frame draws at and with while the ball is on the map, the ball's tint, the start the game takes and the ball as it last stood, which Motion off draws, each reaching the map through a seam `js/play/play.js` registers.

- It hands the frame play's own clock, the frame the rules last ran as the game's draw stands at it, which is the one the game's frame draws after its step, the captivators' moves, which the corkscrew is posed by, the level's first frame, which a boost button's count and an orbit count from, the level's index less what the ball has taken and less the hidden exits while a key remains, the walkers as the rules stepped them and whether every invisible block is seen through `runWith`, so the phases, the lights and what travels draw as the game's frame draws them, a taken thing is neither drawn nor picked and the face it stood on is painted bare, and while the sunglasses last, and in the on spells of their blink, the blocks light no invisible face and every one keeps the look the map draws it in out of the light.
- It hands the frame a store of its own for the orbits the frame draws, one to each world a run lays and never the world's own store, so an orbiting pickup, counted from the level's first frame in both, is drawn where the rules place it on the frame last run, whatever the map drew of it before the ball stood on the level, and no draw steps the store the rules count in.
- It hands the frame the shake's shift of the scene, the words' offset in the game's screen pixels scaled to the canvas by the lesser of the canvas's width over the game's screen's width and its height over it and rounded to whole pixels, as the game's display jolts, right and down where its origin rests at nothing and up as well on the PAL disc, and nothing with Motion off, when the words run and the picture stands still.
- Through the game's eye it scales the shake's offset by the game's screen as the lens lays it, fitted to the canvas and the height the lens's drop leaves free, which holds while the lens eases.
- Through the game's eye it shows the ball through a block that stands between it and the eye, short of the block the eye stands in, which hides nothing.
- It tints the ball through the traveller's tint by its heat, its melt and its cold as the game tints the ball's light, each into its own channel and off the other two, raises it red, green and blue in turn by the game's counter while the invincibility pill's word stands, the counter stepping on each frame the ball is drawn under the pill and kept for the page's life as the game keeps it, and flashes it between white and black by the game's own angle while it is marked dying.
- It lends the things on the blocks the live ball's point in place of the starts' points.
- It says through `tipWith` in `js/viewer/chrome/interaction.js` and the panel's `onShow` that a thing the level as installed still lists is taken.

### The camera behind the ball

`js/play/eye.js` is the camera behind the ball and the ending's eye, pure too:
the view framed behind the ball as drawn in the height the strip leaves free and drawn after it as it moves, the ball's frame pitched down while it falls and rolled about the line of sight while the lethargy pill works, the ending's eye swinging about the level's middle by the game's own angles, and the ease that brings the view round behind the ball as play opens or a level starts again and back to where it stood as play leaves, each written into the camera's frame, orbit and target, with the level, the ball as drawn, the free height and the clock handed in by `js/play/play.js`, which registers the framing in the fit's place.

`js/play/eye.js` draws the view's target after the ball over the follow's time in the flat view with Motion on, and lays it on the ball as drawn on every frame through a lens, as the game lays its view's target ([camera.md](camera.md)), and without Motion.

`js/play/eye.js` also builds the game's own view in play from the run alone through `gameView`, the view the camera takes through the game's eye before any drag, with the ball's centre where the look's depths put it rather than where the flat view's follow has brought the target, which play's sounds hear the moving spikes from whatever the page draws.

The ease lands exactly on the view it went to, and `js/play/play.js` runs the fit again as it lands, since the view it went to was framed at the size the canvas had as it started.

With Perspective on it hands `js/viewer/state.js` a lens:
the game's view in play as `viewInPlay` in `js/viewer/data.js` reads it off the table, no yaw and the view's own pitch the first time it frames, its eye the view's depths off the ball's centre, the game's screen fitted to the canvas's width and the free height, and at an ending an eye off the level's middle at the same field of view, the level's radius standing in for the free camera's distance.

The ease carries the lens with the rest of the view, from none as play opens and back to none as it leaves, and leaving without the view going back drops the lens at once and keeps the zoom within the orbit's most.

Leaving without the view going back also gives the orbit the parked view's yaw and pitch where the game's eye gave the orbit its turn, since the eye's own yaw and pitch count from the ball's frame and show the level head-on once the frame is let go.

Which view gave the orbit its turn is noted as the game's eye or the flat view first frames the view behind the ball, and the note stands where another level's fit or an ending's view frames in its place, since neither gives a turn, so a turn the flat view gave stays where editing ends by a change of level, and a turn the eye gave is still taken away where Perspective was turned off at an ending.

- Once the level has ended, by its clock, the ball lost off the lattice, a death, the exit or the last block of a level with no key, it shows no ball, reads no key, lets the camera's frame go and turns the view about the level's middle by the game's own angles, the yaw by the third of the three, which the game turns about the lattice's upright, and the pitch by the first, which it turns about the view's own across, the second, whose axis the orbit has not, left out, and the eye standing the level's radius, which stands in for the free camera's distance, and the table's offset off the middle and swinging its reach nearer and further by turns, in the flat view with the zoom standing in for it, since the orbit has none, the zoom following how large the level would look from it, for the length of one swing of an arcade level's eye, whichever figures the level's own eye swings by, or until Space, Enter or a tap of the pad starts the level again, the view easing back behind the ball.
- The level's middle is the middle of the box round its blocks, which is the game's middle on every level but those the game's box differs on ("The view at an ending" in [camera.md](camera.md)).
- It takes the camera through the frame, the anchored target and the parked view in `js/viewer/state.js` and frames it in the fit's place through `js/viewer/chrome/navigate.js`.
- Each frame of the ending's view steps the screen's shake, breaks the crumbling blocks on and steps the screen's words, as the game's loop and its draw run them on through an ending, so a block breaking as the level ends shrinks and goes on the frames it would have, its fall handed to the page as an event.

### The pill's screen

`js/play/screen.js` is the pill's screen and the flash on the canvas, painted in the frame hook over the game's bursts:
the flash of white on the pill's own pass, the frame last drawn as a ghost at half strength over the scene on each pass the pill works and on the end's pass, and a white glow at the fade's level on each pass after, the frame drawn kept, tinted by the table's colour over its grey, for the next pass's ghost, on a canvas made as the first is kept and let go as the screen is off, and the flash's quad, white added over everything at the strength the pass left, a byte a channel, on every frame it stands above nothing with Motion on, the words running and nothing drawn with it off, with the run, whether a pass ran since the frame hook last drew and whether the pass last run took the pill handed in by `js/play/play.js`.

The frame kept for the ghost was drawn under the shake's shift of its own frame, so the ghost is laid back by that shift under the frame's own shift and stays on the scene, as the game's frame before does under the display's offset now.

### Play's chrome

`js/play/strip.js` is play's chrome, the strip, the HUD, the pad, the keys and the live region:
the strip's line, the ball's block, face and heading or that the level has ended, and its status, a notice, the route's word or the verdict, in red while a death's countdown runs, the HUD's title, the level's title as the level line names it with the disc's word where the disc shown is not the US one, and the HUD's figures, each written only where it changed, with the key drawn as the legend draws it where keys are counted.

`js/play/strip.js` writes the verdict of a level that has ended through `ruled` and takes no other status until the level starts again, so nothing the frame that ended the level brings after its ending, a stop the ball comes to, a teleporter's send or a pill wearing off, writes over the verdict.

Beside those stand Keep and Follow as the route stands, the pad, shown on a touch screen until its button puts it away, `p`, the arrow keys, Space, Enter and Esc, read into the keys the frame samples or passed to the handlers it is wired with, Forgive's flag, the height the strip takes from the map for the camera's framing, and the sentences the live region is told, one an animation frame, those a game frame says held until the frame is done so that only its last is heard, with the live level handed in by `js/play/play.js`, which wires it once with its handlers.

- It shows the clock, the keys or the blocks left and the points in the HUD.
- It names the route's button as the route stands, Follow, or Replay under a title of its own where the route carries a recording, dims it at an ending on a route with none alone, and marks it pressed while a driver has the ball.
- It has that button ask to be pressed again before it acts where `asksTwice` in `js/play/recording.js` says so, through `twice` in `js/viewer/ui/twice.js`, and stops it asking as soon as that no longer holds, as where the level ends or the route's recording goes.
- Its line while a driver has the ball is the replay's line where the driver replays a kept run, from its start or, where the driver's `from` is past the run's first frame, on from the stop the ball stood on, which the Pad button rewrites as it rewrites the route's line.

### The way the ball has come

`js/play/route.js` is the way the ball has come and the planner handshake:
the stops the ball has come to, each joined to the one before by the roll or the jump that reaches it or by a leap where the ball was sent or put back, where a forgiven ball is put back among the last two stations it rested on, where following the planner's route begins, the stop the ball stands on short of the last or the first, which the ball is put on, the driver set on the route and let go, and the way handed to the planner as the route with the run's recording, with the live level handed in by `js/play/play.js`, which puts the ball on the first stop, says that it follows and wires Keep and Follow to it.

- It makes a leap of the way the ball has come where the ball is sent.
- It takes a stop into the way through `stopped` in `js/play/recording.js`, which joins it to the stop before and takes nothing for the station the way ends on, and keeps the hand-over for itself:
  a stop taken while Keep is on hands the way to the planner.
- It finds where following begins through `stopAt` in `js/play/recording.js`, the first of the route's stops short of its last that the ball stands on, the rule a replay goes on from a stop by.
- It puts a forgiven ball back by the last two stations the ball rested on, which `rested` in `js/play/recording.js` keeps on the level frame by frame:
  where it last rested, or on the rest before where it died standing there.
- A ball that jumps onto spikes with Up held and starts to roll dies moving on the block it last rested on, is put back there and dies again on every frame while Up is held, which is left so.
- It hands the walk to the planner through an export of its chrome that takes a route where none stands or where the one standing is the last it took, so the route grows under the ball as the walk is handed over again at each station.
- Each hand-over carries the run's recording as `recorded` in `js/play/recording.js` gives it at that moment, closed by the way's stops as they then stand, so the route's recording reaches the route's last stop, or ends at the log's cut while the stops go on growing.
- Keep pressed off hands the way over once more before it lets go, which brings the recording up to the frame of the press, and `hand` is exported for `js/play/play.js` to make the hand-over of the frame that ends the level and the hand-over at a press of Follow or Replay.
- `curtailed` says, while Keep is on and the run's log is cut, that the kept run ends there and why, to the live region and as a toast, once to a log, which it marks as told on the level play holds.
- As Keep is pressed it says what the route is kept with:
  the run to replay, the reason the kept run ends short of the way where the log was cut, which marks the log as told, or, where the level keeps no log, that a Simon room keeps none.
- `replay` sets on the route the driver that replays its recording, `replayDriver` in `js/play/recording.js` made over the route's stops with the frame the replay goes on from, as `drive` sets the driver that follows the route by its stops, and has `runOn` there run the run on unseen to that frame.
- `driven` answers the frame a driver drove:
  it asks the driver whether it is done, handing it the way the ball has come and whether a press from outside the run stands in the map's presses, says why where it is done and keeps the strip's line where it drives on.
- Where the level ended on that frame, the ending having let the driver go, `driven` asks a driver that replayed all the same, and where the kept run did not end there as it was kept it says so after the verdict, in the frame's one sentence, and in a toast.

### What the game's events do on the map

`js/play/events.js` is the game's events as play answers them:
the thing taken said and the panel brought up to date, the switch thrown and the boost button's launch with dust at the ball's foot, the crumbling block's break with dust each time and said the first and its fall with dust where it stood and the panel cleared where it showed it, the teleporter's send with a leap of the way and the view cut to its far end, the stop the ball comes to said with what happened on the way, the ending, with the run's points settled or the match's point given and the level the game loads next picked as the game's loop does them, the view let go and the verdict on the strip, and a death forgiven with the ball put back at rest, with the live level handed in by `js/play/play.js`, which steps the frames the events come from and lets the keys go and counts the clock afresh as the level ends or starts over.

It starts the level over, or goes on to the next by its slot, the level of the release shown at the pack and the index the game picked, through the viewer's funnel with play kept on.

- It bursts dust where the ball throws a switch, under the ball as a crumbling block breaks, where a block has gone, clearing the panel where it showed that block, and at a boost button's launch.
- It cuts the view to a teleport's far end rather than easing after the ball.
- It reads the stop an event makes through `stopOf` in `js/play/recording.js`, the station the ball has come to or the far end of a teleporter's send with its leap, and says and walks that station, so the way grows by the rule a recording run again makes its stops by.
- It says on the strip that the ball rides a platform while it does, through a hop the platform carries back onto it too, saying nothing of the ride again, laying no dust for it and taking no stop of the way for it.
- It says the cause of a death as its countdown starts.
- With Forgive pressed it puts the ball back at rest instead and says what would have happened.
- It leaves a death as it is on a frame whose ending Forgive does not undo, which `undoable` in `js/play/rules.js` answers, so the level ends there as with Forgive off.
- It answers through `spares` whether Forgive undoes an ending, which `js/play/play.js` tells the frame's sound before the ending is answered.
- It tells the run's sound through `restood` in `js/play/sounds.js` of each death it has undone, once the ball is back at rest.
- It cuts the run's log at a death it undoes, before the ball is put back and its stop walked, so the log's closing keeps the outcome the death's frame left.
- It begins a log of the run afresh as the level starts over or the next is gone on to, read off the run the start again has laid.
- It forgives nothing while a kept run replays, whatever Forgive shows:
  both reads of the button, at a death's start and at an ending, ask first that the driver on the ball is no replay, and `spares` answers the frame's sound the same, so the button decides again from the frame the driver is let go.
- Handed what is replayed, a route, the recording it carries and the frame to replay on from, the start again lays the level as the recorded run began, the ball put on the recorded station, the guard set or clear, the fruit word and Hold to hop as recorded, with no game, so the run through the levels ends there;
  play hands it those with the going on to the next level turned off, so the level is this one again whatever level the ending picked.
- For such a start it asks the level's own probe, as the viewer reads the level, where the level's start stands, and never the run it replaces, whose blocks may have gone.
- A start again handed nothing to replay takes Hold to hop from Settings and not from the run before, which a replay may have started under the other choice.
- It empties the map's presses before it lays the run, so the run reads its cells with the circuits as the level loads them.
- Once the run, its log, the first stop of its way, its rests and its broken blocks are laid afresh, a start handed a replay sets it through `replay` in `js/play/route.js`, which runs the run on unseen to the frame named, and only then reads the ball for what it shows and says:
  the ball as it last stood, the camera's frame, the fit, the strip's line and the HUD, and the sentence that the level starts again, which names where the ball then stands.
- A start that leaves the run past its first frame cuts the view to the ball, ending any ease that runs, where a start on the first frame eases the view round behind the ball.
- A start handed a replay writes the replay's line, as `following` in `js/play/strip.js` gives it, on the strip's status before it takes the fit, where any other start clears the status or says there that the level has no start:
  a status can make the strip taller, the view is framed in the height the strip leaves free, and a view cut to the ball has no ease whose landing takes the fit again.
- As it starts the level it clears the panel where the panel shows a block gone from the run's lattice, as the fall of a crumbling block clears it, and brings the panel up to date otherwise, so a block the frames run unseen took away is not left on show.

### What play says

`js/play/phrases.js` is what play says, pure too:
every sentence the strip, the HUD and the live region say, composed from what each names, the level's title, the ball's block, face and heading, the run's words, the thing or the circuit at hand, the table's words and the disc's rules for the seconds the clock shows, and nothing of the page.

- The stop the ball comes to, its block and face, with what happened on the way to it, which a sentence of its own said mid-roll would lose to the stop's sentence within the frame, and the face that is underfoot after a turn round an edge.
- What happens on the way:
  the thing taken with its points, the switch thrown with its circuit, the hourglass's turn of the clock, the crumbling block's break and its fall, the last key's opening of the exits, the boost button's launch, the platform the ball rides, the teleporter sending the ball and where it is sent, the sunglasses wearing off and the arrow that refuses the roll.
- Where the ball stands and which way it faces, as play opens, as the ball is put on a face and as the level starts again or the next is gone on to, the strip's line while the ball is on the map, and what leaving says.
- The route's words:
  the ball following it, the pad named while it shows, the ball put on its first stop, why the route is done, the way the ball has come kept as the route, and a route that already stands.
- The replay's words:
  the route's button as Follow and as Replay, each with its title, Replay's title naming the stop the ball stands on and the run's start as where a replay goes on from, the strip's line while a kept run replays, from its start or on from the stop the ball stood on, the pad named while it shows, that the kept run is done and that it no longer plays as it was kept, each with the keys having the ball, and why a kept run is not replayed, a sentence to each reason, said with the ball following the route by its stops, or alone where nothing follows.
- What Keep says of the run:
  that the way is kept with the run to replay, why a kept run ends short of the way, a sentence to each thing that cuts a log, said with the route going on as the cut is made and said again as Keep is pressed after it, and that a Simon room keeps no run.
- The cause of a death, read from the words' ending while its countdown runs, and what Forgive spared the ball.
- The verdict:
  how the level ended, the end screen's word for the ending or the map's word for a way out, on the Japanese disc with that disc's 大変良くできました Perfect! after the map's sentence where its end screen shows it, a room's verdict with whether the round is done or lost and whose point it is, the points and the seconds left, what the ending did to the run's total, the penalty taken or the points banked, the total and the game's word where the total has gone below nothing, or that a won match starts afresh, and what a key goes on to, the level the game loads next or this one again, the pad named while it shows.
- The HUD's figures:
  the time as the game's HUD counts it, one more than the whole seconds the clock holds by the disc's rules, the keys or the blocks left with the title that says which, the points, and in a Simon room the round and its moves, with the match's turn and points where a match is on, else the run's total where a run is on.

### The compass's canvas

Beside the frame, `js/viewer/draw/compass.js` paints the compass on a canvas of its own:
a block in the camera's own projection whose faces take the shades the level's faces do, so it turns exactly as the level does.
Every frame drawn asks for it, and it paints again only when the turn, its frame, the world or the textures have changed.

### The camera, the depth and the light

The camera is a plain orbit: a yaw and a pitch give three unit vectors, and every point is projected orthographically onto two of them with the third as depth.

A module may hand `js/viewer/state.js` a frame, a rotation in world coordinates, and the three are then turned about it, so the yaw and pitch count from the frame's axes rather than the world's axes and the compass turns with them;
and a module may park the camera, the target, the framing and the slice as they were and frame the view in the fit's place through `fitWith` in `js/viewer/chrome/navigate.js`, so that `f`, the button and a resize go through it, the button is dim while it holds the view, and a link written meanwhile carries the parked view rather than the one on screen.

A module may hand `js/viewer/state.js` a lens, one over the eye's distance from the target's depth and how far the view's middle stands below the canvas's middle, and every point is then projected through an eye that far before the target along the view and moved by the pan, so a point at the target's depth lands where the orbit puts it, moved down by the drop, a nearer one further off the middle and a further one nearer, and through a lens with no depth and no drop exactly where the orbit puts it.

Cubes are drawn back to front by that depth, which is exact for equal cubes on a lattice, and a face is drawn only when its outward normal turns toward the camera and no block the game hides that face behind stands against it.

Under a lens cubes are drawn back to front by the distance from the eye to their middles, which is exact for equal cubes on a lattice too:
one cube can hide another only where every plane between them along the axes leaves the eye on its side, which puts it nearer the eye along every axis they differ on.

Under a lens a face is drawn where the eye stands on its outward side.

Under a lens every thing on a face sorts as the cell it stands in, whichever way the face turns, which an eye so near the blocks asks of the order.

Under a lens a thing that travels sorts as the cells it stands in over the blocks its footprint overlaps, leaving out any a block fills, so a wall beside it nearer the eye paints over it and neither the block it leaves nor the one it rolls onto does.

Under a lens things that stand in one cell are drawn further first by the points they stand at.

Under a lens what stands before the eye is cut a sixteenth of a block before it: a face at that plane, a line where it crosses it, and a thing's polygon that reaches past it is left out.

Under a lens a block's face is left out whole, and not cut, where a corner of it stands at or behind the eye's plane and the eye stands nearer the face's own plane than three eighths of a block:
the eye skims such a face or is about to pass through it, and what the cut would leave of it spreads over as much as the whole canvas, for a frame or two as the eye passes through a face and for as long as the ball rests before a block the eye stands over.

The game leaves out every face a corner of which stands behind its eye's plane, however far the eye stands off the face, and cuts none ([camera.md](camera.md));
the map follows it only that near a face's plane, and cuts a face the eye stands further off.

Left out by the game's rule alone, the floor under the eye, a block and a quarter below it, would go from the foot of a phone held upright in four views in ten along a roll, over as much as a fifth of a canvas that shows more than the game's screen, and a wall beside the ball's lane, half a block off the eye, from the side of any canvas for as long as the ball rests beside it.

Three eighths of a block stands past the quarter of a block by which the eye stands over the top of a block one up behind the ball, which is left out, and short of the two fifths to which the lethargy pill's rock brings the eye toward that wall, the nearest face a ball at rest keeps beside the eye.

A face left out so is neither picked, read under a point nor outlined, as the frame does not draw it.

Under a lens a block's pixels are what the zoom gives at the target's depth and more nearer, which every width, mark and label drawn at a point takes, and the scale bar, which no one length would hold, is not drawn.

Under a lens a platform's route is as wide, and its dashes as long, as a block's pixels at the middle of each cell it runs through make them, and where that middle stands nearer the eye's plane than half a block, or behind it, as a block's pixels half a block before the plane make them:
half a block is as far as a cell's stretch of the route reaches from the middle, so the bound holds wherever the eye's plane can cut the stretch, where the middle's own scale would draw the line hundreds of pixels wide as the eye passes through a route.

Under a lens the dashes of a laser's beam while it is switched off, the plain line a lit beam is without the game's table for it, and the dot at the start camera's eye take the same bound, the scale half a block before the eye's plane where the middle of the beam's cell or the camera's eye stands nearer the plane, or the middle behind it:
the dot's own scale would draw it hundreds of pixels across as play's eye comes up behind the start, and the dashes' own scale would draw the beam solid just before the plane and finely dotted behind it.

Under a lens the pick paints a block's faces as the frame draws them, leaving out a face behind a neighbour, which an eye inside that neighbour would otherwise pick, and a thing past the eye is not picked.

Under a lens the wheel, a pinch and `+` and `-` bring the eye nearer the target or take it further along the line through it, the target holding its place on the screen and the focal length kept, from half a block to 32 blocks off, and an eye a module stood past that reach comes back to it at the wheel's pace.

A still is painted through no lens, whatever lens the frame holds.

Straight above and straight below, the pitch's cosine is held at exactly nothing rather than the hair a float leaves, so the four sides of every block lie exactly along the view, none of them is drawn, outlined or picked, and the blocks of a layer stand at one depth.

A face toward a block the index holds as breaking up is drawn all the same, the game making the faces toward a breaking block active at the break, a platform's faces apart, and a breaking block's own faces are drawn whole as it shrinks about its middle, hidden by no neighbour.

Lighting comes from a fixed direction in the world rather than from the screen, so a face keeps its brightness as the view turns and the solid goes on reading as solid.
