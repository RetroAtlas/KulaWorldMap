import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, releases } from "./fixtures.js";
import { state } from "../../public/js/viewer/state.js";
import { FACE_NORMAL, KIND, SIDE, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { index } from "../../public/js/viewer/data.js";
import { CAP, JUMP, headingOn, step, stepBetween, tangent } from "../../public/js/viewer/walk.js";
import { FALL, PAD, REST, blockUnder, faceUnder, turning } from "../../public/js/play/ball.js";
import { courseDriver } from "../../public/js/play/drive.js";
import { frame, stand, startRun } from "../../public/js/play/rules.js";
import {
  CEILING,
  REPLAYED,
  UNFIT,
  logOf,
  onwardFrom,
  pack,
  recordingOf,
  replayDriver,
  rerun,
  runOn,
  stopAt,
  stopOf,
  stopped,
  take,
  tried,
  unpack,
} from "../../public/js/play/recording.js";
import { beam, link, object as thing, on } from "./hazards-level.js";
import {
  TABLES,
  TOP,
  UP as ALONG,
  begin,
  bounded,
  circuits,
  digest,
  held,
  level,
  motion,
  parts,
  play,
  room,
  row,
  start,
  until,
} from "./rules-level.js";

const { up: UP, left: LEFT, right: RIGHT, cross: CROSS } = PAD;
const FOUR = [UP, LEFT, RIGHT, CROSS];

// the Japanese disc's ball and level words over the base's table
const jp = releases.find((r) => r.id === "jp").objects.motion;
const JAPANESE = {
  ...TABLES,
  motion: { ...motion, play: jp.play, types: { ...motion.types, ...jp.types } },
};

/** The row with the start on its end, facing along it. */
const ROW = level(row(10, 18), [start()]);

const levelAt = (world, slot) =>
  mapData.levels.find((l) => l.pack === `/${world}/${world}.PAK` && l.index === slot);

const indexes = new Map();

/** The index of `l`, built once. */
const indexOf = (l) => indexes.get(l) ?? indexes.set(l, index(l)).get(l);

/** Where a recording is tried: `l` with its index, under `tables`, with `disc` the disc shown. */
const where = (l, tables = TABLES, disc = "us") => ({ level: l, idx: indexOf(l), tables, disc });

const same = (a, b) => a.every((v, i) => v === b[i]);
const alike = (a, b) => a.face === b.face && same(a.cell, b.cell);

/** What a frame said and left of `run`. */
const left = (run, events) => JSON.stringify(events) + digest(run);

/** The maker of a hand that gives the words of `spans`, a word a frame, and is done past them. */
const spanned = (spans) => () => {
  const words = held(spans);
  return (run) => words[run.words.frame] ?? null;
};

/** The runs of `words`, each a word and the frames it was held. */
function runsOf(words) {
  const runs = [];
  for (const word of words)
    if (runs.at(-1)?.[0] === word) runs.at(-1)[1] += 1;
    else runs.push([word, 1]);
  return runs;
}

/** The stop the event `e` of the frame `run` has just run makes, spelled apart from the module. */
function madeBy(run, e) {
  if (e.sent) return { cell: e.sent.to.cell, face: e.sent.to.face };
  return e.at && !e.again ? { cell: blockUnder(run.ball), face: faceUnder(run.ball) } : null;
}

/** A run of `l` under the hand `make` makes, each word logged then run: its way and its bytes. */
function handed(l, make, { tables = TABLES, disc = "us", put = null, began, digests } = {}) {
  const run = startRun(l, indexOf(l), tables, circuits(), null, null, null, put, began);
  const log = logOf(run, disc);
  const hand = make();
  const way = [{ cell: blockUnder(run.ball), face: faceUnder(run.ball) }];
  const out = { run, way, made: [-1], words: [], rests: [], said: [], frames: [] };
  for (const more = bounded(20000); !run.words.outcome && more();) {
    const word = hand(run, way);
    if (word === null) break;
    const f = run.words.frame;
    if (run.ball.state === REST && word === 0) out.rests.push(f);
    out.words.push(word);
    take(log, f, word, way.length);
    const events = frame(run, word);
    for (const e of events) {
      const stop = madeBy(run, e);
      if (!stop || alike(way.at(-1), stop)) continue;
      way.push(stop);
      out.made.push(f);
    }
    out.said.push(...events);
    if (digests) out.frames.push(left(run, events));
  }
  out.recording = recordingOf(log, way.length, run.words.outcome);
  out.bytes = pack(out.recording);
  return out;
}

/** The stops a re-run answers, as stations. */
const stations = (ran) => ran.stops.map(({ cell, face }) => ({ cell, face }));

// --- the stops -----------------------------------------------------------------------------

test("the stop a frame's event makes is the station the ball has come to, read off the ball as the frame left it, whether it rolled there or landed there, and for a teleporter's send the station the ball is sent to, joined by a leap; a stop said again and every other event make none", () => {
  const run = begin(ROW);
  let said = [];
  assert.ok(until(run, UP, (_, events) => (said = events).some((e) => e.at)));
  const here = { cell: [17, 17, 17], face: TOP };
  const rolled = said.find((e) => e.at);
  assert.deepEqual(stopOf(run, rolled), { station: here, leap: false });
  assert.deepEqual(stopOf(run, { at: "landed", down: -40 }), { station: here, leap: false });
  assert.equal(stopOf(run, { at: "landed", again: true }), null, "a stop said again");
  const to = { cell: [3, 4, 5], face: 2 };
  assert.deepEqual(stopOf(run, { sent: { from: here, to } }), { station: to, leap: true });
  const none = [
    { turned: 1 },
    { face: "wrap" },
    { took: { key: 7 } },
    { rode: { key: 7 } },
    { sending: { key: 7, face: TOP } },
    { fell: { key: 7 } },
    { lost: true },
    { ended: { code: play.ending.lost } },
  ];
  for (const event of none) assert.equal(stopOf(run, event), null, Object.keys(event)[0]);
});

test("a station is taken as a way's next stop, joined to the stop before by the roll or the jump that reaches it, or by a leap where one is said or where no step joins the two, and the station the way ends on is not taken again", () => {
  const k = headingOn(TOP, ALONG);
  const at = (y, face = TOP) => ({ cell: [17, y, 17], face });
  const way = { stations: [], steps: [] };
  assert.equal(stopped(way, at(18)), true);
  assert.deepEqual(way, { stations: [at(18)], steps: [] }, "the first joined by nothing");
  assert.equal(stopped(way, at(17)), true);
  assert.equal(stopped(way, at(17)), false, "the station it ends on");
  assert.equal(stopped(way, at(17), true), false, "nor by a leap");
  assert.equal(stopped(way, at(15)), true);
  assert.equal(stopped(way, at(14), true), true);
  assert.equal(stopped(way, at(11)), true);
  assert.equal(stopped(way, at(11, 5)), true);
  assert.equal(stopped(way, at(17)), true, "a station it holds, come to again");
  assert.deepEqual(way.stations, [at(18), at(17), at(15), at(14), at(11), at(11, 5), at(17)]);
  assert.deepEqual(way.steps, [{ k, o: 0 }, { k, o: JUMP, d: 0 }, null, null, null, null]);
});

// --- three hands' runs ---------------------------------------------------------------------

/** BONUS 22's way up to its first stack of crumbling blocks: each step's heading and outcome. */
const CLIMB = [
  [1, 0],
  [1, 0],
  [1, 1],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
  [1, 2],
  [0, 2],
  [0, 0],
  [0, 0],
  [0, 0],
  [0, 0],
];
const STACK_TOP = [21, 22, 13];
const STACK_FOOT = [21, 17, 13];
/** The heading the way goes on in from the stack's foot, and the first block on it that holds. */
const ONWARD = [0, 0, 1];
const PAST = [21, 17, 17];

/** BONUS 22's hand by the run's state: the climb, a turn pressed in each fall, on from the foot. */
function overTheStack() {
  let climb = null;
  let rested = 0;
  return (run) => {
    const b = run.ball;
    if (!climb) {
      const way = [{ cell: blockUnder(b), face: faceUnder(b) }];
      const steps = CLIMB.map(([k, o]) => ({ k, o }));
      for (const { k, o } of steps) way.push(step(way.at(-1), k, o));
      climb = courseDriver({ stations: way, steps });
    }
    if (!climb.done(run)) {
      const word = climb.pad(run);
      if (!climb.done(run)) return word;
    }
    if (!same(b.h, ONWARD)) return b.state === FALL && !b.turn && !turning(b) ? LEFT : 0;
    const under = blockUnder(b);
    if (same(under, PAST) && b.state === REST) rested += 1;
    if (rested > 30) return null;
    return under[0] === PAST[0] && under[1] === PAST[1] && under[2] < PAST[2] ? UP : 0;
  };
}

/** LEVEL 68's hand: onto the teleporter beside the start, sent, and on round an edge. */
const SENT = [
  [40, UP],
  [30, 0],
  [45, UP],
  [20, 0],
];

/** LEVEL 85's hand: on, a rest, a turn, on and a jump onto a boost button a captivator passes. */
const WANDERED = [
  [60, UP],
  [30, 0],
  [3, LEFT],
  [39, 0],
  [97, UP],
  [4, UP | CROSS],
  [73, UP],
];

const RUNS = {
  "BONUS 22": { l: levelAt("HAZE", 15), make: overTheStack },
  "LEVEL 68": { l: levelAt("COWBOY", 7), make: spanned(SENT) },
  "LEVEL 85": { l: levelAt("FIELD", 9), make: spanned(WANDERED) },
};
const keeps = new Map();

/** The run of `name`'s level under its hand, made once. */
const kept = (name) =>
  keeps.get(name) ?? keeps.set(name, handed(RUNS[name].l, RUNS[name].make)).get(name);

test("a hand's run is run again from its recording's bytes to its own stops, each on the frame the hand's run made it, to its own count of frames and to its own ending, and is found to play as kept: through a fall down crumbling blocks on BONUS 22, through a teleporter on LEVEL 68 and past wandering captivators on LEVEL 85", () => {
  for (const [name, { l }] of Object.entries(RUNS)) {
    const hand = kept(name);
    const { outcome } = hand.run.words;
    assert.ok(hand.way.length > 4, `${name}: the hand's run made its stops`);
    const ran = rerun(unpack(hand.bytes), l, indexOf(l), TABLES);
    assert.deepEqual(stations(ran), hand.way, name);
    assert.deepEqual(
      ran.stops.map((stop) => stop.frame),
      hand.made,
      name,
    );
    assert.deepEqual([ran.frames, ran.outcome], [hand.words.length, outcome], name);
    assert.deepEqual(hand.recording.closing, { stops: ran.stops.length, outcome: ran.outcome });
    const { why, recording, ran: tested } = tried(hand.bytes, hand.way, where(l));
    assert.equal(why, null, name);
    assert.deepEqual([recording, tested], [hand.recording, ran], name);
  }
  assert.ok(
    kept("BONUS 22").said.some((e) => e.fell),
    "blocks fell",
  );
  const sent = kept("LEVEL 68");
  const { to } = sent.said.find((e) => e.sent).sent;
  assert.ok(alike(sent.way[2], to) && !alike(sent.way[1], to), "sent on from its second stop");
  const wandered = kept("LEVEL 85");
  assert.ok(wandered.run.world.moved > 0, "the captivators moved");
});

test("the same recordings with idle frames slipped in at the last rest before the hand's last press, closed as they were kept, are found stale wherever the run then ends otherwise and to play as kept wherever it ends as it did, runs among them that end otherwise with every stop one the kept run made next", () => {
  const found = { asKept: [], unseen: [] };
  for (const [name, { l }] of Object.entries(RUNS)) {
    const hand = kept(name);
    const pressed = hand.words.findLastIndex((word) => word !== 0);
    const rest = hand.rests.findLast((f) => f < pressed);
    assert.ok(rest > 0, `${name}: a rest to slip frames in at`);
    for (const slip of [1, 2, 3, 5, 8, 13, 21]) {
      const words = hand.words.toSpliced(rest, 0, ...Array(slip).fill(0));
      const again = handed(l, () => (run) => words[run.words.frame] ?? null);
      const next = again.way.every((stop, i) => i < hand.way.length && alike(stop, hand.way[i]));
      const asKept =
        next &&
        again.way.length === hand.way.length &&
        again.run.words.outcome === hand.run.words.outcome &&
        again.words.length === words.length;
      const bytes = pack({ ...hand.recording, runs: runsOf(words) });
      const { why } = tried(bytes, hand.way, where(l));
      assert.equal(why, asKept ? null : UNFIT.stale, `${name} with ${slip} frames slipped in`);
      if (asKept) found.asKept.push(`${name} +${slip}`);
      else if (next) found.unseen.push(`${name} +${slip}`);
    }
  }
  assert.ok(found.asKept.length > 0, "runs that end as kept");
  assert.ok(
    found.unseen.length > 0,
    "runs that end otherwise with no stop the kept run did not make",
  );
});

// --- BONUS 22 ------------------------------------------------------------------------------

test("on BONUS 22 a hand that turns about in the air takes the ball down a stack of crumbling blocks, and its words run again from their bytes to the same stops and frames", () => {
  const l = levelAt("HAZE", 15);
  const turns = [];
  const hand = handed(
    l,
    () => {
      const give = overTheStack();
      return (run, way) => {
        const word = give(run);
        if (word & LEFT && way.length > CLIMB.length) turns.push(run.ball.state);
        return word;
      };
    },
    { digests: true },
  );
  const { way, run } = hand;
  const top = way.findIndex((stop) => same(stop.cell, STACK_TOP));
  const foot = way.findIndex((stop) => same(stop.cell, STACK_FOOT));
  assert.deepEqual([top, foot], [CLIMB.length, CLIMB.length + 5], "the stack is five blocks deep");
  const down = FACE_NORMAL[way[top].face].map((v) => -v || 0);
  for (let i = top + 1; i <= foot; i++) {
    const fall = way[i].cell.map((v, axis) => v - way[i - 1].cell[axis]);
    assert.deepEqual([fall, way[i].face], [down, way[top].face], `stop ${i}, a block down`);
  }
  assert.deepEqual(way.at(-1), { cell: PAST, face: way[foot].face });
  assert.equal(way.length, foot + 5, "four blocks on from the foot");
  assert.deepEqual(turns, [FALL, FALL], "the turn about pressed twice, in the air");
  assert.ok(same(run.ball.h, ONWARD) && hand.made[foot] > hand.made[top]);
  assert.equal(hand.words[hand.made[foot] + 1], UP, "the roll from the frame after the landing");
  assert.ok(run.world.gone.has(cellKey(...STACK_FOOT)), "the foot has fallen behind the ball");
  assert.equal(run.words.outcome, 0, "the ball is on the level");

  const back = unpack(JSON.parse(JSON.stringify(hand.bytes)));
  assert.deepEqual(back, hand.recording);
  const frames = [];
  const ran = rerun(back, l, indexOf(l), TABLES, (again, events) =>
    frames.push(left(again, events)),
  );
  assert.equal(parts(hand.frames, frames), -1);
  assert.deepEqual(stations(ran), way);
  assert.deepEqual([ran.frames, ran.outcome], [hand.words.length, 0]);
  assert.equal(tried(hand.bytes, way, where(l)).why, null);
});

// --- the re-run ----------------------------------------------------------------------------

test("a re-run needs no page and runs on circuits of its own: under Node, with no window and no document, a run whose ball throws a switch that puts out the beam across its way is run again to its own stops while the map's presses hold a press of that circuit, and leaves the map's presses as they stood", () => {
  assert.equal(globalThis.window, undefined);
  assert.equal(globalThis.document, undefined);
  const ends = [
    [15, 15, 16],
    [19, 15, 16],
  ];
  const records = [start(), on(17, TYPE.SWITCH, { colour: 2 }), beam(16)];
  const l = level([...row(10, 18), ...ends], records);
  const hand = handed(
    l,
    spanned([
      [110, UP],
      [20, 0],
    ]),
  );
  assert.ok(hand.said.some((e) => e.threw) && !hand.said.some((e) => e.dying));
  assert.ok(blockUnder(hand.run.ball)[1] < 15, "past the beam");
  const pressed = new Map([[2, [5]]]);
  state.presses = pressed;
  try {
    const ran = rerun(unpack(hand.bytes), l, indexOf(l), TABLES);
    assert.deepEqual(stations(ran), hand.way);
    assert.deepEqual([ran.frames, ran.outcome], [hand.words.length, 0]);
    assert.equal(tried(hand.bytes, hand.way, where(l)).why, null);
    assert.equal(state.presses, pressed);
    assert.deepEqual([...pressed], [[2, [5]]]);
  } finally {
    state.presses = new Map();
  }
});

/** A short hand's run of the row: two blocks on and a rest. */
const rolled = () =>
  handed(
    ROW,
    spanned([
      [60, UP],
      [10, 0],
    ]),
  );

test("a re-run answers null, with no error, for what is no recording, for one the bytes cannot spell and for one that begins on no face the ball can stand on, a station in the air or a face with a block over it, which a trial finds stale, and runs one that begins on any face it can from that face", () => {
  const { recording, way } = rolled();
  const run = (changed) => rerun({ ...recording, ...changed }, ROW, indexOf(ROW), TABLES);
  const from = (at) => run({ opening: { ...recording.opening, at } });
  assert.deepEqual(stations(run({})), way, "the recording as it was kept");
  for (const none of [null, undefined, {}, [], "AQID", { opening: recording.opening }])
    assert.equal(rerun(none, ROW, indexOf(ROW), TABLES), null);
  const { at } = recording.opening;
  assert.equal(from({ ...at, h: [1, 1, 0] }), null, "a heading off the face");
  assert.equal(from({ ...at, cell: [17, SIDE, 17] }), null, "a cell off the lattice");
  assert.equal(run({ runs: [[UP, CEILING + 1]] }), null, "frames past the ceiling");
  assert.equal(run({ runs: [[PAD.down, 3]] }), null, "a key the rules do not read");
  assert.equal(from({ ...at, cell: [5, 5, 5] }), null, "a station in the air");
  const ahead = FACE_NORMAL.findIndex((n) => same(n, ALONG));
  const covered = { cell: [17, 15, 17], face: ahead, h: tangent(ahead, 0) };
  assert.equal(from(covered), null, "a face with a block over it");
  const nowhere = pack({ ...recording, opening: { ...recording.opening, at: covered } });
  const found = { why: UNFIT.stale, recording: unpack(nowhere), ran: null };
  assert.deepEqual(tried(nowhere, way, where(ROW)), found, "which a trial finds stale");
  const end = { cell: [17, 10, 17], face: ahead, h: tangent(ahead, 0) };
  assert.deepEqual(from(end).stops[0], { cell: [17, 10, 17], face: ahead, frame: -1 });
  const on = way.map(({ cell: [x, y, z], face }) => ({ cell: [x, y - 4, z], face }));
  assert.deepEqual(stations(from({ ...at, cell: [17, 14, 17] })), on, "four blocks along the row");
});

/** LEVEL 5's hand: a hop held, on, a turn and on. */
const HOPPED = [
  [30, 0],
  [40, CROSS],
  [30, 0],
  [45, UP],
  [20, 0],
  [3, RIGHT],
  [30, 0],
  [140, UP],
];

test("a run begun on a station the ball was put on, with the guard set, a fruit word and Hold to hop on, under the Japanese disc's table, is run again as its recording's opening says it began, to what every frame said and left, and otherwise where the opening names another station, heading, guard, fruit word or choice of Hold to hop", () => {
  const l = levelAt("HIRO", 4);
  const put = { cell: [19, 15, 17], face: TOP, h: [0, 1, 0] };
  const began = { guard: true, fruit: 1, hold: true };
  const options = { tables: JAPANESE, disc: "jp", put, began, digests: true };
  const hand = handed(l, spanned(HOPPED), options);
  const { opening } = hand.recording;
  assert.deepEqual(opening, { at: put, ...began, disc: "jp" });
  assert.ok(
    hand.way.length > 3 && hand.said.some((e) => e.turned),
    "the hand rolled and turned it",
  );
  const framesOf = (recording) => {
    const frames = [];
    rerun(recording, l, indexOf(l), JAPANESE, (run, events) => frames.push(left(run, events)));
    return frames;
  };
  assert.equal(parts(hand.frames, framesOf(unpack(hand.bytes))), -1);
  assert.equal(tried(hand.bytes, hand.way, where(l, JAPANESE, "jp")).why, null);
  const otherwise = {
    station: { at: { ...put, cell: [19, 16, 17] } },
    heading: { at: { ...put, h: [0, -1, 0] } },
    guard: { guard: false },
    fruit: { fruit: null },
    hold: { hold: false },
  };
  for (const [name, other] of Object.entries(otherwise)) {
    const frames = framesOf({ ...hand.recording, opening: { ...opening, ...other } });
    assert.notEqual(parts(hand.frames, frames), -1, `begun with another ${name}`);
  }
});

test("a re-run runs no frame past its recording's last word and none past the level's ending, and hands each frame it runs to its caller once, the run and what the frame said", () => {
  const { recording, words } = rolled();
  const seen = [];
  const ran = rerun(recording, ROW, indexOf(ROW), TABLES, (run, events) =>
    seen.push([run.words.frame, events.length]),
  );
  assert.equal(ran.frames, words.length);
  assert.deepEqual(
    seen.map(([f]) => f),
    words.map((_, f) => f + 1),
  );
  assert.ok(seen.some(([, said]) => said > 0));
  let frames = 0;
  const out = rerun({ ...recording, runs: [[0, CEILING]] }, ROW, indexOf(ROW), TABLES, () => {
    frames += 1;
  });
  assert.equal(out.outcome, play.clock.out, "the clock ran out");
  assert.ok(out.frames < CEILING && out.frames === frames, `${out.frames} frames run`);
  assert.deepEqual(stations(out), [{ cell: [17, 18, 17], face: TOP }]);
});

/** A seeded generator of numbers from nothing to short of one. */
function dice(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

test("whatever recording the bytes spell, begun on any face of LEVEL 85's blocks or anywhere else on the lattice, with any words, a re-run of it and a trial of it end with no error: null for a station the ball cannot stand on, and else stops that begin on its station, each made on a frame it ran", () => {
  const l = levelAt("FIELD", 9);
  const roll = dice(85);
  const among = (n) => Math.floor(roll() * n);
  let ran = 0;
  for (let n = 0; n < 120; n++) {
    const i = among(l.cells.length / 4) * 4;
    const cell = roll() < 0.8 ? l.cells.slice(i, i + 3) : [among(SIDE), among(SIDE), among(SIDE)];
    const face = among(FACE_NORMAL.length);
    const at = { cell, face, h: tangent(face, among(4)) };
    const words = Array.from({ length: 1 + among(5) }, () =>
      Array(1 + among(50)).fill(FOUR.reduce((word, key) => (roll() < 0.4 ? word | key : word), 0)),
    );
    const runs = runsOf(words.flat());
    const fruit = roll() < 0.5 ? null : among(256);
    const opening = { at, guard: roll() < 0.5, fruit, hold: roll() < 0.5, disc: "us" };
    const recording = { opening, runs, closing: { stops: 1 + among(4), outcome: 0 } };
    const out = rerun(recording, l, indexOf(l), TABLES);
    const { why } = tried(pack(recording), [{ cell, face }], where(l));
    assert.ok(why === null || why === UNFIT.stale, `${why}`);
    if (out === null) continue;
    ran += 1;
    assert.deepEqual(out.stops[0], { cell, face, frame: -1 });
    assert.ok(out.frames <= words.flat().length);
    assert.ok(out.stops.every((stop) => stop.frame < out.frames));
  }
  assert.ok(ran > 20 && ran < 120, `${ran} of them ran`);
});

// --- the trial -----------------------------------------------------------------------------

test("a recording that is not to be replayed gets the word for why: one kept on another disc that disc's word, with the recording as read and nothing run; any recording in a Simon room the room's word; and bytes of a version the reader does not know, bytes cut short and no bytes at all the word for what cannot be read", () => {
  const l = levelAt("COWBOY", 7);
  const other = handed(l, spanned(SENT), { tables: JAPANESE, disc: "jp" });
  assert.equal(other.recording.opening.disc, "jp");
  assert.deepEqual(tried(other.bytes, other.way, where(l)), {
    why: UNFIT.disc,
    recording: other.recording,
    ran: null,
  });
  assert.equal(tried(other.bytes, other.way, where(l, JAPANESE, "jp")).why, null);
  const { bytes, way } = kept("LEVEL 68");
  const none = { recording: null, ran: null };
  assert.deepEqual(tried(bytes, way, where(room())), { why: UNFIT.simon, ...none });
  assert.deepEqual(tried(null, way, where(room())), { why: UNFIT.simon, ...none });
  const unread = [
    ["a later version", bytes.with(0, 2)],
    ["no version", bytes.with(0, 0)],
    ["cut short in its head", bytes.slice(0, 6)],
    ["no bytes", []],
    ["nothing", null],
    ["text", "AQID"],
  ];
  for (const [name, given] of unread)
    assert.deepEqual(tried(given, way, where(l)), { why: UNFIT.unread, ...none }, name);
  assert.deepEqual(Object.values(UNFIT).sort(), ["disc", "simon", "stale", "unread"]);
});

test("a recording is stale where its run makes a stop the route does not have next, another station in a stop's place or a stop past the end of a route short of its cap; a route that goes on past the recording's stops, as a route goes on growing past a log's cut, is no difference", () => {
  const l = levelAt("COWBOY", 7);
  const { bytes, way } = kept("LEVEL 68");
  const why = (route) => tried(bytes, route, where(l)).why;
  assert.equal(why(way), null);
  assert.equal(why([...way, { cell: [17, 15, 17], face: TOP }, way[0]]), null, "a longer route");
  for (let i = 0; i < way.length; i++) {
    const moved = { cell: way[i].cell.with(0, 3), face: way[i].face };
    const turned = { cell: way[i].cell, face: (way[i].face + 1) % FACE_NORMAL.length };
    assert.equal(why(way.with(i, moved)), UNFIT.stale, `another block at stop ${i}`);
    assert.equal(why(way.with(i, turned)), UNFIT.stale, `another face at stop ${i}`);
    assert.equal(why(way.slice(0, i)), UNFIT.stale, `a route of ${i} stops`);
  }
  assert.equal(why(way.toSpliced(2, 1)), UNFIT.stale, "a stop left out");
  assert.equal(why(way.toReversed()), UNFIT.stale);
});

test("a route cut at its cap is no difference to a run that makes more stops than the cap, the stops the route holds still held to those the run makes, and a route a stop short of its cap is one the run outgoes", () => {
  const long = level(row(10, 18), [start()], 250);
  const hand = handed(long, () => (run, way) => (way.length > CAP + 2 ? null : UP));
  const { way, bytes } = hand;
  assert.ok(way.length > CAP && hand.recording.closing.stops === way.length);
  const why = (route) => tried(bytes, route, where(long)).why;
  assert.equal(why(way.slice(0, CAP)), null, "the way as the planner keeps it");
  assert.equal(why(way.slice(0, CAP - 1)), UNFIT.stale, "a stop short of the cap");
  const strayed = way.slice(0, CAP).with(CAP - 1, way[0]);
  assert.equal(why(strayed), UNFIT.stale, "another station at the cap's last stop");
});

test("a recording is stale where the level ends before its last word, where its run makes another count of stops than its closing or where its last frame leaves another outcome than its closing, and plays as kept to an ending that comes on its last word", () => {
  const off = handed(
    ROW,
    spanned([
      [30, 0],
      [3, LEFT],
      [25, 0],
      [2, UP | CROSS],
      [400, 0],
    ]),
  );
  const { recording, way } = off;
  const { runs, closing } = recording;
  assert.deepEqual(closing, { stops: way.length, outcome: play.ending.lost });
  assert.ok(off.words.length < 460, "lost short of the hand's last word");
  const why = (changed) => tried(pack({ ...recording, ...changed }), way, where(ROW)).why;
  assert.equal(why({}), null, "ended on its last word, as it closes");
  assert.equal(why({ runs: [...runs, [UP, 1]] }), UNFIT.stale, "a word past the ending");
  assert.equal(why({ runs: runs.with(-1, [0, runs.at(-1)[1] - 1]) }), UNFIT.stale, "a word short");
  for (const stops of [closing.stops - 1, closing.stops + 1, 0])
    assert.equal(why({ closing: { ...closing, stops } }), UNFIT.stale, `${stops} stops`);
  for (const outcome of [0, play.ending.exit, play.clock.out])
    assert.equal(why({ closing: { ...closing, outcome } }), UNFIT.stale, `outcome ${outcome}`);
  const on = rolled();
  const lost = { ...on.recording.closing, outcome: play.ending.lost };
  const closed = pack({ ...on.recording, closing: lost });
  assert.equal(
    tried(closed, on.way, where(ROW)).why,
    UNFIT.stale,
    "a run that goes on, closed lost",
  );
});

// --- on from a stop ------------------------------------------------------------------------

/** A teleporter on the lower row's block at `y`, facing on along it, that sends to record `to`. */
const sender = (y, to) => ({
  x: 17,
  y,
  z: 18,
  kind: KIND.PLAIN,
  on: [thing(TOP, TYPE.TELEPORTER, { colour: 1, facing: 3, link: link(to) })],
});

/** A level whose start faces across its row and whose way falls and is sent on by teleporters. */
const FALLS = level(
  [...row(15, 18), [17, 15, 18], [17, 14, 18], [17, 13, 18], [17, 12, 18]],
  [
    on(18, TYPE.START, { facing: 4 }),
    on(17, TYPE.COIN),
    { x: 17, y: 15, z: 17, kind: KIND.CRUMBLING, type: 1, f: Array(11).fill(0) },
    sender(14, 4),
    sender(13, 3),
  ],
);
const CRUMBLES = [17, 15, 17];
const LANDS = [17, 15, 18];
const SENDS = [17, 14, 18];
const LAST = [17, 12, 18];

/** A hand that turns at rest to face along the row and rolls on, resting through the fall. */
function overTheFall() {
  let rested = 0;
  return (run) => {
    const b = run.ball;
    const [, y, z] = blockUnder(b);
    if (!same(b.h, ALONG)) return LEFT;
    if (z === CRUMBLES[2]) return y > CRUMBLES[1] ? UP : 0;
    if (y > LAST[1]) return b.state === FALL ? 0 : UP;
    if (b.state === REST) rested += 1;
    return rested > 20 ? null : 0;
  };
}

/** A ball at rest on `station` of `l`, on a level that goes on, as play's level holds it. */
function resting(l, { cell, face }) {
  const run = startRun(l, indexOf(l), TABLES, circuits());
  stand(run, { cell, face, h: tangent(face, 0) });
  return { run, ended: null };
}

test("a replay goes on from the frame after the one that first brought the kept run to the stop the ball rests on", () => {
  const hand = handed(FALLS, overTheFall);
  const { way } = hand;
  const ran = rerun(hand.recording, FALLS, indexOf(FALLS), TABLES);
  assert.ok(way.length > 5 && ran.frames === hand.words.length);
  const from = (stations, live, run = ran) => onwardFrom(run, stations, live);
  for (let i = 1; i < way.length - 1; i++) {
    assert.equal(stopAt(way, way[i]), i);
    assert.equal(from(way, resting(FALLS, way[i])), hand.made[i] + 1, `at rest on stop ${i}`);
  }
  assert.equal(from(way, resting(FALLS, way[0])), 0, "the first stop, where the run began");
  const last = way.at(-1);
  assert.deepEqual([stopAt(way, last), from(way, resting(FALLS, last))], [-1, 0], "the last stop");
  const beside = { cell: way[1].cell, face: FACE_NORMAL.findIndex((n) => n[0] === 1) };
  assert.deepEqual([stopAt(way, beside), from(way, resting(FALLS, beside))], [-1, 0], "no stop");
  const rolling = resting(FALLS, way[1]);
  rolling.run.words.wait = 0;
  frame(rolling.run, UP);
  assert.deepEqual(blockUnder(rolling.run.ball), way[1].cell);
  assert.equal(from(way, rolling), 0, "a ball that moves");
  const ended = { ...resting(FALLS, way[2]), ended: { code: play.ending.lost } };
  assert.equal(from(way, ended), 0, "a level that has ended");
  const [a, b, c, d] = way;
  const twice = [a, b, c, b, d];
  const frames = [-1, 10, 20, 30, 40];
  const stops = twice.map((stop, i) => ({ ...stop, frame: frames[i] }));
  const over = { stops, frames: 50, outcome: 0 };
  assert.equal(stopAt(twice, b), 1);
  assert.equal(from(twice, resting(FALLS, b), over), 11, "the first time the run came to it");
  const short = { stops: stops.slice(0, 3), frames: 25, outcome: 0 };
  assert.equal(from(twice, resting(FALLS, c), short), 21, "the last stop of a run cut short");
  assert.equal(from([a, b, c, d, way[4]], resting(FALLS, d), short), 0, "a stop past the run");
  const ending = { stops: stops.slice(0, 3), frames: 21, outcome: 0 };
  assert.equal(from(twice, resting(FALLS, c), ending), 0, "a stop made on the run's last frame");
});

/** The last two stations rested on once the ball's rest is `rest`, spelled apart from the module. */
const restsWith = (rests, rest) =>
  rests.length && alike(rests.at(-1), rest)
    ? [...rests.slice(0, -1), rest]
    : [...rests.slice(-1), rest];

/** Play's level as a start again lays it for a replay of `recording`, to go on from `from`. */
function laid(l, recording, stations, from) {
  const { opening } = recording;
  const run = startRun(l, indexOf(l), TABLES, circuits(), null, null, null, opening.at, opening);
  const walk = { stations: [{ cell: opening.at.cell, face: opening.at.face }], steps: [] };
  const driver = replayDriver(recording, stations, from);
  return { run, log: logOf(run, opening.disc), walk, rests: [], broken: new Set(), driver };
}

test("a run started again and run on unseen to a stop's frame stands as a replay played from its start stands there", () => {
  const hand = handed(FALLS, overTheFall);
  const { way, recording } = hand;
  const lands = way.findIndex((stop) => same(stop.cell, LANDS));
  const sends = way.findIndex((stop) => same(stop.cell, SENDS));
  assert.deepEqual(way[lands - 1].cell, CRUMBLES);
  assert.deepEqual([sends, way.length], [lands + 1, lands + 4], "sent a block on, and one more");
  assert.deepEqual(way.at(-1), { cell: LAST, face: TOP });
  assert.ok(hand.said.some((e) => e.sent) && stepBetween(way[sends], way[sends + 1]) !== null);
  let rests = [];
  const broken = new Set();
  const played = [];
  const ran = rerun(recording, FALLS, indexOf(FALLS), TABLES, (run, events) => {
    rests = restsWith(rests, run.ball.rest);
    for (const e of events) if (e.broke) broken.add(e.broke.key);
    played.push({ left: digest(run), rests, broken: [...broken] });
  });
  assert.equal(played.length, hand.words.length);
  assert.ok(!same(recording.opening.at.h, ALONG), "begun facing across the row");
  assert.deepEqual(
    played[ran.stops[1].frame].rests.map((rest) => [rest.cell, same(rest.h, ALONG)]),
    [[way[0].cell, true]],
    "the first stop, turned on at rest, kept once, by the heading turned to",
  );
  const fresh = laid(FALLS, recording, way, 0);
  const began = digest(fresh.run);
  runOn(fresh);
  assert.deepEqual([fresh.driver.from, fresh.log.frames], [0, 0], "from its start, no frame");
  assert.equal(digest(fresh.run), began);
  for (let i = 1; i < way.length - 1; i++) {
    const from = ran.stops[i].frame + 1;
    const live = laid(FALLS, recording, way, from);
    assert.equal(live.driver.from, from);
    runOn(live);
    const then = played[from - 1];
    assert.equal(digest(live.run), then.left, `stop ${i}: the run`);
    assert.deepEqual(blockUnder(live.run.ball), way[i].cell, `stop ${i}: the ball on it`);
    assert.deepEqual(live.walk.stations, way.slice(0, i + 1), `stop ${i}: the way`);
    assert.equal(live.walk.steps.length, i);
    assert.deepEqual(live.rests, then.rests, `stop ${i}: the rests`);
    assert.deepEqual([...live.broken], then.broken, `stop ${i}: the blocks broken`);
    assert.deepEqual([live.log.frames, live.log.cut], [from, null], `stop ${i}: the log`);
    assert.equal(live.log.pressed, false, `stop ${i}: no press of the run's own`);
    const words = runsOf(hand.words.slice(0, from));
    assert.deepEqual(recordingOf(live.log, i + 1).runs, words, `stop ${i}: the words to it`);
  }
  const from = ran.stops[lands].frame + 1;
  const live = laid(FALLS, recording, way, from);
  runOn(live);
  const { run, walk, driver } = live;
  assert.deepEqual([...run.world.gone], [cellKey(...CRUMBLES)], "the crumbling block has gone");
  assert.deepEqual([run.world.taken.size, run.words.score > 0], [1, true], "the coin is taken");
  assert.deepEqual([...live.broken], [cellKey(...CRUMBLES)]);
  assert.equal(walk.steps[lands - 1], null, "the fall a leap of the way");
  assert.deepEqual(
    live.rests.map((rest) => rest.cell),
    [CRUMBLES, LANDS],
    "the last two stations rested on",
  );
  const sent = laid(FALLS, recording, way, ran.stops[sends + 1].frame + 1);
  runOn(sent);
  assert.deepEqual(blockUnder(sent.run.ball), way[sends + 1].cell);
  assert.equal(sent.walk.steps[sends], null, "the send a leap of the way, though a roll joins it");
  let why = driver.done(run, walk.stations);
  for (const more = bounded(1000); !why && more(); why = driver.done(run, walk.stations)) {
    const pad = driver.pad(run);
    take(live.log, run.words.frame, pad, walk.stations.length);
    for (const e of frame(run, pad)) {
      const stop = stopOf(run, e);
      if (stop) stopped(walk, stop.station, stop.leap);
    }
    assert.equal(digest(run), played[run.words.frame - 1].left, `frame ${run.words.frame}`);
  }
  assert.equal(why, REPLAYED.kept);
  assert.deepEqual([run.words.frame, walk.stations], [hand.words.length, way]);
  assert.deepEqual(pack(recordingOf(live.log, walk.stations.length)), hand.bytes);
});

test("a run is run on unseen no further than its level's ending, whatever frame its driver names, the log holding a word for each frame it ran", () => {
  const { recording, way } = rolled();
  const live = laid(ROW, { ...recording, runs: [[0, CEILING]] }, way, CEILING);
  // the module keeps this loop, so its turns are counted where it asks the driver for a word
  const more = bounded(CEILING);
  const { pad } = live.driver;
  live.driver.pad = (run) => more() && pad(run);
  runOn(live);
  const { frame: ran, outcome } = live.run.words;
  assert.equal(outcome, play.clock.out, "the clock ran out");
  assert.ok(ran < CEILING, `${ran} frames run`);
  assert.deepEqual([live.log.frames, live.log.cut], [ran, null]);
});
