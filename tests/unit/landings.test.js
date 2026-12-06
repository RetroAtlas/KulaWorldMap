import { test } from "node:test";
import assert from "node:assert/strict";
import { aboard, alight, ceiling, landings, leaving } from "../../public/js/play/landings.js";
import { add, dot, measure, upOf } from "../../public/js/play/measure.js";
import { FACE_NORMAL } from "../../public/js/format/lattice.js";
import {
  FALL,
  HOP,
  JUMP,
  PAD,
  REST,
  ROLLING,
  ballAt,
  cellOf,
  positionOf,
} from "../../public/js/play/ball.js";
import {
  JUMPS,
  RIDDEN,
  RIDE,
  RULES,
  TOP,
  UNIT,
  UP,
  fallen,
  lattice,
  run,
  table,
} from "./ball-lattice.js";

/** A ball come down on a platform of one block from (17, 18, 17), carried 300 toward -x: the
    ball and its probe. */
function riding() {
  const travel = [-300, 0, 0];
  const pos = [17 * UNIT - 300, 18 * UNIT, 17 * UNIT - 356 - 300];
  const { b, probe } = fallen(lattice(), TOP, UP, [[17, 18, 17]], travel, pos);
  assert.deepEqual([b.riding, b.travel, b.left], [{ key: "rail" }, travel, false]);
  return { b, probe };
}

/** `probe` naming its platform by its key at the travel `travel`, as a frame's move left it. */
const movedTo = (probe, travel) => ({
  ...probe,
  carrier: (key) => ({ ...probe.carrier(key), travel }),
});

test("the leave takes a riding ball off its platform, said as alit, its position and the block it holds under it laid in the level again and its travel nothing, and marks it as having left one", () => {
  const { b, probe } = riding();
  const at = positionOf(b);
  const out = [];
  leaving(b, probe, out);
  assert.deepEqual(out, [{ alit: { key: "rail" } }]);
  assert.deepEqual([b.riding, b.travel, b.pos, b.left], [null, null, at, true]);
  assert.deepEqual(b.held, [16, 18, 17], "the platform's block under it as the level holds it now");
});

test("the leave lays the ball in the level at the platform's position the probe names this frame, not at the travel the ball last took", () => {
  const { b, probe } = riding();
  const rel = [...b.pos];
  const now = [-300 - 2 * UNIT, 0, 0];
  leaving(b, movedTo(probe, now), []);
  assert.deepEqual(
    b.pos,
    rel.map((v, i) => v + now[i]),
  );
  assert.deepEqual(
    b.held,
    cellOf(b, b.pos).map((v, i) => v - b.n[i]),
  );
});

test("the leave of a hop the platform carries is said as carried", () => {
  const { b, probe } = riding();
  b.carry = { key: "rail" };
  const out = [];
  leaving(b, probe, out);
  assert.deepEqual(out, [{ alit: { key: "rail", carried: true } }]);
});

test("the leave of a ball that rides nothing says nothing and leaves its mark as it stands", () => {
  for (const left of [false, true]) {
    const b = ballAt(RIDDEN, [17, 18, 17], TOP, UP);
    b.left = left;
    const pos = [...b.pos];
    const out = [];
    leaving(b, lattice(), out);
    assert.deepEqual(out, []);
    assert.deepEqual([b.pos, b.left], [pos, left]);
  }
});

test("alight, as a caller asks it, sets a riding ball down in the level and marks no leave", () => {
  const { b } = riding();
  const at = positionOf(b);
  alight(b);
  assert.deepEqual([b.riding, b.travel, b.pos, b.left], [null, null, at, false]);
});

/** A hop on top of (17, 18, 17) measured `up` into its cell along the normal, `rise` on from its
    last measure. */
function risen(rules = RIDDEN, up = table.jump.wall, rise = 10) {
  const b = ballAt(rules, [17, 18, 17], TOP, UP);
  b.state = HOP;
  b.pos = [17 * UNIT, 18 * UNIT, 16 * UNIT + UNIT / 2 - up];
  Object.assign(b, { up: upOf(b), rise });
  return b;
}

/** Whether a hop risen high in its cell on top of (17, 18, 17) is dropped, and what it says. */
function dropped(probe, rules = RIDDEN) {
  const out = [];
  return [ceiling(risen(rules), probe, out), out];
}

const OVER = [17, 18, 15];
const REACH = RIDE.body.ends + RIDE.end.tolerance;

/** A probe naming a two-block platform along x over the ball alone, its first block at `x`. */
const overhead = (x, solid) => ({
  solid: () => solid,
  platform: (c) =>
    c.join() === OVER.join()
      ? { key: "rail", travel: [0, 0, 0], axis: 0, at: [x, 18 * UNIT, 15 * UNIT], count: 2 }
      : null,
});

test("the drop under a block above asks first whether the probe names a platform at a cell over the ball and answers there by the body test with the end landing's slack, whatever the probe calls solid", () => {
  const met = [true, [{ met: "ceiling" }]];
  assert.deepEqual(dropped(overhead(17 * UNIT + REACH, false)), met, "within the slack");
  assert.deepEqual(dropped(overhead(17 * UNIT + REACH + 1, true)), [false, []], "a unit beyond");
  assert.deepEqual(dropped(overhead(17 * UNIT - UNIT - REACH, false)), met, "past the far end");
  assert.deepEqual(dropped(overhead(17 * UNIT - UNIT - REACH - 1, true)), [false, []]);
});

test("the drop under a block above asks what the probe calls solid over the ball where it names no platform there, or where the rules carry no platform's table", () => {
  const solid = (c) => c.join() === OVER.join();
  assert.deepEqual(dropped({ solid, platform: () => null }), [true, [{ met: "ceiling" }]]);
  assert.deepEqual(dropped({ ...overhead(0, false), solid }, RULES), [true, [{ met: "ceiling" }]]);
  assert.deepEqual(dropped({ ...overhead(17 * UNIT, false), solid: () => false }, RULES), [
    false,
    [],
  ]);
});

test("the drop under a block above ends a carried hop's carry", () => {
  const b = risen();
  b.carry = { key: "rail" };
  const solid = (c) => c.join() === OVER.join();
  assert.equal(ceiling(b, { solid, platform: () => null }, []), true);
  assert.equal(b.carry, null);
});

test("the drop under a block above is tried where the centre's measure along the normal is the wall's measure or more and its rise since the last measure is nothing or more, at no rise as at one and not where it fell, and sets the centre back by twice the rise and drops it at the rise reversed, so a centre measured as it drops back out of the cell over its own is set back through the cell under it", () => {
  const roofed = { solid: (c) => c.join() === OVER.join(), platform: () => null };
  const { resume } = table.rolling;
  const tried = (up, rise) => ceiling(risen(RIDDEN, up, rise), roofed, []);
  assert.deepEqual(
    [tried(table.jump.wall, 0), tried(table.jump.wall, -1), tried(table.jump.wall - 1, 10)],
    [true, false, false],
  );
  const rows = JUMPS.rows.map(([height]) => height);
  const back = rows.findIndex((h, k) => k > 0 && resume + rows[k - 1] >= UNIT && resume + h < UNIT);
  const up = resume + rows[back];
  const rise = up - (resume + rows[back - 1] - UNIT);
  const b = risen(RIDDEN, up, rise);
  const was = [...b.pos];
  const out = [];
  assert.equal(ceiling(b, roofed, out), true);
  assert.deepEqual(out, [{ met: "ceiling" }]);
  assert.deepEqual([b.state, b.v], [FALL, -rise]);
  assert.deepEqual(
    b.pos,
    was.map((v, i) => v - 2 * rise * b.n[i]),
  );
  assert.deepEqual(cellOf(b, b.pos), [17, 18, 17], "in the cell under the ball's own");
});

test("a platform's landing alone takes the ball onto a platform and never onto a block, and riding again the platform a hop carried it off is said again", () => {
  const travel = [0, 0, 0];
  const over = (cells, body) =>
    fallen(lattice(...cells), TOP, UP, body, travel, [17 * UNIT, 18 * UNIT, 17 * UNIT - 356], 0);
  const onBlock = over([[17, 18, 17]], [[17, 10, 17]]);
  assert.equal(aboard(onBlock.b, onBlock.probe, []), false);
  assert.equal(onBlock.b.state, FALL, "a block under is no platform's landing");
  const onPlatform = over([], [[17, 18, 17]]);
  onPlatform.b.carry = { key: "rail" };
  const out = [];
  assert.equal(aboard(onPlatform.b, onPlatform.probe, out), true);
  assert.deepEqual(out, [{ rode: { key: "rail", again: true } }, { at: "landed", again: true }]);
  const other = over([], [[17, 18, 17]]);
  other.b.carry = { key: "another" };
  const told = [];
  aboard(other.b, other.probe, told);
  assert.deepEqual(told, [{ rode: { key: "rail" } }, { at: "landed" }], "another platform's carry");
});

test("a hop's landings try a platform where the arc's count stands under the table's catch and not at it", () => {
  const { catch: bound } = table.jump;
  const hopping = (count) => {
    const at = [17 * UNIT, 18 * UNIT, 17 * UNIT - 356];
    const { b, probe } = fallen(lattice(), TOP, UP, [[17, 18, 17]], [0, 0, 0], at, 0);
    Object.assign(b, { state: HOP, count });
    const out = [];
    landings(b, probe, out);
    return [b.state, out];
  };
  assert.deepEqual(hopping(bound), [HOP, []]);
  assert.deepEqual(hopping(bound - 1), [REST, [{ rode: { key: "rail" } }, { at: "landed" }]]);
});

const LONE = [17, 18, 15];
const RADIUS = table.rolling.resume;

/** A ball falling with its normal out of `face`, its centre in the block `LONE`, `depth` over the
    block's far face along the normal. */
function sunk(face, depth) {
  const b = ballAt(RULES, LONE, face, FACE_NORMAL[face][1] ? [0, 0, 1] : UP);
  b.pos = add(
    LONE.map((c) => c * UNIT),
    b.n,
    depth - UNIT / 2,
  );
  Object.assign(b, { state: FALL, v: table.fall.start });
  return b;
}

/** How far over the middle of the block `LONE` the centre stands, along the normal. */
const over = (b) => dot(add(b.pos, LONE, -UNIT), b.n);

/** Whether the normal of `face` points the positive way along its axis. */
const positive = (face) => FACE_NORMAL[face].some((v) => v > 0);

test("a block's landing lifts the centre the radius along the normal and lays it the radius off the face plane nearest it, on the block's face where the lifted centre lies past the block's middle; where it lies short of the middle a face of the negative sign has it inside the block, the radius over its far face, and a face of the positive sign on the block's face", () => {
  const middle = UNIT / 2 - RADIUS;
  const [onFace, inside] = [UNIT / 2 + RADIUS, RADIUS - UNIT / 2];
  FACE_NORMAL.forEach((_, face) => {
    const deep = positive(face) ? onFace : inside;
    const laid = (depth) => {
      const b = sunk(face, depth);
      const out = [];
      landings(b, lattice(LONE), out);
      assert.deepEqual([b.state, out], [REST, [{ at: "landed", down: table.fall.start }]]);
      return over(b);
    };
    assert.equal(laid(UNIT / 2), onFace, `${face}: from the block's middle`);
    assert.equal(laid(middle + 1), onFace, `${face}: lifted past the middle`);
    assert.equal(laid(middle - 1), deep, `${face}: lifted short of the middle`);
    assert.equal(laid(RADIUS + 1), deep, `${face}: from just over the far face`);
  });
});

test("a ball a landing laid inside a block on a face of the negative sign is dropped on the frame after where no block lies under the cell it stood in, and falls out of the block to the floor beyond", () => {
  FACE_NORMAL.forEach((n, face) => {
    if (positive(face)) return;
    const through = sunk(face, UNIT / 2 - RADIUS - 1);
    const floor = add(LONE, n, -2);
    const probe = lattice(LONE, floor);
    const first = run(through, probe, 1, 0).map((e) => e.at);
    assert.deepEqual([first, through.state, over(through)], [["landed"], REST, RADIUS - UNIT / 2]);
    assert.deepEqual([run(through, probe, 1, 0), through.state], [[], FALL], `${face}`);
    for (let f = 0; f < 60 && through.state === FALL; f++) run(through, probe, 1, 0);
    assert.deepEqual(
      [through.state, through.pos],
      [REST, ballAt(RULES, floor, face, through.h).pos],
      `${face}: on the floor`,
    );
  });
});

test("a ball a landing found deep in a block on a face of the positive sign stands on the block's face: the frame after drops it by the words read about the sunk centre, the fall lands it there again, and from then it rests with no landing said and rolls off at Up", () => {
  FACE_NORMAL.forEach((_, face) => {
    if (!positive(face)) return;
    const kept = sunk(face, UNIT / 2 - RADIUS - 1);
    const probe = lattice(LONE);
    const stood = ballAt(RULES, LONE, face, kept.h).pos;
    const landed = () => [run(kept, probe, 1, 0).map((e) => e.at), kept.state, kept.pos];
    assert.deepEqual(landed(), [["landed"], REST, stood], `${face}: the landing`);
    assert.deepEqual([run(kept, probe, 1, 0), kept.state], [[], FALL], `${face}: the drop`);
    assert.deepEqual(landed(), [["landed"], REST, stood], `${face}: the landing after the drop`);
    assert.deepEqual([run(kept, probe, 30, 0), kept.state, kept.pos], [[], REST, stood], `${face}`);
    run(kept, probe, 1, PAD.up);
    assert.equal(kept.state, ROLLING, `${face}: at Up`);
  });
});

/** A jump on (17, 18, 17) heading -y, measured `change` short of the wall's progress then at it. */
function jumped(change = 0) {
  const b = ballAt(RULES, [17, 18, 17], TOP, UP);
  Object.assign(b, { state: JUMP, count: table.jump.catch, row: 10 });
  const at = 18 * UNIT + UNIT / 2 - table.jump.wall;
  for (const y of [at + change, at]) {
    b.pos[1] = y;
    measure(b);
  }
  return b;
}

const FLOOR = [17, 18, 17];
const AHEAD = [17, 17, 16];

/** That jump before a block ahead, risen `rise` with the fall's speed at `v`, and its landings. */
function walled(rise, v) {
  const b = jumped();
  Object.assign(b, { rise, v });
  const out = [];
  landings(b, lattice(FLOOR, AHEAD), out);
  return { b, out };
}

test("a bounce off a wall starts the fall at the bounce's speed where the centre's measure along the normal has risen since the last measure, and leaves the fall's speed as it stood where it has not, met falling or on the frame the centre rises into the cell over its own, whose measure reads as nearly a block's fall", () => {
  const { bounce } = table.jump;
  const fell = (rise, v) => {
    const { b, out } = walled(rise, v);
    assert.deepEqual([out, b.state], [[{ met: "wall" }], FALL], `${rise}`);
    return b.v;
  };
  assert.equal(fell(1, 0), bounce, "rising");
  assert.equal(fell(1, -30), bounce, "rising, whatever the speed stood at");
  assert.equal(fell(0, 0), 0, "at no rise");
  assert.equal(fell(-25, 0), 0, "falling");
  assert.equal(fell(-25, -30), -30, "falling, at the speed it stood at");
  assert.equal(fell(table.jump.wall - UNIT, 0), 0, "into the cell over its own");
});

test("a jump's wall is tried where the centre's progress has changed by nothing or more since the last measure, at no change as at one and not where it has gone back, where a way the caller set stands too, and a bounce sets the centre back by twice that change along the heading and drops it at the change reversed", () => {
  const tried = (change, probe = lattice(FLOOR, AHEAD), way = null) => {
    const b = jumped(change);
    b.way = way;
    const was = [...b.pos];
    const out = [];
    landings(b, probe, out);
    return { b, was, out };
  };
  for (const change of [0, 1, table.jump.wall - table.rolling.middle]) {
    const { b, was, out } = tried(change);
    assert.deepEqual([out, b.state], [[{ met: "wall" }], FALL], `${change}`);
    assert.deepEqual(
      b.pos,
      was.map((v, i) => v - 2 * change * b.h[i]),
      `${change}`,
    );
    assert.equal(b.speed, 0 - change, `${change}`);
  }
  const back = tried(-1);
  assert.deepEqual([back.out, back.b.state, back.b.pos], [[], JUMP, back.was]);
  for (const way of [UP, [1, 0, 0]]) {
    const { b, out } = tried(-1, lattice(FLOOR), way);
    assert.deepEqual([out, b.state, b.way], [[], JUMP, way], `${way}`);
  }
});

const ALONG = [1, 0, 0];

/** Two frames of a jump along the run off a platform `travel` from home, `on` past its middle. */
function leapt(travel, on, cells = []) {
  const pos = [17 * UNIT + travel + on, 18 * UNIT, 17 * UNIT - 356 - 300];
  const { b, probe } = fallen(lattice(...cells), TOP, ALONG, [[17, 18, 17]], [travel, 0, 0], pos);
  assert.deepEqual([b.riding, b.state], [{ key: "rail" }, REST]);
  return [1, 2].map(() => ({
    said: run(b, probe, 1, PAD.up | PAD.cross),
    pos: [...b.pos],
    cell: cellOf(b, b.pos),
    progress: b.progress,
    last: b.last,
    speed: b.speed,
  }));
}

test("a jump off a platform reads its first frame's change of progress against the measure the ride took on the platform: where the platform has carried the ball on in its cell a wall throws it back by twice the whole change, more than the arc's row advanced it, and where the centre stands further back in its cell than it rode the wall is left untried on that frame and the next throws it back by its own change", () => {
  const { wall } = table.jump;
  const ahead = (frame) => frame.cell.map((c, i) => c + ALONG[i]);
  const back = (frame, by) => frame.pos.map((v, i) => v - 2 * by * ALONG[i]);

  const [carried] = leapt(110, 0);
  const whole = carried.progress - carried.last;
  assert.ok(carried.progress >= wall && whole > -JUMPS.rows[0][2], "more than the row's advance");
  const [thrown] = leapt(110, 0, [ahead(carried)]);
  assert.deepEqual(thrown.said, [{ alit: { key: "rail" } }, { met: "wall" }]);
  assert.deepEqual([thrown.pos, thrown.speed], [back(carried, whole), -whole]);

  const [behind, next] = leapt(-92, 222);
  assert.ok(behind.progress >= wall && behind.progress < behind.last, "further back than it rode");
  const [untried, met] = leapt(-92, 222, [ahead(behind)]);
  assert.deepEqual(untried, behind);
  const own = next.progress - next.last;
  assert.deepEqual(met.said, [{ met: "wall" }]);
  assert.deepEqual([met.pos, met.speed], [back(next, own), -own]);
});
