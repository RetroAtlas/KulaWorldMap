import { test } from "node:test";
import assert from "node:assert/strict";
import { alight, ceiling, leaving } from "../../public/js/play/landings.js";
import { HOP, ballAt, positionOf } from "../../public/js/play/ball.js";
import { RIDDEN, RIDE, RULES, TOP, UNIT, UP, fallen, lattice, table } from "./ball-lattice.js";

/** A ball come down on a platform of one block from (17, 18, 17), carried 300 toward -x. */
function riding() {
  const travel = [-300, 0, 0];
  const pos = [17 * UNIT - 300, 18 * UNIT, 17 * UNIT - 356 - 300];
  const { b } = fallen(lattice(), TOP, UP, [[17, 18, 17]], travel, pos);
  assert.deepEqual([b.riding, b.travel, b.left], [{ key: "rail" }, travel, false]);
  return b;
}

test("the leave takes a riding ball off its platform, said as alit, its position the level's again and its travel nothing, and marks it as having left one", () => {
  const b = riding();
  const at = positionOf(b);
  const out = [];
  leaving(b, out);
  assert.deepEqual(out, [{ alit: { key: "rail" } }]);
  assert.deepEqual([b.riding, b.travel, b.pos, b.left], [null, null, at, true]);
});

test("the leave of a ball that rides nothing says nothing and leaves its mark as it stands", () => {
  for (const left of [false, true]) {
    const b = ballAt(RIDDEN, [17, 18, 17], TOP, UP);
    b.left = left;
    const pos = [...b.pos];
    const out = [];
    leaving(b, out);
    assert.deepEqual(out, []);
    assert.deepEqual([b.pos, b.left], [pos, left]);
  }
});

test("alight, as a caller asks it, sets a riding ball down in the level and marks no leave", () => {
  const b = riding();
  const at = positionOf(b);
  alight(b);
  assert.deepEqual([b.riding, b.travel, b.pos, b.left], [null, null, at, false]);
});

/** Whether a hop risen high in its cell on top of (17, 18, 17) is dropped, and what it says. */
function dropped(probe, rules = RIDDEN) {
  const b = ballAt(rules, [17, 18, 17], TOP, UP);
  b.state = HOP;
  b.pos = [17 * UNIT, 18 * UNIT, 17 * UNIT - UNIT / 2 - table.jump.wall];
  const out = [];
  return [ceiling(b, probe, 10, out), out];
}

const OVER = [17, 18, 15];
const REACH = RIDE.body.ends + RIDE.end.tolerance;

/** A probe naming a two-block platform along x over the ball alone, its first block's at `x`. */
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
