# 46. An added texture through the game's eye in Apple's WebKit

## What and why

Through the game's eye in Apple's WebKit a plain texture is laid beneath a hole cut for its face, in whole texels under no clip, which costs that engine what a fill of one colour does, and a texture that is added keeps the fill from a pattern, which costs it a tile built afresh for every fill ("Drawing the frame" in [docs/viewer.md](../docs/viewer.md)).

An invisible block's texture is added, so a level built of invisible blocks still draws under the display's rate through the game's eye in that engine, where the flat view behind the ball holds the rate.

Measured in Playwright's WebKit on an M4 Pro, at 412 by 915 with the ball at rest, by `npm run frame -- --views 'invisible,#HAZE/2/45,35/fit/33,#HAZE/6/45,35/fit/33' --secs 3 --play --engine webkit`, on three levels built mostly of invisible blocks, from one run to the next: LEVEL 108 draws 31 to 35 frames a second with 30 to 32 ms of draw and raster a frame, LEVEL 112 draws 50 to 57 with 18 to 20 ms, and LEVEL 45 draws 47 to 60 with 18 to 20 ms.

The same command with `--show perspective=false` measures the flat view's frame, which holds 60 frames a second on all three, with 12 to 15 ms of draw and raster on LEVEL 108, 10 to 11 on LEVEL 112 and 7 to 8 on LEVEL 45.

Ten of the US disc's levels hold 40 invisible blocks or more, and HIDDEN 10, the disc's largest level and one with no added texture, draws 60 frames a second through the game's eye by the same command's `hidden10`, with 3 ms of draw and raster.

## Sketch

Find a way to lay an added texture in that engine in whole texels under no clip, and measure it with the command above before it is kept.

One to try lays the face on a canvas of its own filled black, beneath a hole as a plain texture is laid, and adds the face's box of that canvas to the frame: black adds nothing, so the box needs no clip and no texel is added twice.

What that costs is not known: the face's pixels are passed over three times, and a canvas is drawn onto a canvas for every face, which that engine may not lay as cheaply as it lays the texels of a texture's canvas, which does not change.

A second way of laying an added face must draw the picture the pattern draws: the browser suite runs Chromium, where a test can force that engine's path as the test of a frame laid beneath holes does, and what Apple's own painter makes of the path only a look in that engine shows.

The measure needs Apple's WebKit on a Mac, where Playwright's build of it paints through CoreGraphics: its build for other systems paints otherwise and ships no gesture events, so there the map fills every face from the pattern.

## Ruled out

The hole itself: it takes of a tile only what the hole lacks, and an added texture has nothing to be laid under, since what is behind it must stay and be added to.

Whole texels laid over what is behind, with no hole: the tiles of a face's pieces overlap, each reaching past every side of its cell, and an added layer laid twice shows, brighter, where two overlap.

A clip for each piece, or a tile cut between its texels so that none overlaps: as the hole was built, on the same machine, 350 faces of 16 to 32 pixels took 13 to 20 ms laid either way, where they took 32 to 44 from the pattern and 2 as whole texels under no clip, so either would halve an added face's cost at best and leave it several times a plain face's cost; no command here takes those figures again.
