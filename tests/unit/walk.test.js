import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData } from "./fixtures.js";
import { cellKey, FACE_NORMAL } from "../../public/js/format/lattice.js";
import { heading } from "../../public/js/viewer/travel.js";
import { index, startsOf } from "../../public/js/viewer/data.js";
import {
  CAP,
  JUMP,
  RECORDING_CAP,
  tangent,
  faceOf,
  probeOf,
  outcomeAt,
  jumpAt,
  step,
  stepBetween,
  headingAfter,
  headingOn,
  shortestWalk,
  encode,
  decode,
  validate,
  pieces,
  lifted,
  recordingOn,
  spelledAlike,
} from "../../public/js/viewer/walk.js";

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
const row = (x0, x1, y, z) => Array.from({ length: x1 - x0 + 1 }, (_, i) => [x0 + i, y, z]);
const probe = (blocks, records) => probeOf(index(level(blocks, records)));
const top = (x, y, z) => ({ cell: [x, y, z], face: 0 });
const X = [1, 0, 0];
const Y = [0, 1, 0];
const Z = [0, 0, 1];
const neg = (v) => v.map((x) => -x || 0);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const toward = (face, d) => [0, 1, 2, 3].find((k) => tangent(face, k).join() === d.join());
const b64 = (bytes) => Buffer.from(bytes).toString("base64url");
const nibblesIn = (segment) =>
  [...Buffer.from(segment.slice(1), "base64url")].flatMap((b) => [b >> 4, b & 15]);
const near = (a, b, what) =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${what}: ${a} is not ${b}`));

/** Every station of a walk is the step before it taken from the one before. */
function replays(walk) {
  walk.steps.forEach((s, i) =>
    assert.deepEqual(walk.stations[i + 1], step(walk.stations[i], s.k, s.o)),
  );
}

const sameCourse = (a, b) => {
  assert.deepEqual(a.stations, b.stations);
  assert.deepEqual(a.steps, b.steps);
  assert.deepEqual(
    [...a.marks].sort((x, y) => x - y),
    [...b.marks].sort((x, y) => x - y),
  );
};

const dice = (seed) => {
  let s = seed;
  return (n) => {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0;
    return (n * ((s >>> 16) & 0xffff)) >>> 16;
  };
};

/** A course of n stations drawn at random, its leaps' targets and its ends stops. */
function randomCourse(roll, n, leaps = false, jumps = false) {
  const station = () => ({ cell: [1 + roll(32), 1 + roll(32), 1 + roll(32)], face: roll(6) });
  const course = { stations: [station()], steps: [], marks: new Set([0]) };
  while (course.stations.length < n) {
    const i = course.stations.length;
    if (leaps && roll(10) === 0) {
      course.steps.push(null);
      course.stations.push(station());
      course.marks.add(i);
      continue;
    }
    const k = roll(4);
    const o = jumps && roll(4) === 0 ? JUMP : roll(3);
    const d = o === JUMP ? roll(40) : 0;
    const next = step(course.stations.at(-1), k, o, d);
    if (!next.cell.every((c) => c >= 0 && c <= 33)) continue;
    course.steps.push(o === JUMP ? { k, o, d } : { k, o });
    course.stations.push(next);
    if (roll(5) === 0) course.marks.add(i);
  }
  course.marks.add(n - 1);
  return course;
}

test("the four tangents of a face are the game's facings in order, a quarter turn apart", () => {
  for (let face = 0; face < 6; face++) {
    const n = FACE_NORMAL[face];
    assert.equal(faceOf(n), face);
    for (let k = 0; k < 4; k++) {
      const t = tangent(face, k);
      assert.deepEqual(t, heading(face, k + 1).d);
      assert.equal(dot(t, n), 0);
      assert.equal(dot(t, tangent(face, (k + 1) % 4)), 0, "a quarter turn is perpendicular");
      assert.deepEqual(tangent(face, (k + 2) % 4), neg(t), "two quarter turns turn about");
    }
  }
});

test("a roll on, an inner corner and an outer edge are what the lattice ahead holds", () => {
  const p = probe([...row(10, 14, 10, 17), [15, 10, 16], [15, 10, 17]]);
  assert.equal(outcomeAt(p, top(10, 10, 17), toward(0, X)), 0);
  assert.deepEqual(step(top(10, 10, 17), toward(0, X), 0), top(11, 10, 17));
  assert.equal(outcomeAt(p, top(14, 10, 17), toward(0, X)), 1, "a block ahead at ball level");
  assert.deepEqual(step(top(14, 10, 17), toward(0, X), 1), { cell: [15, 10, 16], face: 4 });
  assert.equal(outcomeAt(p, top(10, 10, 17), toward(0, neg(X))), 2, "nothing ahead at all");
  assert.deepEqual(step(top(10, 10, 17), toward(0, neg(X)), 2), { cell: [10, 10, 17], face: 4 });
  const gap = probe([...row(10, 12, 10, 17), ...row(14, 16, 10, 17)]);
  assert.equal(outcomeAt(gap, top(12, 10, 17), toward(0, X)), 2, "a gap is an edge");
});

test("an edge is refused beside a block, and taken where the block stands alone", () => {
  const beside = probe([...row(10, 12, 10, 17), [10, 11, 17]]);
  assert.equal(outcomeAt(beside, top(10, 10, 17), toward(0, neg(X))), null);
  assert.equal(outcomeAt(beside, top(10, 10, 17), toward(0, X)), 0, "a floor ahead takes no side");
  assert.equal(outcomeAt(beside, top(12, 10, 17), toward(0, X)), 2);
  assert.equal(outcomeAt(probe(row(10, 12, 10, 17)), top(10, 10, 17), toward(0, neg(X))), 2);
  const other = probe([...row(10, 12, 10, 17), [10, 9, 17]]);
  assert.equal(outcomeAt(other, top(10, 10, 17), toward(0, neg(X))), null, "on either side");
  const wall = probe([...row(10, 12, 10, 17), [10, 11, 17], [9, 10, 16]]);
  assert.equal(outcomeAt(wall, top(10, 10, 17), toward(0, neg(X))), null, "a wall over no floor");
  const newSide = probe([...row(10, 12, 10, 17), [9, 11, 17]]);
  assert.equal(
    outcomeAt(newSide, top(10, 10, 17), toward(0, neg(X))),
    2,
    "a block beside the face wrapped onto refuses nothing",
  );
});

test("the heading keeps through a roll on, turns down over an edge and up at a corner", () => {
  const k = toward(0, X);
  assert.equal(headingAfter(0, k, 0), k);
  assert.deepEqual(tangent(step(top(10, 10, 17), k, 2).face, headingAfter(0, k, 2)), Z);
  assert.deepEqual(tangent(step(top(10, 10, 17), k, 1).face, headingAfter(0, k, 1)), neg(Z));
  for (let face = 0; face < 6; face++)
    for (let k = 0; k < 4; k++)
      for (const o of [1, 2]) {
        const next = step({ cell: [10, 10, 10], face }, k, o);
        const d = tangent(next.face, headingAfter(face, k, o));
        assert.equal(dot(d, FACE_NORMAL[next.face]), 0);
        assert.deepEqual(d, o === 2 ? neg(FACE_NORMAL[face]) : FACE_NORMAL[face]);
      }
});

test("the shortest walk from the top of a block to its underside goes over two edges", () => {
  const p = probe([[10, 10, 17]]);
  const walk = shortestWalk(p, top(10, 10, 17), { cell: [10, 10, 17], face: 5 });
  assert.equal(walk.steps.length, 2);
  assert.ok(walk.steps.every((s) => s.o === 2));
  assert.deepEqual(walk.stations[0], top(10, 10, 17));
  assert.deepEqual(walk.stations.at(-1), { cell: [10, 10, 17], face: 5 });
  replays(walk);
  assert.deepEqual(tangent(5, walk.heading), neg(tangent(0, walk.steps[0].k)));
  assert.deepEqual(shortestWalk(p, top(10, 10, 17), top(10, 10, 17)), {
    steps: [],
    stations: [top(10, 10, 17)],
    heading: 0,
  });
});

test("no walk crosses a gap", () => {
  const p = probe([...row(10, 12, 10, 17), ...row(14, 16, 10, 17)]);
  assert.equal(shortestWalk(p, top(10, 10, 17), top(14, 10, 17)), null);
  assert.ok(shortestWalk(p, top(10, 10, 17), top(12, 10, 17)));
  assert.equal(shortestWalk(p, top(10, 10, 17), top(13, 10, 17)), null, "nor reaches no block");
});

test("a walk sets off along the heading it is given before it turns", () => {
  const ring = [
    ...row(10, 13, 10, 17),
    ...row(10, 13, 13, 17),
    [10, 11, 17],
    [10, 12, 17],
    [13, 11, 17],
    [13, 12, 17],
  ];
  const p = probe(ring);
  const along = shortestWalk(p, top(10, 10, 17), top(13, 13, 17), [toward(0, X)]);
  assert.equal(along.steps.length, 6);
  assert.equal(along.steps[0].k, toward(0, X));
  replays(along);
  const across = shortestWalk(p, top(10, 10, 17), top(13, 13, 17), [toward(0, Y)]);
  assert.equal(across.steps.length, 6);
  assert.equal(across.steps[0].k, toward(0, Y));
  const back = shortestWalk(p, top(12, 10, 17), top(10, 10, 17), [toward(0, X)]);
  assert.deepEqual(
    back.steps.map((s) => s.k),
    [toward(0, neg(X)), toward(0, neg(X))],
    "turning about costs two quarter turns and no roll",
  );
  assert.equal(back.heading, toward(0, neg(X)));
});

test("the ball never stands on a cell outside the lattice's inner 1..32", () => {
  const p = probe([...row(30, 33, 10, 17), [0, 10, 17]]);
  assert.equal(p.solid([33, 10, 17]), false);
  assert.equal(p.solid([0, 10, 17]), false);
  assert.equal(p.standable([33, 10, 17], 0), false);
  assert.equal(outcomeAt(p, top(32, 10, 17), toward(0, X)), 2, "the lattice's end is an edge");
  const walk = shortestWalk(p, top(30, 10, 17), { cell: [32, 10, 17], face: 5 });
  assert.ok(walk);
  replays(walk);
  for (const s of walk.stations)
    assert.ok(
      s.cell.every((v) => v >= 1 && v <= 32),
      s.cell.join(),
    );
});

test("a face with a block before it cannot be stood on", () => {
  const p = probe([
    [10, 10, 17],
    [10, 10, 16],
  ]);
  assert.equal(p.standable([10, 10, 17], 0), false);
  assert.equal(p.standable([10, 10, 16], 0), true);
  assert.equal(p.standable([10, 10, 16], 5), false);
  assert.equal(p.standable([10, 10, 17], 5), true);
  assert.equal(p.standable([10, 10, 17], 1), true);
  assert.equal(p.standable([11, 10, 17], 0), false, "nor a cell with no block");
});

test("a beam's end and a platform's body stand as blocks, as the game stands them", () => {
  const beam = {
    x: 10,
    y: 10,
    z: 17,
    kind: 8,
    type: 1,
    f: [1, 1, 10, 10, 17, 14, 10, 17, -1, -1, -1],
  };
  const platform = {
    x: 20,
    y: 10,
    z: 17,
    kind: 5,
    type: 1,
    f: [1, 1, 20, 10, 17, 24, 10, 17, -1, -1, -1],
    length: 3,
  };
  const p = probe(
    [
      [10, 10, 17],
      [20, 10, 17],
    ],
    [beam, platform],
  );
  assert.equal(p.solid([14, 10, 17]), true, "the far end the lattice leaves empty");
  assert.equal(p.solid([12, 10, 17]), false, "but not the beam between");
  assert.equal(p.solid([21, 10, 17]), true);
  assert.equal(p.solid([22, 10, 17]), true);
  assert.equal(p.solid([23, 10, 17]), false);
  assert.equal(outcomeAt(p, top(20, 10, 17), toward(0, X)), 0);
});

test("the start the game takes stands on a face the ball can stand on, on every level", () => {
  for (const l of mapData.levels) {
    const p = probeOf(index(l));
    const start = startsOf(l).at(-1);
    assert.ok(p.standable([start.x, start.y, start.z], start.face), l.name);
  }
});

test("a course comes back from its segment whole, leaps and stops with it", () => {
  const roll = dice(7);
  for (let trial = 0; trial < 60; trial++) {
    const course = randomCourse(roll, 1 + roll(60), trial % 2 === 1);
    const segment = encode(course);
    assert.match(segment, /^r[A-Za-z0-9_-]+$/);
    sameCourse(decode(segment), course);
  }
});

test("a course of as many stations as the cap comes back whole, and one beyond it is cut there", () => {
  const roll = dice(3);
  const full = randomCourse(roll, CAP);
  const segment = encode(full);
  sameCourse(decode(segment), full);
  assert.ok(segment.length < 360, `${segment.length} characters`);
  const over = randomCourse(roll, CAP + 5);
  const cut = decode(encode(over));
  assert.equal(cut.stations.length, CAP);
  assert.deepEqual(cut.stations, over.stations.slice(0, CAP));
  assert.deepEqual(cut.steps, over.steps.slice(0, CAP - 1));
});

test("LEVEL 1's start and two stops give the plan's stream", () => {
  const l = mapData.levels.find((l) => l.pack === "/HIRO/HIRO.PAK" && l.index === 0);
  const p = probeOf(index(l));
  const start = startsOf(l).at(-1);
  const from = { cell: [start.x, start.y, start.z], face: start.face };
  assert.deepEqual(from, top(17, 18, 17));
  const first = shortestWalk(p, from, top(17, 15, 17), [
    toward(from.face, heading(from.face, start.f[0]).d),
  ]);
  const second = shortestWalk(p, top(17, 15, 17), top(20, 15, 17), [first.heading]);
  const course = {
    stations: [...first.stations, ...second.stations.slice(1)],
    steps: [...first.steps, ...second.steps],
    marks: new Set([0, first.steps.length, first.steps.length + second.steps.length]),
  };
  assert.equal(cellKey(17, 18, 17), 0x4f39);
  const segment = encode(course);
  const nibbles = [...Buffer.from(segment.slice(1), "base64url")].flatMap((b) => [b >> 4, b & 15]);
  assert.deepEqual(nibbles, [4, 15, 3, 9, 0, 6, 6, 6, 13, 9, 9, 9]);
  assert.equal(segment, "r" + b64([0x4f, 0x39, 0x06, 0x66, 0xd9, 0x99]));
  sameCourse(decode(segment), course);
});

test("a segment that is not a course reads as none, and never throws", () => {
  assert.equal(decode("x" + b64([0x4f, 0x39, 0x06, 0x66, 0xd9, 0x99])), null, "another letter");
  assert.equal(decode("rTz+kG"), null, "a character outside the alphabet");
  assert.equal(decode("r"), null);
  assert.equal(decode("rTz"), null, "fewer than five nibbles");
  assert.equal(decode("r" + b64([0xff, 0xff, 0x0f])), null, "a cell off the lattice");
  assert.equal(decode("r" + b64([0x4f, 0x39, 0x6f])), null, "a face that is not one");
  for (const bad of [null, undefined, 7, "", "45,35", "fit"]) assert.equal(decode(bad), null);
});

test("a cut segment keeps what was read", () => {
  const course = randomCourse(dice(11), 40, true);
  const segment = encode(course);
  for (let n = 1; n < segment.length; n++) {
    const part = decode(segment.slice(0, n));
    if (n < 5) {
      assert.equal(part, null);
      continue;
    }
    assert.deepEqual(part.stations, course.stations.slice(0, part.stations.length));
    assert.deepEqual(part.steps, course.steps.slice(0, part.steps.length));
    for (const i of part.marks) assert.ok(course.marks.has(i) || i === part.stations.length - 1);
  }
  const reserved = decode("r" + b64([0x4f, 0x39, 0x06, 0x6e]));
  assert.equal(reserved.stations.length, 3, "a jump's mark with nothing after it ends the reading");
  const short = decode("r" + b64([0x4f, 0x39, 0x06, 0xc4, 0xf3]));
  assert.deepEqual(short.steps, [{ k: 2, o: 0 }], "a leap with too few nibbles ends it");
  assert.equal(short.stations.length, 2);
  const out = encode({
    stations: [top(33, 10, 17), top(34, 10, 17)],
    steps: [{ k: toward(0, X), o: 0 }],
    marks: new Set([0, 1]),
  });
  assert.deepEqual(decode(out).stations, [top(33, 10, 17)], "a step off the lattice ends it");
});

// LEVEL 1's start and two stops, an even count of nibbles, and its start alone, an odd count
const WAY = [0x4f, 0x39, 0x06, 0x66, 0xd9, 0x99];
const START = [0x4f, 0x39, 0x0f];
// bytes that stand for a recording, which the codec carries and never reads
const RUN = [1, 79, 57, 176, 2, 117, 115, 0, 3, 0, 0x93, 0x10, 0x8f, 0xff, 0x7f];
const withRun = (course, recording = RUN) => ({ ...course, recording });
const bytesOf = (segment) => [...Buffer.from(segment.slice(1), "base64url")];

/** How many nibbles spell a course's route, the pad left out. */
const nibbleCount = ({ stations, steps, marks }) =>
  steps.reduce((n, s, i) => {
    if (!s) return n + 6;
    const stop = i + 1 < stations.length - 1 && marks.has(i + 1);
    return n + (s.o === JUMP ? 3 : 1) + (stop ? 1 : 0);
  }, 5);

test("a course's text carries its recording behind its route and reads it back, and a course with none is spelled as ever", () => {
  const roll = dice(29);
  const counts = new Set();
  for (let trial = 0; trial < 80; trial++) {
    const course = randomCourse(roll, 1 + roll(40), trial % 2 === 1, trial % 4 > 1);
    const recording = Array.from({ length: 1 + roll(60) }, () => roll(256));
    const plain = bytesOf(encode(course));
    const even = nibbleCount(course) % 2 === 0;
    assert.equal(plain.length, Math.ceil(nibbleCount(course) / 2));
    counts.add(even);
    const text = encode(withRun(course, recording));
    assert.match(text, /^r[A-Za-z0-9_-]+$/);
    assert.deepEqual(bytesOf(text), [...plain, ...(even ? [0xff] : []), ...recording], `${trial}`);
    const back = decode(text);
    sameCourse(back, course);
    assert.deepEqual(back.recording, recording);
    assert.equal(encode(back), text, "and writes itself back unchanged");
    assert.equal("recording" in decode(encode(course)), false, "none read where none is carried");
    assert.equal(encode(withRun(course, [])), encode(course), "nor written for no bytes");
  }
  assert.deepEqual([...counts].sort(), [false, true], "routes of an odd count and of an even one");
});

test("the text of LEVEL 1's start and two stops with a recording is the route's bytes, a byte of two pads and the recording's bytes, and the text of its start alone with one is the route's bytes, which end in a pad, and the recording's bytes", () => {
  const way = decode("r" + b64(WAY));
  assert.equal(encode(way), "rTzkGZtmZ", "the route alone, as it is pinned");
  assert.equal(encode(withRun(way)), "rTzkGZtmZ_wFPObACdXMAAwCTEI__fw");
  assert.equal(encode(withRun(way)), "r" + b64([...WAY, 0xff, ...RUN]));
  const start = decode("r" + b64(START));
  assert.deepEqual([start.stations, start.steps], [[top(17, 18, 17)], []]);
  assert.equal(encode(start), "rTzkP");
  assert.equal(encode(withRun(start)), "rTzkPAU85sAJ1cwADAJMQj_9_");
  assert.equal(encode(withRun(start)), "r" + b64([...START, ...RUN]));
  for (const text of ["rTzkGZtmZ_wFPObACdXMAAwCTEI__fw", "rTzkPAU85sAJ1cwADAJMQj_9_"]) {
    const read = decode(text);
    assert.deepEqual(read.recording, RUN);
    assert.equal(encode(read), text);
  }
  sameCourse(decode("rTzkGZtmZ_wFPObACdXMAAwCTEI__fw"), way);
  sameCourse(decode("rTzkPAU85sAJ1cwADAJMQj_9_"), start);
});

test("a recording of as many bytes as its cap rides in the text and comes back whole, and one a byte longer is neither written nor read, the route standing without it", () => {
  const way = decode("r" + b64(WAY));
  const most = Array.from({ length: RECORDING_CAP }, (_, i) => (i * 7) & 255);
  const text = encode(withRun(way, most));
  assert.deepEqual(decode(text).recording, most);
  assert.deepEqual(recordingOn(withRun(way, most)), most);
  const over = [...most, 1];
  assert.equal(recordingOn(withRun(way, over)), null);
  assert.equal(encode(withRun(way, over)), encode(way), "not written");
  const long = decode("r" + b64([...WAY, 0xff, ...over]));
  sameCourse(long, way);
  assert.equal("recording" in long, false, "not read");
  const odd = decode("r" + b64([...START, ...over]));
  assert.deepEqual([odd.stations.length, "recording" in odd], [1, false]);
  for (const none of [null, undefined, {}, way, withRun(way, []), withRun(way, null)])
    assert.equal(recordingOn(none), null);
});

test("bytes that follow a route whose reading did not end at a pad on a byte's edge are no recording: after a step off the lattice, a jump or a leap cut short, a pad with a nibble that is no pad behind it, nibbles with no pad at all, which are the route's own nibbles, and a route spelled on past its cap", () => {
  const read = (bytes) => decode("r" + b64(bytes));
  const off = encode({
    stations: [top(33, 10, 17), top(34, 10, 17)],
    steps: [{ k: toward(0, X), o: 0 }],
    marks: new Set([0, 1]),
  });
  const none = [
    ["a step off the lattice", [...bytesOf(off), 0xff, ...RUN], 1],
    ["a jump whose landing leaves the lattice", [0x4f, 0x39, 0x0e, 0xbf, 0xff, ...RUN], 1],
    ["a jump cut short", [0x4f, 0x39, 0x0e], 1],
    ["a leap onto no face", [0x4f, 0x39, 0x0c, 0x4f, 0x39, 0x6f, ...RUN], 1],
    ["a pad with a step behind it in its byte", [...WAY, 0xf0, ...RUN], 7],
    ["a pad with a stop mark behind it", [...WAY, 0xfd, ...RUN], 7],
  ];
  for (const [name, bytes, stations] of none) {
    const course = read(bytes);
    assert.equal(course.stations.length, stations, name);
    assert.equal("recording" in course, false, name);
  }
  const more = read([...WAY, 0x00, 0x11]);
  assert.equal(more.stations.length, 11, "nibbles behind the route with no pad are more steps");
  assert.equal("recording" in more, false);
  assert.deepEqual(read([...WAY, 0xff]).stations.length, 7, "a byte of pads with nothing behind");
  assert.equal("recording" in read([...WAY, 0xff]), false);
  assert.deepEqual(read([...WAY, 0xff, 0]).recording, [0], "and one byte behind it is a recording");
  const full = randomCourse(dice(3), CAP);
  const capped = decode(encode(withRun(full)));
  assert.deepEqual([capped.stations.length, capped.recording], [CAP, RUN], "at the route's cap");
  const leapOn = (course) => {
    const on = [...nibblesIn(encode(course)).slice(0, nibbleCount(course)), 0xc, 4, 0xf, 3, 9, 0];
    on.push(...(on.length & 1 ? [0xf] : [0xf, 0xf]));
    return [...on.flatMap((n, i) => (i & 1 ? [(on[i - 1] << 4) | n] : [])), ...RUN];
  };
  const short = read(leapOn(randomCourse(dice(3), CAP - 1)));
  assert.deepEqual([short.stations.length, short.recording], [CAP, RUN], "a leap on up to the cap");
  const past = read(leapOn(full));
  assert.deepEqual([past.stations.length, "recording" in past], [CAP, false], "a leap on past it");
});

test("two courses are spelled alike where they are one route with one recording or none", () => {
  const way = decode("r" + b64(WAY));
  const start = decode("r" + b64(START));
  const other = RUN.with(3, 177);
  assert.equal(spelledAlike(way, decode(encode(way))), true);
  assert.equal(spelledAlike(withRun(way), decode(encode(withRun(way)))), true);
  assert.equal(spelledAlike(withRun(way), decode("r" + b64([...WAY, 0xff, ...RUN]))), true);
  assert.equal(spelledAlike(withRun(way), way), false, "the link's route with no recording");
  assert.equal(spelledAlike(way, withRun(way)), false, "the standing route with none");
  assert.equal(spelledAlike(withRun(way), withRun(way, other)), false, "another recording");
  assert.equal(spelledAlike(withRun(way), withRun(way, RUN.slice(0, -1))), false, "a shorter one");
  assert.equal(spelledAlike(withRun(way), withRun(start)), false, "another route");
  assert.equal(spelledAlike(way, { ...way, marks: new Set([0, 3, 6]) }), true);
  assert.equal(spelledAlike(way, { ...way, marks: new Set([0, 6]) }), false, "another stop");
});

test("a station whose face is gone is hollow, and a step the lattice no longer agrees with is broken", () => {
  const blocks = row(10, 13, 10, 17);
  const whole = probe(blocks);
  const walk = shortestWalk(whole, top(10, 10, 17), top(13, 10, 17), [toward(0, X)]);
  const course = { stations: walk.stations, steps: walk.steps, marks: new Set([0, 3]) };
  assert.deepEqual(validate(whole, course), { hollow: new Set(), broken: new Set() });
  const gone = validate(probe(blocks.filter(([x]) => x !== 12)), course);
  assert.deepEqual([...gone.hollow], [2]);
  assert.deepEqual([...gone.broken], [1], "the roll onto the missing block");
  const walled = validate(probe([...blocks, [12, 10, 16]]), course);
  assert.deepEqual([...walled.hollow], [2], "a block over the station");
  assert.deepEqual([...walled.broken], [1], "the roll on is a climb now");
  const leap = {
    stations: [top(10, 10, 17), top(13, 10, 17)],
    steps: [null],
    marks: new Set([0, 1]),
  };
  assert.deepEqual(validate(whole, leap), { hollow: new Set(), broken: new Set() });
});

test("a heading is named by the way it goes on a face, and by nothing else", () => {
  assert.equal(headingOn(0, X), toward(0, X));
  assert.equal(headingOn(0, neg(Y)), toward(0, neg(Y)));
  assert.equal(headingOn(1, Z), toward(1, Z));
  assert.equal(headingOn(0, neg(Z)), null, "the face's own normal");
  assert.equal(headingOn(0, null), null);
});

test("a half laid back over one already laid carries no chevron against it", () => {
  const out = toward(0, X);
  const back = toward(0, neg(X));
  const there = { stations: [top(10, 10, 17), top(11, 10, 17)], steps: [{ k: out, o: 0 }] };
  const andBack = {
    stations: [...there.stations, top(10, 10, 17)],
    steps: [...there.steps, { k: back, o: 0 }],
    marks: new Set([0, 1, 2]),
  };
  const { byKey } = pieces(andBack);
  const halves = (x) => byKey.get(cellKey(x, 10, 17)).filter((p) => !p.stop);
  assert.deepEqual(
    halves(10).map((p) => [p.i, p.chevron]),
    [
      [0, X],
      [1, null],
    ],
    "out with its chevron, back with none",
  );
  assert.deepEqual(
    halves(11).map((p) => [p.i, p.chevron]),
    [
      [0, null],
      [1, null],
    ],
    "the return's first half runs back over the roll's second",
  );
  const onward = {
    stations: [...there.stations, top(12, 10, 17)],
    steps: [...there.steps, { k: out, o: 0 }],
    marks: new Set([0, 2]),
  };
  assert.deepEqual(
    pieces(onward)
      .byKey.get(cellKey(11, 10, 17))
      .map((p) => p.chevron),
    [null, X],
    "a roll on keeps its chevron",
  );
  const wrap = {
    stations: [top(10, 10, 17), { cell: [10, 10, 17], face: 1 }, top(10, 10, 17)],
    steps: [
      { k: out, o: 2 },
      { k: toward(1, neg(Z)), o: 2 },
    ],
    marks: new Set([0, 1, 2]),
  };
  assert.deepEqual(
    pieces(wrap)
      .byKey.get(cellKey(10, 10, 17))
      .filter((p) => !p.stop)
      .map((p) => p.chevron),
    [X, null, null, null],
    "a wrap back over a wrap meets the same edge point",
  );
});

test("a half the way crosses again the same way is laid once, and a station marked twice gets one dot", () => {
  const out = toward(0, X);
  const back = toward(0, neg(X));
  const A = top(10, 10, 17);
  const B = top(11, 10, 17);
  const { byKey } = pieces({
    stations: [A, B, A, B],
    steps: [
      { k: out, o: 0 },
      { k: back, o: 0 },
      { k: out, o: 0 },
    ],
    marks: new Set([0, 2, 3]),
  });
  const on = (x) => byKey.get(cellKey(x, 10, 17));
  const halves = (x) => on(x).filter((p) => !p.stop);
  assert.deepEqual(
    halves(10).map((p) => [p.i, p.chevron]),
    [
      [0, X],
      [1, null],
    ],
    "the roll out with its chevron and the roll back with none, the second roll out over neither",
  );
  assert.deepEqual(
    halves(11).map((p) => [p.i, p.chevron]),
    [
      [0, null],
      [1, null],
    ],
    "the roll in, and the roll back out over it",
  );
  for (const x of [10, 11]) {
    const [there, again] = halves(x);
    near(again.from, there.to, "the block's two halves run");
    near(again.to, there.from, "opposite ways");
  }
  assert.deepEqual(
    on(10)
      .filter((p) => p.stop)
      .map((p) => p.i),
    [0],
    "one dot where the start is marked twice, the first mark's",
  );
  assert.deepEqual(
    on(11)
      .filter((p) => p.stop)
      .map((p) => p.i),
    [3],
  );
});

test("a step is two half-pieces on the faces it crosses, a chevron on the first, a dot at each stop", () => {
  const k = toward(0, X);
  const course = {
    stations: [
      top(10, 10, 17),
      top(11, 10, 17),
      { cell: [12, 10, 16], face: 4 },
      top(20, 20, 17),
      { cell: [20, 20, 17], face: 1 },
    ],
    steps: [{ k, o: 0 }, { k, o: 1 }, null, { k, o: 2 }],
    marks: new Set([0, 3, 4]),
  };
  const { byKey, leaps } = pieces(course);
  const at = (x, y, z) => byKey.get(cellKey(x, y, z));
  assert.deepEqual(
    [...byKey.keys()].sort((a, b) => a - b),
    [
      [10, 10, 17],
      [11, 10, 17],
      [12, 10, 16],
      [20, 20, 17],
    ]
      .map((c) => cellKey(...c))
      .sort((a, b) => a - b),
  );
  const [rollOut, dot0] = at(10, 10, 17);
  assert.deepEqual(Object.keys(rollOut).sort(), [
    "chevron",
    "face",
    "from",
    "i",
    "key",
    "stop",
    "to",
  ]);
  assert.equal(rollOut.face, 0);
  assert.equal(rollOut.i, 0);
  assert.equal(rollOut.stop, false);
  assert.deepEqual(rollOut.chevron, X);
  near(rollOut.from, [10.5, 10.5, 16.98], "the face's centre, lifted");
  near(rollOut.to, [11, 10.5, 16.98], "to the edge");
  assert.equal(dot0.stop, true);
  assert.equal(dot0.i, 0);
  near(dot0.from, [10.5, 10.5, 16.98], "a dot at the stop");
  near(dot0.to, dot0.from, "with no length");
  const [rollIn, climbOut] = at(11, 10, 17);
  near(rollIn.from, [11, 10.5, 16.98], "the second half from the edge");
  near(rollIn.to, [11.5, 10.5, 16.98], "to the next centre");
  assert.equal(rollIn.chevron, null);
  assert.equal(rollIn.i, 0);
  assert.equal(climbOut.i, 1);
  near(climbOut.to, [11.98, 10.5, 16.98], "to the corner, off the wall and the floor");
  const [climbIn] = at(12, 10, 16);
  assert.equal(climbIn.face, 4);
  near(climbIn.from, [11.98, 10.5, 16.98], "up from the corner");
  near(climbIn.to, [11.98, 10.5, 16.5], "to the wall's centre");
  const [wrapOut, wrapIn, dot3, dot4] = at(20, 20, 17);
  assert.equal(wrapOut.face, 0);
  assert.equal(wrapIn.face, 1);
  near(wrapOut.to, [21.02, 20.5, 16.98], "the edge, off both faces");
  near(wrapIn.from, wrapOut.to, "where the first half ends");
  near(wrapIn.to, [21.02, 20.5, 17.5], "down to the side's centre");
  assert.deepEqual([dot3.i, dot3.face, dot4.i, dot4.face], [3, 0, 4, 1]);
  assert.equal(leaps.length, 1);
  assert.equal(leaps[0].i, 2);
  near(leaps[0].from, [11.98, 10.5, 16.5], "a leap leaves from the face's centre, lifted");
  near(leaps[0].to, [20.5, 20.5, 16.98], "and lands on the next");
  assert.deepEqual(leaps[0].from, lifted(course.stations[2]));
  assert.deepEqual(dot0.from, lifted(course.stations[0]), "where the dot is");
  for (const list of byKey.values())
    for (const piece of list) {
      const n = FACE_NORMAL[piece.face];
      const axis = n.findIndex((v) => v !== 0);
      const cell = course.stations.find((s) => cellKey(...s.cell) === piece.key).cell;
      for (const p of [piece.from, piece.to])
        assert.ok(
          Math.abs((p[axis] - cell[axis] - 0.5) * n[axis] - 0.5 - 0.02) < 1e-9,
          "lifted 0.02",
        );
    }
});

// A jump from the top of C along +x: `up` cells along the top's normal and `on` along the way.
const C = [10, 10, 17];
const EAST = toward(0, X);
const cellAt = (up, on, side = 0) => [C[0] + on, C[1] + side, C[2] - up];

test("a block in any of the five cells a jump's arc flies through refuses it, and no other block about the path does", () => {
  const base = [C, cellAt(0, 2)];
  assert.equal(jumpAt(probe(base), top(...C), EAST), 0);
  for (const [label, c] of [
    ["ahead", cellAt(1, 1)],
    ["over the landing", cellAt(1, 2)],
    ["over the ball", cellAt(2, 0)],
    ["high ahead", cellAt(2, 1)],
    ["high over the landing", cellAt(2, 2)],
  ])
    assert.equal(jumpAt(probe([...base, c]), top(...C), EAST), null, label);
  for (const [label, c] of [
    ["beside the path", cellAt(1, 1, 1)],
    ["beside it the other way", cellAt(1, 1, -1)],
    ["beside the landing's column", cellAt(1, 2, 1)],
    ["behind the ball", cellAt(1, -1)],
    ["behind it at its height", cellAt(0, -1)],
    ["three up", cellAt(3, 0)],
    ["three up ahead", cellAt(3, 1)],
    ["three up over the landing", cellAt(3, 2)],
    ["three on", cellAt(0, 3)],
    ["three on and up", cellAt(1, 3)],
    ["three on and high", cellAt(2, 3)],
    ["in the gap", cellAt(0, 1)],
    ["beside the landing", cellAt(0, 2, 1)],
    ["under the landing", cellAt(-1, 2)],
  ])
    assert.equal(jumpAt(probe([...base, c]), top(...C), EAST), 0, label);
});

test("a jump comes down on the block two on, or falls onto the first block below it, and stands nowhere over nothing or off the lattice", () => {
  for (const d of [1, 2, 5]) {
    assert.equal(jumpAt(probe([C, cellAt(-d, 2)]), top(...C), EAST), d);
    assert.deepEqual(step(top(...C), EAST, JUMP, d), top(...cellAt(-d, 2)));
  }
  assert.equal(jumpAt(probe([C, cellAt(-1, 2), cellAt(-2, 2)]), top(...C), EAST), 1, "the first");
  assert.equal(jumpAt(probe([C, cellAt(-3, 2), cellAt(-3, 1)]), top(...C), EAST), 3);
  assert.equal(jumpAt(probe([C]), top(...C), EAST), null, "nothing below");
  assert.equal(jumpAt(probe([C, cellAt(0, 1)]), top(...C), EAST), null, "nor with the gap filled");
  const edge = probe([
    [31, 10, 17],
    [33, 10, 17],
    [32, 10, 17],
  ]);
  assert.equal(jumpAt(edge, top(31, 10, 17), EAST), null, "two on is outside the inner lattice");
  assert.equal(jumpAt(edge, top(32, 10, 17), EAST), null, "two on is off the lattice");
  assert.equal(jumpAt(probe([[10, 10, 32]]), top(10, 10, 32), EAST), null, "no room to fall");
});

test("a jump step lands two on along the face and down its normal by the drop, the heading kept", () => {
  for (let face = 0; face < 6; face++)
    for (let k = 0; k < 4; k++) {
      const n = FACE_NORMAL[face];
      const t = tangent(face, k);
      for (const d of [0, 3])
        assert.deepEqual(step({ cell: [10, 10, 10], face }, k, JUMP, d), {
          cell: [10, 10, 10].map((c, i) => c + 2 * t[i] - d * n[i]),
          face,
        });
      assert.equal(headingAfter(face, k, JUMP), k);
    }
  assert.deepEqual(step(top(...C), EAST, JUMP), top(12, 10, 17), "no drop given lands level");
});

test("the step between two stations is the roll on, the corner, the edge or the jump that joins them, and nothing else", () => {
  const a = top(...C);
  assert.deepEqual(stepBetween(a, top(11, 10, 17)), { k: EAST, o: 0 });
  assert.deepEqual(stepBetween(a, { cell: [11, 10, 16], face: 4 }), { k: EAST, o: 1 }, "a wall");
  assert.deepEqual(stepBetween(a, { cell: C, face: 1 }), { k: EAST, o: 2 }, "round the edge");
  assert.deepEqual(stepBetween(a, top(12, 10, 17)), { k: EAST, o: JUMP, d: 0 });
  assert.deepEqual(stepBetween(a, top(12, 10, 19)), { k: EAST, o: JUMP, d: 2 });
  assert.deepEqual(stepBetween(a, top(8, 10, 17)), { k: toward(0, neg(X)), o: JUMP, d: 0 });
  assert.deepEqual(stepBetween(a, top(10, 12, 18)), { k: toward(0, Y), o: JUMP, d: 1 });
  for (const [label, b] of [
    ["three on", top(13, 10, 17)],
    ["a diagonal", top(12, 11, 17)],
    ["a diagonal one on", top(11, 11, 17)],
    ["another face two on", { cell: [12, 10, 17], face: 1 }],
    ["two on and up", top(12, 10, 15)],
    ["straight down", top(10, 10, 18)],
    ["straight up", top(10, 10, 16)],
    ["the same station", a],
  ])
    assert.equal(stepBetween(a, b), null, label);
  const wall = { cell: C, face: 1 };
  assert.deepEqual(stepBetween(wall, { cell: [10, 10, 19], face: 1 }), {
    k: toward(1, Z),
    o: JUMP,
    d: 0,
  });
  assert.deepEqual(
    stepBetween(wall, { cell: [9, 10, 19], face: 1 }),
    { k: toward(1, Z), o: JUMP, d: 1 },
    "the drop is down the face's own normal",
  );
  assert.equal(stepBetween(wall, { cell: [11, 10, 19], face: 1 }), null, "up it is no jump");
});

test("a course with jumps comes back from its segment whole, a drop spelt in two nibbles up to 63, and one without jumps spells as it did", () => {
  const roll = dice(5);
  let jumps = 0;
  for (let trial = 0; trial < 60; trial++) {
    const course = randomCourse(roll, 1 + roll(60), trial % 2 === 1, true);
    jumps += course.steps.filter((s) => s?.o === JUMP).length;
    sameCourse(decode(encode(course)), course);
  }
  assert.ok(jumps > 100, `${jumps} jumps`);
  const far = {
    stations: [top(10, 10, 0), top(12, 10, 17)],
    steps: [{ k: EAST, o: JUMP, d: 17 }],
    marks: new Set([0, 1]),
  };
  sameCourse(decode(encode(far)), far);
  assert.deepEqual(nibblesIn(encode(far)).slice(5), [14, (EAST << 2) | 1, 1]);
  const deepest = {
    stations: [top(10, 10, 0), top(12, 10, 33)],
    steps: [{ k: EAST, o: JUMP, d: 33 }],
    marks: new Set([0, 1]),
  };
  sameCourse(decode(encode(deepest)), deepest);
  const capped = encode({
    stations: [top(10, 10, 0), top(12, 10, 63)],
    steps: [{ k: EAST, o: JUMP, d: 63 }],
    marks: new Set([0, 1]),
  });
  assert.deepEqual(nibblesIn(capped).slice(5), [14, (EAST << 2) | 3, 15], "the cap");
  assert.deepEqual(decode(capped).stations, [top(10, 10, 0)], "whose landing leaves the lattice");

  const cut = randomCourse(dice(13), 40, true, true);
  const text = encode(cut);
  for (let n = 5; n < text.length; n++) {
    const part = decode(text.slice(0, n));
    assert.deepEqual(part.stations, cut.stations.slice(0, part.stations.length), `${n} chars`);
    assert.deepEqual(part.steps, cut.steps.slice(0, part.steps.length), `${n} chars`);
  }
  assert.deepEqual(decode("r" + b64([0x4f, 0x39, 0x0e])).stations, [top(17, 18, 17)], "the mark");
  assert.deepEqual(decode("r" + b64([0x4f, 0x39, 0x0e, 0x8f])).steps, [{ k: 2, o: JUMP, d: 15 }]);

  const plain = randomCourse(dice(17), 30, true);
  const spelled = ({ cell, face }) => {
    const index = cellKey(...cell);
    return [(index >> 12) & 15, (index >> 8) & 15, (index >> 4) & 15, index & 15, face];
  };
  const expected = spelled(plain.stations[0]);
  plain.steps.forEach((s, i) => {
    if (!s) expected.push(12, ...spelled(plain.stations[i + 1]));
    else {
      expected.push(s.k * 3 + s.o);
      if (i + 1 < plain.stations.length - 1 && plain.marks.has(i + 1)) expected.push(13);
    }
  });
  if (expected.length & 1) expected.push(15);
  assert.deepEqual(nibblesIn(encode(plain)), expected, "a course without jumps spells as before");
});

test("a jump whose landing has changed is broken, as is one a block has come into the arc of", () => {
  const course = {
    stations: [top(...C), top(12, 10, 17)],
    steps: [{ k: EAST, o: JUMP, d: 0 }],
    marks: new Set([0, 1]),
  };
  const whole = validate(probe([C, [12, 10, 17]]), course);
  assert.deepEqual(whole, { hollow: new Set(), broken: new Set() });
  const gone = validate(probe([C, [12, 10, 18]]), course);
  assert.deepEqual([...gone.hollow], [1], "the landing's block gone");
  assert.deepEqual([...gone.broken], [0], "the jump falls a block further now");
  const walled = validate(probe([C, [12, 10, 17], [11, 10, 16]]), course);
  assert.deepEqual([...walled.hollow], []);
  assert.deepEqual([...walled.broken], [0], "a block in the arc's way");
  const lower = {
    stations: [top(...C), top(12, 10, 19)],
    steps: [{ k: EAST, o: JUMP, d: 2 }],
    marks: new Set([0, 1]),
  };
  assert.deepEqual(validate(probe([C, [12, 10, 19]]), lower).broken, new Set());
  const filled = validate(probe([C, [12, 10, 17], [12, 10, 19]]), lower);
  assert.deepEqual([...filled.broken], [0], "a block has come up where the ball fell through");
  assert.deepEqual([...filled.hollow], []);
});

test("a jump is listed with its take-off normal and lays no half-piece on a face, the stops dotted as ever", () => {
  const course = {
    stations: [top(...C), top(12, 10, 17), top(13, 10, 17)],
    steps: [
      { k: EAST, o: JUMP, d: 0 },
      { k: EAST, o: 0 },
    ],
    marks: new Set([0, 1, 2]),
  };
  const { byKey, leaps, jumps } = pieces(course);
  assert.deepEqual(leaps, []);
  assert.deepEqual(jumps, [
    { from: lifted(course.stations[0]), to: lifted(course.stations[1]), up: FACE_NORMAL[0], i: 0 },
  ]);
  near(jumps[0].from, [10.5, 10.5, 16.98], "off the take-off face's centre");
  near(jumps[0].to, [12.5, 10.5, 16.98], "to the landing's");
  const at = (x) => byKey.get(cellKey(x, 10, 17));
  assert.deepEqual(
    at(10).map((p) => p.stop),
    [true],
    "the take-off's dot alone",
  );
  assert.equal(byKey.has(cellKey(11, 10, 17)), false, "nothing over the gap");
  assert.deepEqual(
    at(12).map((p) => [p.i, p.stop]),
    [
      [1, false],
      [1, true],
    ],
    "the roll on from the landing, and its dot",
  );
  assert.deepEqual(
    at(13).map((p) => [p.i, p.stop]),
    [
      [1, false],
      [2, true],
    ],
  );
  const dropped = pieces({
    stations: [
      { cell: C, face: 1 },
      { cell: [9, 10, 19], face: 1 },
    ],
    steps: [{ k: toward(1, Z), o: JUMP, d: 1 }],
    marks: new Set([0, 1]),
  });
  assert.deepEqual(
    dropped.jumps[0].up,
    FACE_NORMAL[1],
    "a jump off a wall rises along the wall's normal",
  );
  assert.equal(dropped.byKey.size, 2, "its two dots");
});
