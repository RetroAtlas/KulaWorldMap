import { test } from "node:test";
import assert from "node:assert/strict";
import { objects, mapData, releases } from "./fixtures.js";
import { state } from "../../public/js/viewer/state.js";
import { TYPE } from "../../public/js/format/lattice.js";
import { setObjects, index, markersOf } from "../../public/js/viewer/data.js";
import {
  heading,
  probe,
  walkers,
  advance,
  place,
  dice,
  under,
} from "../../public/js/viewer/travel.js";

setObjects(objects);
state.data = mapData;
const table = objects.motion;
const UNIT = 512;

/** A level of plain blocks, some carrying a record, laid out to order. */
function level(blocks, records = []) {
  const cells = [];
  const placed = new Map(records.map((r, i) => [`${r.x},${r.y},${r.z}`, i]));
  for (const [x, y, z] of blocks) {
    const i = placed.get(`${x},${y},${z}`);
    cells.push(x, y, z, i === undefined ? 0 : mapData.firstRecord + i);
  }
  return { cells, records: records.map((r) => ({ on: [], ...r })) };
}
const object = (face, type, facing = 0) => ({
  face,
  type,
  f: [facing, 0, 1, 0, -1, -1, -1, 386, 1, -1, -1],
  v: 0,
});
const row = (x0, x1, y, z) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y, z]);

test("a facing heads along the face's first tangent and turns a quarter at a time", () => {
  assert.deepEqual(heading(0, 1), { d: [0, 1, 0], s: [-1, 0, 0] });
  assert.deepEqual(heading(0, 2), { d: [-1, 0, 0], s: [0, -1, 0] });
  assert.deepEqual(heading(0, 3), { d: [0, -1, 0], s: [1, 0, 0] });
  assert.deepEqual(heading(0, 4), { d: [1, 0, 0], s: [0, 1, 0] });
  assert.deepEqual(heading(3, 1).d, [0, 0, 1]);
  assert.deepEqual(heading(2, 1).d, [0, 0, -1]);
  assert.deepEqual(heading(0, 0), heading(0, 1), "a facing the game does not turn for heads as 1");
});

test("the lattice answers as the game reads it: a coin blocks, fire and a star do not", () => {
  const l = level(row(10, 14, 10, 17), [
    { x: 11, y: 10, z: 17, kind: 0, on: [object(0, 37)] },
    { x: 12, y: 10, z: 17, kind: 0, on: [object(0, 1)] },
    { x: 13, y: 10, z: 17, kind: 0, on: [object(0, 50, 4), object(2, 37)] },
    {
      x: 14,
      y: 10,
      z: 17,
      kind: 5,
      type: 1,
      f: [1, 1, 14, 10, 17, 16, 10, 17, -1, -1, -1],
      length: 2,
    },
  ]);
  const p = probe(l);
  assert.equal(p.free([10, 10, 17], 0, 0), true);
  assert.equal(p.free([11, 10, 17], 0, 0), false);
  assert.equal(p.free([11, 10, 17], 2, 0), true);
  assert.equal(p.free([12, 10, 17], 0, 0), true);
  assert.equal(p.free([13, 10, 17], 0, 0), true);
  assert.equal(p.free([13, 10, 17], 2, 0), false);
  assert.equal(p.free([14, 10, 17], 0, 0), false);
  assert.equal(p.free([15, 10, 17], 0, 0), false);
  assert.equal(p.empty([10, 10, 16], 0), true);
  assert.equal(p.empty([10, 10, 17], 0), false);
  assert.equal(p.empty([0, 10, 17], 0), true, "outside the lattice is air to the game");
  assert.equal(p.free([0, 10, 17], 0, 0), false, "and nothing to stand over");
});

test("a lit beam's cells are filled, and a dark one's cells are empty, as the game writes them", () => {
  const beam = (y, lit) => ({
    x: 10,
    y,
    z: 17,
    kind: 8,
    type: 1,
    f: [1, lit, 10, y, 17, 14, y, 17, -1, -1, -1],
  });
  const l = level(
    [
      [10, 10, 17],
      [14, 10, 17],
      [10, 12, 17],
      [14, 12, 17],
    ],
    [beam(10, 1), beam(12, 0)],
  );
  const p = probe(l);
  assert.equal(p.empty([12, 10, 17], 0), false);
  assert.equal(p.empty([12, 12, 17], 0), true);
  assert.equal(p.empty([14, 12, 17], 0), false);
  const switched = new Set();
  const turned = probe(l, (ray) => ray.lit !== switched.has(ray.a[1]));
  switched.add(10).add(12);
  assert.equal(turned.empty([12, 10, 17], 0), true, "a beam switched off opens its cells");
  assert.equal(turned.empty([12, 12, 17], 0), false, "and one switched on fills them");
});

test("where two beams cross, a lit one fills the cell whichever comes first", () => {
  const beam = (a, b, lit) => ({
    x: a[0],
    y: a[1],
    z: a[2],
    kind: 8,
    type: 1,
    f: [1, lit, ...a, ...b, -1, -1, -1],
  });
  const along = beam([10, 12, 17], [14, 12, 17], 1);
  const across = beam([12, 10, 17], [12, 14, 17], 0);
  const ends = [
    [10, 12, 17],
    [14, 12, 17],
    [12, 10, 17],
    [12, 14, 17],
  ];
  for (const records of [
    [along, across],
    [across, along],
  ]) {
    const p = probe(level(ends, records));
    assert.equal(p.empty([12, 12, 17], 0), false);
    assert.equal(p.empty([12, 11, 17], 0), true);
    assert.equal(p.empty([11, 12, 17], 0), false);
  }
});

test("a beam's two ends are bare blocks to what travels, on every face, whatever the lattice holds there", () => {
  const ends = [
    [12, 10, 17],
    [12, 14, 17],
  ];
  const l = level(ends, [
    { x: 12, y: 10, z: 17, kind: 0, on: [object(0, 37)] },
    { x: 12, y: 14, z: 17, kind: 8, type: 3, f: [2, 1, ...ends[0], ...ends[1], -1, -1, -1] },
  ]);
  const p = probe(l);
  for (const end of ends) {
    assert.equal(p.value(end, 0), 0, `${end} holds the plain style`);
    for (let face = 0; face < 6; face++)
      assert.equal(p.free(end, face, 0), true, `${end} can be stood over on face ${face}`);
  }
});

test("a vanishing block is stood over on its top by its own lattice value and on no other face, its other slots unset", () => {
  const vanishing = (x) => ({
    x,
    y: 10,
    z: 17,
    kind: 7,
    type: 0,
    f: [2, ...Array(10).fill(-1)],
    on: [],
  });
  const filler = Array.from({ length: 44 }, (_, i) => ({
    x: 1 + (i % 30),
    y: 1 + Math.floor(i / 30),
    z: 17,
    kind: 0,
  }));
  const records = [vanishing(16), ...filler, vanishing(12)];
  const blocks = records.map((r) => [r.x, r.y, r.z]);
  const p = probe(level(blocks, records));
  assert.equal(p.value([16, 10, 17], 0), mapData.firstRecord);
  assert.equal(p.value([12, 10, 17], 0), 50);
  assert.equal(p.free([16, 10, 17], 0, 0), false, "a value of 5 refuses its top");
  assert.equal(p.free([12, 10, 17], 0, 0), true, "and one of 50 passes");
  for (const cell of [
    [16, 10, 17],
    [12, 10, 17],
  ])
    for (let face = 1; face < 6; face++)
      assert.equal(p.free(cell, face, 0), false, `${cell} refuses face ${face}`);
});

test("a thing on its way stands over the block it leaves and the one it comes onto", () => {
  const w = { c: { x: 12, y: 10, z: 17 }, face: 0 };
  assert.deepEqual(under(w, [0, 0, 0])[0], [12, 10, 17], "at rest, its own block first");
  const between = under(w, [0.5, 0, 0]);
  assert.ok(
    between.some((c) => c.join() === "12,10,17"),
    "the block it leaves",
  );
  assert.ok(
    between.some((c) => c.join() === "13,10,17"),
    "and the one it comes onto",
  );
  const side = under({ c: { x: 6, y: 21, z: 20 }, face: 3 }, [0, 0, 0.5]);
  assert.ok(
    side.every((c) => c[1] === 21),
    "on a side face, across that face alone",
  );
  assert.ok(side.some((c) => c.join() === "6,21,21"));
});

test("a slow star walks its corridor and turns back at each end", () => {
  const l = level(row(10, 15, 10, 17), [{ x: 12, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] }]);
  const idx = index(l);
  const ws = walkers(l, idx, table);
  assert.equal(ws.size, 1);
  const w = [...ws.values()][0];
  const p = probe(l);
  const roll = dice(table.dice);
  assert.deepEqual(w.pos, [12 * UNIT, 10 * UNIT, 17 * UNIT - 456]);
  const xs = [];
  for (let f = 1; f <= 600; f++) {
    advance([w], p, f, roll);
    xs.push(w.pos[0]);
    assert.equal(w.pos[1], 10 * UNIT, "it keeps to its row");
  }
  assert.ok(Math.max(...xs) <= 15 * UNIT + 12 && Math.max(...xs) >= 15 * UNIT - 13);
  assert.ok(Math.min(...xs) >= 10 * UNIT - 12 && Math.min(...xs) <= 10 * UNIT + 13);
  const steps = xs.slice(1).map((x, i) => Math.sign(x - xs[i]));
  const turns = steps.filter((s, i) => i && s !== steps[i - 1]).length;
  assert.ok(turns >= 2, `${turns} turns`);
  const { offset } = place(w);
  assert.equal(offset[1], 0);
  assert.equal(offset[2], 0);
});

test("a slow star turns toward a block beside it before going on, and a coin stops it", () => {
  const blocks = [...row(10, 15, 10, 17), [12, 11, 17], [12, 12, 17]];
  const l = level(blocks, [
    { x: 10, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] },
    { x: 14, y: 10, z: 17, kind: 0, on: [object(0, 37)] },
  ]);
  const w = [...walkers(l, index(l), table).values()][0];
  const p = probe(l);
  const roll = dice(table.dice);
  const seen = new Set();
  for (let f = 1; f <= 400; f++) {
    advance([w], p, f, roll);
    const cell = w.pos.map((v) => Math.round(v / UNIT));
    seen.add(`${cell[0]},${cell[1]}`);
  }
  assert.ok(seen.has("12,12"), "it went up the branch");
  assert.ok(!seen.has("14,10"), "and never reached the coin's block");
});

test("a wheel rolls straight until the way ends, then turns over 77 frames toward a side", () => {
  const ring = [
    ...row(10, 13, 10, 17),
    ...row(10, 13, 13, 17),
    [10, 11, 17],
    [10, 12, 17],
    [13, 11, 17],
    [13, 12, 17],
  ];
  const l = level(ring, [{ x: 10, y: 10, z: 17, kind: 0, on: [object(0, 51, 4)] }]);
  const w = [...walkers(l, index(l), table).values()][0];
  const p = probe(l);
  const roll = dice(table.dice);
  const cells = [];
  const turns = [];
  for (let f = 1; f <= 1400; f++) {
    advance([w], p, f, roll);
    if (w.state && turns[turns.length - 1]?.until !== f - 1) turns.push({ from: f, until: f });
    if (w.state) turns[turns.length - 1].until = f;
    cells.push(
      w.pos
        .slice(0, 2)
        .map((v) => Math.round(v / UNIT))
        .join(","),
    );
  }
  const corners = ["13,10", "13,13", "10,13", "10,10"];
  for (const c of corners) assert.ok(cells.includes(c), `it reached ${c}`);
  assert.ok(!cells.includes("11,11") && !cells.includes("14,10"));
  assert.ok(turns.length >= 3, `${turns.length} turns`);
  for (const t of turns.slice(0, -1)) assert.equal(t.until - t.from + 1, 77);
  assert.ok(w.roll < 0, "it rolled");
});

test("a fast star sways six hundred units either way along its heading, each frame laying its place from its angle as it stood and stepping the angle after, so its first frame lays it at its home", () => {
  const l = level(row(8, 16, 10, 17), [{ x: 12, y: 10, z: 17, kind: 0, on: [object(0, 52, 4)] }]);
  const w = [...walkers(l, index(l), table).values()][0];
  const p = probe(l);
  const roll = dice(table.dice);
  const { rate } = table.types[TYPE.CAPTIVATOR_QUICK].sway;
  const xs = [];
  for (let f = 1; f <= 160; f++) {
    advance([w], p, f, roll);
    xs.push(w.pos[0] - 12 * UNIT);
    if (f === 1) assert.equal(w.theta, rate, "the first frame steps the angle");
  }
  assert.ok(Math.abs(Math.max(...xs) - 600) <= 1);
  assert.ok(Math.abs(Math.min(...xs) + 600) <= 1);
  assert.equal(xs[0], 0, "and lays the star at its home, from the angle as it stood");
  assert.notEqual(xs[1], 0, "the second frame laying it off its home");
  const swing = Math.round(table.turn / rate);
  assert.ok(Math.abs(xs[swing]) < 20, "and is back near home on the frame after a swing's steps");
});

test("a platform runs its rail at 25 a frame, stands at the far end for the 47 frames after it arrives and starts back on the 48th", () => {
  const l = level(
    [[22, 18, 17]],
    [
      {
        x: 22,
        y: 18,
        z: 17,
        kind: 5,
        type: 3,
        f: [2, 1, 22, 14, 17, 22, 18, 17, -1, -1, -1],
        length: 2,
      },
    ],
  );
  const idx = index(l);
  const w = [...walkers(l, idx, table).values()][0];
  const marks = [...idx.markers.values()][0];
  assert.equal(markersOf(l.records[0]).length, marks.length);
  const p = probe(l);
  const roll = dice(table.dice);
  const { ahead } = table.kinds["5"];
  const ys = [];
  for (let f = 1; f <= 400; f++) {
    advance([w], p, f, roll);
    ys.push(w.pos[1]);
  }
  assert.equal(ys[0], 18 * UNIT - 25 * (1 + ahead), "the runs before the first frame taken");
  const arrives = 81 - ahead;
  assert.equal(ys[arrives], 14 * UNIT - 2, "it overshoots the end by what a step leaves");
  assert.equal(ys[arrives + 47], 14 * UNIT - 2, "and waits there");
  assert.equal(ys[arrives + 48], 14 * UNIT - 2 + 25, "then comes back");
  assert.equal(ys[arrives + 48 + 81], 18 * UNIT);
  assert.deepEqual(place(w).offset, [0, (ys[399] - 18 * UNIT) / UNIT, 0]);
  assert.equal(w.length, 2);
  assert.equal(w.axis, 1);
});

test("a platform's walker keeps the step its last frame moved it by: its speed along its way on every frame it moves, the frames it reaches either end on among them, and nothing on a frame it dwells", () => {
  const l = level(
    [[22, 18, 17]],
    [
      {
        x: 22,
        y: 18,
        z: 17,
        kind: 5,
        type: 3,
        f: [2, 1, 22, 14, 17, 22, 18, 17, -1, -1, -1],
        length: 2,
      },
    ],
  );
  const w = [...walkers(l, index(l), table).values()][0];
  const { speed } = table.kinds["5"];
  assert.deepEqual(w.step, [0, -speed, 0], "before its first frame, the start's run's");
  const p = probe(l);
  const roll = dice(table.dice);
  const steps = [];
  for (let f = 1; f <= 260; f++) {
    const was = [...w.pos];
    advance([w], p, f, roll);
    assert.deepEqual(
      w.step,
      w.pos.map((v, i) => v - was[i] || 0),
      `frame ${f}: what it moved by`,
    );
    steps.push(w.step[1]);
  }
  assert.ok(steps.includes(-speed) && steps.includes(speed), "each way along y at its speed");
  assert.ok(steps.includes(0), "and nothing while it dwells");
  assert.ok(steps.every((v) => [-speed, 0, speed].includes(v)));
});

// A platform two blocks long at (22, 18, 17) whose run goes four blocks toward -y.
const RAIL = {
  x: 22,
  y: 18,
  z: 17,
  kind: 5,
  type: 3,
  f: [2, 1, 22, 14, 17, 22, 18, 17, -1, -1, -1],
  length: 2,
};
const KINDS_JP = releases.find((r) => r.id === "jp").objects.motion.kinds;

test("a platform's walker lays its dwell at the count its disc's load lays and stands where the routine's runs before the level's first frame leave it, each run kept with where it began and the dwell it left, and no other walker steps before the first frame", () => {
  const l = level(
    [
      [22, 18, 17],
      [12, 10, 17],
    ],
    [RAIL, { x: 12, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] }],
  );
  const idx = index(l);
  const entry = table.kinds["5"];
  assert.ok(entry.ahead > 0);
  const [w, star] = [...walkers(l, idx, table).values()];
  const none = { ...table, kinds: { ...table.kinds, 5: { ...entry, ahead: 0 } } };
  const [laid] = [...walkers(l, idx, none).values()];
  assert.deepEqual(
    [laid.pos, laid.dwell],
    [[22, 18, 17].map((v) => v * UNIT), entry.laid],
    "at home, laid",
  );
  const runs = [];
  for (let f = 1; f <= entry.ahead; f++) {
    const from = [...laid.pos];
    advance([laid], probe(l), f, dice(table.dice));
    runs.push({ from, dwell: laid.dwell });
  }
  assert.deepEqual(
    [w.pos, w.dwell, w.step],
    [laid.pos, laid.dwell, laid.step],
    "as the runs leave it",
  );
  assert.deepEqual(w.early, runs);
  assert.equal(w.at, 0);
  assert.deepEqual([star.pos, star.at], [star.origin, 0], "the star at its home");
});

test("a Japanese platform, whose load lays the dwell past nothing, trails the US one by a frame from the level's first frame on, through its dwells", () => {
  assert.notEqual(KINDS_JP["5"].laid, table.kinds["5"].laid);
  const japanese = { ...table, kinds: { ...table.kinds, ...KINDS_JP } };
  const l = level([[22, 18, 17]], [RAIL]);
  const [us] = [...walkers(l, index(l), table).values()];
  const [jp] = [...walkers(l, index(l), japanese).values()];
  const p = probe(l);
  const roll = dice(table.dice);
  const [ours, theirs] = [[[...us.pos, us.dwell]], [[...jp.pos, jp.dwell]]];
  for (let f = 1; f <= 300; f++) {
    advance([us, jp], p, f, roll);
    ours.push([...us.pos, us.dwell]);
    theirs.push([...jp.pos, jp.dwell]);
  }
  assert.notDeepEqual(theirs[0], ours[0]);
  assert.deepEqual(theirs.slice(1), ours.slice(0, -1));
  assert.ok(
    ours.some(([, , , dwell]) => dwell > 1),
    "a dwell among them",
  );
});

test("the game's dice give the same draws every time they are seeded", () => {
  const draws = (roll) => Array.from({ length: 11 }, () => roll(4));
  assert.deepEqual(draws(dice(table.dice)), [1, 2, 3, 2, 3, 1, 2, 2, 2, 3, 0]);
  assert.deepEqual(draws(dice(table.dice)), draws(dice(table.dice)));
});

test("the wandering ball shakes toward its way for 76 frames, then dashes a block onto the grid, keeping the frame its shake ended on", () => {
  const l = level(row(10, 14, 10, 17), [{ x: 12, y: 10, z: 17, kind: 0, on: [object(0, 53, 4)] }]);
  const w = [...walkers(l, index(l), table).values()][0];
  const p = probe(l);
  const roll = dice(table.dice);
  const xs = [];
  const dashes = [];
  for (let f = 1; f <= 86 * 3 + 1; f++) {
    advance([w], p, f, roll);
    xs.push(w.pos[0]);
    if (w.dashed === f - 1) dashes.push(w.dashed);
    assert.equal(w.pos[1], 10 * UNIT, "it keeps to its row");
  }
  assert.deepEqual(dashes, [75, 75 + 86, 75 + 86 * 2], "the frame each shake ends on is kept");
  const home = 12 * UNIT;
  for (let f = 0; f < 76; f++)
    assert.ok(xs[f] >= home && xs[f] <= home + 130, `frame ${f} at ${xs[f]}`);
  assert.equal(xs[75], home, "and comes back to rest before it goes");
  assert.equal(xs[76], home + 53);
  assert.equal(xs[85], home + 530);
  assert.equal(xs[86], home + UNIT, "on, its side being shut, settled on the grid");
  assert.equal(xs[86 * 2], home, "back, as the next draw says");
  assert.equal(xs[86 * 3], home - UNIT, "then on the way it faces");
  assert.deepEqual(place(w).offset, [-1, 0, 0], "and is drawn a block from where it started");
  assert.deepEqual(place(w).fwd, [1, 0, 0], "facing as it did at the start");
});

test("a second ball deciding in the same frame draws on from where the first stopped", () => {
  const rows = [...row(10, 14, 10, 17), ...row(10, 14, 20, 17)];
  const ball = (y) => ({ x: 12, y, z: 17, kind: 0, on: [object(0, 53, 4)] });
  const first = (records) => {
    const l = level(rows, records);
    const ws = [...walkers(l, index(l), table).values()];
    advance(ws, probe(l), 86, dice(table.dice));
    return ws.map((w) => w.d[0]);
  };
  assert.deepEqual(first([ball(20)]), [1], "alone, it draws 1, shut, then 2, on");
  assert.deepEqual(first([ball(10), ball(20)]), [1, -1], "second, it draws 3, back");
});

// The top ball's walk on OBJ LEVEL, block by block from the level's start
// until its time ran out, as it was traced in play.
const PLAYED = [
  "24,21 25,21 26,21 27,21 26,21 27,21 26,21 25,21 24,21 23,21",
  "22,21 23,21 24,21 25,21 24,21 25,21 26,21 25,21 24,21 25,21",
  "26,21 25,21 24,21 23,21 22,21 21,21 22,21 23,21 24,21 24,22",
  "24,21 25,21 24,21 24,22 24,21 23,21 24,21 25,21 24,21 23,21",
  "24,21 23,21 24,21 23,21 22,21 21,21 21,22 21,23 21,24 21,23",
  "21,24 22,24 23,24 22,24 21,24 21,23 21,24 22,24",
]
  .join(" ")
  .split(" ");

test("OBJ LEVEL's top wandering ball walks the walk it walks in play", () => {
  const l = mapData.levels.find((l) => l.name === "OBJ LEVEL" && l.pack.includes("HILLS"));
  const ws = [...walkers(l, index(l), table).values()];
  const top = ws.find((w) => w.type === 53);
  const p = probe(l);
  const roll = dice(table.dice);
  const cell = () => [0, 1].map((i) => Math.floor((top.home[i] + 256) / UNIT)).join(",");
  const walk = [cell()];
  for (let f = 1; walk.length < PLAYED.length && f <= 86 * PLAYED.length; f++) {
    advance(ws, p, f, roll);
    if (cell() !== walk[walk.length - 1]) walk.push(cell());
  }
  assert.deepEqual(walk, PLAYED);
});

test("every wandering ball on the disc walks over blocks, never shut in", () => {
  let balls = 0;
  for (const l of mapData.levels) {
    const idx = index(l);
    const ws = [...walkers(l, idx, table).values()];
    const mine = ws.filter((w) => w.type === 53);
    if (!mine.length) continue;
    balls += mine.length;
    const p = probe(l);
    const roll = dice(table.dice);
    for (let f = 1; f <= 3000; f++) {
      advance(ws, p, f, roll);
      for (const w of mine) {
        const under = w.pos.map((v, i) => Math.floor((v - w.n[i] * 400 + 256) / UNIT));
        assert.ok(p.value(under, f) >= 0, `${l.name}: over no block at ${under}`);
        assert.ok(!w.stuck, `${l.name}: a ball with every way shut`);
      }
    }
  }
  assert.equal(balls, 46);
});

test("a step lays a walker's place in a list of its own and never writes into the one it stood at, so a place kept before a step stays where the walker stood, for every walker of the disc", () => {
  const stepped = new Set();
  for (const l of mapData.levels) {
    const ws = [...walkers(l, index(l), table).values()];
    const p = probe(l);
    const roll = dice(table.dice);
    for (let f = 1; ws.length && f <= 400; f++) {
      const stood = ws.map((w) => [w.pos, [...w.pos]]);
      advance(ws, p, f, roll);
      const written = stood.some(([kept, was]) => kept.some((v, i) => v !== was[i]));
      assert.ok(!written, `${l.name}: a place written into on frame ${f}`);
      for (const [i, w] of ws.entries()) if (w.pos !== stood[i][0]) stepped.add(w.type);
    }
  }
  const walking = ["CAPTIVATOR_SLOW", "ROLLING_STONE", "CAPTIVATOR_QUICK", "CAPTIVATOR_WANDERING"];
  assert.deepEqual(
    [...stepped].sort(),
    [null, ...walking.map((name) => TYPE[name])].sort(),
    "a platform and each thing that walks stepped",
  );
});

test("a star keeps its bearing through a turn, and only the wheel swings its nose round", () => {
  const corner = [...row(10, 12, 10, 17), [12, 11, 17], [12, 12, 17]];
  for (const [type, fixed] of [
    [50, true],
    [51, false],
  ]) {
    const l = level(corner, [{ x: 10, y: 10, z: 17, kind: 0, on: [object(0, type, 4)] }]);
    const w = [...walkers(l, index(l), table).values()][0];
    const p = probe(l);
    const roll = dice(table.dice);
    const headings = new Set();
    let far = 0;
    for (let f = 1; f <= 400; f++) {
      advance([w], p, f, roll);
      headings.add(place(w).fwd.join());
      far = Math.max(far, w.pos[1]);
    }
    assert.ok(far > 11 * UNIT, "it went round the corner");
    assert.equal(headings.size === 1, fixed);
  }
});
