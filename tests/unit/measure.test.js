import { test } from "node:test";
import assert from "node:assert/strict";
import { objects } from "./fixtures.js";
import {
  acrossOf,
  add,
  axisOf,
  cellOf,
  cross,
  dot,
  lay,
  measure,
  neg,
  positionOf,
  progressOf,
  rowOf,
  settle,
  upOf,
} from "../../public/js/play/measure.js";

const UNIT = objects.block;
const HALF = UNIT / 2;
const UP = [0, -1, 0];
const TOP = [0, 0, -1];

/** A ball riding nothing, its centre at `pos`, heading `h` on a face of normal `n`. */
const ballOf = (pos, h = UP, n = TOP) => ({
  unit: UNIT,
  half: HALF,
  pos,
  h,
  n,
  s: cross(h, n),
  riding: null,
  travel: null,
});

/** A centre `off` past the middle of the cell `k` along the axis `i`, the cell's middle at k
    blocks. */
const past = (k, off, i) => {
  const pos = [17 * UNIT, 16 * UNIT, 17 * UNIT - 356];
  pos[i] = k * UNIT + off;
  return pos;
};

test("the vector arithmetic adds by a multiple, takes the dot and the cross product and names a unit vector's axis, and neither neg nor cross leaves a −0 where a component is nothing", () => {
  assert.deepEqual(add([1, 2, 3], [1, 0, -1]), [2, 2, 2]);
  assert.deepEqual(add([1, 2, 3], [1, 0, -1], -2), [-1, 2, 5]);
  assert.equal(dot([1, 2, 3], [4, -5, 6]), 12);
  assert.deepEqual([[1, 0, 0], UP, TOP].map(axisOf), [0, 1, 2]);
  const turned = neg([0, 1, -2]);
  assert.deepEqual(turned, [0, -1, 2]);
  assert.ok(Object.is(turned[0], 0), "neg leaves no −0");
  const normal = cross(UP, [1, 0, 0]);
  assert.deepEqual(normal, [0, 0, 1]);
  assert.ok(
    normal.every((v) => !Object.is(v, -0)),
    "cross leaves no −0 where a product of −1 and nothing is taken from nothing",
  );
  assert.deepEqual(cross(UP, TOP), [1, 0, 0]);
});

test("cellOf gives the cell the centre lies in, a cell running half a block either way of its middle, on negative coordinates as on positive ones, or the cell of a point it is given", () => {
  const b = ballOf([17 * UNIT, 16 * UNIT, 17 * UNIT - 356]);
  assert.deepEqual(cellOf(b), [17, 16, 16], "the centre stands in the cell over its block");
  for (const [v, cell] of [
    [3 * UNIT - HALF, 3],
    [3 * UNIT + HALF - 1, 3],
    [3 * UNIT + HALF, 4],
    [-HALF, 0],
    [-HALF - 1, -1],
    [-UNIT - HALF, -1],
  ])
    assert.equal(cellOf(b, [v, 0, 0])[0], cell, String(v));
  assert.deepEqual(cellOf(b, [0, UNIT, -UNIT]), [0, 1, -1]);
  assert.deepEqual(b.pos, [17 * UNIT, 16 * UNIT, 17 * UNIT - 356], "the centre left as it stood");
});

test("positionOf is the position itself, and while the ball rides a platform the position with the platform's travel added, which cellOf takes by default where the position alone gives another cell", () => {
  const b = ballOf([UNIT, 0, 0]);
  assert.equal(positionOf(b), b.pos);
  b.riding = { key: "rail" };
  b.travel = [-300, 0, 0];
  assert.deepEqual(positionOf(b), [UNIT - 300, 0, 0]);
  assert.deepEqual(cellOf(b), [0, 0, 0]);
  assert.deepEqual(cellOf(b, b.pos), [1, 0, 0]);
});

test("progressOf, acrossOf and upOf measure how far into its cell the centre has come along the heading, the side and the normal, from the face of the cell the axis leaves by, the middle at half a block and the two ways of an axis summing to a block, on negative coordinates as on positive ones", () => {
  for (const k of [16, 1, 0, -1, -16]) {
    const ahead = ballOf(past(k, -100, 1));
    assert.equal(progressOf(ahead), HALF + 100, `heading -y, 100 past the middle of ${k}`);
    const back = ballOf(past(k, -100, 1), [0, 1, 0]);
    assert.equal(progressOf(back), HALF - 100, `heading +y, 100 short of the middle of ${k}`);
    const across = ballOf(past(k, 30, 0));
    assert.equal(acrossOf(across), HALF + 30, `the side +x, 30 past the middle of ${k}`);
    const left = ballOf(past(k, 30, 0), [0, 1, 0]);
    assert.deepEqual(left.s, [-1, 0, 0]);
    assert.equal(acrossOf(left), HALF - 30, `the side -x, 30 short of the middle of ${k}`);
  }
  assert.equal(progressOf(ballOf(past(16, 0, 1))), HALF, "at the middle");
  const edge = past(16, -HALF, 1);
  assert.deepEqual(
    [progressOf(ballOf(edge, [0, 1, 0])), progressOf(ballOf(edge))],
    [0, UNIT],
    "on the face between two cells, nothing along the axis and a block against it",
  );
  const rest = ballOf([17 * UNIT, 16 * UNIT, 17 * UNIT - 356]);
  assert.equal(upOf(rest), 100, "the radius off the top face");
  const under = ballOf([17 * UNIT, 16 * UNIT, 17 * UNIT + 356], UP, [0, 0, 1]);
  assert.equal(upOf(under), 100, "the radius off the underside");
  const low = ballOf([17 * UNIT, 16 * UNIT, -UNIT - 356]);
  assert.equal(upOf(low), 100, "the radius off the top of a block at a negative z");
});

test("measure takes the progress afresh beside the one it last took, and the measure along the normal beside its rise since the last, nearly a block where the centre drops back out of the cell over its own", () => {
  const b = ballOf(past(16, -100, 1));
  Object.assign(b, { progress: 200, last: 0, up: 100, rise: 0 });
  b.pos[2] = 17 * UNIT - HALF - 150;
  measure(b);
  assert.deepEqual([b.last, b.progress, b.up, b.rise], [200, HALF + 100, 150, 50]);
  b.pos[2] = 16 * UNIT - HALF - 7;
  measure(b);
  assert.deepEqual([b.last, b.progress, b.up, b.rise], [HALF + 100, HALF + 100, 7, -143]);
  b.pos[2] = 17 * UNIT - HALF - (UNIT - 1);
  measure(b);
  assert.deepEqual(
    [b.up, b.rise],
    [UNIT - 1, UNIT - 8],
    "back into its own cell from 7 into the one over it",
  );
});

test("lay sets the centre at a progress into its cell along the heading, from the face it heads away from, and leaves the cell and the other coordinates as they stood", () => {
  for (const h of [UP, [0, 1, 0], [1, 0, 0], [-1, 0, 0]]) {
    const b = ballOf([17 * UNIT + 30, 16 * UNIT - 100, 17 * UNIT - 356], h);
    const cell = cellOf(b);
    const i = axisOf(h);
    for (const p of [1, 101, HALF, 427, UNIT - 1]) {
      lay(b, p);
      assert.equal(progressOf(b), p, `${h} at ${p}`);
      assert.deepEqual(cellOf(b), cell, `${h} at ${p}: in its cell`);
      assert.deepEqual(
        b.pos.filter((_, k) => k !== i),
        [17 * UNIT + 30, 16 * UNIT - 100, 17 * UNIT - 356].filter((_, k) => k !== i),
      );
    }
  }
});

test("settle lays the centre along the normal off the face plane nearest it, a cell's middle taking the plane past it, by the distance given or by the ball's radius where none is, on a face of either sign, and leaves the other coordinates as they stood", () => {
  const plane = 15 * UNIT + HALF;
  for (const n of [TOP, [0, 0, 1]]) {
    const laid = (z, off) => {
      const b = { ...ballOf([17 * UNIT + 30, 16 * UNIT - 100, z], UP, n), radius: 100 };
      settle(b, off);
      assert.deepEqual(b.pos.slice(0, 2), [17 * UNIT + 30, 16 * UNIT - 100]);
      return b.pos[2];
    };
    for (const from of [-HALF, -1, 0, 1, HALF - 1]) {
      assert.equal(laid(plane + from, 14), plane + n[2] * 14, `${n} from ${from}`);
      assert.equal(laid(plane + from), plane + n[2] * 100, `${n} from ${from}: by the radius`);
    }
    assert.equal(laid(plane + HALF, 14), plane + UNIT + n[2] * 14, `${n} from the next middle`);
  }
});

test("rowOf gives the jump's row as it stands, and while the long jump's word stands each of its halfwords by the table's scale, the odd half dropped toward nothing", () => {
  const rows = [
    [3, -3, 1],
    [47, 0, -141],
  ];
  const b = { jump: { rows }, long: 0, table: { jump: { scale: [3, 2] } } };
  assert.equal(rowOf(b, 0), rows[0]);
  b.long = 1;
  assert.deepEqual(rowOf(b, 0), [4, -4, 1]);
  assert.deepEqual(rowOf(b, 1), [70, 0, -211]);
  assert.deepEqual(rows, [
    [3, -3, 1],
    [47, 0, -141],
  ]);
  b.table.jump.scale = [5, 4];
  assert.deepEqual(rowOf(b, 1), [58, 0, -176]);
});
