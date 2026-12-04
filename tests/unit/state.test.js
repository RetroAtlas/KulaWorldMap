import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, PINNED_LINK, PINNED_CELLS } from "./fixtures.js";
import {
  ZOOM_MIN,
  PITCH_MIN,
  PITCH_MAX,
  FIT_MARGIN,
  FIT_ZOOM_MAX,
  state,
  basisAt,
  camera,
  frameOf,
  project,
  depth,
  facing,
  screen,
  screenTo,
  retarget,
  pivot,
  fitLevel,
  framing,
  levelCentre,
  NEAR,
  SKIM,
  BLOCK,
  clipFace,
  clipPolygon,
  clipSegment,
  eye,
  facePieces,
  facingAt,
  inFront,
  scaleAt,
  sortKey,
  viewTo,
  viewW,
  dolly,
  beyond,
  outset,
  EYE_NEAREST,
  EYE_FURTHEST,
} from "../../public/js/viewer/state.js";
import { SIDE, cellKey, FACE_NORMAL } from "../../public/js/format/lattice.js";
import { heading } from "../../public/js/viewer/travel.js";
import { parseHash } from "../../public/js/viewer/permalink.js";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

// The turns the fit is held at, the orbit's rest and the pitch's two ends among them.
const TURNS = [
  [45, 35],
  [0, 0],
  [135, 50],
  [315, -30],
  [10, PITCH_MAX],
  [200, PITCH_MIN],
];

/** The box every corner of every block of `l` lands in on screen, as the view stands. */
function extent(l) {
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let i = 0; i < l.cells.length; i += 4) {
    const [x, y, z] = l.cells.slice(i, i + 3);
    for (const dx of [0, 1])
      for (const dy of [0, 1])
        for (const dz of [0, 1]) {
          const [sx, sy] = screen(x + dx, y + dy, z + dz);
          x0 = Math.min(x0, sx);
          x1 = Math.max(x1, sx);
          y0 = Math.min(y0, sy);
          y1 = Math.max(y1, sy);
        }
  }
  return [x0, y0, x1, y1];
}

/** Every corner of `l` is inside a view `w` by `h` with `m` px clear on each side, reaching
    the margin on one axis unless the zoom stopped first, and centred in it. */
function framed(l, w, h, m, where) {
  const edge = (v, size) => Math.min(v - m, size - m - v);
  const [x0, y0, x1, y1] = extent(l);
  const room = Math.min(edge(x0, w), edge(x1, w), edge(y0, h), edge(y1, h));
  assert.ok(room > -1e-6, `${where}: ${[x0, y0, x1, y1]}`);
  const { zoom } = state.cam;
  if (zoom > ZOOM_MIN && zoom < FIT_ZOOM_MAX) assert.ok(room < 1e-6, `${where}: ${room}`);
  near(x0 - m, w - m - x1, 1e-6);
  near(y0 - m, h - m - y1, 1e-6);
}

/** The view as the fit left it, in the shape the framing answers with. */
const fitted = () => ({
  target: state.target,
  panX: state.cam.panX,
  panY: state.cam.panY,
  zoom: state.cam.zoom,
});

/** The pinned link's view on an 800 by 600 canvas, put back once the test is done. */
function pinnedView(t) {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.frame = null;
  });
  const link = parseHash(PINNED_LINK);
  [state.cam.yaw, state.cam.pitch] = link.turn;
  [state.cam.panX, state.cam.panY] = link.pan;
  state.cam.zoom = link.zoom;
  state.target = link.target;
  state.view = { w: 800, h: 600, dpr: 1 };
}

test("a cell key is the lattice index the game walks", () => {
  assert.equal(cellKey(0, 0, 0), 0);
  assert.equal(cellKey(0, 0, 1), 1);
  assert.equal(cellKey(0, 1, 0), SIDE);
  assert.equal(cellKey(1, 0, 0), SIDE * SIDE);
  const keys = new Set();
  for (let x = 0; x < SIDE; x++)
    for (let y = 0; y < SIDE; y++) for (let z = 0; z < SIDE; z++) keys.add(cellKey(x, y, z));
  assert.equal(keys.size, SIDE ** 3);
});

test("the camera basis is orthonormal at any yaw and pitch", () => {
  for (const [yaw, pitch] of [
    [0, 0],
    [45, 35],
    [-137, PITCH_MAX],
    [212, PITCH_MIN],
  ]) {
    Object.assign(state.cam, { yaw, pitch });
    const { right, up, toward } = camera();
    for (const v of [right, up, toward]) near(Math.hypot(...v), 1);
    const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    near(dot(right, up), 0);
    near(dot(right, toward), 0);
    near(dot(up, toward), 0);
  }
});

test("depth orders a face's own side of the lattice toward the camera", () => {
  Object.assign(state.cam, { yaw: 45, pitch: 35 });
  const { toward } = camera();
  const far = [17 - toward[0], 17 - toward[1], 17 - toward[2]];
  assert.ok(depth(...far) > depth(17, 17, 17));
});

test("a face is drawn when its normal turns toward the camera", () => {
  Object.assign(state.cam, { yaw: 0, pitch: 90 });
  assert.ok(facing([0, 0, -1]), "looking down, the top face shows");
  assert.ok(!facing([0, 0, 1]), "and the underside does not");
});

test("from straight above and from straight below no side of a block is turned to the view, and the blocks of a layer stand at one depth", (t) => {
  const was = { cam: structuredClone(state.cam), frame: state.frame };
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.frame = was.frame;
  });
  state.frame = null;
  for (const yaw of [0, 45, 90, 200, 300])
    for (const pitch of [PITCH_MAX, PITCH_MIN]) {
      const where = `${yaw}, ${pitch}`;
      Object.assign(state.cam, { yaw, pitch });
      assert.equal(facing(FACE_NORMAL[0]), pitch === PITCH_MAX, where);
      assert.equal(facing(FACE_NORMAL[5]), pitch === PITCH_MIN, where);
      for (const face of [1, 2, 3, 4]) assert.ok(!facing(FACE_NORMAL[face]), `${where}: ${face}`);
      const d = depth(0, 0, 3);
      assert.ok(depth(33, 0, 3) === d && depth(0, 33, 3) === d, where);
      const [x0, y0] = project(5, 7, 0);
      const [x1, y1] = project(5, 7, 33);
      assert.ok(x0 === x1 && y0 === y1, where);
    }
  state.frame = frameOf([0, 1, 0], [1, 0, 0]);
  Object.assign(state.cam, { yaw: 0, pitch: PITCH_MAX });
  assert.ok(facing(FACE_NORMAL[1]));
  for (const face of [0, 2, 3, 5]) assert.ok(!facing(FACE_NORMAL[face]), `${face}`);
});

test("projection is linear, which is what makes a face a parallelogram", () => {
  Object.assign(state.cam, { yaw: 31, pitch: 17 });
  const a = project(3, 5, 7);
  const b = project(11, 2, 1);
  const sum = project(14, 7, 8);
  for (const i of [0, 1]) near(a[i] + b[i], sum[i]);
});

test("moving the orbit target moves nothing on screen", () => {
  Object.assign(state.cam, { yaw: 30, pitch: 20, zoom: 1.5, panX: 0.3, panY: -0.2 });
  state.target = [17, 17, 17];
  state.view = { w: 800, h: 600, dpr: 1 };
  const before = screen(5, 6, 7);
  retarget([3.5, 4.5, 5.5]);
  assert.deepEqual(state.target, [3.5, 4.5, 5.5]);
  const after = screen(5, 6, 7);
  near(after[0], before[0], 1e-9);
  near(after[1], before[1], 1e-9);
});

test("the orbit target lands in the middle of the view", () => {
  Object.assign(state.cam, { yaw: 45, pitch: 35, zoom: 1, panX: 0, panY: 0 });
  state.target = [17, 17, 17];
  state.view = { w: 800, h: 600, dpr: 1 };
  const [x, y] = screen(17, 17, 17);
  near(x, 400, 1e-6);
  near(y, 300, 1e-6);
});

test("the view turns about a selected cell only while it is centred on that cell", () => {
  Object.assign(state.cam, { yaw: 30, pitch: 20, zoom: 1, panX: 0, panY: 0 });
  state.view = { w: 800, h: 600, dpr: 1 };
  state.lvl = { min: [10, 10, 15], max: [20, 20, 17] };
  const centre = [15.5, 15.5, 16.5];

  state.target = [12.5, 13.5, 16.5];
  state.selected = { x: 12, y: 13, z: 16 };
  pivot();
  assert.deepEqual(state.target, [12.5, 13.5, 16.5]);

  state.selected = { x: 11, y: 13, z: 16 };
  const before = screen(4, 5, 6);
  pivot();
  assert.deepEqual(state.target, centre);
  near(screen(4, 5, 6)[0], before[0]);
  near(screen(4, 5, 6)[1], before[1]);

  state.target = [12.5, 13.5, 16.5];
  state.selected = null;
  pivot();
  assert.deepEqual(state.target, centre);
  state.lvl = null;
});

test("a fitted level has every corner of every block inside the view, with the margin, at any turn", () => {
  state.view = { w: 800, h: 600, dpr: 1 };
  for (const [yaw, pitch] of TURNS) {
    Object.assign(state.cam, { yaw, pitch });
    for (const l of mapData.levels) {
      fitLevel(l);
      const where = `${l.name} at ${yaw},${pitch}`;
      assert.deepEqual(state.target, levelCentre(l), where);
      framed(l, 800, 600, FIT_MARGIN / 2, where);
    }
  }
});

test("framing a level for the view's own size gives the fit's figures exactly, under the orbit and under a frame", (t) => {
  t.after(() => {
    state.frame = null;
  });
  state.view = { w: 800, h: 600, dpr: 1 };
  for (const [yaw, pitch] of TURNS) {
    Object.assign(state.cam, { yaw, pitch });
    for (const l of mapData.levels) {
      const where = `${l.name} at ${yaw},${pitch}`;
      state.frame = null;
      fitLevel(l);
      assert.deepEqual(framing(l, basisAt(yaw, pitch), 800, 600), fitted(), where);
      state.frame = frameOf([0, 0, 1], FACE_NORMAL[1]);
      fitLevel(l);
      assert.deepEqual(framing(l, camera(), 800, 600), fitted(), `${where} under a frame`);
    }
  }
});

test("framing a level for a small canvas with a slim margin keeps every corner inside it at any turn, whatever the view's size and frame", (t) => {
  t.after(() => {
    state.frame = null;
  });
  const [w, h, margin] = [160, 120, 6];
  for (const [yaw, pitch] of TURNS) {
    Object.assign(state.cam, { yaw, pitch });
    for (const l of mapData.levels) {
      // the view stands at another size under a frame while the framing is asked, which reads
      // neither
      state.view = { w: 800, h: 600, dpr: 1 };
      state.frame = frameOf([0, 0, 1], FACE_NORMAL[1]);
      const { target, panX, panY, zoom } = framing(l, basisAt(yaw, pitch), w, h, margin);
      state.view = { w, h, dpr: 1 };
      state.frame = null;
      state.target = target;
      Object.assign(state.cam, { panX, panY, zoom });
      framed(l, w, h, margin / 2, `${l.name} at ${yaw},${pitch}`);
    }
  }
});

test("a level with no block is framed at its middle and keeps the zoom and the pan it had", () => {
  const l = { cells: [], min: [10, 10, 15], max: [12, 12, 17] };
  assert.deepEqual(framing(l, basisAt(45, 35), 160, 120, 6), { target: [11.5, 11.5, 16.5] });
  Object.assign(state.cam, { yaw: 45, pitch: 35, zoom: 1.5, panX: 0.3, panY: -0.2 });
  state.view = { w: 800, h: 600, dpr: 1 };
  fitLevel(l);
  assert.deepEqual(state.target, [11.5, 11.5, 16.5]);
  assert.deepEqual([state.cam.zoom, state.cam.panX, state.cam.panY], [1.5, 0.3, -0.2]);
});

test("under no frame the camera is the plain orbit, and the pinned link's cells stand where they always have", (t) => {
  pinnedView(t);
  state.frame = null;
  const { right, up, toward } = camera();
  assert.deepEqual({ right, up, toward }, basisAt(state.cam.yaw, state.cam.pitch));
  for (const [cell, at] of PINNED_CELLS) {
    const [x, y] = screen(...cell);
    assert.ok(Math.abs(x - at[0]) < 1e-3 && Math.abs(y - at[1]) < 1e-3, `${cell}: ${x},${y}`);
  }
});

test("a traveller's frame is a rotation on every face at every heading, and the world's own frame on the top face heading -y", () => {
  for (const [face, n] of FACE_NORMAL.entries())
    for (let k = 0; k < 4; k++) {
      const h = heading(face, k + 1).d;
      const f = frameOf(h, n);
      const [a, b, c] = [f.slice(0, 3), f.slice(3, 6), f.slice(6, 9)];
      const where = `face ${face} heading ${h}`;
      assert.deepEqual([dot(a, a), dot(b, b), dot(c, c)], [1, 1, 1], where);
      assert.deepEqual([dot(a, b), dot(b, c), dot(c, a)], [0, 0, 0], where);
      assert.equal(dot(a, cross(b, c)), 1, where);
    }
  assert.deepEqual(frameOf([0, -1, 0], FACE_NORMAL[0]), [1, 0, 0, 0, 1, 0, 0, 0, 1]);
});

test("the world's own frame draws as no frame does", (t) => {
  pinnedView(t);
  state.frame = null;
  const plain = PINNED_CELLS.map(([cell]) => screen(...cell));
  state.frame = frameOf([0, -1, 0], FACE_NORMAL[0]);
  PINNED_CELLS.forEach(([cell], i) => {
    const [x, y] = screen(...cell);
    near(x, plain[i][0]);
    near(y, plain[i][1]);
  });
});

test("under a frame the camera stands behind the traveller, its face's normal up the screen", (t) => {
  pinnedView(t);
  Object.assign(state.cam, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 });
  state.target = [17, 17, 17];
  const h = [0, 1, 0];
  const n = [1, 0, 0];
  state.frame = frameOf(h, n);
  const { up, toward } = camera();
  for (const i of [0, 1, 2]) {
    near(up[i], n[i]);
    near(toward[i], -h[i]);
  }
  const [x0, y0] = screen(17, 17, 17);
  const [x1, y1] = screen(18, 17, 17);
  near(x1, x0);
  assert.ok(y1 < y0, "a step along the normal goes up the screen");
  state.cam.pitch = 22;
  const pitched = camera().toward;
  assert.ok(dot(pitched, h) < 0, "the camera stays behind the traveller");
  assert.ok(dot(pitched, n) > 0, "and looks down over it");
});

test("the camera follows the frame by its identity", (t) => {
  pinnedView(t);
  const f = frameOf([1, 0, 0], FACE_NORMAL[0]);
  state.frame = f;
  const first = camera();
  assert.equal(camera(), first);
  state.frame = [...f];
  const second = camera();
  assert.notEqual(second, first);
  assert.deepEqual([second.right, second.up, second.toward], [first.right, first.up, first.toward]);
  state.frame = null;
  assert.notEqual(camera(), second);
});

test("moving the orbit target moves nothing on screen under a frame either", (t) => {
  pinnedView(t);
  state.frame = frameOf([0, 0, 1], FACE_NORMAL[1]);
  const before = screen(5, 6, 7);
  retarget([3.5, 4.5, 5.5]);
  assert.deepEqual(state.target, [3.5, 4.5, 5.5]);
  const after = screen(5, 6, 7);
  near(after[0], before[0]);
  near(after[1], before[1]);
});

test("the target holds where it was put while anchored, whatever is selected", (t) => {
  pinnedView(t);
  t.after(() => {
    state.anchored = false;
    state.lvl = null;
  });
  state.lvl = { min: [10, 10, 15], max: [20, 20, 17] };
  state.selected = null;
  state.target = [12.5, 13.5, 16.5];
  state.anchored = true;
  pivot();
  assert.deepEqual(state.target, [12.5, 13.5, 16.5]);
  state.anchored = false;
  pivot();
  assert.deepEqual(state.target, levelCentre(state.lvl));
});

// --- the lens ---------------------------------------------------------------------------------

/** The view a lens test stands at, turned and panned off the orbit's rest, put back as the test
    found it once it is done. */
const restored = new WeakSet();
function lensed(t, lens, cam = {}) {
  if (!restored.has(t)) {
    restored.add(t);
    const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
    t.after(() => {
      Object.assign(state.cam, was.cam);
      state.target = was.target;
      state.view = was.view;
      state.frame = null;
      state.lens = null;
    });
  }
  Object.assign(state.cam, { yaw: 37, pitch: 24, zoom: 1.7, panX: 0.4, panY: -0.6, ...cam });
  state.target = [17.5, 16.5, 15.25];
  state.view = { w: 800, h: 600, dpr: 1 };
  state.frame = null;
  state.lens = lens;
}

/** A run of numbers the same on every run. */
function dice(seed) {
  let s = seed;
  return () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
}

const minus = (a, b) => a.map((v, i) => v - b[i]);

test("a lens with no depth to it and no drop draws every point where the orbit does, and hands back a divisor of one", (t) => {
  lensed(t, null);
  const points = [
    [3, 5, 7],
    [17, 17, 17],
    [30.5, 2.25, 11],
  ];
  const flat = points.map((p) => screen(...p));
  state.lens = { p: 0, dy: 0 };
  points.forEach((p, i) => {
    const out = [0, 0];
    assert.equal(screenTo(out, 0, ...p), 1);
    near(out[0], flat[i][0]);
    near(out[1], flat[i][1]);
  });
});

test("under a lens a point lands as far off the view's middle as the orbit puts it over its divisor, the middle dropped, and the target's divisor is one", (t) => {
  lensed(t, null);
  const roll = dice(7);
  const points = Array.from({ length: 40 }, () => [0, 1, 2].map(() => 10 + roll() * 14));
  const flat = points.map((p) => screen(...p));
  state.lens = { p: 0.3, dy: -40 };
  const middle = [400, 300];
  points.forEach((p, i) => {
    const w = viewW(...p);
    const [x, y] = screen(...p);
    near(x - middle[0], (flat[i][0] - middle[0]) / w, 1e-6);
    near(y - middle[1] + 40, (flat[i][1] - middle[1]) / w, 1e-6);
  });
  near(viewW(...state.target), 1);
});

test("a point's offsets across and down, written into an array with its divisor handed back, land it off the view's middle by the pixels of a block there, under a lens, without one and under a frame", (t) => {
  lensed(t, null);
  const roll = dice(11);
  const points = Array.from({ length: 40 }, () => [0, 1, 2].map(() => 10 + roll() * 14));
  const out = [9, 0, 0];
  for (const frame of [null, frameOf([0, 0, -1], [1, 0, 0])])
    for (const lens of [{ p: 0.3, dy: -40 }, null]) {
      state.frame = frame;
      state.lens = lens;
      for (const p of points) {
        const w = viewTo(out, 1, ...p);
        const [x, y] = screen(...p);
        assert.equal(w, viewW(...p));
        near(x, 400 + out[1] * scaleAt(...p), 1e-6);
        near(y, 300 + (lens?.dy ?? 0) + out[2] * scaleAt(...p), 1e-6);
      }
      assert.equal(out[0], 9);
    }
});

test("under a lens the eye stands the inverse of the lens's depth along the view from the target, moved by the pan, and a point's divisor is its depth from the eye over the target's", (t) => {
  lensed(t, { p: 0.4, dy: 0 });
  const { right, up, toward } = camera();
  const e = eye();
  const along = (v, k) => v.map((x) => x * k);
  const expect = state.target.map(
    (v, i) =>
      v +
      along(toward, 1 / 0.4)[i] +
      along(right, state.cam.panX)[i] -
      along(up, state.cam.panY)[i],
  );
  for (const i of [0, 1, 2]) near(e[i], expect[i]);
  for (const p of [
    [16, 15, 15],
    [20, 13, 18],
  ])
    near(viewW(...p), dot(minus(e, p), toward) * 0.4);
  state.lens = null;
  assert.equal(eye(), null);
});

test("under a lens a face turns to the view exactly where the eye stands on its outward side, and to the orbit's way without one", (t) => {
  const roll = dice(11);
  for (let k = 0; k < 200; k++) {
    lensed(t, { p: 0.1 + roll() * 0.8, dy: 0 }, { yaw: roll() * 360, pitch: roll() * 180 - 90 });
    const e = eye();
    const n = FACE_NORMAL[Math.floor(roll() * 6)];
    const p = [0, 1, 2].map(() => 12 + roll() * 10);
    const side = dot(n, minus(e, p));
    if (Math.abs(side) > 1e-9) assert.equal(facingAt(n, ...p), side > 0, `case ${k}`);
  }
  state.lens = null;
  assert.equal(facingAt(FACE_NORMAL[0], 1, 2, 3), facing(FACE_NORMAL[0]));
});

test("under a lens the sort key orders cubes by their middles' distance from the eye, and puts every cube that could hide another after it", (t) => {
  const roll = dice(23);
  const middle = (c) => c.map((v) => v + 0.5);
  /** Whether `b` may hide `a` from `e`: every plane between them along an axis leaves the eye on
      b's side. */
  const mayHide = (b, a, e) =>
    [0, 1, 2].every((k) => b[k] === a[k] || (b[k] > a[k] ? e[k] > b[k] : e[k] < b[k] + 1));
  let hiders = 0;
  for (let k = 0; k < 1000; k++) {
    lensed(t, { p: 0.05 + roll() * 1.5, dy: 0 }, { yaw: roll() * 360, pitch: roll() * 180 - 90 });
    const e = eye();
    const a = [0, 1, 2].map(() => Math.floor(12 + roll() * 10));
    const b = a.map((v) => v + Math.floor(roll() * 5) - 2);
    if (a.every((v, i) => v === b[i])) continue;
    const [da, db] = [a, b].map((c) => Math.hypot(...minus(middle(c), e)));
    if (Math.abs(da - db) > 1e-6) assert.equal(sortKey(...a) > sortKey(...b), da > db, `case ${k}`);
    if (mayHide(b, a, e)) {
      hiders += 1;
      assert.ok(sortKey(...b) < sortKey(...a), `case ${k}: ${b} may hide ${a} from ${e}`);
    }
  }
  assert.ok(hiders > 100, `${hiders}`);
  state.lens = null;
  assert.equal(sortKey(3, 4, 5), depth(3, 4, 5));
});

test("a block's pixels at a point are the zoom's at the target's depth, and under a lens a step across the view there spans that many", (t) => {
  lensed(t, { p: 0.5, dy: 12 });
  near(scaleAt(...state.target), state.cam.zoom * BLOCK);
  const { right } = camera();
  for (const p of [
    [15, 15, 15],
    [19.5, 14, 16],
  ]) {
    const step = 1e-4;
    const [x0, y0] = screen(...p);
    const [x1, y1] = screen(...p.map((v, i) => v + right[i] * step));
    near(Math.hypot(x1 - x0, y1 - y0) / step, scaleAt(...p), 1e-3);
  }
  state.lens = null;
  assert.equal(scaleAt(1, 2, 3), state.cam.zoom * BLOCK);
});

test("under a lens a segment and a polygon keep what stands before the near plane, and none is left of what stands behind the eye", (t) => {
  lensed(t, { p: 0.6, dy: 0 });
  const e = eye();
  const { toward } = camera();
  const ahead = (k) => e.map((v, i) => v - toward[i] * k);
  const [front, behind] = [ahead(3), ahead(-2)];
  assert.ok(inFront(...front));
  assert.ok(!inFront(...behind));
  assert.ok(!inFront(...ahead(NEAR / 2)));
  assert.equal(clipSegment(behind, ahead(-1)), null);
  const { right, up } = camera();
  const aside = front.map((v, i) => v + right[i] * 0.7 + up[i] * 0.3);
  const below = behind.map((v, i) => v - right[i] * 0.4 - up[i] * 0.9);
  const seg = clipSegment(aside, below);
  assert.deepEqual(seg[0], screen(...aside));
  const at = (k) => aside.map((v, i) => v + (below[i] - v) * k);
  let [lo, hi] = [0, 1];
  for (let k = 0; k < 60; k++)
    [lo, hi] = inFront(...at((lo + hi) / 2)) ? [(lo + hi) / 2, hi] : [lo, (lo + hi) / 2];
  const cut = screen(...at(lo));
  near(seg[1][0], cut[0], 1e-6);
  near(seg[1][1], cut[1], 1e-6);
  assert.deepEqual(clipSegment(front, ahead(5)), [screen(...front), screen(...ahead(5))]);
  const corner = (a, b, k) => e.map((v, i) => v + right[i] * a + up[i] * b - toward[i] * k);
  const across = clipPolygon([
    corner(-1, -1, 2),
    corner(1, -1, 2),
    corner(1, 1, -2),
    corner(-1, 1, -2),
  ]);
  assert.equal(across.length, 4);
  assert.ok(across.flat().every(Number.isFinite));
  assert.equal(clipPolygon([corner(-1, -1, -2), corner(1, -1, -2), corner(0, 1, -2)]), null);
  state.lens = null;
  assert.deepEqual(clipSegment([1, 2, 3], [4, 5, 6]), [screen(1, 2, 3), screen(4, 5, 6)]);
});

test("under a lens a block's face is left out whole where a corner of it stands at or behind the eye's plane and the eye skims the face's own plane, and is cut at the near plane as any polygon is where the eye stands further off it or no corner stands that far back", (t) => {
  lensed(t, { p: 0.6, dy: 0 });
  const e = eye();
  const { right, up, toward } = camera();
  // a face the eye stands `off` its plane of, on the side `n` points to, a block across, from
  // `back` behind the eye's plane to two blocks before it
  const face = (n, across, off, back) =>
    [
      [-0.5, back],
      [0.5, back],
      [0.5, -2],
      [-0.5, -2],
    ].map(([a, k]) => e.map((v, i) => v - n[i] * off + across[i] * a + toward[i] * k));
  for (const [n, across] of [
    [up, right],
    [right, up],
  ]) {
    assert.equal(clipFace(n, face(n, across, SKIM / 2, 0.5)), null, "skimmed");
    assert.equal(clipFace(n, face(n, across, SKIM - 1e-6, 1e-6)), null, "skimmed, only just");
    for (const [off, back, what] of [
      [SKIM + 1e-6, 0.5, "the eye further off the face's plane"],
      [SKIM / 2, -NEAR / 2, "a corner between the eye's plane and the near plane"],
      [SKIM / 2, -0.5, "every corner before the near plane"],
    ]) {
      const points = face(n, across, off, back);
      const cut = clipPolygon(points);
      assert.equal(cut.length, 4, what);
      assert.deepEqual(clipFace(n, points), cut, what);
    }
  }
  const whole = face(up, right, SKIM / 2, -0.5);
  assert.deepEqual(
    clipFace(up, whole),
    whole.map((p) => screen(...p)),
  );
});

/** The area a piece's corners enclose on the screen. */
const enclosed = (ring) =>
  Math.abs(
    ring.reduce(
      (sum, x, i) =>
        i % 2
          ? sum
          : sum + x * ring[(i + 3) % ring.length] - ring[(i + 2) % ring.length] * ring[i + 1],
      0,
    ),
  ) / 2;

/** The corners of a piece's share of the unit square, in the order of its screen points. */
const shareOf = ([u0, v0, u1, v1]) => [
  [u0, v0],
  [u1, v0],
  [u1, v1],
  [u0, v1],
];

// the floor under the target, a block long
const top = (x, y, z) => [
  [x, y, z],
  [x + 1, y, z],
  [x, y + 1, z],
];

test("a face under a lens is drawn in pieces that tile its place on the screen, a cell of its grid that stands whole in one, each corner where the screen puts its point of the face, and in more of them the nearer and the steeper it stands", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const quad = (c0, c1, c2) => {
    const c3 = c1.map((v, i) => v + c2[i] - c0[i]);
    return enclosed([c0, c1, c3, c2].flatMap((p) => screen(...p)));
  };
  const under = top(17, 16, 16);
  const pieces = facePieces(...under);
  assert.ok(pieces.length > 1, `${pieces.length}`);
  assert.ok(pieces.every((p) => p.ring.length === 8 && p.uv));
  const tiled = pieces.reduce((sum, p) => sum + enclosed(p.ring), 0);
  assert.ok(
    Math.abs(tiled - quad(...under)) < 1e-6 * quad(...under),
    `${tiled} against ${quad(...under)}`,
  );
  // one a long way off stands in one piece, the whole square its share
  const far = facePieces(...top(17, -40, 16));
  assert.equal(far.length, 1);
  assert.deepEqual(far[0].uv, [0, 0, 1, 1]);
  for (const face of [under, top(17, -40, 16), top(15, 14, 17)]) landing(face, facePieces(...face));
});

/** Assert that each corner of every piece is where the screen puts its point of the face: of a
    whole cell the corner of its share, of a triangle the point its map takes the corner to,
    inside the texture. */
function landing([c0, c1, c2], pieces) {
  const point = (u, v) => screen(...c0.map((s, i) => s + (c1[i] - s) * u + (c2[i] - s) * v));
  for (const { ring, map, uv } of pieces) {
    const [a, b, c, d, e, f] = map;
    const det = a * d - b * c;
    for (let k = 0; 2 * k < ring.length; k++) {
      const [x, y] = [ring[2 * k] - e, ring[2 * k + 1] - f];
      const [u, v] = uv ? shareOf(uv)[k] : [(d * x - c * y) / det, (a * y - b * x) / det];
      assert.ok(u > -1e-9 && u < 1 + 1e-9 && v > -1e-9 && v < 1 + 1e-9, `${u}, ${v}`);
      const [sx, sy] = point(u, v);
      near(sx, ring[2 * k], 1e-6);
      near(sy, ring[2 * k + 1], 1e-6);
    }
  }
}

test("a whole cell's one map lands its corners each as far from where they stand, the middle of them where it takes the cell's middle, and no point of its share further from where the screen puts it than a quarter of the cell's longer diagonal times the log of how its corners' divisors range", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  // the floor under the target, a floor far off, one to the side, the floor before the eye, cut
  // the most a side, and a wall the eye looks along
  const wall = [
    [19, 16, 16],
    [19, 17, 16],
    [19, 16, 15],
  ];
  let cells = 0;
  for (const face of [top(17, 16, 16), top(17, -40, 16), top(15, 14, 17), top(17, 17, 16), wall]) {
    const [c0, c1, c2] = face;
    const world = (u, v) => c0.map((s, i) => s + (c1[i] - s) * u + (c2[i] - s) * v);
    for (const { ring, map, uv } of facePieces(...face)) {
      cells += 1;
      const laid = (u, v) => [map[0] * u + map[2] * v + map[4], map[1] * u + map[3] * v + map[5]];
      const off = (u, v) => {
        const [x, y] = laid(u, v);
        const [sx, sy] = screen(...world(u, v));
        return Math.hypot(x - sx, y - sy);
      };
      const corners = shareOf(uv);
      const offs = corners.map(([u, v]) => off(u, v));
      for (const o of offs) near(o, offs[0], 1e-9);
      const [mx, my] = laid((uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2);
      near(mx, (ring[0] + ring[2] + ring[4] + ring[6]) / 4, 1e-9);
      near(my, (ring[1] + ring[3] + ring[5] + ring[7]) / 4, 1e-9);
      const ws = corners.map(([u, v]) => viewW(...world(u, v)));
      const span = Math.max(
        Math.hypot(ring[4] - ring[0], ring[5] - ring[1]),
        Math.hypot(ring[6] - ring[2], ring[7] - ring[3]),
      );
      const bound = (span * Math.log(Math.max(...ws) / Math.min(...ws))) / 4;
      for (let i = 0; i <= 8; i++)
        for (let j = 0; j <= 8; j++) {
          const [u, v] = [uv[0] + ((uv[2] - uv[0]) * i) / 8, uv[1] + ((uv[3] - uv[1]) * j) / 8];
          assert.ok(off(u, v) <= bound + 1e-9, `${off(u, v)} past ${bound} at ${u}, ${v}`);
        }
    }
  }
  assert.equal(cells, 40);
});

test("a face that reaches behind the eye is drawn in triangles that tile what of it stands before the near plane, each mapping its share of the texture onto its corners, and one wholly behind it in none", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const e = eye();
  const { right, up, toward } = camera();
  const polygon = (pts) =>
    pts.reduce((sum, [x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      return sum + (x * ny - nx * y) / 2;
    }, 0);
  const c0 = e.map((v, i) => v - up[i] * 0.4 - right[i] * 0.5 + toward[i]);
  const c1 = c0.map((v, i) => v + right[i]);
  const c2 = c0.map((v, i) => v - toward[i] * 3);
  const c3 = c1.map((v, i) => v + c2[i] - c0[i]);
  assert.ok(!inFront(...c0) && !inFront(...c1) && inFront(...c2) && inFront(...c3));
  const pieces = facePieces(c0, c1, c2);
  assert.ok(pieces.length > 0);
  assert.ok(pieces.every((p) => p.ring.every(Number.isFinite) && p.map.every(Number.isFinite)));
  assert.ok(pieces.every((p) => p.ring.length === 6 && !p.uv));
  const tiled = pieces.reduce((sum, p) => sum + enclosed(p.ring), 0);
  const kept = Math.abs(polygon(clipPolygon([c0, c1, c3, c2])));
  assert.ok(Math.abs(tiled - kept) < 1e-6 * kept, `${tiled} against ${kept}`);
  landing([c0, c1, c2], pieces);
  const behind = [0, 1, 2].map((i) => e[i] + toward[i] * 3);
  const box = (c) => [c, [c[0] + 0.01, c[1], c[2]], [c[0], c[1] + 0.01, c[2]]];
  assert.deepEqual(facePieces(...box(behind)), []);
});

test("given an area of the screen a face's pieces are its own less those of a part wholly outside the area, every one that reaches into it kept", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const face = [
    [17, 16, 16],
    [18, 16, 16],
    [17, 17, 16],
  ];
  const all = facePieces(...face);
  const xs = all.flatMap((p) => p.ring.filter((_, i) => i % 2 === 0));
  const ys = all.flatMap((p) => p.ring.filter((_, i) => i % 2 === 1));
  const left = Math.min(...xs) + (Math.max(...xs) - Math.min(...xs)) / 10;
  const area = { x0: -1e9, y0: Math.min(...ys), x1: left, y1: Math.max(...ys) };
  const kept = facePieces(...face, area);
  const key = (p) => p.ring.join();
  const keys = new Set(all.map(key));
  assert.ok(kept.every((p) => keys.has(key(p))));
  assert.ok(kept.length < all.length, `${kept.length} of ${all.length}`);
  const reaching = all.filter(
    (p) =>
      !beyond(
        p.ring.flatMap((_, i) => (i % 2 ? [] : [p.ring.slice(i, i + 2)])),
        area,
      ),
  );
  const held = new Set(kept.map(key));
  assert.ok(reaching.every((p) => held.has(key(p))));
});

test("a piece's edges each move the overlap out along their own normals, a triangle's and a whole cell's, whichever way its corners run, and a corner they would carry further than it may move is cut square the overlap past it", () => {
  const [over, most] = [0.5, 2];
  const out = new Array(16).fill(NaN);
  // a piece of a face seen square on, of a foreshortened face and of a sheared one, a cell seen
  // square on and a foreshortened one, and the points each grows to
  const pieces = [
    [[10, 20, 50, 20, 50, 60], 3],
    [[0, 0, 100, 0, 100, 10], 4],
    [[0, 0, 100, 0, 140, 10], 5],
    [[10, 20, 50, 20, 50, 60, 10, 60], 4],
    [[0, 0, 100, 0, 110, 2, 10, 2], 6],
  ];
  const cornersOf = (ring) => ring.flatMap((_, i) => (i % 2 ? [] : [[ring[i], ring[i + 1]]]));
  for (const [ring, points] of pieces)
    for (const run of [ring, cornersOf(ring).reverse().flat()]) {
      assert.equal(outset(out, run, over, most), 2 * points);
      const grown = Array.from({ length: points }, (_, i) => [out[2 * i], out[2 * i + 1]]);
      const corners = cornersOf(run);
      const n = corners.length;
      const [[x0, y0], [x1, y1], [x2, y2]] = corners;
      const turn = Math.sign((x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0));
      const edges = corners.map((a, k) => {
        const b = corners[(k + 1) % n];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const [ux, uy] = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
        return {
          len,
          outside: ([x, y]) => turn * (uy * (x - a[0]) - ux * (y - a[1])),
          along: ([x, y]) => ux * (x - a[0]) + uy * (y - a[1]),
        };
      });
      const moved = (edge, p) => Math.abs(edge.outside(p) - over) < 1e-9;
      edges.forEach((edge, k) => {
        const from = grown.findIndex(
          (p, i) => moved(edge, p) && moved(edge, grown[(i + 1) % points]),
        );
        assert.ok(from >= 0, `edge ${k} of ${run}`);
        const [start, end] = [grown[from], grown[(from + 1) % points]];
        // an end stands on the next edge as moved too, past the corner, or the overlap past it
        if (moved(edges[(k + n - 1) % n], start)) assert.ok(edge.along(start) <= 0);
        else near(edge.along(start), -over);
        if (moved(edges[(k + 1) % n], end)) assert.ok(edge.along(end) >= edge.len);
        else near(edge.along(end), edge.len + over);
      });
      for (const [x, y] of grown)
        assert.ok(
          Math.min(...corners.map(([cx, cy]) => Math.hypot(x - cx, y - cy))) <= most + 1e-9,
        );
    }
  // corners in a line, or two in one place, still give the canvas numbers it can draw
  for (const flat of [
    [0, 0, 10, 0, 30, 0],
    [0, 0, 0, 0, 10, 5],
    [0, 0, 10, 0, 20, 0, 30, 0],
    [0, 0, 0, 0, 10, 5, 10, 5],
  ])
    assert.ok(out.slice(0, outset(out, flat, over, most)).every(Number.isFinite), `${flat}`);
});

test("under a lens the wheel's dolly holds the target where it stands on the screen, bringing the eye along the line through it, and an eye past the wheel's reach comes back at the factor's pace", (t) => {
  lensed(t, { p: 0.64, dy: 30 }, { panX: 0.3, panY: -0.49 });
  const target = state.target;
  const [sx, sy] = screen(...target);
  const from = minus(eye(), target);
  dolly(2);
  near(state.lens.p, 1.28);
  near(state.lens.dy, 30);
  const [ax, ay] = screen(...target);
  near(ax, sx, 1e-9);
  near(ay, sy, 1e-9);
  minus(eye(), target).forEach((v, i) => near(v, from[i] / 2, 1e-9));
  dolly(4);
  near(state.lens.p, 1 / EYE_NEAREST);
  state.lens = { p: 3, dy: 0 };
  dolly(1.5);
  near(state.lens.p, 3);
  dolly(0.5);
  near(state.lens.p, 1.5);
  state.lens = { p: 1 / 64, dy: 0 };
  dolly(0.5);
  near(state.lens.p, 1 / 64);
  dolly(1.5);
  near(state.lens.p, 1.5 / 64);
  state.lens = { p: 1.2 / EYE_FURTHEST, dy: 0 };
  dolly(0.5);
  near(state.lens.p, 1 / EYE_FURTHEST);
});
