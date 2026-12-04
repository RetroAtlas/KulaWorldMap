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
