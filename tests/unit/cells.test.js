import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData } from "./fixtures.js";
import { state, screen } from "../../public/js/viewer/state.js";
import { cellKey, KIND } from "../../public/js/format/lattice.js";
import { visible, inView } from "../../public/js/viewer/draw/cells.js";

state.data = mapData;

/** A lens's eye three blocks off the cell `at`'s middle on its +x side, a little above it, put back
    once the test is done. */
function eyeOnPlusX(t, at) {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.lens = null;
  });
  Object.assign(state.cam, { yaw: 90, pitch: 20, zoom: 1.5, panX: 0, panY: 0 });
  state.target = at.map((v) => v + 0.5);
  state.view = { w: 800, h: 600, dpr: 1 };
  state.frame = null;
  state.lens = { p: 1 / 3, dy: 0 };
}

/** An index of plain blocks at `cells`, with `markers` by cell. */
function indexOf(cells, markers = []) {
  const idx = {
    cells: new Map(),
    beamCells: new Map(),
    railCells: new Map(),
    records: new Map(),
    markers: new Map(),
  };
  for (const [x, y, z] of cells) idx.cells.set(cellKey(x, y, z), { x, y, z, v: KIND.PLAIN });
  for (const [[x, y, z], m] of markers) {
    const key = cellKey(x, y, z);
    idx.markers.set(key, [...(idx.markers.get(key) ?? []), m]);
  }
  return idx;
}

/** A thing travelling on the top face of the block at `c`, moved by `offset`. */
const goingOn = (c, offset) => {
  const [x, y, z] = c;
  return new Map([["t", { w: { c: { x, y, z }, face: 0, m: { id: 0 } }, offset }]]);
};

const order = (out, find) => out.findIndex(find);
const block = (x, y, z) => (e) => !e.thing && !e.mark && e.x === x && e.y === y && e.z === z;

test("under a lens a thing at rest on a block sorts as the cell it stands in, so a wall on the next block's top, nearer the eye, paints over it", (t) => {
  eyeOnPlusX(t, [10, 10, 9]);
  const idx = indexOf([
    [10, 10, 10],
    [11, 10, 10],
    [11, 10, 9],
  ]);
  const out = visible(idx, goingOn([10, 10, 10], [0, 0, 0]));
  const thing = order(out, (e) => e.thing);
  assert.ok(order(out, block(11, 10, 9)) > thing);
  assert.ok(order(out, block(10, 10, 10)) < thing);
});

test("under a lens a thing rolling from one block onto the next, toward the eye, sorts in front of both", (t) => {
  eyeOnPlusX(t, [15, 17, 16]);
  const idx = indexOf([
    [15, 17, 17],
    [16, 17, 17],
  ]);
  for (const k of [0.02, 0.5, 0.98]) {
    const out = visible(idx, goingOn([15, 17, 17], [k, 0, 0]));
    const thing = order(out, (e) => e.thing);
    assert.ok(order(out, block(15, 17, 17)) < thing, `${k}`);
    assert.ok(order(out, block(16, 17, 17)) < thing, `${k}`);
  }
});

test("under a lens things that stand in one cell are drawn further first, by the points they stand at", (t) => {
  eyeOnPlusX(t, [10, 10, 9]);
  const side = { face: 2, type: 1 };
  const top = { face: 0, type: 2 };
  const idx = indexOf(
    [
      [10, 9, 9],
      [10, 10, 10],
    ],
    [
      [[10, 9, 9], side],
      [[10, 10, 10], top],
    ],
  );
  const out = visible(idx, null);
  assert.ok(order(out, (e) => e.mark === top) < order(out, (e) => e.mark === side));
});

test("under a lens a travelling thing is kept in view about its own middle, as a block is about its", (t) => {
  eyeOnPlusX(t, [10, 10, 9]);
  const middle = [10.3, 10.6, 9.4];
  const thing = { x: middle[0], y: middle[1], z: middle[2], thing: {} };
  const cell = { x: middle[0] - 0.5, y: middle[1] - 0.5, z: middle[2] - 0.5 };
  const [mx, my] = screen(...middle);
  let kept = 0;
  for (let dx = -400; dx <= 400; dx += 10)
    for (let dy = -400; dy <= 400; dy += 10) {
      const area = { x0: mx + dx, y0: my + dy, x1: mx + dx + 4, y1: my + dy + 4 };
      assert.equal(inView(thing, area), inView(cell, area), `${dx}, ${dy}`);
      if (inView(cell, area)) kept += 1;
    }
  assert.ok(kept > 0 && kept < 81 * 81, `${kept}`);
});

test("under a lens a cell is kept in view wherever a corner of its block lands", (t) => {
  eyeOnPlusX(t, [10, 10, 9]);
  for (const c of [
    { x: 10, y: 10, z: 9 },
    { x: 8, y: 12, z: 7 },
    { x: 12, y: 9, z: 11 },
  ])
    for (let k = 0; k < 8; k++) {
      const [px, py] = screen(c.x + (k & 1), c.y + ((k >> 1) & 1), c.z + ((k >> 2) & 1));
      assert.ok(
        inView(c, { x0: px - 1, y0: py - 1, x1: px + 1, y1: py + 1 }),
        `${c.x},${c.y},${c.z} ${k}`,
      );
    }
});
