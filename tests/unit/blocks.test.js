import { test } from "node:test";
import assert from "node:assert/strict";
import { objects, mapData } from "./fixtures.js";
import { lensed } from "./lens-view.js";
import { state, SKIM, eye, facing, inFront, screen } from "../../public/js/viewer/state.js";
import { setObjects, blockUnits } from "../../public/js/viewer/data.js";
import { cellKey, KIND } from "../../public/js/format/lattice.js";
import {
  FACES,
  boxOf,
  covers,
  cube,
  faceAt,
  facePoints,
  pickCube,
} from "../../public/js/viewer/draw/blocks.js";
import { REACH } from "../../public/js/viewer/draw/atlas.js";

setObjects(objects);
state.data = mapData;
state.view = { w: 800, h: 600, dpr: 1 };

const unit = blockUnits();
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

/** How many faces cube() draws of the block at `c`, of `kind`, over `idx`. */
function drawn(c, idx, kind) {
  let faces = 0;
  const g = {
    beginPath: () => faces++,
    moveTo() {},
    lineTo() {},
    closePath() {},
    fill() {},
  };
  cube(g, c, idx, () => "#fff", null, 1, null, kind);
  return faces;
}

/** An index of `cells`, each a cell with its kind, and the cells `breaking` up at a size. */
function indexOf(cells, breaking = []) {
  const idx = { cells: new Map(), records: new Map() };
  for (const [c, kind] of cells) {
    const key = cellKey(c.x, c.y, c.z);
    idx.cells.set(key, { ...c, v: kind === KIND.PLAIN ? kind : mapData.firstRecord });
    if (kind !== KIND.PLAIN) idx.records.set(key, [{ kind }]);
  }
  if (breaking.length) idx.breaking = new Map(breaking.map((c) => [cellKey(c.x, c.y, c.z), 300]));
  return idx;
}

test("a cell is drawn as the unit cube at it, and one carrying its size as the cube of that side, in blocks, about the cell's middle", () => {
  assert.deepEqual(boxOf({ x: 3, y: 4, z: 5 }, unit), { at: [3, 4, 5], side: 1 });
  assert.deepEqual(boxOf({ x: 3, y: 4, z: 5, size: unit }, unit), { at: [3, 4, 5], side: 1 });
  assert.deepEqual(boxOf({ x: 3, y: 4, z: 5, size: unit / 2 }, unit), {
    at: [3.25, 4.25, 5.25],
    side: 0.5,
  });
  assert.deepEqual(boxOf({ x: 3, y: 4, z: 5, size: 0 }, unit), { at: [3.5, 4.5, 5.5], side: 0 });
  // a breaking block ten frames on, by the table's figures
  const { size, shrink } = objects.motion.kinds[6];
  const { at, side } = boxOf({ x: 0, y: 0, z: 0, size: size - 10 * shrink }, unit);
  assert.equal(side, (size - 10 * shrink) / unit);
  at.forEach((v) => near(v, 0.5 - side / 2));
});

test("a shrunk cube's faces are the whole cube's pulled toward the projected middle, and the faces a point lies on follow them", () => {
  const c = { x: 17, y: 17, z: 17 };
  const half = { ...c, size: unit / 2 };
  const [mx, my] = screen(17.5, 17.5, 17.5);
  for (const game of [0, 1, 2]) {
    const whole = facePoints(c, game);
    facePoints(half, game).forEach(([x, y], k) => {
      near(x, mx + (whole[k][0] - mx) / 2);
      near(y, my + (whole[k][1] - my) / 2);
    });
  }
  // the middle of the shrunk top lies on the top of both
  const [tx, ty] = screen(17.5, 17.5, 17.25);
  assert.equal(faceAt(c, tx, ty), 0);
  assert.equal(faceAt(half, tx, ty), 0);
  // a point of the top near its corner lies on the whole block alone
  const [cx, cy] = screen(17.1, 17.1, 17);
  assert.equal(covers(c, cx, cy), true);
  assert.equal(covers(half, cx, cy), false);
});

test("a face toward a crumbling block is left out until the block breaks up, when it is drawn, a platform's faces apart, and a breaking block's own face toward a plain block, left out while it stands whole, is drawn as it shrinks", () => {
  const seen = FACES.filter((f) => facing(f.n)).length;
  const side = FACES.find((f) => facing(f.n) && f.n[2] === 0).d;
  const c = { x: 10, y: 10, z: 10 };
  const n = { x: c.x + side[0], y: c.y + side[1], z: c.z + side[2] };
  const whole = indexOf([
    [c, KIND.PLAIN],
    [n, KIND.CRUMBLING],
  ]);
  const breaking = indexOf(
    [
      [c, KIND.PLAIN],
      [n, KIND.CRUMBLING],
    ],
    [n],
  );
  assert.equal(drawn(c, whole, KIND.PLAIN), seen - 1, "the face toward a whole crumbling block");
  assert.equal(drawn(c, breaking, KIND.PLAIN), seen, "drawn once the block breaks up");
  assert.equal(drawn(c, breaking, KIND.PLATFORM), seen - 1, "a platform's face never");
  const beyond = indexOf([
    [c, KIND.CRUMBLING],
    [n, KIND.PLAIN],
  ]);
  assert.equal(
    drawn(c, beyond, KIND.CRUMBLING),
    seen - 1,
    "the whole block's face toward a plain one",
  );
  assert.equal(
    drawn(
      { ...c, size: 300 },
      { ...beyond, breaking: new Map([[cellKey(c.x, c.y, c.z), 300]]) },
      KIND.CRUMBLING,
    ),
    seen,
    "every face turned to the camera as it shrinks",
  );
});

test("under a lens, given the frame's index, a point reads no face the frame leaves out behind a neighbour, which an eye inside that neighbour would see", (t) => {
  const was = structuredClone({ cam: state.cam, target: state.target });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.lens = null;
  });
  Object.assign(state.cam, { yaw: -90, pitch: 0, zoom: 1, panX: 0, panY: 0 });
  state.target = [12.5, 10.5, 10.5];
  state.lens = { p: 1 / 1.8, dy: 0 };
  const idx = indexOf([
    [{ x: 10, y: 10, z: 10 }, KIND.PLAIN],
    [{ x: 11, y: 10, z: 10 }, KIND.PLAIN],
  ]);
  const next = idx.cells.get(cellKey(11, 10, 10));
  const [x, y] = screen(11, 10.5, 10.5);
  assert.equal(faceAt(next, x, y), 4);
  assert.equal(faceAt(next, x, y, idx), null);
  assert.equal(covers(next, x, y, idx), false);
});

// a path that keeps its points, in the canvas's place
globalThis.Path2D = class {
  points = [];
  moveTo(x, y) {
    this.points.push([x, y]);
  }
  lineTo(x, y) {
    this.points.push([x, y]);
  }
  closePath() {}
};

/** The points of each path cube() fills of the block at `c` under a lens, on a canvas of 800 by
    600 drawn through the transform `base`, or each path the pick's paint of it fills. */
function filled(c, idx, base = [1, 0, 0, 1, 0, 0], pick = false) {
  const paths = [];
  const [a, b, cc, d, e, f] = base;
  const g = {
    canvas: { width: 800, height: 600 },
    getTransform: () => ({ a, b, c: cc, d, e, f }),
    fill: (path) => paths.push(path.points),
  };
  if (pick) pickCube(g, c, idx, "#fff");
  else cube(g, c, idx, () => "#fff", null, 1, null, KIND.PLAIN);
  return paths;
}

test("under a lens a face the eye skims, a corner of it behind the eye, is not drawn, read under a point or handed as points, and is all three where the eye stands further off its plane", (t) => {
  const was = structuredClone({ cam: state.cam, target: state.target });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.lens = null;
  });
  Object.assign(state.cam, { yaw: 0, pitch: 0, zoom: 1, panX: 0, panY: 0 });
  state.lens = { p: 1, dy: 0 };
  const c = { x: 10, y: 10, z: 10 };
  const idx = indexOf([[c, KIND.PLAIN]]);
  // the eye over the block's top and within its sides, looking along the top with two of its
  // corners behind it, where no other face of the block turns to it
  const over = (off) => {
    state.target = [10.5, 9.6, 10 - off];
    return screen(10.5, 10.2, 10);
  };
  const [x, y] = over(SKIM / 2);
  assert.deepEqual(filled(c, idx), []);
  assert.equal(faceAt(c, x, y), null);
  assert.equal(covers(c, x, y, idx), false);
  assert.deepEqual(facePoints(c, 0), []);
  const [fx, fy] = over(SKIM * 2);
  const top = facePoints(c, 0);
  assert.equal(top.length, 4);
  assert.deepEqual(filled(c, idx), [top]);
  assert.equal(faceAt(c, fx, fy), 0);
  assert.equal(covers(c, fx, fy, idx), true);
});

// a transform under which the canvas shows far more than a lens puts on it
const WIDE = [1e-3, 0, 0, 1e-3, 400, 300];

test("under a lens a block is drawn in the faces the eye stands on the outward side of and in no other, whichever way the orbit is turned, less a face toward a neighbour that hides it, and painted for the pick in the same faces", (t) => {
  lensed(t, { p: 0.5, dy: 0 });
  const e = eye();
  const outward = (f, c) =>
    f.n.reduce((sum, n, i) => sum + n * (e[i] - [c.x, c.y, c.z][i] - f.c[0][i]), 0) > 0;
  let against = 0;
  for (let x = 14; x <= 21; x++)
    for (let y = 13; y <= 20; y++)
      for (let z = 12; z <= 19; z++) {
        const c = { x, y, z };
        const whole = [0, 1, 2, 3, 4, 5, 6, 7].every((k) =>
          inFront(x + (k & 1), y + ((k >> 1) & 1), z + ((k >> 2) & 1)),
        );
        if (!whole) continue;
        const turned = FACES.filter((f) => outward(f, c));
        const idx = indexOf([[c, KIND.PLAIN]]);
        assert.deepEqual(
          filled(c, idx, WIDE),
          turned.map((f) => facePoints(c, f.game)),
          `${x},${y},${z}`,
        );
        against += FACES.filter((f) => outward(f, c) !== facing(f.n)).length;
        for (const f of turned) {
          const nb = { x: x + f.d[0], y: y + f.d[1], z: z + f.d[2] };
          const beside = indexOf([
            [c, KIND.PLAIN],
            [nb, KIND.PLAIN],
          ]);
          const left = turned.filter((o) => o !== f).map((o) => facePoints(c, o.game));
          assert.deepEqual(filled(c, beside, WIDE), left, `${x},${y},${z} behind ${f.game}`);
          assert.deepEqual(filled(c, beside, WIDE, true), left, `${x},${y},${z} behind ${f.game}`);
        }
      }
  assert.ok(against > 0);
});

test("under a lens a face is drawn where its furthest point toward a side of the canvas stands on the canvas or no further past that side than a face's paint reaches, and left out past that, through a canvas's own scale and shift", (t) => {
  lensed(t, { p: 0.5, dy: 0 });
  const c = { x: 17, y: 16, z: 15 };
  const idx = indexOf([[c, KIND.PLAIN]]);
  const faces = filled(c, idx, WIDE);
  assert.ok(faces.length > 1);
  const [scale, hair, room] = [2, 1e-6, 10];
  for (const pts of faces) {
    const xs = pts.map(([x]) => x);
    const ys = pts.map(([, y]) => y);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    assert.ok(x1 - x0 < 800 / scale - 2 * room && y1 - y0 < 600 / scale - 2 * room);
    for (const [past, drawn] of [
      [-hair, true],
      [REACH - hair, true],
      [REACH + hair, false],
    ]) {
      // the canvas's left, right, top and bottom side `past` beyond the face, by its shift
      const shifts = [
        [-scale * (x1 + past), -scale * (y0 - room)],
        [800 - scale * (x0 - past), -scale * (y0 - room)],
        [-scale * (x0 - room), -scale * (y1 + past)],
        [-scale * (x0 - room), 600 - scale * (y0 - past)],
      ];
      for (const [k, [dx, dy]] of shifts.entries()) {
        const shown = filled(c, idx, [scale, 0, 0, scale, dx, dy]);
        const found = shown.some((path) => JSON.stringify(path) === JSON.stringify(pts));
        assert.equal(found, drawn, `side ${k}, ${past} past`);
      }
    }
  }
});
