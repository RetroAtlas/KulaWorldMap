import { test } from "node:test";
import assert from "node:assert/strict";
import { alight, leaving } from "../../public/js/play/landings.js";
import { ballAt, positionOf } from "../../public/js/play/ball.js";
import { RIDDEN, TOP, UNIT, UP, fallen, lattice } from "./ball-lattice.js";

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
