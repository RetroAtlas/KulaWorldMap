import { test } from "node:test";
import assert from "node:assert/strict";
import { lensed } from "./lens-view.js";
import {
  camera,
  screen,
  clipPolygon,
  eye,
  facePieces,
  inFront,
  viewW,
  beyond,
  outset,
  tileOf,
} from "../../public/js/viewer/state.js";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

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

/** The texture's corners of a face a block wide under a lens's eye, from a block behind the eye to
    two before it. */
function acrossNear() {
  const { right, up, toward } = camera();
  const c0 = eye().map((v, i) => v - up[i] * 0.4 - right[i] * 0.5 + toward[i]);
  return [c0, c0.map((v, i) => v + right[i]), c0.map((v, i) => v - toward[i] * 3)];
}

test("a face that reaches behind the eye is drawn in triangles that tile what of it stands before the near plane, each mapping its share of the texture onto its corners, and one wholly behind it in none", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const e = eye();
  const { toward } = camera();
  const polygon = (pts) =>
    pts.reduce((sum, [x, y], i) => {
      const [nx, ny] = pts[(i + 1) % pts.length];
      return sum + (x * ny - nx * y) / 2;
    }, 0);
  const [c0, c1, c2] = acrossNear();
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

test("a face the near plane cuts is cut as fine as a whole face is cut at the most, so no triangle of it spans more of the texture across or down than a cell of that face does, and one spans as much", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  // the floor under the target, the floor before the eye and a wall the eye looks along
  const wall = [
    [19, 16, 16],
    [19, 17, 16],
    [19, 16, 15],
  ];
  const whole = [top(17, 16, 16), top(17, 17, 16), wall].flatMap((face) => facePieces(...face));
  const side = Math.min(...whole.map(({ uv }) => uv[2] - uv[0]));
  assert.ok(side < 1 / 2, `${side}`);
  let widest = 0;
  for (const { ring, map } of facePieces(...acrossNear())) {
    const [a, b, c, d, e, f] = map;
    const det = a * d - b * c;
    const us = [];
    const vs = [];
    for (let k = 0; k < ring.length; k += 2) {
      const [x, y] = [ring[k] - e, ring[k + 1] - f];
      us.push((d * x - c * y) / det);
      vs.push((a * y - b * x) / det);
    }
    const [du, dv] = [us, vs].map((s) => Math.max(...s) - Math.min(...s));
    assert.ok(du < side + 1e-9 && dv < side + 1e-9, `${du}, ${dv} past ${side}`);
    widest = Math.max(widest, Math.min(du, dv));
  }
  near(widest, side);
});

/** A piece's corners on the screen. */
const cornersOf = (p) => p.ring.flatMap((_, i) => (i % 2 ? [] : [p.ring.slice(i, i + 2)]));
const key = (p) => p.ring.join();
// whether a point lies past each side of an area
const PAST = [
  (a, [x]) => x < a.x0,
  (a, [x]) => x > a.x1,
  (a, [, y]) => y < a.y0,
  (a, [, y]) => y > a.y1,
];
const within = (a, q) => !PAST.some((past) => past(a, q));

/** Assert that `kept`, a face's pieces given an area, are among `all` its pieces, with every piece
    a corner of which lies inside the area: how many are left out. */
function keeps(all, kept, area, what) {
  const own = new Set(all.map(key));
  assert.ok(
    kept.every((p) => own.has(key(p))),
    what,
  );
  const held = new Set(kept.map(key));
  for (const p of all)
    if (cornersOf(p).some((q) => within(area, q))) assert.ok(held.has(key(p)), what);
  return all.length - kept.length;
}

/** The areas a third as wide and as high as the pieces' place on the screen, across it and past
    each side of it. */
function thirds(pieces) {
  const xs = pieces.flatMap((p) => cornersOf(p).map(([x]) => x));
  const ys = pieces.flatMap((p) => cornersOf(p).map(([, y]) => y));
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  const [w, h] = [Math.max(...xs) - x, Math.max(...ys) - y];
  const steps = [-0.5, 0, 1 / 3, 2 / 3, 7 / 6];
  return steps.flatMap((i) =>
    steps.map((j) => ({
      x0: x + w * i,
      y0: y + h * j,
      x1: x + w * (i + 1 / 3),
      y1: y + h * (j + 1 / 3),
    })),
  );
}

/** The area a pixel across about a point of the screen. */
const about = ([x, y]) => ({ x0: x - 0.5, y0: y - 0.5, x1: x + 0.5, y1: y + 0.5 });

test("given an area of the screen a face's whole cells are its own less every cell whose corners all lie past one side of the area, a cell with a corner inside it kept wherever the corner lands, whichever corner the texture starts from and whichever way it runs, and a face in one piece is held to the same", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 30, pitch: 22, panX: 0, panY: -0.49 });
  const ring = [
    [17, 16, 16],
    [18, 16, 16],
    [18, 17, 16],
    [17, 17, 16],
  ];
  const faces = [top(17, -40, 16)];
  for (let k = 0; k < 4; k++)
    for (const turn of [1, 3])
      faces.push([ring[k], ring[(k + turn) % 4], ring[(k + 4 - turn) % 4]]);
  for (const [f, face] of faces.entries()) {
    const all = facePieces(...face);
    assert.equal(all.length > 4, f > 0, `face ${f}: ${all.length}`);
    const areas = [...thirds(all), ...all.flatMap(cornersOf).map(about)];
    for (const [k, area] of areas.entries()) {
      const kept = facePieces(...face, area);
      keeps(all, kept, area, `face ${f}, area ${k}`);
      for (const p of kept)
        for (const past of PAST)
          assert.ok(!cornersOf(p).every((q) => past(area, q)), `face ${f}, area ${k}`);
    }
  }
});

test("given an area of the screen a face the near plane cuts keeps every triangle a corner of which lies inside the area, a corner on the near plane among them, and leaves out those of a part of it that stands whole before the plane and wholly past a side", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const face = acrossNear();
  const all = facePieces(...face);
  let left = 0;
  for (const corner of all.flatMap(cornersOf))
    left += keeps(all, facePieces(...face, about(corner)), about(corner), `${corner}`);
  assert.ok(left > 0);
});

test("screen points lie beyond an area only where every one of them lies past the same side of it, and a point on a side is not past it", () => {
  const area = { x0: 10, y0: 20, x1: 110, y1: 80 };
  const inside = [60, 50];
  const sides = [
    [
      [0, 50],
      [10, 50],
    ],
    [
      [120, 50],
      [110, 50],
    ],
    [
      [60, 10],
      [60, 20],
    ],
    [
      [60, 90],
      [60, 80],
    ],
  ];
  for (const [k, [past, on]] of sides.entries()) {
    const further = past.map((v, i) => 2 * v - on[i]);
    assert.equal(beyond([past, further], area), true, `side ${k}`);
    assert.equal(beyond([past, further, inside], area), false, `side ${k}`);
    assert.equal(beyond([past, further, on], area), false, `side ${k}`);
    for (const [other] of sides)
      if (other !== past) assert.equal(beyond([past, other], area), false, `side ${k}`);
  }
});

test("the edges of a piece, a triangle or a whole cell, each move the overlap out along their own normals, whichever way its corners run, and a corner they would carry further than it may move is cut square the overlap past it", () => {
  const [over, most] = [0.5, 2];
  const out = new Array(16).fill(NaN);
  // a piece of a face seen square on, of a foreshortened face and of a sheared one, one whose
  // sharpest corner would be carried further than it may move and under twice as far, a cell seen
  // square on and a foreshortened one, and the points each grows to
  const pieces = [
    [[10, 20, 50, 20, 50, 60], 3],
    [[0, 0, 100, 0, 100, 10], 4],
    [[0, 0, 100, 0, 140, 10], 5],
    [[0, 0, 40, 0, 40, 14], 4],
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

// --- the tile laid under a face's hole ----------------------------------------------------------

/** A point through a transform of six numbers, and back through it. */
const through = ([a, b, c, d, e, f], [x, y]) => [a * x + c * y + e, b * x + d * y + f];
const back = ([a, b, c, d, e, f], [x, y]) => {
  const det = a * d - b * c;
  return [(d * (x - e) - c * (y - f)) / det, (a * (y - f) - b * (x - e)) / det];
};

// a texture's size and the gutter its canvas carries, a canvas of two pixels a unit, and how far
// off an outline a pixel the outline crosses can reach
const [SIZE, GUTTER, BASE] = [64, 32, [2, 0, 0, 2, 7, -3]];
const PIXEL = Math.SQRT2;

/** Assert that the tile `out` holds every point within `far` canvas pixels of the side from `a`
    to `b`, canvas points, on the side's outer hand `nx`, `ny`. */
function holds(out, a, b, [nx, ny], far, what) {
  const [x, y, w, h] = out.slice(6);
  for (let i = 0; i <= 8; i++)
    for (const reach of [0, far / 2, far]) {
      const at = [
        a[0] + ((b[0] - a[0]) * i) / 8 + nx * reach,
        a[1] + ((b[1] - a[1]) * i) / 8 + ny * reach,
      ];
      const [tx, ty] = back(out, at);
      assert.ok(
        tx > x - 1e-9 && tx < x + w + 1e-9 && ty > y - 1e-9 && ty < y + h + 1e-9,
        `${what}: ${tx}, ${ty} outside ${[x, y, w, h]}`,
      );
    }
}

test("the tile of a whole cell lands a texel where the cell's map lands its place in the unit square, stands in whole texels inside the texture's gutter, and holds its own cell whole and every pixel any side of the cell can cross, whatever the tiles beside it hold", (t) => {
  lensed(t, { p: 0.64, dy: 0 }, { yaw: 0, pitch: 22, panX: 0, panY: -0.49 });
  const wall = [
    [19, 16, 16],
    [19, 17, 16],
    [19, 16, 15],
  ];
  let cells = 0;
  for (const face of [top(17, 16, 16), top(17, 13, 16), top(15, 14, 17), top(17, 17, 16), wall]) {
    const pieces = facePieces(...face);
    const slack = 2 * Math.max(...pieces.map((p) => p.off));
    for (const piece of pieces) {
      cells += 1;
      const out = new Array(10).fill(NaN);
      assert.equal(tileOf(out, piece, BASE, SIZE, GUTTER, slack), true, `${face[0]}`);
      const [x, y, w, h] = out.slice(6);
      assert.ok([x, y, w, h].every(Number.isInteger), `${[x, y, w, h]}`);
      assert.ok(x >= -GUTTER && y >= -GUTTER && x + w <= SIZE + GUTTER && y + h <= SIZE + GUTTER);
      const corners = shareOf(piece.uv);
      for (const [u, v] of corners) {
        const got = through(out, [0.5 + (SIZE - 1) * u, 0.5 + (SIZE - 1) * v]);
        const want = through(BASE, through(piece.map, [u, v]));
        near(got[0], want[0], 1e-9);
        near(got[1], want[1], 1e-9);
      }
      // the cell's own texels, from its first side to its last
      const [x0, y0, x1, y1] = piece.uv.map((v) => 0.5 + (SIZE - 1) * v);
      assert.ok(x <= x0 && y <= y0 && x + w >= x1 && y + h >= y1, `${[x, y, w, h]}`);
      // the cell's corners on the canvas, and which way its ring turns
      const ring = corners.map((_, k) => through(BASE, [piece.ring[2 * k], piece.ring[2 * k + 1]]));
      const turn = Math.sign(
        (ring[1][0] - ring[0][0]) * (ring[2][1] - ring[0][1]) -
          (ring[2][0] - ring[0][0]) * (ring[1][1] - ring[0][1]),
      );
      ring.forEach((a, k) => {
        const b = ring[(k + 1) % 4];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const outer = [(turn * (b[1] - a[1])) / len, (-turn * (b[0] - a[0])) / len];
        holds(out, a, b, outer, PIXEL, `side ${k} of ${piece.uv}`);
      });
    }
  }
  assert.equal(cells, 40);
});

test("the tile of a cell that stands too thin on the canvas for the texture's gutter to reach round it says so and stands as far as the gutter goes, its texels where the cell's map lays them, and a cell of no size at all still takes numbers a canvas can draw", () => {
  // a face a third of a pixel thick, one with no thickness, one whose sides lie along one line,
  // a sheared sliver, a face smaller than a pixel and two of no size across
  const thin = [
    [100, 0, 0, 0.3, 50, 40],
    [100, 0, 0, 0, 50, 40],
    [100, 0, 60, 0, 50, 40],
    [80, 30, 79, 29.8, 50, 40],
    [0.4, 0.1, -0.1, 0.3, 50, 40],
    [0, 0, 0, 0, 50, 40],
    [0, 0, 30, 40, 50, 40],
  ];
  for (const map of thin) {
    const out = new Array(10).fill(NaN);
    assert.equal(tileOf(out, { map, uv: [0, 0, 1, 1] }, BASE, SIZE, GUTTER, 0), false, `${map}`);
    assert.ok(out.every(Number.isFinite), `${map}: ${out}`);
    const [x, y, w, h] = out.slice(6);
    assert.ok(x >= -GUTTER && y >= -GUTTER && x + w <= SIZE + GUTTER && y + h <= SIZE + GUTTER);
    assert.ok(x === -GUTTER || y === -GUTTER, `${map}: ${[x, y, w, h]}`);
    for (const [u, v] of shareOf([0, 0, 1, 1])) {
      const got = through(out, [0.5 + (SIZE - 1) * u, 0.5 + (SIZE - 1) * v]);
      const want = through(BASE, through(map, [u, v]));
      near(got[0], want[0], 1e-9);
      near(got[1], want[1], 1e-9);
    }
  }
  // a face ten pixels thick has room
  const out = new Array(10).fill(NaN);
  assert.equal(
    tileOf(out, { map: [100, 0, 0, 5, 50, 40], uv: [0, 0, 1, 1] }, BASE, SIZE, GUTTER, 0),
    true,
  );
});
