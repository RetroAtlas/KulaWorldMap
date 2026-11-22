# 39. The depth fade through the game's eye

## What and why

The game draws by depth what the map's flat view has no eye to measure and the view through the game's eye now has.

[docs/tgi.md](../docs/tgi.md) reads that a face is drawn through palettes fogged by depth, a CLUT id per step of depth in section 0, into a block of 16-colour palettes the atlas does not take.

It reads that a thing fades toward a far colour by its depth, by section 1, which rises from step 20 to the world's figure at step 99, or at a level with no key by section 3, which is nothing in every world, and that a face whose flags carry 8 fades the same way by section 2.

The far colour is mixed each frame from words of the header (`0x8002a7c8` to `0x8002a938`) and set at `0x8002aa18`, and how is unread.

Nothing under `tools/` reads the fogged palettes, the fades or the far colour, so the table ships none of them and the map draws none of them.

## Sketch

Read how the far colour is mixed from the header's words and whether it moves over a level's play, then ship each world's fades and far colour beside the skins, with the step a depth falls into as the game takes it, its depth over 64 (`0x8002d71c`).

Fade a thing, and a face whose flags carry 8, toward that colour by its fade through the game's eye alone, at the depth the lens measures from the eye.

Darken a face by the palette section 0 names for its step, which needs the second palette block shipped beside the atlas.

The reading and the rebuild need the discs.

## Ruled out

Fading the flat view: its depth runs along the view and not from an eye, so a fade by it would follow how the level is turned rather than how far a block stands from anyone.
