// The ball's states and its measures, the centre laid along its heading and off its face, and the
// jump's scaled rows.

export const REST = -1;
export const HOP = 0;
export const JUMP = 1;
export const ROLLING = 2;
export const FALL = 6;
export const WRAPPING = 7;

export const neg = (v) => v.map((x) => -x || 0);
export const add = (p, v, k = 1) => p.map((c, i) => c + v[i] * k);
export const cross = (a, b) =>
  [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map(
    (v) => v || 0,
  );
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const axisOf = (v) => v.findIndex((c) => c !== 0);
/** The cell a point of the ball lies in, or where none is given the cell its centre lies in. */
export const cellOf = (b, p = positionOf(b)) => p.map((c) => Math.floor((c + b.half) / b.unit));
/** The centre in the level: the position, with the platform's travel added while the ball rides
    one. */
export const positionOf = (b) => (b.riding ? add(b.pos, b.travel) : b.pos);

/** How far into its cell the centre has come along the unit axis `v`, the middle at half a
    block. */
function along(b, v) {
  const i = axisOf(v);
  const within = (((b.pos[i] + b.half) % b.unit) + b.unit) % b.unit;
  return v[i] > 0 ? within : b.unit - within;
}
/** The centre's progress into its cell along the heading. */
export const progressOf = (b) => along(b, b.h);
/** The centre's measure across its cell, along the ball's side. */
export const acrossOf = (b) => along(b, b.s);
/** The centre's measure into its cell along the normal, its radius at rest. */
export const upOf = (b) => along(b, b.n);

/** The game's measure of the centre in its cell: the progress and the last, `up` and its `rise`. */
export function measure(b) {
  b.last = b.progress;
  b.progress = progressOf(b);
  const up = upOf(b);
  b.rise = up - b.up;
  b.up = up;
}

/** Lay the centre at progress `p` into its cell along the heading. */
export function lay(b, p) {
  const i = axisOf(b.h);
  const edge = cellOf(b, b.pos)[i] * b.unit - b.h[i] * b.half;
  b.pos[i] = edge + b.h[i] * p;
}

/** Lay the centre `off` the face plane nearest it along the normal, its radius unless given. */
export function settle(b, off = b.radius) {
  const i = axisOf(b.n);
  const plane = Math.floor(b.pos[i] / b.unit) * b.unit + b.half;
  b.pos[i] = plane + b.n[i] * off;
}

/** The jump's row `i`, its three halfwords scaled by the long jump's measure while its word
    stands, the odd half dropped toward nothing. */
export function rowOf(b, i) {
  const row = b.jump.rows[i];
  if (!b.long) return row;
  const [over, under] = b.table.jump.scale;
  return row.map((v) => Math.trunc((v * over) / under));
}
