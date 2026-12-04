import { SIDE } from "../format/lattice.js";

export const BLOCK = 34;

const DEG = Math.PI / 180;
export const PITCH_MIN = -90;
export const PITCH_MAX = 90;
export const ZOOM_MIN = 0.08;
export const ZOOM_MAX = 5;
// the nearest and the furthest the wheel takes a lens's eye from the target, in blocks
export const EYE_NEAREST = 0.5;
export const EYE_FURTHEST = 32;

/** The Display switches before a link, a kept choice or a preference of the browser sets any. */
export const SHOW_DEFAULTS = Object.freeze({
  objects: true,
  models: true,
  motion: true,
  through: false,
  labels: false,
  faces: false,
  base: false,
  hidden: false,
  camera: false,
  compass: true,
  invisible: true,
  skins: true,
  outlines: false,
  note: true,
  course: false,
  dust: true,
  sound: true,
  perspective: true,
  playfrom: false,
  playon: false,
  hold: false,
});

export const state = {
  data: null,
  lvl: null,
  li: -1,
  cam: { yaw: 45, pitch: 35, zoom: 1, panX: 0, panY: 0 },
  target: [17, 17, 17],
  // what framed the view, run again at every size the canvas takes; null once
  // the camera is moved on purpose
  framing: null,
  // the frame the camera turns about, a rotation's columns in the world, or null; set as a new
  // array
  frame: null,
  // while set, the target holds where it was put as the view turns
  anchored: false,
  // what a module parked as it took the view, the view as it was among it, or null; links carry
  // that view
  parked: null,
  // a lens a module hands to draw in perspective, { p: 1 / the eye's distance, dy: the middle's
  // drop }, or null
  lens: null,
  slice: SIDE - 1,
  view: { w: 0, h: 0, dpr: 1 },
  show: { ...SHOW_DEFAULTS },
  hiddenKinds: new Set(),
  // by colour, and by the last key for the exits, the clock frames at which a panel turned each
  // circuit over
  presses: new Map(),
  hover: null,
  selected: null,
};

let basis = null;

export function basisAt(yaw, pitch) {
  const cy = Math.cos(yaw * DEG),
    sy = Math.sin(yaw * DEG);
  // exact at a right angle, where every upright face lies along the view
  const cp = Math.abs(pitch) === 90 ? 0 : Math.cos(pitch * DEG),
    sp = Math.sin(pitch * DEG);
  // z counts downward, and seen from above y counts down the page.
  return {
    right: [cy, -sy, 0],
    up: [-sp * sy, -sp * cy, -cp],
    toward: [cp * sy, cp * cy, -sp], // scene toward camera
  };
}

// A vector given in a frame's coordinates, in the world's coordinates.
const inWorld = (f, v) => [
  v[0] * f[0] + v[1] * f[3] + v[2] * f[6],
  v[0] * f[1] + v[1] * f[4] + v[2] * f[7],
  v[0] * f[2] + v[1] * f[5] + v[2] * f[8],
];

/** The view's basis: the orbit's basis at the yaw and pitch, turned about `state.frame` where
    set. */
export function camera() {
  const { yaw, pitch } = state.cam;
  const { frame } = state;
  if (basis && basis.yaw === yaw && basis.pitch === pitch && basis.frame === frame) return basis;
  const b = basisAt(yaw, pitch);
  basis = frame
    ? {
        yaw,
        pitch,
        frame,
        right: inWorld(frame, b.right),
        up: inWorld(frame, b.up),
        toward: inWorld(frame, b.toward),
      }
    : { yaw, pitch, frame, ...b };
  return basis;
}

/** A traveller's frame, heading `h` on a face of normal `n`: the camera behind it, `n` up. */
export function frameOf(h, n) {
  const across = [h[1] * n[2] - h[2] * n[1], h[2] * n[0] - h[0] * n[2], h[0] * n[1] - h[1] * n[0]];
  return [...across, -h[0], -h[1], -h[2], -n[0], -n[1], -n[2]].map((v) => v || 0);
}

const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** A world point in projected units through the basis `c`, before zoom and pan. */
const projectIn = (c, x, y, z) => [
  x * c.right[0] + y * c.right[1] + z * c.right[2],
  -(x * c.up[0] + y * c.up[1] + z * c.up[2]),
];

/** A world point in projected units, before zoom and pan. */
export function project(x, y, z) {
  return projectIn(camera(), x, y, z);
}

/** Larger is further from the camera. */
export function depth(x, y, z) {
  const c = camera();
  return -(x * c.toward[0] + y * c.toward[1] + z * c.toward[2]);
}

export const facing = (n) => dot(n, camera().toward) > 0;

// The orbit target's projection and depth, kept while the camera and the target hold.
let aim = { c: null, x: NaN, y: NaN, z: NaN, px: 0, py: 0, pz: 0 };
function aimAt(c) {
  const t = state.target;
  if (aim.c !== c || aim.x !== t[0] || aim.y !== t[1] || aim.z !== t[2]) {
    const [px, py] = project(t[0], t[1], t[2]);
    aim = { c, x: t[0], y: t[1], z: t[2], px, py, pz: depth(t[0], t[1], t[2]) };
  }
  return aim;
}

/** As `screen`, written into `out` at `i`, so placing many points makes no
    array for each; under a lens it returns the point's `viewW`. */
export function screenTo(out, i, x, y, z) {
  const c = camera();
  const a = aimAt(c);
  const { zoom, panX, panY } = state.cam;
  const { lens } = state;
  if (lens) {
    const w = 1 + lens.p * (-(x * c.toward[0] + y * c.toward[1] + z * c.toward[2]) - a.pz);
    const k = (zoom * BLOCK) / w;
    out[i] =
      (x * c.right[0] + y * c.right[1] + z * c.right[2] - a.px - panX) * k + state.view.w / 2;
    out[i + 1] =
      (-(x * c.up[0] + y * c.up[1] + z * c.up[2]) - a.py - panY) * k + state.view.h / 2 + lens.dy;
    return w;
  }
  out[i] =
    (x * c.right[0] + y * c.right[1] + z * c.right[2] - a.px - panX) * zoom * BLOCK +
    state.view.w / 2;
  out[i + 1] =
    (-(x * c.up[0] + y * c.up[1] + z * c.up[2]) - a.py - panY) * zoom * BLOCK + state.view.h / 2;
}

export function screen(x, y, z) {
  const out = [0, 0];
  screenTo(out, 0, x, y, z);
  return out;
}

// --- the lens --------------------------------------------------------------------------------

/** How far before the eye a lens cuts what it draws, in blocks. */
export const NEAR = 1 / 16;
/** How far off a face's plane an eye that skims the face stands at most, in blocks. */
export const SKIM = 3 / 8;

/** A point's offsets across and down from the target less the pan, its depth behind it, and its
    divisor. */
function viewOf(x, y, z) {
  const c = camera();
  const a = aimAt(c);
  const { panX, panY } = state.cam;
  const d = -(x * c.toward[0] + y * c.toward[1] + z * c.toward[2]) - a.pz;
  return {
    c,
    d,
    X: x * c.right[0] + y * c.right[1] + z * c.right[2] - a.px - panX,
    Y: -(x * c.up[0] + y * c.up[1] + z * c.up[2]) - a.py - panY,
    w: 1 + (state.lens?.p ?? 0) * d,
  };
}

/** A point's offsets across and down as `viewOf` gives them, written into `out` at `i`, and its
    divisor. */
export function viewTo(out, i, x, y, z) {
  const c = camera();
  const a = aimAt(c);
  const { panX, panY } = state.cam;
  out[i] = x * c.right[0] + y * c.right[1] + z * c.right[2] - a.px - panX;
  out[i + 1] = -(x * c.up[0] + y * c.up[1] + z * c.up[2]) - a.py - panY;
  const d = -(x * c.toward[0] + y * c.toward[1] + z * c.toward[2]) - a.pz;
  return 1 + (state.lens?.p ?? 0) * d;
}

/** The divisor a lens projects a point by, its depth from the eye over the target's; 1 without a
    lens. */
export const viewW = (x, y, z) => (state.lens ? viewOf(x, y, z).w : 1);

/** Whether a point stands before the lens's near plane; every point does without a lens. */
export const inFront = (x, y, z) => !state.lens || viewW(x, y, z) > state.lens.p * NEAR;

/** Pixels a block at a point: the zoom's, at the target's depth, and nearer larger under a lens. */
export const scaleAt = (x, y, z) =>
  state.lens ? (state.cam.zoom * BLOCK) / viewW(x, y, z) : state.cam.zoom * BLOCK;

/** The eye under a lens, in blocks, or null without one. */
export function eye() {
  const { lens } = state;
  if (!(lens?.p > 0)) return null;
  const { right, up, toward } = camera();
  const { panX, panY } = state.cam;
  return state.target.map((t, i) => t + toward[i] / lens.p + panX * right[i] - panY * up[i]);
}

// the offsets of the point in hand
const offs = [0, 0];

/** Whether a face of normal `n` through the point turns to the view, to the eye under a lens. */
export function facingAt(n, x, y, z) {
  const { lens } = state;
  if (!lens) return facing(n);
  const c = camera();
  const w = viewTo(offs, 0, x, y, z);
  return lens.p * (offs[1] * dot(n, c.up) - offs[0] * dot(n, c.right)) + w * dot(n, c.toward) > 0;
}

/** Whether a lens's eye stands within `SKIM` of the plane through the point, measured to the side
    its normal `n` points to. */
function skims(n, x, y, z) {
  const { p } = state.lens;
  const { c, X, Y, w } = viewOf(x, y, z);
  return p * (Y * dot(n, c.up) - X * dot(n, c.right)) + w * dot(n, c.toward) < p * SKIM;
}

/** Larger is further: a point's depth, or under a lens its distance from the eye. */
export function keyAt(x, y, z) {
  const { lens } = state;
  if (!lens) return depth(x, y, z);
  const { X, Y, d } = viewOf(x, y, z);
  return d + (lens.p / 2) * (X * X + Y * Y + d * d);
}

/** Larger is further: a unit cube's depth by its corner, or under a lens its middle's distance from
    the eye. */
export const sortKey = (x, y, z) =>
  state.lens ? keyAt(x + 0.5, y + 0.5, z + 0.5) : depth(x, y, z);

/** Bring a lens's eye nearer the target by `factor`, or take it further, the target held where it
    stands on the screen; an eye past the wheel's reach comes back to it at the factor's pace. */
export function dolly(factor) {
  const { lens, cam } = state;
  const want = lens.p * factor;
  const p =
    factor > 1
      ? Math.min(want, Math.max(lens.p, 1 / EYE_NEAREST))
      : Math.max(want, Math.min(lens.p, 1 / EYE_FURTHEST));
  const k = p / lens.p;
  cam.zoom *= k;
  cam.panX /= k;
  cam.panY /= k;
  state.lens = { ...lens, p };
}

// the divisors of the corners of the polygon being cut
const ws = [];

/** A polygon of world points on the screen, cut at the near plane under a lens; null where none is
    left. */
export const clipPolygon = (points) =>
  state.lens ? cutNear(points, null) : points.map((p) => screen(...p));

/** A block's face of outward normal `n` on the screen under a lens, cut as `clipPolygon` cuts it;
    null too where it is left out whole, a corner at or behind the eye's plane and the eye within
    `SKIM` of the face's own plane or behind it. */
export const clipFace = (n, points) => cutNear(points, n);

function cutNear(points, n) {
  const near = state.lens.p * NEAR;
  const whole = [];
  let least = Infinity;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const s = [0, 0];
    const w = screenTo(s, 0, a[0], a[1], a[2]);
    least = Math.min(least, w);
    whole.push(s);
    ws[i] = w;
  }
  if (least > near) return whole;
  if (n && least <= 0 && skims(n, ...points[0])) return null;
  const out = [];
  points.forEach((a, i) => {
    const j = (i + 1) % points.length;
    if (ws[i] > near) out.push(whole[i]);
    if (ws[i] > near !== ws[j] > near) out.push(screen(...cut(a, points[j], ws[i], ws[j], near)));
  });
  return out.length >= 3 ? out : null;
}

/** A segment between world points on the screen, cut at the near plane under a lens; null where
    none is left. */
export function clipSegment(a, b) {
  if (!state.lens) return [screen(...a), screen(...b)];
  const near = state.lens.p * NEAR;
  const [wa, wb] = [viewW(...a), viewW(...b)];
  if (wa <= near && wb <= near) return null;
  return [
    screen(...(wa > near ? a : cut(a, b, wa, wb, near))),
    screen(...(wb > near ? b : cut(b, a, wb, wa, near))),
  ];
}

const cut = (a, b, wa, wb, near) => a.map((v, k) => v + (b[k] - v) * ((wa - near) / (wa - wb)));

// the pixels a piece's texture may stray from true perspective, and the most pieces a side is cut
// in
const STRAY = 2.5;
const PIECES = 5;

/** Whether every one of the screen points lies past one side of the area. */
export const beyond = (pts, a) =>
  pts.every(([x]) => x < a.x0) ||
  pts.every(([x]) => x > a.x1) ||
  pts.every(([, y]) => y < a.y0) ||
  pts.every(([, y]) => y > a.y1);

// the screen points of the grid of the face in hand, and a point's place
const gx = new Float64Array((PIECES + 1) ** 2);
const gy = new Float64Array((PIECES + 1) ** 2);
const spot = [0, 0];

// the face's point at `u`, `v` on the screen, kept at `k` of the grid in hand, and its divisor
function gridTo(k, c0, c1, c2, u, v) {
  const w = screenTo(
    spot,
    0,
    c0[0] + (c1[0] - c0[0]) * u + (c2[0] - c0[0]) * v,
    c0[1] + (c1[1] - c0[1]) * u + (c2[1] - c0[1]) * v,
    c0[2] + (c1[2] - c0[2]) * u + (c2[2] - c0[2]) * v,
  );
  gx[k] = spot[0];
  gy[k] = spot[1];
  return w;
}

// whether the four points of the grid in hand all lie past one side of the area
const past = (area, a, b, c, d) =>
  (gx[a] < area.x0 && gx[b] < area.x0 && gx[c] < area.x0 && gx[d] < area.x0) ||
  (gx[a] > area.x1 && gx[b] > area.x1 && gx[c] > area.x1 && gx[d] > area.x1) ||
  (gy[a] < area.y0 && gy[b] < area.y0 && gy[c] < area.y0 && gy[d] < area.y0) ||
  (gy[a] > area.y1 && gy[b] > area.y1 && gy[c] > area.y1 && gy[d] > area.y1);

/** A face's pieces under a lens, from its texture's corners: each one's screen points and the map
    of the unit square that lays its share of the texture, a cell of the face's grid in one piece
    with its share `uv` of the square where the face stands whole before the near plane and in
    triangles where the plane cuts the face, given an `area` of the screen none from a part of the
    face wholly outside it. */
export function facePieces(c0, c1, c2, area = null) {
  const near = state.lens.p * NEAR;
  const w0 = gridTo(0, c0, c1, c2, 0, 0);
  const w1 = gridTo(1, c0, c1, c2, 1, 0);
  const w2 = gridTo(2, c0, c1, c2, 0, 1);
  const w3 = gridTo(3, c0, c1, c2, 1, 1);
  const least = Math.min(w0, w1, w2, w3);
  const most = Math.max(w0, w1, w2, w3);
  if (most <= near) return [];
  if (least <= near) return cutPieces(c0, c1, c2, area, near);
  const span = Math.max(
    Math.hypot(gx[3] - gx[0], gy[3] - gy[0]),
    Math.hypot(gx[2] - gx[1], gy[2] - gy[1]),
  );
  const stray = (span * Math.log(most / least)) / (4 * STRAY);
  const n = Math.max(1, Math.min(PIECES, Math.ceil(Math.sqrt(stray))));
  // the one cell's corners are the four in hand
  if (n === 1) return area && past(area, 0, 1, 3, 2) ? [] : [cellOf(0, 1, 3, 2, 0, 0, 1, 1)];
  for (let j = 0, k = 0; j <= n; j++)
    for (let i = 0; i <= n; i++, k++) gridTo(k, c0, c1, c2, i / n, j / n);
  const pieces = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      if (area && past(area, k, k + 1, k + n + 2, k + n + 1)) continue;
      pieces.push(cellOf(k, k + 1, k + n + 2, k + n + 1, i / n, j / n, (i + 1) / n, (j + 1) / n));
    }
  return pieces;
}

// A whole cell as one piece, from its corners in the grid in hand, round from the least of its
// share of the unit square. Its map lands the cell's middle on the middle of its corners and each
// side on the average of the two sides that run its way, which strays from true perspective no
// further than its face is cut for, and misses each corner by `off`.
function cellOf(a, b, c, d, u0, v0, u1, v1) {
  const du = u1 - u0;
  const dv = v1 - v0;
  const ma = (gx[b] - gx[a] + gx[c] - gx[d]) / (2 * du);
  const mb = (gy[b] - gy[a] + gy[c] - gy[d]) / (2 * du);
  const mc = (gx[d] - gx[a] + gx[c] - gx[b]) / (2 * dv);
  const md = (gy[d] - gy[a] + gy[c] - gy[b]) / (2 * dv);
  const u = u0 + du / 2;
  const v = v0 + dv / 2;
  return {
    ring: [gx[a], gy[a], gx[b], gy[b], gx[c], gy[c], gx[d], gy[d]],
    map: [
      ma,
      mb,
      mc,
      md,
      (gx[a] + gx[b] + gx[c] + gx[d]) / 4 - ma * u - mc * v,
      (gy[a] + gy[b] + gy[c] + gy[d]) / 4 - mb * u - md * v,
    ],
    uv: [u0, v0, u1, v1],
    off: Math.hypot(gx[a] - gx[b] + gx[c] - gx[d], gy[a] - gy[b] + gy[c] - gy[d]) / 4,
  };
}

// The pieces of a face the near plane cuts: the cells of the finest grid in triangles, each cut
// at the plane.
function cutPieces(c0, c1, c2, area, near) {
  const n = PIECES;
  const at = (u, v) => c0.map((s, k) => s + (c1[k] - s) * u + (c2[k] - s) * v);
  const grid = [];
  for (let j = 0; j <= n; j++)
    for (let i = 0; i <= n; i++) {
      const [u, v] = [i / n, j / n];
      const p = at(u, v);
      const w = viewW(...p);
      grid.push({ p, u, v, w, s: w > near ? screen(...p) : null });
    }
  const pieces = [];
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * (n + 1) + i;
      const quad = [grid[k], grid[k + 1], grid[k + n + 2], grid[k + n + 1]];
      const seen = quad.map((q) => q.s);
      if (area && seen.every(Boolean) && beyond(seen, area)) continue;
      const ring = clipRing(quad, near);
      for (let t = 1; t + 1 < ring.length; t++) {
        const piece = pieceOf(ring[0], ring[t], ring[t + 1]);
        if (piece) pieces.push(piece);
      }
    }
  return pieces;
}

/** How far past its cell a tile reaches at least, in the canvas's pixels: as far as a pixel an
    outline crosses reaches past the outline. */
export const RIM = 1.5;

/** The tile that lays a whole cell's share of a texture under a hole cut for its face, written into
    `out`: the transform that lands a texel on the canvas, through the canvas's own `base`, and the
    tile's corner and size in whole texels. The texture is `size` texels a side with its edge
    carried on `gutter` texels round it, and `slack` is the most the face's pieces miss their
    corners by, in the canvas's pixels. The tile reaches `RIM` and the slack twice over past the
    cell's sides on the face's outline and toward the cells laid before it, and stops at its sides
    toward the cells laid after it, which reach under it. Returns whether the gutter let it reach
    that far, which a cell that stands thin on the canvas does not. */
export function tileOf(out, piece, base, size, gutter, slack) {
  const { map, uv } = piece;
  const [A, B, C, D, E, F] = base;
  const k = 1 / (size - 1);
  // a texel's step across and down, in the canvas's pixels
  const ua = (A * map[0] + C * map[1]) * k;
  const ub = (B * map[0] + D * map[1]) * k;
  const va = (A * map[2] + C * map[3]) * k;
  const vb = (B * map[2] + D * map[3]) * k;
  const x0 = 0.5 + (size - 1) * uv[0];
  const y0 = 0.5 + (size - 1) * uv[1];
  const x1 = 0.5 + (size - 1) * uv[2];
  const y1 = 0.5 + (size - 1) * uv[3];
  // the texels that reach as far across each axis
  const reach = RIM + 2 * slack;
  const det = Math.abs(ua * vb - ub * va);
  const du = det > 0 ? (reach * Math.sqrt(va * va + vb * vb)) / det : Infinity;
  const dv = det > 0 ? (reach * Math.sqrt(ua * ua + ub * ub)) / det : Infinity;
  const left = Math.floor(uv[0] > 0 ? x0 - 1 - du : x0 - du);
  const top = Math.floor(uv[1] > 0 ? y0 - 1 - dv : y0 - dv);
  const right = uv[2] < 1 ? Math.floor(x1) : Math.ceil(x1 + du);
  const bottom = uv[3] < 1 ? Math.floor(y1) : Math.ceil(y1 + dv);
  out[0] = ua;
  out[1] = ub;
  out[2] = va;
  out[3] = vb;
  out[4] = A * map[4] + C * map[5] + E - (ua + va) / 2;
  out[5] = B * map[4] + D * map[5] + F - (ub + vb) / 2;
  out[6] = Math.max(-gutter, left);
  out[7] = Math.max(-gutter, top);
  out[8] = Math.min(size + gutter, right) - out[6];
  out[9] = Math.min(size + gutter, bottom) - out[7];
  return left >= -gutter && top >= -gutter && right <= size + gutter && bottom <= size + gutter;
}

function clipRing(ring, near) {
  if (ring.every((q) => q.w > near)) return ring;
  const out = [];
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length];
    if (a.w > near) out.push(a);
    if (a.w > near !== b.w > near) {
      const t = (a.w - near) / (a.w - b.w);
      const p = a.p.map((v, k) => v + (b.p[k] - v) * t);
      out.push({ p, u: a.u + (b.u - a.u) * t, v: a.v + (b.v - a.v) * t, w: near });
    }
  });
  return out.length >= 3 ? out : [];
}

function pieceOf(a, b, c) {
  const [s0, s1, s2] = [a, b, c].map((q) => q.s ?? screen(...q.p));
  const [du1, dv1, du2, dv2] = [b.u - a.u, b.v - a.v, c.u - a.u, c.v - a.v];
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-12) return null;
  const [dx1, dy1, dx2, dy2] = [s1[0] - s0[0], s1[1] - s0[1], s2[0] - s0[0], s2[1] - s0[1]];
  const ma = (dx1 * dv2 - dx2 * dv1) / det;
  const mb = (dy1 * dv2 - dy2 * dv1) / det;
  const mc = (dx2 * du1 - dx1 * du2) / det;
  const md = (dy2 * du1 - dy1 * du2) / det;
  return {
    ring: [...s0, ...s1, ...s2],
    map: [ma, mb, mc, md, s0[0] - ma * a.u - mc * a.v, s0[1] - mb * a.u - md * a.v],
  };
}

/** Write `ring`, a polygon's corners, into `out` with each edge `over` further out, a corner past
    `most` cut square. */
export function outset(out, ring, over, most) {
  const last = ring.length - 2;
  const far = most * most;
  let n = 0;
  for (let i = 0; i <= last; i += 2) {
    const x = ring[i];
    const y = ring[i + 1];
    const from = i ? i - 2 : last;
    const to = i < last ? i + 2 : 0;
    const ix = x - ring[from];
    const iy = y - ring[from + 1];
    const ox = ring[to] - x;
    const oy = ring[to + 1] - y;
    const il = Math.sqrt(ix * ix + iy * iy);
    const ol = Math.sqrt(ox * ox + oy * oy);
    const turn = ix * oy - iy * ox;
    const q = over / (Math.abs(turn) || 1);
    n = corner(out, n, x, y, ix, iy, il, ox, oy, ol, q, over, far, Math.sign(turn));
  }
  return n;
}

// one corner of `outset`, from the edge that comes into it and the edge that leaves it
function corner(out, n, x, y, ix, iy, il, ox, oy, ol, q, over, far, side) {
  // the way to where the two edges meet once each stands `over` further out
  const mx = q * (ol * ix - il * ox);
  const my = q * (ol * iy - il * oy);
  if (mx * mx + my * my <= far) {
    out[n] = x + mx;
    out[n + 1] = y + my;
    return n + 2;
  }
  const i = over / il;
  const o = over / ol;
  out[n] = x + (ix + side * iy) * i;
  out[n + 1] = y + (iy - side * ix) * i;
  out[n + 2] = x - (ox - side * oy) * o;
  out[n + 3] = y - (oy + side * ox) * o;
  return n + 4;
}

/** Move the point the view turns about without moving anything on screen. */
export function retarget(t) {
  const [ax, ay] = project(...state.target);
  const [bx, by] = project(...t);
  state.cam.panX += ax - bx;
  state.cam.panY += ay - by;
  state.target = t;
}

export const levelCentre = (l) => [0, 1, 2].map((i) => (l.min[i] + l.max[i] + 1) / 2);

export const FIT_MARGIN = 60;
export const FIT_ZOOM_MAX = 3;

/** The view that frames `l` in a `w` by `h` canvas seen through `basis`, with `margin` px of
    the canvas kept clear, the two sides sharing it: the target at the level's middle, and the
    pan and the zoom that fit every block, left out where the level has none. */
export function framing(l, basis, w, h, margin = FIT_MARGIN) {
  const target = levelCentre(l);
  const [tx, ty] = projectIn(basis, ...target);
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let i = 0; i < l.cells.length; i += 4) {
    const [x, y, z] = l.cells.slice(i, i + 3);
    for (const dx of [0, 1])
      for (const dy of [0, 1])
        for (const dz of [0, 1]) {
          const [px, py] = projectIn(basis, x + dx, y + dy, z + dz);
          x0 = Math.min(x0, px - tx);
          x1 = Math.max(x1, px - tx);
          y0 = Math.min(y0, py - ty);
          y1 = Math.max(y1, py - ty);
        }
  }
  if (!Number.isFinite(x0)) return { target };
  const panX = (x0 + x1) / 2;
  const panY = (y0 + y1) / 2;
  const zx = (w - margin) / Math.max(1e-3, (x1 - x0) * BLOCK);
  const zy = (h - margin) / Math.max(1e-3, (y1 - y0) * BLOCK);
  const zoom = Math.max(ZOOM_MIN, Math.min(FIT_ZOOM_MAX, zx, zy));
  return { target, panX, panY, zoom };
}

/** Aim at the level's middle, zoomed and panned so every block fits the view. */
export function fitLevel(l) {
  const f = framing(l, camera(), state.view.w, state.view.h);
  state.target = f.target;
  if (f.zoom === undefined) return;
  state.cam.panX = f.panX;
  state.cam.panY = f.panY;
  state.cam.zoom = f.zoom;
}

// The view turns about the selected cell while it is centred on that cell,
// and about the level otherwise.
export function pivot() {
  if (state.anchored) return;
  const s = state.selected;
  if (!state.lvl || (s && [s.x, s.y, s.z].every((v, i) => v + 0.5 === state.target[i]))) return;
  retarget(levelCentre(state.lvl));
}

// The effects keep a guard of their own, which follows Motion.
export const effectsOn = () => state.show.motion;
export const effectFrame = (frame) => (effectsOn() ? frame : 0);

/** The smallest z the slice still draws. */
export const sliceZ = () => SIDE - 1 - state.slice;
