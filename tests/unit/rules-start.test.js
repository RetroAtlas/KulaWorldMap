import { test } from "node:test";
import assert from "node:assert/strict";
import { releases } from "./fixtures.js";
import { cellKey } from "../../public/js/format/lattice.js";
import { index } from "../../public/js/viewer/data.js";
import { PAD, blockUnder, faceUnder } from "../../public/js/play/ball.js";
import { asksPress, frame, relevel, restart, startRun } from "../../public/js/play/rules.js";
import { startGame } from "../../public/js/play/game.js";
import {
  TABLES,
  TOP,
  begin,
  circuits,
  level,
  motion,
  object,
  row,
  start,
  steps,
} from "./rules-level.js";

// the Japanese disc's ball and level words over the base's table
const jp = releases.find((r) => r.id === "jp").objects.motion;
const JAPANESE = {
  ...TABLES,
  motion: { ...motion, play: jp.play, types: { ...motion.types, ...jp.types } },
};

const COIN = 37;
const WANDERER = 53;
const X_SIDE = 1;

// The five fruit by their bits, as the loader checks them.
const FRUITS = Object.entries(motion.types)
  .filter(([, entry]) => entry.take?.fruit)
  .sort(([, a], [, b]) => a.take.fruit - b.take.fruit)
  .map(([type]) => Number(type));

/** A thing of `type` on the top of the row's block at `y`. */
const thing = (y, type) => ({ x: 17, y, z: 17, kind: 0, on: [object(TOP, type)] });

const FRUIT_SLOT = `${cellKey(17, 17, 17)}/${TOP}`;

const BLOCKS = [...row(8, 18), ...row(10, 18).map(([, y, z]) => [19, y, z])];
const THINGS = [
  start(),
  thing(17, FRUITS[2]),
  { x: 17, y: 14, z: 17, kind: 6, type: 1, f: Array(11).fill(0) },
  thing(12, COIN),
  { x: 19, y: 14, z: 17, kind: 0, on: [object(TOP, WANDERER, 4)] },
];

/** The row with a fruit, a crumbling block and a coin on it, and a wandering ball's row beside. */
const BUSY = level(BLOCKS, THINGS);

/** The busy level with no key, on which the ball marks its blocks. */
const KEYLESS = level(BLOCKS, THINGS, 99, false);

/** A pad word a frame, each word held for its count of frames. */
const held = (spans) => spans.flatMap(([frames, word]) => Array(frames).fill(word));

// over the fruit, a jump, over the crumbling block and the coin, then a turn, a hop and back
const WAY = held([
  [40, PAD.up],
  [1, PAD.up | PAD.cross],
  [40, 0],
  [80, PAD.up],
  [1, PAD.left],
  [30, 0],
  [1, PAD.cross],
  [40, 0],
  [1, PAD.left],
  [30, 0],
  [30, PAD.up],
  [20, 0],
]);

const less = (o, ...keys) =>
  Object.fromEntries(Object.entries(o).filter(([key]) => !keys.includes(key)));

/** What a frame leaves of a run: the ball, the words, the walkers and the world's live sets. */
const digest = ({ ball, words, world }) =>
  JSON.stringify([
    less(ball, "rules", "table", "jump"),
    words,
    [...world.walkers.values()].map((w) => less(w, "m", "c", "entry")),
    [world.taken, world.gone, world.marked, world.breaking, world.crumbling].map((set) => [...set]),
    world.moved,
  ]);

/** The run played through `pads`, a pad word a frame: what each frame said and left. */
const played = (live, pads = WAY) =>
  pads.map((pad) => JSON.stringify(frame(live, pad)) + digest(live));

/** The first frame two runs played through the same words differ on, or -1. */
const parts = (a, b) => a.findIndex((left, i) => left !== b[i]);

/** A run of `l` under `tables` that has taken and broken what its way crosses. */
function spent(tables = TABLES, l = BUSY) {
  const live = startRun(l, index(l), tables, circuits());
  steps(live, 150, PAD.up);
  assert.ok(live.world.taken.size > 0 && live.world.gone.size > 0);
  return live;
}

/** A run of `l` begun as `began` names, under `tables`, put on `put` where given. */
const named = (began, { l = BUSY, tables = TABLES, game = null, put = null } = {}) =>
  startRun(l, index(l), tables, circuits(), null, game, null, put, began);

test("a run started again with the guard off opens as a run entered opens and plays an entered run's pad words as that run plays them, frame for frame in what each frame says and in the ball, the words, the walkers and the world's live sets, where one started again with the guard set differs from the first frame, as a run started with the guard set does, on a level with a key and on one with none, under the Japanese disc's table too", () => {
  for (const tables of [TABLES, JAPANESE])
    for (const l of [BUSY, KEYLESS]) {
      const run = named({}, { l, tables });
      const entered = played(run);
      const { taken, gone, marked, moved } = run.world;
      assert.deepEqual(
        [taken.size, gone.size, marked.size > 0, moved > 0],
        [2, 1, l === KEYLESS, true],
        "the way took the fruit and the coin, broke the block and marked what no key leaves it",
      );
      assert.equal(parts(entered, played(named({}, { l, tables }))), -1, "an entered run again");
      const again = restart(spent(tables, l), undefined, { guard: false });
      assert.equal(again.words.guard, 0);
      assert.equal(parts(entered, played(again)), -1, "started again with the guard off");
      const guarded = played(restart(spent(tables, l)));
      assert.equal(parts(entered, guarded), 0, "started again with the guard set");
      const fresh = named({ guard: true }, { l, tables });
      assert.equal(fresh.words.guard, 1);
      assert.equal(parts(guarded, played(fresh)), -1, "started with the guard set");
    }
});

test("a run started again stands the ball on the station it is put on, by the cell, the face and the heading its caller names, whatever start the level has and where it has none, and with the guard off it is the run entering puts there, frame for frame", () => {
  const stations = [
    { cell: [17, 13, 17], face: TOP, h: [1, 0, 0] },
    { cell: [17, 10, 17], face: X_SIDE, h: [0, 1, 0] },
  ];
  const stood = ({ ball }) => ({ cell: blockUnder(ball), face: faceUnder(ball), h: ball.h });
  const bare = level(row(8, 18));
  const before = spent();
  assert.throws(() => restart(before, null, { level: bare, idx: index(bare) }), /no start/);
  for (const put of stations) {
    assert.deepEqual(stood(restart(before, undefined, { put })), put);
    assert.deepEqual(stood(restart(before, null, { level: bare, idx: index(bare), put })), put);
    const again = restart(before, undefined, { put, guard: false });
    assert.equal(parts(played(named({}, { put })), played(again)), -1);
  }
});

test("a run laid with a fruit word its caller names and no game places the fruit a game carrying that word places and plays as that game's run plays, frame for frame, a run started again is laid by a word named the same way and by the game's word where none is named, null leaves the level's own fruit whether or not a game stands, and a level laid again under a run keeps the word the run was laid with", () => {
  const [, second, third] = FRUITS;
  const fruitOf = (run) => run.world.pickups.get(FRUIT_SLOT).m.type;
  const game = () => ({ ...startGame(), fruit: 1 });
  assert.equal(fruitOf(begin(BUSY)), third, "the level's own fruit with no game");
  const carried = begin(BUSY, null, game());
  const laid = named({ fruit: 1 });
  assert.deepEqual([fruitOf(carried), fruitOf(laid)], [second, second]);
  assert.deepEqual([laid.words.fruit, laid.fruit, laid.game], [1, 1, null]);
  assert.equal(parts(played(carried), played(laid)), -1);
  assert.equal(laid.words.fruit, 3, "the fruit placed is taken, and its bit set");
  relevel(laid, BUSY, index(BUSY));
  assert.equal(fruitOf(laid), second, "laid again under the run");
  const own = named({ fruit: null }, { game: game() });
  assert.deepEqual([fruitOf(own), own.words.fruit, own.fruit], [third, 0, null]);
  const again = restart(begin(BUSY), undefined, { fruit: 1 });
  assert.deepEqual([fruitOf(again), again.words.fruit, again.game], [second, 1, null]);
  const bare = restart(carried, undefined, { fruit: null });
  assert.deepEqual([fruitOf(bare), bare.words.fruit, bare.game], [third, 0, carried.game]);
  assert.equal(fruitOf(restart(begin(BUSY, null, game()))), second, "the game's word");
});

test("a run started again takes the choice of Hold to hop its caller names, on or off, whatever the run before held, and that run's choice where none is named, and a run takes the choice named as it starts", () => {
  const l = level(row(10, 18), [start()]);
  const holding = (hold) => Object.assign(startRun(l, index(l), JAPANESE, circuits()), { hold });
  for (const was of [false, true]) {
    for (const hold of [false, true]) {
      const again = restart(holding(was), undefined, { hold });
      assert.deepEqual([again.hold, asksPress(again)], [hold, !hold], `${hold} after ${was}`);
    }
    assert.equal(restart(holding(was)).hold, was, "carried on");
  }
  const fresh = startRun(l, index(l), JAPANESE, circuits(), null, null, null, null, { hold: true });
  assert.deepEqual([fresh.hold, asksPress(fresh)], [true, false]);
});
