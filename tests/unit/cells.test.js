import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData } from "./fixtures.js";
import {
  state,
  NEAR,
  camera,
  eye,
  inFront,
  scaleAt,
  screen,
  sortKey,
  viewW,
} from "../../public/js/viewer/state.js";
import { cellKey, KIND } from "../../public/js/format/lattice.js";
import { away, visible, inView, HOLDS } from "../../public/js/viewer/draw/cells.js";

state.data = mapData;

/** A lens's eye three blocks off the cell `at`'s middle on its +x side, a little above it, put back
    once the test is done. */
function eyeOnPlusX(t, at, view = { w: 800, h: 600 }) {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.lens = null;
  });
  Object.assign(state.cam, { yaw: 90, pitch: 20, zoom: 1.5, panX: 0, panY: 0 });
  state.target = at.map((v) => v + 0.5);
  state.view = { ...view, dpr: 1 };
  state.frame = null;
  state.lens = { p: 1 / 3, dy: 0 };
}

/** A lens's eye at `point`, looking as `eyeOnPlusX` has it look. */
function eyeAt(t, point) {
  eyeOnPlusX(t, [0, 0, 0]);
  const { toward } = camera();
  state.target = point.map((v, i) => v - toward[i] / state.lens.p);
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

test("under a lens a thing at rest on a block's top sorts as the cell it stands in, after its own block and before a wall on the next block's top, nearer the eye, and a mark with no face takes no place of its own", (t) => {
  eyeAt(t, [13.3, 10.5, 8.4]);
  const top = { face: 0, type: 2 };
  const idx = indexOf(
    [
      [10, 10, 10],
      [11, 10, 10],
      [11, 10, 9],
    ],
    [
      [[10, 10, 10], top],
      [[10, 10, 10], { face: null, kind: 1 }],
    ],
  );
  const out = visible(idx, null);
  const thing = order(out, (e) => e.mark === top);
  assert.ok(order(out, block(10, 10, 10)) < thing);
  assert.ok(thing < order(out, block(11, 10, 9)));
  assert.equal(out.filter((e) => e.mark).length, 1);
});

test("under a lens a travelling thing standing still on a block sorts as the cell it stands in, so a wall on the next block's top, nearer the eye, paints over it", (t) => {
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

test("under a lens a thing rolling toward a wall on the next block's top never sorts as the cell the wall fills, so the wall, nearer the eye, paints over it", (t) => {
  eyeAt(t, [13.3, 10.5, 8.4]);
  const idx = indexOf([
    [10, 10, 10],
    [11, 10, 10],
    [11, 10, 9],
  ]);
  const out = visible(idx, goingOn([10, 10, 10], [0.3, 0, 0]));
  const thing = order(out, (e) => e.thing);
  assert.ok(order(out, block(10, 10, 10)) < thing);
  assert.ok(thing < order(out, block(11, 10, 9)));
});

test("under a lens a thing standing still sorts over the block it stands on and not over a block its footprint only touches at the edge, so a wall beside it, nearer the eye than its own cell and further than the cell over the touched block, paints over it", (t) => {
  eyeAt(t, [13.3, 12.5, 8.4]);
  const idx = indexOf([
    [10, 10, 10],
    [11, 10, 10],
    [10, 11, 10],
    [10, 11, 9],
  ]);
  assert.ok(sortKey(10, 10, 9) > sortKey(10, 11, 9));
  assert.ok(sortKey(10, 11, 9) > sortKey(11, 10, 9));
  const out = visible(idx, goingOn([10, 10, 10], [0, 0, 0]));
  const thing = order(out, (e) => e.thing);
  assert.ok(order(out, block(10, 10, 10)) < thing);
  assert.ok(thing < order(out, block(10, 11, 9)));
});

test("under a lens a face turns away where the eye stands behind the face's own plane, wherever the eye stands off the cell's middle and whatever the orbit's turn, and a thing travelling on such a face sorts behind every block it stands over", (t) => {
  // the eye under the plane of the block's top and over the cell's middle
  eyeAt(t, [13.3, 10.5, 10.3]);
  const c = { x: 10, y: 10, z: 10 };
  assert.equal(away(0, c), true);
  assert.equal(away(1, c), false);
  assert.equal(away(null, c), false);
  // past the eye the sides turn the other way, which the orbit's turn does not say
  const past = { x: 15, y: 10, z: 10 };
  assert.deepEqual([away(1, past), away(4, past)], [true, false]);
  const { lens } = state;
  state.lens = null;
  assert.deepEqual([away(0), away(1), away(4)], [false, false, true]);
  state.lens = lens;
  const idx = indexOf([
    [10, 10, 10],
    [11, 10, 10],
  ]);
  const out = visible(idx, goingOn([10, 10, 10], [0.5, 0, 0]));
  const thing = order(out, (e) => e.thing);
  assert.ok(thing < order(out, block(10, 10, 10)));
  assert.ok(thing < order(out, block(11, 10, 10)));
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

/** The screen points of the corners of the block at `c` that stand before the near plane. */
const cornersOn = (c) => {
  const out = [];
  for (let k = 0; k < 8; k++) {
    const p = [c.x + (k & 1), c.y + ((k >> 1) & 1), c.z + ((k >> 2) & 1)];
    if (inFront(...p)) out.push(screen(...p));
  }
  return out;
};

test("under a lens every cell a corner of whose block lands on a canvas four times as wide as it is high is kept in view", (t) => {
  eyeOnPlusX(t, [17, 4, 16], { w: 1600, h: 400 });
  const canvas = { x0: 0, y0: 0, x1: 1600, y1: 400 };
  const on = ([px, py]) => px >= 0 && px <= 1600 && py >= 0 && py <= 400;
  let landed = 0;
  for (let x = 3; x <= 20; x++)
    for (let y = 0; y <= 33; y++)
      for (let z = 12; z <= 20; z++) {
        if (!cornersOn({ x, y, z }).some(on)) continue;
        landed += 1;
        assert.ok(inView({ x, y, z }, canvas), `${x},${y},${z}`);
      }
  assert.ok(landed > 1000, `${landed}`);
});

const along = (a, v, k) => a.map((c, i) => c + v[i] * k);
const NO_SIDES = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };
const HAIR = 1e-3;
// a canvas's sides, each with the way the screen's coordinate runs in from it
const SIDES = [
  ["x0", 0, 1],
  ["x1", 1600, -1],
  ["y0", 0, 1],
  ["y1", 400, -1],
];

/** A point `ahead` blocks before a lens's eye, slid to land on the screen's line at `at`, an
    upright line or a level one, and the unit normal of the plane through the eye and that line,
    toward where the screen's coordinate grows. */
function sideOf(ahead, at, upright) {
  const { right, up, toward } = camera();
  const e = eye();
  const axis = along(e, toward, -ahead);
  const [grows, runs] = upright ? [right, up] : [up.map((v) => -v), right];
  const on = along(axis, grows, (at - screen(...axis)[upright ? 0 : 1]) / scaleAt(...axis));
  const [a, b, c] = on.map((v, i) => v - e[i]);
  const n = [b * runs[2] - c * runs[1], c * runs[0] - a * runs[2], a * runs[1] - b * runs[0]];
  const length = Math.hypot(...n) * Math.sign(n[0] * grows[0] + n[1] * grows[1] + n[2] * grows[2]);
  return { on, normal: n.map((v) => v / length) };
}

test("under a lens a cell is kept in view as far as a sphere of its reach about its middle reaches inside the plane through the eye and a side of the area, and no further", (t) => {
  eyeOnPlusX(t, [17, 17, 16], { w: 1600, h: 400 });
  state.lens = { p: 1 / 3, dy: -30 };
  for (const [side, at, inward] of SIDES)
    for (const ahead of [4, 9]) {
      const upright = side[0] === "x";
      const { on, normal } = sideOf(ahead, at, upright);
      assert.ok(Math.abs(screen(...on)[upright ? 0 : 1] - at) < 1e-6, `${side} ${ahead}`);
      for (const [inside, kept] of [
        [-(HOLDS - HAIR), true],
        [-(HOLDS + HAIR), false],
      ]) {
        const [x, y, z] = along(on, normal, inward * inside);
        const area = { ...NO_SIDES, [side]: at };
        assert.equal(inView({ x, y, z, thing: {} }, area), kept, `${side} ${ahead} ${inside}`);
      }
    }
});

test("under a lens a cell beside the eye, and one whose middle stands behind the eye's plane, is held to the plane through the eye and a side of the area as a cell further off is", (t) => {
  eyeOnPlusX(t, [17, 17, 16], { w: 1600, h: 400 });
  state.lens = { p: 1 / 3, dy: -30 };
  for (const [side, at, inward] of SIDES)
    for (const [ahead, behind] of [
      [1.6, false],
      [0.9, true],
    ]) {
      const { on, normal } = sideOf(ahead, at, side[0] === "x");
      for (const [inside, kept] of [
        [-(HOLDS - HAIR), true],
        [-(HOLDS + HAIR), false],
      ]) {
        const [x, y, z] = along(on, normal, inward * inside);
        const area = { ...NO_SIDES, [side]: at };
        const w = viewW(x, y, z);
        assert.ok(w <= state.lens.p * (NEAR + HOLDS), `${side} ${ahead}: beside the eye`);
        assert.equal(w < 0, behind, `${side} ${ahead}`);
        assert.equal(inView({ x, y, z, thing: {} }, area), kept, `${side} ${ahead} ${inside}`);
      }
    }
});

test("under a lens an area with no sides keeps a cell wherever its sphere reaches before the near plane, and nowhere else", (t) => {
  eyeOnPlusX(t, [17, 17, 16]);
  const { right, toward } = camera();
  for (const [ahead, kept] of [
    [5, true],
    [0, true],
    [-1, true],
    [NEAR - HOLDS + HAIR, true],
    [NEAR - HOLDS - HAIR, false],
  ])
    for (const across of [0, 40]) {
      const [x, y, z] = along(along(eye(), toward, -ahead), right, across);
      assert.equal(inView({ x, y, z, thing: {} }, NO_SIDES), kept, `${ahead} ${across}`);
    }
});

test("through a lens with no depth a cell is kept in view as far as its sphere's circle reaches", (t) => {
  eyeOnPlusX(t, [17, 17, 16]);
  state.lens = { p: 0, dy: 0 };
  const [x, y, z] = [15.3, 20.6, 14.4];
  const thing = { x, y, z, thing: {} };
  const [px, py] = screen(x, y, z);
  const r = HOLDS * scaleAt(x, y, z);
  for (const [side, at, inward] of [
    ["x0", px + r, 1],
    ["x1", px - r, -1],
    ["y0", py + r, 1],
    ["y1", py - r, -1],
  ]) {
    assert.equal(inView(thing, { ...NO_SIDES, [side]: at - inward }), true, side);
    assert.equal(inView(thing, { ...NO_SIDES, [side]: at + inward }), false, side);
  }
});
