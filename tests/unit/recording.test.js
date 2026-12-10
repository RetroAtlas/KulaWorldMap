import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, releases } from "./fixtures.js";
import { FACE_NORMAL } from "../../public/js/format/lattice.js";
import { index } from "../../public/js/viewer/data.js";
import { CAP, RECORDING_CAP } from "../../public/js/viewer/walk.js";
import { PAD } from "../../public/js/play/ball.js";
import { end, frame, restart, stand, startRun } from "../../public/js/play/rules.js";
import { startGame } from "../../public/js/play/game.js";
import {
  CEILING,
  CUT,
  REPLAYED,
  asksTwice,
  begins,
  cut,
  flipped,
  logOf,
  logged,
  pack,
  recorded,
  recordingOf,
  replayDriver,
  severed,
  take,
  turnedOutside,
  unpack,
} from "../../public/js/play/recording.js";
import {
  TABLES,
  TOP,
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
} from "./rules-level.js";

const { up: UP, left: LEFT, right: RIGHT, cross: CROSS, down: DOWN } = PAD;
const FOUR = UP | LEFT | RIGHT | CROSS;
const X_SIDE = 1;

// the Japanese disc's ball and level words over the base's table
const jp = releases.find((r) => r.id === "jp").objects.motion;
const JAPANESE = {
  ...TABLES,
  motion: { ...motion, play: jp.play, types: { ...motion.types, ...jp.types } },
};

/** The row with the start on its end, facing along it. */
const ROW = level(row(10, 18), [start()]);

/** A recording written out, and the bytes every reader takes for it. */
const KEPT = {
  opening: {
    at: { cell: [17, 18, 17], face: TOP, h: [0, -1, 0] },
    guard: true,
    fruit: 5,
    hold: false,
    disc: "jp",
  },
  runs: [
    [0, 21],
    [UP, 40],
    [UP | CROSS, 1],
    [LEFT, 3],
    [0, 1100],
    [RIGHT, 8],
    [UP | LEFT | RIGHT | CROSS, 9],
    [CROSS, 2],
  ],
  closing: { stops: 300, outcome: -3 },
};
const BYTES = [
  1, 79, 57, 176, 5, 2, 106, 112, 1, 44, 253, 12, 2, 31, 4, 144, 34, 11, 137, 1, 71, 248, 1, 129,
];

/** The bytes ahead of the runs, and where each of the eight runs ends. */
const HEAD = BYTES.slice(0, 11);
const ENDS = [13, 15, 16, 17, 20, 21, 23, 24];

/** A recording of `runs` that began and closed as the one written out, but for what is named. */
const kept = (runs = KEPT.runs, opening = {}, closing = {}) => ({
  opening: { ...KEPT.opening, ...opening },
  runs,
  closing: { ...KEPT.closing, ...closing },
});

/** The bytes written out with `n` of them from `i` given way to `bytes`. */
const but = (i, n, ...bytes) => BYTES.toSpliced(i, n, ...bytes);

/** A run's bytes, spelled apart from the writer: the keys' four bits and the frames less one. */
function spelled(keys, frames) {
  const n = frames - 1;
  const out = [(keys << 4) | (n > 7 ? 8 : 0) | (n & 7)];
  for (let rest = n >> 3; rest; rest >>= 7) out.push((rest > 127 ? 128 : 0) | (rest & 127));
  return out;
}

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

// --- the bytes -----------------------------------------------------------------------------

test("a recording's bytes are the bytes written out here, the version, how the run began, its closing and its runs, the reader gives the recording back from them, as an array or as a typed one, and it writes itself back unchanged", () => {
  assert.deepEqual(pack(KEPT), BYTES);
  assert.deepEqual(unpack(BYTES), KEPT);
  assert.deepEqual(unpack(Uint8Array.from(BYTES)), KEPT);
  assert.deepEqual(pack(unpack(BYTES)), BYTES);
});

test("the bytes spell the four keys the rules read in an order of their own, Up, Left, Right and Cross from a run's fifth bit up, whatever numbers the pad gives them", () => {
  const first = (word) => pack(kept([[word, 1]])).at(-1);
  assert.deepEqual([UP, LEFT, RIGHT, CROSS].map(first), [0x10, 0x20, 0x40, 0x80]);
  assert.equal(first(UP | CROSS), 0x90);
  for (let keys = 0; keys < 16; keys++) {
    const { runs } = unpack([...HEAD, keys << 4]);
    assert.deepEqual(pack(kept(runs)), [...HEAD, keys << 4]);
    assert.equal(runs[0][0] & ~FOUR, 0, "a word of the four keys alone");
  }
});

test("every recording the bytes can spell reads back as it was written, on every face and heading, begun either way with either choice of Hold to hop, with any fruit word or none, on each disc the map knows, and with runs of every length up to the ceiling", () => {
  const lengths = [1, 2, 8, 9, 1024, 1025, CEILING - 2069];
  const runs = lengths.map((frames, i) => [[UP, CROSS, LEFT | UP, 0][i % 4], frames]);
  const headings = [
    [0, 1, 0],
    [0, -1, 0],
    [1, 0, 0],
    [-1, 0, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];
  let read = 0;
  for (let face = 0; face < 6; face++)
    for (const h of headings)
      for (const fruit of [null, 0, 31, 255])
        for (const [guard, hold] of [
          [false, true],
          [true, false],
        ]) {
          const at = { cell: [face, 33 - face, 17 + face], face, h };
          const recording = kept(runs, { at, guard, hold, fruit, disc: releases[face % 3].id });
          const bytes = pack(recording);
          if (FACE_NORMAL[face].some((v, i) => v && h[i]))
            assert.equal(bytes, null, "off the face");
          else {
            assert.deepEqual(unpack(bytes), recording);
            read += 1;
          }
        }
  assert.equal(read, 6 * 4 * 4 * 2);
  for (const [stops, outcome] of [
    [0, 0],
    [65535, 127],
    [1, -128],
    [256, 3],
  ]) {
    const recording = kept([], {}, { stops, outcome });
    assert.deepEqual(unpack(pack(recording)), recording);
  }
  assert.deepEqual(unpack(pack(kept([[UP, CEILING]]))), kept([[UP, CEILING]]));
});

test("the writer answers null for a recording the bytes cannot spell: a station off the lattice or on no face, a heading off its face, a fruit word no byte holds, a disc's id no link spells, a closing out of its bytes, a word with a key the rules do not read, a run of no frames, two runs running of one word, more frames than the ceiling and more bytes than the cap", () => {
  const { at } = KEPT.opening;
  const refused = [
    ["nothing", null],
    ["no opening", { runs: [], closing: KEPT.closing }],
    ["no closing", { opening: KEPT.opening, runs: [] }],
    ["a cell off the lattice", kept([], { at: { ...at, cell: [17, 34, 17] } })],
    ["a cell of two numbers", kept([], { at: { ...at, cell: [17, 18] } })],
    ["a face a block has not", kept([], { at: { ...at, face: 6 } })],
    ["a heading off the face", kept([], { at: { ...at, h: [0, 0, 1] } })],
    ["no heading", kept([], { at: { ...at, h: null } })],
    ["a guard that is a number", kept([], { guard: 1 })],
    ["no choice of Hold to hop", kept([], { hold: undefined })],
    ["a fruit word past a byte", kept([], { fruit: 256 })],
    ["a fruit word below nothing", kept([], { fruit: -1 })],
    ["no fruit word said", kept([], { fruit: undefined })],
    ["a disc of no letter", kept([], { disc: "" })],
    ["a disc in capitals", kept([], { disc: "JP" })],
    ["a disc of sixteen letters", kept([], { disc: "a".repeat(16) })],
    ["a disc that is no text", kept([], { disc: 7 })],
    ["stops past two bytes", kept([], {}, { stops: 65536 })],
    ["stops below nothing", kept([], {}, { stops: -1 })],
    ["an outcome past a byte", kept([], {}, { outcome: 128 })],
    ["an outcome below a byte", kept([], {}, { outcome: -129 })],
    ["a word with Down", kept([[UP | DOWN, 3]])],
    ["a run of no frames", kept([[UP, 0]])],
    ["a run of half a frame", kept([[UP, 1.5]])],
    [
      "two runs running of one word",
      kept([
        [UP, 2],
        [UP, 3],
      ]),
    ],
    ["a run that is no pair", kept([[UP, 2, 3]])],
    ["runs that are no list", kept("AQID")],
    ["a frame more than the ceiling", kept([[UP, CEILING + 1]])],
    [
      "a frame more than the ceiling in two runs",
      kept([
        [UP, CEILING],
        [0, 1],
      ]),
    ],
  ];
  for (const [name, recording] of refused) assert.equal(pack(recording), null, name);
  const each = (frames) => Array.from({ length: frames }, (_, f) => [f % 2 ? UP : 0, 1]);
  const most = RECORDING_CAP - HEAD.length;
  assert.equal(pack(kept(each(most))).length, RECORDING_CAP);
  assert.equal(pack(kept(each(most + 1))), null, "a byte past the cap");
});

test("the reader answers null, with no error, for what is no bytes, for bytes cut short in their head or inside a run, for a version it does not know and for bytes past their cap, and reads bytes that end on a whole run as the runs to there", () => {
  const none = [
    ["nothing", null],
    ["nothing given", undefined],
    ["no bytes", []],
    ["the version alone", [1]],
    ["text", "AQID"],
    ["a number", 24],
    ["a thing with a length", { length: 24 }],
    ["a byte that is no whole number", but(12, 1, 2.5)],
    ["a byte past 255", but(12, 1, 256)],
    ["a byte below nothing", but(12, 1, -1)],
    ["a byte that is text", but(12, 1, "2")],
    ["a byte that is nothing", but(12, 1, null)],
    ["no version", but(0, 1, 0)],
    ["the version after", but(0, 1, 2)],
    ["a version far on", but(0, 1, 255)],
  ];
  for (const [name, bytes] of none) assert.equal(unpack(bytes), null, name);
  for (let n = 0; n < BYTES.length; n++) {
    const runs = [HEAD.length, ...ENDS].indexOf(n);
    const read = unpack(BYTES.slice(0, n));
    if (runs < 0) assert.equal(read, null, `cut short at ${n}`);
    else assert.deepEqual(read, kept(KEPT.runs.slice(0, runs)), `whole to ${n}`);
  }
  const each = (n) => Array.from({ length: n }, (_, f) => (f % 2 ? 0x10 : 0));
  const most = RECORDING_CAP - HEAD.length;
  assert.equal(unpack([...HEAD, ...each(most)]).runs.length, most);
  assert.equal(unpack([...HEAD, ...each(most + 1)]), null, "a byte past the cap");
  assert.equal(unpack(Uint8Array.from([...HEAD, ...each(most + 1)])), null);
});

test("the reader answers null for bytes out of shape: a cell off the lattice, a face a block has not, a disc's id no link spells or one running past the bytes, two runs running of one word, a count not in its shortest spelling or longer than the ceiling takes, and frames past the ceiling", () => {
  assert.deepEqual(unpack(but(1, 2, 0x99, 0x87)).opening.at.cell, [33, 33, 33]);
  assert.equal(unpack(but(11, 13, 0x11)).runs[0][1], 2);
  assert.equal(unpack(but(5, 3, 15, ...Array(15).fill(97))).opening.disc, "a".repeat(15));
  const none = [
    ["a cell off the lattice", but(1, 2, 0x99, 0x88)],
    ["a cell far off it", but(1, 2, 0xff, 0xff)],
    ["a seventh face", but(3, 1, 176 | 6)],
    ["an eighth face", but(3, 1, 176 | 7)],
    ["a disc of no letter", but(5, 3, 0)],
    ["a disc of sixteen letters", but(5, 3, 16, ...Array(16).fill(97))],
    ["a disc in capitals", but(6, 1, 74)],
    ["a disc with a space", but(6, 1, 32)],
    ["a disc past the letters a link spells", but(6, 1, 200)],
    ["a disc running past the bytes", but(5, 1, 200)],
    ["two runs running of one word", but(11, 13, 0x10, 0x10)],
    ["a count that ends on nothing", but(11, 13, 0x18, 0)],
    ["a count that ends on nothing, a byte on", but(11, 13, 0x18, 0x81, 0)],
    ["a count a byte longer than the ceiling takes", but(11, 13, 0x18, 0x80, 0x80, 1)],
    ["a count running on past what a number holds", but(11, 13, 0x18, ...Array(150).fill(0x80), 1)],
    ["a frame more than the ceiling", but(11, 13, ...spelled(1, CEILING + 1))],
    ["a frame more than the ceiling in two runs", but(11, 13, ...spelled(1, CEILING), 0)],
    ["the most a count spells", but(11, 13, 0x1f, 0xff, 0x7f)],
  ];
  for (const [name, bytes] of none) assert.equal(unpack(bytes), null, name);
});

test("whatever bytes the reader is given it answers null or a recording the writer writes back as those very bytes: each byte of the recording written out put at every value, and bytes drawn at random behind a head that reads", () => {
  const same = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  let read = 0;
  const tried = (bytes) => {
    const recording = unpack(bytes);
    if (recording === null) return;
    read += 1;
    assert.ok(same(pack(recording), bytes), `[${bytes}] read and written back otherwise`);
  };
  for (let i = 0; i < BYTES.length; i++) for (let v = 0; v < 256; v++) tried(but(i, 1, v));
  assert.ok(read > 1000 && read < BYTES.length * 256, `${read} read`);
  const roll = dice(22);
  for (let n = 0; n < 4000; n++) {
    const length = Math.floor(roll() * 30);
    tried([...HEAD, ...Array.from({ length }, () => Math.floor(roll() * 256))]);
  }
});

test("the reader keeps a run as a run however long: a run of every frame the ceiling allows reads as one pair, and a replay of it gives its word on its last frame and nothing on the frame after", () => {
  const bytes = [...HEAD, ...spelled(1, CEILING)];
  assert.equal(bytes.length, HEAD.length + 3);
  const recording = unpack(bytes);
  assert.deepEqual(recording.runs, [[UP, CEILING]]);
  const replay = replayDriver(recording);
  const at = (f) => replay.pad({ words: { frame: f } });
  assert.deepEqual([at(0), at(CEILING - 1), at(CEILING), at(7)], [UP, UP, 0, UP]);
});

// --- the log -------------------------------------------------------------------------------

test("a log opens with how its run began, read off the run before its first frame: the station the ball stands on with its heading, the level's start, the station a run is put on or the one it starts again on, whether the guard is set, as a start again sets it, the fruit word the level is laid with or none, Hold to hop's choice and the disc it is told", () => {
  const entered = begin(ROW);
  const station = { cell: [17, 18, 17], face: TOP, h: [0, -1, 0] };
  const plain = { at: station, guard: false, fruit: null, hold: false, disc: "us" };
  assert.deepEqual(logOf(entered, "us").opening, plain);
  assert.deepEqual(logOf(restart(entered), "eu").opening, { ...plain, guard: true, disc: "eu" });
  const put = { cell: [17, 13, 17], face: X_SIDE, h: [0, 0, -1] };
  const began = { fruit: 3, guard: true, hold: true };
  const named = startRun(ROW, index(ROW), JAPANESE, circuits(), null, null, null, put, began);
  assert.deepEqual(logOf(named, "jp").opening, { at: put, ...began, disc: "jp" });
  const carried = begin(ROW, null, { ...startGame(), fruit: 1 });
  assert.equal(logOf(carried, "us").opening.fruit, 1, "the word a game carries");
  assert.equal(logOf(begin(ROW, null, startGame()), "us").opening.fruit, 0, "a game's first word");
  const log = logOf(entered, "us");
  for (let f = 0; f < 60; f++) frame(entered, UP);
  assert.deepEqual(log.opening, plain, "the opening is the log's own");
  assert.deepEqual([log.runs, log.frames, log.cut], [[], 0, null]);
});

test("no log is kept of a run in a Simon room, nor of one on a disc whose id the bytes cannot spell, and every disc the map knows has an id they can", () => {
  assert.equal(logOf(begin(room()), "us"), null);
  for (const disc of ["", "US", "a disc", "a".repeat(16), 7, null])
    assert.equal(logOf(begin(ROW), disc), null, `${disc}`);
  for (const { id } of releases) assert.equal(logOf(begin(ROW), id).opening.disc, id);
});

test("a log takes the pad word handed each frame, a frame at a time from the run's first frame, as the four keys of it the rules read, Down and every other bit left out, the pad having Cross alone of the face buttons a run under the Japanese disc's table reads, and holds the words as runs, each a word and the frames it held, the bytes its recording takes counted as it grows", () => {
  const log = logOf(begin(ROW), "us");
  const words = [0, DOWN, UP, UP | DOWN, UP, DOWN, 0, LEFT | 15 | 4096, UP | CROSS, CROSS | UP];
  words.forEach((word, f) => assert.equal(take(log, f, word, 1), true, `frame ${f}`));
  const runs = [
    [0, 2],
    [UP, 3],
    [0, 2],
    [LEFT, 1],
    [UP | CROSS, 2],
  ];
  assert.deepEqual([log.runs, log.frames], [runs, 10]);
  assert.equal(log.size, pack(recordingOf(log, 0)).length);
  for (let f = 10; f < 1100; f++) {
    take(log, f, RIGHT, 1);
    assert.equal(log.size, pack(recordingOf(log, 0)).length, `${f - 9} frames of one word`);
  }
  assert.deepEqual(log.runs.at(-1), [RIGHT, 1090]);
  const pad = Object.values(PAD).reduce((word, key) => word | key, 0);
  const faces = startRun(ROW, index(ROW), JAPANESE, circuits()).ball.table.jump.pressed;
  assert.equal(faces & pad, CROSS, "the one face button the pad has");
});

test("a log gives at any moment a recording of its own, how the run began, the runs so far and a closing of the stops and the outcome handed in, nothing for the outcome while the level goes on, which stands as it was given while the log takes more", () => {
  const log = logOf(begin(ROW), "us");
  [0, 0, UP, UP, LEFT].forEach((word, f) => take(log, f, word, 1));
  const runs = [
    [0, 2],
    [UP, 2],
    [LEFT, 1],
  ];
  const now = recordingOf(log, 4);
  assert.deepEqual(now, { opening: log.opening, runs, closing: { stops: 4, outcome: 0 } });
  assert.deepEqual(recordingOf(log, 5, 2).closing, { stops: 5, outcome: 2 });
  take(log, 5, LEFT, 1);
  take(log, 6, CROSS, 1);
  assert.deepEqual(now.runs, runs, "the recording given stands");
  now.opening.at.cell[0] = 0;
  now.opening.at.h[1] = 1;
  now.runs.length = 0;
  assert.deepEqual(log.opening.at, { cell: [17, 18, 17], face: TOP, h: [0, -1, 0] });
  assert.equal(log.runs.length, 4, "and the log is no part of it");
  assert.equal(recordingOf(null, 3), null);
});

test("a log is cut once, with why and with the stops and the outcome handed in as it is cut, takes no word after, and gives from there a recording that ends at the cut and closes as the cut closed it, whatever is handed in later", () => {
  const log = logOf(begin(ROW), "us");
  [0, UP, UP].forEach((word, f) => take(log, f, word, 1));
  assert.equal(cut(log, CUT.put, 2), true);
  assert.deepEqual(log.cut, { why: "put", stops: 2, outcome: 0 });
  assert.equal(take(log, 3, UP, 2), false);
  assert.equal(cut(log, CUT.level, 5, 1), false, "the first cut stands");
  assert.deepEqual(log.cut, { why: "put", stops: 2, outcome: 0 });
  const runs = [
    [0, 1],
    [UP, 2],
  ];
  assert.deepEqual([log.runs, log.frames], [runs, 3]);
  const closing = { stops: 2, outcome: 0 };
  assert.deepEqual(recordingOf(log, 9, -3), { opening: log.opening, runs, closing });
  const died = logOf(begin(ROW), "us");
  take(died, 0, 0, 1);
  assert.equal(cut(died, CUT.forgiven, 3, -1), true);
  assert.deepEqual(recordingOf(died, 8).closing, { stops: 3, outcome: -1 });
});

test("a word for a frame that is not the one after the last taken cuts the log there as a gap, with the stops handed with it, and a log that was never kept takes, counts and gives nothing", () => {
  for (const [frames, wrong] of [
    [0, 1],
    [3, 5],
    [3, 2],
    [3, 0],
  ]) {
    const log = logOf(begin(ROW), "us");
    for (let f = 0; f < frames; f++) take(log, f, UP, 1);
    assert.equal(take(log, wrong, UP, 6), false, `frame ${wrong} after ${frames}`);
    assert.deepEqual(log.cut, { why: "gap", stops: 6, outcome: 0 });
    assert.equal(log.frames, frames);
  }
  assert.equal(take(null, 0, UP, 1), false);
  assert.equal(cut(null, CUT.put, 1), false);
  assert.equal(begins(null, { cell: [17, 18, 17], face: TOP, h: [0, -1, 0] }), false);
  flipped(null, 2);
  assert.equal(turnedOutside(null, new Map([[2, [7]]])), false);
});

test("a log is cut as full by the word that would take its bytes past their cap, while a word that lengthens its last run in the bytes it has is taken still, and its recording, of every byte the cap allows, reads back as it is, a log whose run began with a fruit word holding a run fewer, the word taking a byte", () => {
  const log = logOf(begin(ROW), "us");
  const room = RECORDING_CAP - pack(recordingOf(log, 0)).length;
  let f = 0;
  for (const more = bounded(RECORDING_CAP); take(log, f, f % 2 ? UP : 0, 1) && more();) f += 1;
  assert.equal(f, room, "a run a frame, a byte a run, until no byte is left");
  assert.deepEqual(log.cut, { why: "full", stops: 1, outcome: 0 });
  assert.deepEqual([log.runs.length, log.frames, log.size], [room, room, RECORDING_CAP]);
  const bytes = pack(recordingOf(log, 1));
  assert.equal(bytes.length, RECORDING_CAP);
  assert.deepEqual(unpack(bytes), recordingOf(log, 1));
  const other = logOf(begin(ROW), "us");
  for (f = 0; f < room; f++) take(other, f, f % 2 ? UP : 0, 1);
  const last = other.runs.at(-1)[0];
  for (const more = bounded(RECORDING_CAP); take(other, f, last, 5) && more();) f += 1;
  assert.equal(f, room + 7, "the last run to the eight frames its one byte holds");
  assert.deepEqual(other.cut, { why: "full", stops: 5, outcome: 0 });
  assert.deepEqual([other.runs.at(-1), other.size], [[last, 8], RECORDING_CAP]);
  assert.deepEqual(unpack(pack(recordingOf(other, 5))), recordingOf(other, 5));
  const laid = logOf(begin(ROW, null, startGame()), "us");
  assert.equal(laid.opening.fruit, 0, "a run begun with a fruit word");
  f = 0;
  for (const more = bounded(RECORDING_CAP); take(laid, f, f % 2 ? UP : 0, 1) && more();) f += 1;
  assert.equal(f, room - 1, "a run fewer than a log with no fruit word holds");
  assert.equal(pack(recordingOf(laid, 1)).length, RECORDING_CAP);
});

test("a log is cut as full by the frame after the last its ceiling allows, and its recording, a run of every frame the ceiling allows, reads back as it is", () => {
  const log = logOf(begin(ROW), "us");
  let f = 0;
  for (const more = bounded(CEILING); take(log, f, UP, 2) && more();) f += 1;
  assert.equal(f, CEILING);
  assert.deepEqual(log.cut, { why: "full", stops: 2, outcome: 0 });
  assert.deepEqual([log.runs, log.frames], [[[UP, CEILING]], CEILING]);
  const bytes = pack(recordingOf(log, 2));
  assert.deepEqual(bytes.slice(-3), spelled(1, CEILING));
  assert.deepEqual(unpack(bytes), recordingOf(log, 2));
});

test("standing the ball on the station a run began on, heading as it began, before the run's first frame leaves the run as it began, which the log answers for that station alone, with that heading, until it has taken a word", () => {
  const station = { cell: [17, 13, 17], face: X_SIDE, h: [0, 0, -1] };
  const run = startRun(ROW, index(ROW), TABLES, circuits(), null, null, null, station);
  const log = logOf(run, "us");
  const before = digest(run);
  assert.equal(begins(log, station), true);
  stand(run, station);
  assert.equal(digest(run), before, "the run as it began");
  assert.equal(begins(log, { ...station, h: [0, 0, 1] }), false, "another heading");
  assert.equal(begins(log, { ...station, face: TOP, h: [0, -1, 0] }), false, "another face");
  assert.equal(begins(log, { ...station, cell: [17, 14, 17] }), false, "another block");
  stand(run, { ...station, h: [0, 0, 1] });
  assert.notEqual(digest(run), before, "which stands the ball otherwise");
  take(log, 0, 0, 1);
  assert.equal(begins(log, station), false, "once a frame is taken");
});

test("a log counts the presses its run makes of each circuit, and the map's presses hold a press from outside the run where they turn a circuit otherwise than those turn it: one more press, or one fewer, of a circuit, whatever frames stand against the presses and however the map has settled them", () => {
  const log = logOf(begin(ROW), "us");
  const map = (...entries) => new Map(entries);
  assert.equal(turnedOutside(log, map()), false);
  assert.equal(turnedOutside(log, map([3, [40]])), true, "a press the run did not make");
  assert.equal(turnedOutside(log, map([3, [40, 90]])), false, "pressed back again");
  flipped(log, 3);
  assert.equal(turnedOutside(log, map([3, [40]])), false, "the run's own press");
  assert.equal(turnedOutside(log, map([3, [0]])), false, "settled as turned");
  assert.equal(turnedOutside(log, map([3, [40, 90]])), true);
  assert.equal(turnedOutside(log, map()), true, "the run's press gone from the map");
  assert.equal(turnedOutside(log, map([3, []])), true);
  flipped(log, 3);
  assert.equal(turnedOutside(log, map([3, [40, 90]])), false);
  assert.equal(turnedOutside(log, map([3, []])), false, "settled as it began");
  assert.equal(turnedOutside(log, map()), false);
  flipped(log, -1);
  assert.equal(turnedOutside(log, map([3, [40, 90]], [-1, [70]])), false);
  assert.equal(
    turnedOutside(log, map([3, [40, 90]], [-1, [70]], [5, [80]])),
    true,
    "another circuit",
  );
});

test("play's log takes the word of the frame its run comes to, and is cut with the stops the way the ball has come holds and the outcome the last frame left: by a press from outside the run, before the frame that finds it is taken and never by a press the run made, by a frame handed twice, and by its caller for the reason it names; where no log is kept nothing is taken or cut", () => {
  /** Play's level over a run of the row, its way `stops` long. */
  const levelOf = (stops, run = begin(ROW)) => ({
    run,
    log: logOf(run, "us"),
    walk: { stations: Array(stops).fill({}) },
  });
  const live = levelOf(3);
  const presses = new Map();
  for (const pad of held([
    [20, 0],
    [10, UP | DOWN],
  ])) {
    logged(live, pad, presses);
    frame(live.run, pad);
  }
  const runs = [
    [0, 20],
    [UP, 10],
  ];
  assert.deepEqual([live.log.runs, live.log.frames, live.log.cut], [runs, 30, null]);
  flipped(live.log, 4);
  presses.set(4, [29]);
  logged(live, UP, presses);
  frame(live.run, UP);
  assert.deepEqual([live.log.frames, live.log.cut], [31, null], "the run's own press");
  presses.set(4, [29, 30]);
  live.walk.stations.push({});
  logged(live, UP, presses);
  assert.deepEqual(live.log.cut, { why: "press", stops: 4, outcome: 0 });
  assert.equal(live.log.frames, 31, "the frame that finds the press is not taken");
  const twice = levelOf(2);
  logged(twice, UP, presses);
  logged(twice, UP, presses);
  assert.deepEqual(twice.log.cut, { why: "gap", stops: 2, outcome: 0 });
  const dying = levelOf(5);
  logged(dying, UP, new Map());
  frame(dying.run, UP);
  end(dying.run, play.ending.lost, []);
  assert.equal(severed(dying, CUT.forgiven), true);
  assert.deepEqual(dying.log.cut, { why: "forgiven", stops: 5, outcome: play.ending.lost });
  assert.equal(severed(dying, CUT.put), false);
  const none = levelOf(1, begin(room()));
  assert.equal(none.log, null);
  logged(none, UP, presses);
  assert.equal(severed(none, CUT.put), false);
});

test("play's level gives its run's recording as bytes, closed by its way's stops and its outcome or as the cut closed it, and none with no log", () => {
  /** Play's level over a fresh run of the row on `disc`, its way `stops` long. */
  const levelOf = (stops, disc) => {
    const run = begin(ROW);
    return { run, log: logOf(run, disc), walk: { stations: Array(stops).fill({}) } };
  };
  /** `live` played through the words of `spans`, each logged ahead of its frame. */
  const through = (live, spans) => {
    for (const pad of held(spans)) {
      logged(live, pad, new Map());
      frame(live.run, pad);
    }
  };
  const live = levelOf(1, "us");
  const read = () => unpack(recorded(live));
  const none = { stops: 1, outcome: 0 };
  assert.deepEqual(read(), { opening: live.log.opening, runs: [], closing: none });
  through(live, [[20, 0]]);
  assert.deepEqual([read().runs, read().closing], [[[0, 20]], none]);
  live.walk.stations.push({}, {});
  through(live, [[12, UP]]);
  const runs = [
    [0, 20],
    [UP, 12],
  ];
  assert.deepEqual([read().runs, read().closing], [runs, { stops: 3, outcome: 0 }]);
  assert.deepEqual(recorded(live), pack(recordingOf(live.log, 3, 0)));
  end(live.run, play.ending.lost, []);
  assert.deepEqual(read().closing, { stops: 3, outcome: play.ending.lost }, "the level's ending");
  const cut = levelOf(2, "jp");
  through(cut, [[9, LEFT]]);
  assert.equal(severed(cut, CUT.level), true);
  const bytes = recorded(cut);
  cut.walk.stations.push({}, {}, {});
  through(cut, [[30, UP]]);
  assert.deepEqual(recorded(cut), bytes, "the bytes to the cut, as they stood");
  const { runs: taken, closing } = unpack(bytes);
  assert.deepEqual([taken, closing], [[[LEFT, 9]], { stops: 2, outcome: 0 }]);
  assert.equal(recorded({ run: begin(room()), log: null, walk: { stations: [{}] } }), null);
});

// --- the replay ----------------------------------------------------------------------------

test("a replay gives the recording's word for the frame the run comes to, walking its runs, whichever frame it is asked for, and nothing past its last frame", () => {
  const runs = [
    [UP, 2],
    [LEFT, 1],
    [0, 3],
    [UP | CROSS, 2],
  ];
  const replay = replayDriver(kept(runs));
  const at = (f) => replay.pad({ words: { frame: f } });
  const words = [UP, UP, LEFT, 0, 0, 0, UP | CROSS, UP | CROSS, 0, 0];
  assert.deepEqual(
    words.map((_, f) => at(f)),
    words,
  );
  assert.deepEqual(
    [at(7), at(1), at(6), at(2), at(40), at(0)],
    [UP | CROSS, UP, UP | CROSS, LEFT, 0, UP],
  );
  assert.equal(replayDriver(kept([])).pad({ words: { frame: 0 } }), 0);
});

test("a replay is done once the run has run the recording's frames, at its end where the level then stands as the recording's closing left it and stale where it does not, and stale before that where the level has ended short of them", () => {
  const runs = [
    [UP, 5],
    [0, 3],
  ];
  const after = (closing, f, outcome = 0) =>
    replayDriver(kept(runs, {}, closing)).done({ words: { frame: f, outcome } });
  const on = { outcome: 0 };
  const lost = { outcome: -3 };
  const { kept: asKept, stale } = REPLAYED;
  assert.deepEqual([after(on, 0), after(on, 7), after(lost, 7)], [false, false, false]);
  assert.deepEqual([after(on, 8), after(on, 9), after(lost, 8, -3)], [asKept, asKept, asKept]);
  assert.equal(after(on, 8, -3), stale, "ended where the recording went on");
  assert.equal(after(lost, 8), stale, "going on where the recording ended");
  assert.equal(after(lost, 8, 1), stale, "ended otherwise");
  assert.equal(after(lost, 6, -3), stale, "ended a frame early");
  assert.equal(after(on, 3, 1), stale);
  assert.equal(replayDriver(kept([], {}, on)).done({ words: { frame: 0, outcome: 0 } }), asKept);
  assert.notEqual(asKept, stale);
});

/** `n` stations, each on a cell of its own. */
const stationsOf = (n) =>
  Array.from({ length: n }, (_, i) => ({ cell: [i % 34, Math.floor(i / 34), 17], face: TOP }));

test("a replay watched over its route's stops says of each frame whether the kept run still plays", () => {
  const runs = [
    [UP, 5],
    [0, 3],
  ];
  const { kept: asKept, stale } = REPLAYED;
  const watch = (stations = stationsOf(4), closing = { stops: 3, outcome: 0 }) =>
    replayDriver(kept(runs, {}, closing), stations);
  const at = (frame, outcome = 0) => ({ words: { frame, outcome } });
  const going = watch();
  assert.equal(going.replays, true, "the driver says that it replays");
  assert.deepEqual(
    [going.done(at(1), stationsOf(1)), going.done(at(4), stationsOf(2))],
    [false, false],
  );
  assert.equal(going.done(at(7), stationsOf(3)), false, "a frame short of the last word");
  assert.equal(going.done(at(8), stationsOf(3)), asKept, "a route that goes on past its stops");
  const elsewhere = [...stationsOf(2), { cell: [9, 9, 17], face: TOP }];
  const turned = [...stationsOf(2), { ...stationsOf(3)[2], face: X_SIDE }];
  assert.equal(watch().done(at(3), elsewhere), stale, "a stop on another block");
  assert.equal(watch().done(at(3), turned), stale, "a stop on another face of the block");
  const strayed = watch();
  assert.equal(strayed.done(at(3), elsewhere), stale);
  assert.equal(strayed.done(at(4), elsewhere), stale, "a stop that strayed is stale ever after");
  assert.equal(watch(stationsOf(2)).done(at(3), stationsOf(3)), stale, "a stop past the route");
  const beyond = { stops: CAP + 2, outcome: 0 };
  assert.equal(watch(stationsOf(CAP), beyond).done(at(8), stationsOf(CAP + 2)), asKept);
  assert.equal(watch(stationsOf(CAP - 1), beyond).done(at(3), stationsOf(CAP)), stale);
  assert.equal(watch().done(at(2), stationsOf(1), true), stale, "a press from outside the run");
  const told = watch();
  assert.equal(told.done(at(1), stationsOf(1)), false);
  told.reached();
  assert.equal(told.done(at(2), stationsOf(1)), stale, "a run its driver is told was reached");
  assert.equal(told.done(at(3), stationsOf(2)), stale, "a run reached is stale ever after");
  assert.equal(watch().done(at(5, -3), stationsOf(2)), stale, "an ending before the last word");
  assert.equal(watch().done(at(8), stationsOf(2)), stale, "a stop short of the closing's stops");
  assert.equal(watch().done(at(8), stationsOf(4)), stale, "a stop more than the closing's stops");
  assert.equal(watch().done(at(8, -3), stationsOf(3)), stale, "an ending the closing has not");
  const lost = { stops: 3, outcome: -3 };
  assert.equal(watch(stationsOf(3), lost).done(at(8, -3), stationsOf(3)), asKept);
  assert.equal(watch(stationsOf(3), lost).done(at(8), stationsOf(3)), stale);
});

test("a press to replay asks first only on a recorded route whose run under way was handed a key that no replay gave", () => {
  /** Play's level over `run`, its level going on with no driver. */
  const levelOf = (run = begin(ROW)) => ({
    run,
    log: logOf(run, "us"),
    walk: { stations: [{}] },
    ended: null,
    driver: null,
  });
  /** `live` handed `pad` for a frame, as play hands it. */
  const handed = (live, pad) => {
    logged(live, pad, new Map());
    frame(live.run, pad);
  };
  const route = { stations: stationsOf(2), recording: BYTES };
  const live = levelOf();
  assert.equal(asksTwice(route, live), false, "at the level's start");
  handed(live, 0);
  handed(live, DOWN);
  assert.equal(asksTwice(route, live), false, "no key the rules read");
  handed(live, LEFT | DOWN);
  assert.equal(asksTwice(route, live), true);
  for (const key of [UP, LEFT, RIGHT, CROSS]) {
    const pressed = levelOf();
    handed(pressed, key);
    assert.equal(asksTwice(route, pressed), true, `key ${key}`);
  }
  assert.equal(asksTwice({ stations: route.stations }, live), false, "no recording");
  const over = { stations: route.stations, recording: Array(RECORDING_CAP + 1).fill(0) };
  assert.equal(asksTwice(over, live), false, "bytes past their cap are no recording");
  assert.equal(asksTwice(null, live), false);
  assert.equal(asksTwice(route, null), false);
  assert.equal(asksTwice(route, { ...live, ended: { code: -3 } }), false, "the level has ended");
  assert.equal(asksTwice(route, { ...live, driver: {} }), false, "a driver has the ball");
  const cut = levelOf();
  assert.equal(severed(cut, CUT.put), true);
  handed(cut, UP);
  assert.equal(cut.log.frames, 0, "a cut log takes no word");
  assert.equal(asksTwice(route, cut), true, "a key handed after the cut");
  const none = { ...levelOf(begin(room())), log: null };
  handed(none, UP);
  assert.equal(asksTwice(route, none), false);
  const watched = { ...levelOf(), driver: { replays: true } };
  handed(watched, UP);
  watched.driver = null;
  assert.equal(asksTwice(route, watched), false, "a key a replay gave");
  handed(watched, UP);
  assert.equal(asksTwice(route, watched), true, "a key handed once the replay let go");
  const followed = { ...levelOf(), driver: {} };
  handed(followed, UP);
  followed.driver = null;
  assert.equal(asksTwice(route, followed), true, "a key a route followed by its stops gave");
});

// --- a hand's run, recorded and replayed ---------------------------------------------------

const levelAt = (world, slot) =>
  mapData.levels.find((l) => l.pack === `/${world}/${world}.PAK` && l.index === slot);

/** A run as the rules read it, the pad words it keeps whole taken through the four keys. */
const read = (run) => ({
  ...run,
  ball: { ...run.ball, pad: run.ball.pad & FOUR, previous: run.ball.previous & FOUR },
  words: { ...run.words, pad: run.words.pad & FOUR },
});

/** What a frame said and left of `run`. */
const left = (run, events) => JSON.stringify(events) + digest(read(run));

/** `run` played through `pads` to their end or the level's end, each logged ahead of its frame. */
function handed(run, log, pads) {
  const out = { frames: [], said: [], stops: 1, places: new Set() };
  for (const pad of pads) {
    if (run.words.outcome) break;
    take(log, run.words.frame, pad, out.stops);
    const events = frame(run, pad);
    out.stops += events.filter((e) => e.at && !e.again).length;
    out.said.push(...events);
    out.places.add([...run.world.walkers.values()].map((w) => w.pos.join()).join(" "));
    out.frames.push(left(run, events));
  }
  return out;
}

/** `run` driven by a replay of `recording` until it is done: what its frames said and left. */
function replayed(run, recording) {
  const replay = replayDriver(recording);
  const frames = [];
  let why = replay.done(run);
  for (const more = bounded(CEILING); !why && more(); why = replay.done(run))
    frames.push(left(run, frame(run, replay.pad(run))));
  return { frames, why };
}

/** A fresh run of `l` under `tables`, begun as `opening` says. */
const begun = (l, tables, opening) =>
  startRun(l, index(l), tables, circuits(), null, null, null, opening.at, opening);

test("a hand's run of LEVEL 85, entered at its start under the US disc's table with Down held on frames of it, its words taken into a log, written as bytes and read again, replays on a fresh run begun as its opening says to what every frame said and to the same ball, words, walkers and world on every frame, the pad words a run keeps whole read through the four keys, the log keeping nothing of Down", () => {
  const l = levelAt("FIELD", 9);
  const pads = held([
    [25, DOWN],
    [40, UP | DOWN],
    [10, 0],
    [3, LEFT | DOWN],
    [25, 0],
    [30, UP],
    [20, DOWN],
    [2, CROSS],
    [40, 0],
    [3, RIGHT],
    [25, DOWN],
    [3, RIGHT],
    [25, 0],
    [40, UP],
    [60, DOWN],
    [2, CROSS | DOWN],
    [60, 0],
  ]);
  const run = begin(l);
  const log = logOf(run, "us");
  const first = handed(run, log, pads);
  assert.ok(first.stops > 2 && first.said.some((e) => e.turned), "the hand rolled and turned it");
  assert.ok(first.places.size > 3, "and what wanders wandered");
  const recording = recordingOf(log, first.stops, run.words.outcome);
  assert.ok(pads.some((pad) => pad & DOWN) && recording.runs.every(([word]) => !(word & ~FOUR)));
  const bytes = pack(recording);
  assert.equal(bytes.length, log.size);
  const back = unpack(JSON.parse(JSON.stringify(bytes)));
  assert.deepEqual(back, recording);
  assert.deepEqual(back.closing, { stops: first.stops, outcome: run.words.outcome });
  const second = replayed(begun(l, TABLES, back.opening), back);
  assert.equal(parts(first.frames, second.frames), -1);
  assert.equal(second.why, REPLAYED.kept);
});

test("a hand's run of LEVEL 5 to the level's end under the Japanese disc's table, started again on a station the ball is put on, with a fruit word and with Hold to hop on, replays from its bytes on a fresh run begun as its opening says, frame for frame, and on no run begun otherwise in the station, the heading, the guard, the fruit word or Hold to hop", () => {
  const l = levelAt("HIRO", 4);
  const opening = {
    at: { cell: [19, 15, 17], face: TOP, h: [0, 1, 0] },
    guard: true,
    fruit: 1,
    hold: true,
    disc: "jp",
  };
  const pads = held([
    [30, 0],
    [40, CROSS],
    [30, 0],
    [45, UP],
    [20, 0],
    [3, RIGHT],
    [30, 0],
    [140, UP],
    [10, 0],
    [3, RIGHT],
    [30, 0],
    [100, UP],
    [30, 0],
    [1, UP | CROSS],
    [60, 0],
    [50, UP],
    [6000, 0],
  ]);
  const { at, fruit, hold } = opening;
  const entered = startRun(l, index(l), JAPANESE, circuits());
  const hand = restart(entered, undefined, { put: at, fruit, hold });
  const log = logOf(hand, "jp");
  assert.deepEqual(log.opening, opening);
  const first = handed(hand, log, pads);
  assert.ok(hand.words.outcome !== 0 && first.stops > 2, "the level ended under the hand");
  const recording = recordingOf(log, first.stops, hand.words.outcome);
  const back = unpack(pack(recording));
  assert.deepEqual(back, recording);
  const second = replayed(begun(l, JAPANESE, back.opening), back);
  assert.equal(parts(first.frames, second.frames), -1);
  assert.equal(second.why, REPLAYED.kept);
  const otherwise = {
    station: { at: { ...opening.at, cell: [19, 16, 17] } },
    heading: { at: { ...opening.at, h: [0, -1, 0] } },
    guard: { guard: false },
    fruit: { fruit: null },
    hold: { hold: false },
  };
  for (const [name, other] of Object.entries(otherwise)) {
    const { frames } = replayed(begun(l, JAPANESE, { ...opening, ...other }), back);
    assert.notEqual(parts(first.frames, frames), -1, `begun with another ${name}`);
  }
});
