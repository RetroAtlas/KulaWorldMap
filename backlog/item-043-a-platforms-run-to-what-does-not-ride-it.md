# 43. A platform's run to what does not ride it

## What and why

The game's loader writes a platform's own word into every cell of its run, and the read of the cells about the ball keeps the word only over the ball and ahead of it where the body test passes, reading every other such cell empty, so a ball that does not ride never stands on a platform: the rest state, the roll and a hop's end drop it by the cell under it, and the landings board it on that frame ("The blocks under the ball" in [docs/motion.md](../docs/motion.md)).

Play's probe names a platform along its run to the landings, the test for a block above and a hop's end alone and calls the body solid where it stands now to every other rule, so a ball that rolls onto a body from a block beside it rolls on over it as over stone, where the game's ball drops at 101 of progress and boards, as "The blocks under the ball" there says.

By the same probe a ball the map itself stands on a body, from a block's panel or by Forgive, stands there until the body moves off, where the game's ball would be dropped on the frame after and boarded.

The walkers' probe, `probe` in `public/js/viewer/travel.js`, reads a platform's word at its record's own cell alone and the rest of its run empty, where the game's walkers read the word along the whole run: neither stands over a cell of a run, but going ahead asks that the cell over the block ahead be empty, which a run's cell is to the map's walkers and is not to the game's ("The captivators" in docs/motion.md).

Only a draft reaches the roll onto a body and the walkers' difference: the roll is one only a draft lays, as motion.md says, and of the discs' levels only the OBJ LEVELs set a walker that asks the lattice on a level with a platform.

Followed through `advance` in `public/js/viewer/travel.js` over forty seeds of the dice for 30,000 frames each, with a probe noting each cell it was asked, no walker of the OBJ LEVELs of the three discs asked about a cell of the run but the record's own cell; the script below takes the measure again from the repository's root and prints how many such cells were asked.

```bash
node --input-type=module <<'EOF'
import { readFileSync } from "node:fs";
const at = (p) => new URL(`public/${p}`, `file://${process.cwd()}/`);
const json = (p) => JSON.parse(readFileSync(at(p), "utf8"));
const { state } = await import(at("js/viewer/state.js"));
const { index, motionTableOf, platformAxis, setObjects } = await import(at("js/viewer/data.js"));
const { levelsOf, setReleases } = await import(at("js/viewer/release.js"));
const { advance, dice, probe, walkers } = await import(at("js/viewer/travel.js"));
const { KIND, cellsAlong } = await import(at("js/format/lattice.js"));
state.data = json("map_data.json");
setObjects(json("objects.json"));
setReleases(["us", "eu", "jp"].map((id) => json(`releases/${id}.json`)));
let asked = 0;
for (const id of ["us", "eu", "jp"])
  for (const l of levelsOf(id).filter((l) => l.name === "OBJ LEVEL")) {
    const run = new Set();
    for (const r of l.records.filter((r) => r.kind === KIND.PLATFORM))
      for (const c of cellsAlong(r.f.slice(2, 5), r.f.slice(5, 8), platformAxis(r), r.length - 1))
        if (String(c) !== String([r.x, r.y, r.z])) run.add(String(c));
    for (let seed = 0; seed < 40; seed++) {
      const p = probe(l);
      const note = (c) => run.has(String(c)) && asked++;
      const noting = { ...p, free: (c, ...a) => (note(c), p.free(c, ...a)), empty: (c, ...a) => (note(c), p.empty(c, ...a)) };
      advance([...walkers(l, index(l), motionTableOf(id)).values()], noting, 30000, dice({ ...motionTableOf(id).dice, seed }));
    }
  }
console.log(`${asked} cells of a run asked`);
EOF
```

## Sketch

Answer a ball that does not ride as the game's read does: a platform's word over the ball and ahead of it alone, where the body test passes with the end landing's slack, and every other cell of a run empty, the body included, so the rest state and the roll drop the ball by it as a hop's end does, and the landings board it on that frame, through `platformAlong` in `public/js/play/world.js` and the body test the landings already ask.

The probe's `filled` and `solid` answer the camera's cover, the shadow and the faces a block's panel can stand the ball on as well as the ball's rules, so each would be asked which answer it wants.

Give the walkers' probe the platform's word at every cell of its run, which they then read as a platform, stood over by none and never empty, as the game's lattice holds it.

## Ruled out

Filling the runs into the cells the build ships: the map ships a level's lattice as its file holds it, which the level writers rebuild byte for byte, and the loader's fill is for play to make.
