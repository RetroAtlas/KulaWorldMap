// The ball's roll over the lattice, a game frame at a time, by the executable's rules.
import { FACE_NORMAL } from "../format/lattice.js";
import { frameOf } from "../viewer/state.js";
import { faceOf } from "../viewer/walk.js";
import {
  FALL,
  HOP,
  JUMP,
  REST,
  ROLLING,
  WRAPPING,
  acrossOf,
  add,
  axisOf,
  cellOf,
  cross,
  dot,
  neg,
  positionOf,
  progressOf,
  upOf,
} from "./measure.js";
import { aboard, alight, ceiling, land, leaving } from "./landings.js";

export { FALL, HOP, JUMP, REST, ROLLING, WRAPPING, acrossOf, cellOf, positionOf, progressOf };
export { alight };

export const LEFT = 1;
export const RIGHT = -1;
export const PAD = { up: 16, right: 32, down: 64, left: 128, cross: 16384 };
// the ramps turn the drawn frame about its own down axis or its across axis
const AXIS = { quarter: 2, wrap: 0, climb: 0 };

// --- the ball, where it stands and whether it moves ----------------------------------------

const NO_JUMP = { count: 0, rows: [] };

/** A ball at rest on `face` of the block at `cell`, heading `h`, by `rules`: its type's motion
    table, the 4096ths of a turn, the units a block has and the mesh file's arc for the jump. */
export function ballAt(rules, cell, face, h) {
  const { table, unit, jump = NO_JUMP } = rules;
  const half = unit / 2;
  // the ball rests its radius off the face, which is where the roll up a wall resumes from
  const radius = table.rolling.resume;
  const n = FACE_NORMAL[face];
  const s = cross(h, n);
  return {
    rules,
    table,
    unit,
    half,
    radius,
    jump,
    h,
    n,
    s,
    pos: add(
      cell.map((c) => c * unit),
      n,
      half + radius,
    ),
    speed: 0,
    spinSpeed: 0,
    body: [...s, ...h, ...n],
    mark: null,
    marked: null,
    state: REST,
    progress: half,
    last: half,
    forward: false,
    wantJump: false,
    turn: 0,
    waiting: 0,
    pad: 0,
    previous: 0,
    since: 0,
    ramp: null,
    arc: 0,
    wrapped: false,
    held: [...cell],
    floor: true,
    brittle: false,
    v: 0,
    count: 0,
    row: 0,
    long: 0,
    saved: null,
    landed: false,
    frozen: false,
    way: null,
    rest: { cell: [...cell], face, h },
    look: { word: 0, rate: table.look.from },
    frame: frameOf(h, n),
    riding: null,
    travel: null,
    left: false,
    carry: null,
    lays: null,
  };
}

/** Whether the ball is in the air, falling or in a jump's or a hop's rows. */
export const aloft = (b) => b.state === JUMP || b.state === HOP || b.state === FALL;
// The block under the ball in the lattice it rolls in, kept round an edge and in the air.
const standingOn = (b) =>
  b.state === WRAPPING || aloft(b) ? b.held : add(cellOf(b, b.pos), b.n, -1);
/** The block the ball stands on, in the level. */
export const blockUnder = (b) =>
  b.riding
    ? cellOf(
        b,
        add(
          standingOn(b).map((c) => c * b.unit),
          b.travel,
        ),
      )
    : standingOn(b);
export const faceUnder = (b) => faceOf(b.n);
/** The centre's distance off the face it stands on, in game units. */
export const heightOf = (b) => dot(add(b.pos, standingOn(b), -b.unit), b.n) - b.half;
/** The centre's distance off the face below it, for the shadow: the block the ball stands on,
    or in the air the block under the ball's cell, in a hop a platform carries the platform's own
    block under it where the platform stands now, and nothing at all, Infinity, where there is no
    block there, as under a ball still at rest over a block that has gone. */
export function clearance(b, probe) {
  const p = b.state === HOP && b.carry ? probe.carrier?.(b.carry.key) : null;
  if (p) {
    const at = add(b.pos, p.travel, -1);
    const under = add(cellOf(b, at), b.n, -1);
    return onBody(b, p, under) ? dot(add(at, under, -b.unit), b.n) - b.half : Infinity;
  }
  const under = aloft(b) ? add(cellOf(b, b.pos), b.n, -1) : standingOn(b);
  return probe.solid(under) ? dot(add(b.pos, under, -b.unit), b.n) - b.half : Infinity;
}

/** Whether `cell` is one of the platform `p`'s own blocks at home. */
function onBody(b, p, cell) {
  const home = p.at.map((v, i) => (v - p.travel[i]) / b.unit);
  const k = cell[p.axis] - home[p.axis];
  return k >= 0 && k < p.count && cell.every((v, i) => i === p.axis || v === home[i]);
}
/** The centre in blocks, in the level. */
export const centreOf = (b) => positionOf(b).map((c) => c / b.unit + 0.5);
/** Whether the ball has anything to do: it moves, a ramp runs, a turn waits or the view's pitch
    returns. */
export const moving = (b) => b.state !== REST || b.ramp !== null || b.turn !== 0 || b.look.word > 0;

// --- the centre laid, the rest and the drop ------------------------------------------------

/** Lay the centre at progress `p` into its cell along the heading. */
function lay(b, p) {
  const i = axisOf(b.h);
  const edge = cellOf(b, b.pos)[i] * b.unit - b.h[i] * b.half;
  b.pos[i] = edge + b.h[i] * p;
}

/** Lay the centre `off` the face plane nearest it along the normal, its radius unless given. */
function settle(b, off = b.radius) {
  const i = axisOf(b.n);
  const plane = Math.floor(b.pos[i] / b.unit) * b.unit + b.half;
  b.pos[i] = plane + b.n[i] * off;
}

function stop(b, p) {
  lay(b, p);
  b.speed = 0;
  b.state = REST;
}

function drop(b) {
  b.state = FALL;
  b.speed = 0;
  b.v = b.table.fall.start;
}

/** Laid its radius off its face at rest, and dropped where the last frame's read found no block
    under it, unless it rides a platform. */
function resting(b) {
  settle(b);
  if (!b.riding && !b.floor) drop(b);
  b.spinSpeed = 0;
}

// --- the frame turned and the ramps --------------------------------------------------------

/** The frame `f` turned about its own axis by `t` turns. */
export function turned(f, axis, t) {
  const c = Math.cos(t * 2 * Math.PI);
  const s = Math.sin(t * 2 * Math.PI);
  const col = (k) => f.slice(3 * k, 3 * k + 3);
  const mix = (u, v, p, q) => u.map((x, i) => p * x + q * v[i]);
  const [x, y, z] = [col(0), col(1), col(2)];
  return axis === 2
    ? [...mix(x, y, c, s), ...mix(x, y, -s, c), ...z]
    : [...x, ...mix(y, z, c, s), ...mix(y, z, -s, c)];
}

/** The frame the view shows `offset` of a `turn` from `from`, as the game's yaw or pitch
    offset shows it. */
export const offsetFrame = (from, axis, offset, turn) => turned(from, axis, -offset / turn);

/** The frame `f` with each column turned about the world's unit axis `u` by `t` turns, the
    right-handed way. */
function spun(f, u, t) {
  const c = Math.cos(t * 2 * Math.PI);
  const s = Math.sin(t * 2 * Math.PI);
  const out = [];
  for (let k = 0; k < 3; k++) {
    const v = f.slice(3 * k, 3 * k + 3);
    const w = cross(u, v);
    const d = dot(u, v) * (1 - c);
    for (let i = 0; i < 3; i++) out.push(v[i] * c + w[i] * s + u[i] * d);
  }
  return out;
}

/** The frame `f` with its columns made unit and perpendicular again. */
function straightened(f) {
  const unit = (v) => {
    const l = Math.hypot(...v);
    return v.map((x) => x / l);
  };
  const x = unit(f.slice(0, 3));
  const y = f.slice(3, 6);
  const d = dot(y, x);
  const z = unit(y.map((v, i) => v - d * x[i]));
  return [...x, ...z, ...cross(x, z)];
}

function startRamp(b, kind, step) {
  const r = b.table[kind];
  b.ramp = {
    kind,
    axis: AXIS[kind],
    frames: r.frames,
    step,
    count: 0,
    from: b.frame,
    to: frameOf(b.h, b.n),
  };
}

/** Whether a turn's ramp runs. */
export const turning = (b) => b.ramp?.kind === "quarter";

function swap(b, h, n) {
  b.h = h;
  b.n = n;
  b.s = cross(h, n);
}

// --- the pad read and the requests acted on ------------------------------------------------

/** The pad as held, `b.pad`, into the ball's requests: the roll, the jump and a turn, held back
    while a turn's ramp runs. The roll and the jump are the pad's alone, put at nothing before
    the keys are read, so either asked earlier in the frame stands only where the pad is not
    read; where `asked` is given, its `forward` and `jump` stand in place of Up and Cross, read
    by a rule the caller gives, and its `turn`, where it has one, in place of the presses. A press
    is a bit held now and not on the last frame, and a held turn presses again once the count
    passes the repeat, or never where the table has none. With no jump asked, the floor ahead
    empty and a block beside the block under, the roll is refused; with nothing beside and the
    block under one the last frame's read found brittle, a rolling ball is held short of the edge
    by `rules.edge`: from its hold the forward request and the speed are dropped, and from its
    further mark the centre is set back along the heading besides. */
export function read(b, probe, out, asked) {
  const t = b.table.rolling;
  if (turning(b)) b.since = 0;
  else if (t.repeat !== null && ++b.since > t.repeat) b.previous = 0;
  const newly = b.pad & ~b.previous;
  b.previous = b.pad;
  const press = (dir) => {
    b.since = 0;
    if (turning(b)) b.waiting = dir;
    else if (!b.turn) b.turn = dir;
  };
  if (asked?.turn !== undefined) b.turn = asked.turn;
  else {
    if (newly & PAD.left) press(LEFT);
    if (newly & PAD.right) press(RIGHT);
  }
  b.wantJump = asked ? asked.jump : (b.pad & PAD.cross) !== 0;
  b.forward = asked ? asked.forward : (b.pad & PAD.up) !== 0;
  if (b.wantJump) return;
  const under = standingOn(b);
  if (probe.solid(add(under, b.h))) return;
  if (probe.solid(add(under, b.s)) || probe.solid(add(under, neg(b.s)))) {
    if (b.forward && b.state === REST) out.push({ refused: "edge" });
    b.forward = false;
    return;
  }
  const edge = b.rules.edge;
  if (!edge || b.speed <= 0 || b.progress < edge.hold || !b.brittle) return;
  b.forward = false;
  if (b.progress >= edge.back) b.pos = add(b.pos, b.h, -edge.push);
  b.speed = 0;
}

function turnNow(b, out) {
  const dir = b.turn;
  b.turn = 0;
  const [h, s] = dir === LEFT ? [neg(b.s), b.h] : [b.s, neg(b.h)];
  b.h = h;
  b.s = s;
  b.mark = "quarter";
  startRamp(b, "quarter", dir * b.table.quarter.step);
  out.push({ turned: dir });
}

function startJump(b, probe, out) {
  if (!b.jump.count || !probe.solid(standingOn(b))) return;
  b.carry = null;
  leaving(b, probe, out);
  b.state = JUMP;
  b.saved = [...b.pos];
  b.count = b.jump.count;
  b.row = 0;
  b.speed = b.table.jump.speed;
  b.spinSpeed = b.speed;
  b.v = 0;
}

function startHop(b, probe, out) {
  if (!b.jump.count) return;
  if (b.riding) b.carry = { key: b.riding.key };
  else if (b.lays !== null) settle(b, b.lays);
  leaving(b, probe, out);
  b.state = HOP;
  b.saved = [...b.pos];
  b.count = b.jump.count;
  b.row = 0;
  b.v = 0;
}

function intents(b, probe, out) {
  if (b.state === HOP) {
    if (b.turn && !b.ramp) turnNow(b, out);
    return;
  }
  if (b.state === ROLLING) {
    if (b.wantJump) startJump(b, probe, out);
    return;
  }
  if (b.state !== REST) return;
  if (b.wantJump) {
    if (b.forward) startJump(b, probe, out);
    else startHop(b, probe, out);
    return;
  }
  if (b.turn) {
    if (!b.ramp) turnNow(b, out);
    return;
  }
  if (!b.forward) return;
  const cell = cellOf(b, b.pos);
  if (!probe.solid(add(cell, b.n, -1))) return;
  if (mayRollOn(b, probe, cell)) b.state = ROLLING;
}

// --- the roll ------------------------------------------------------------------------------

function mayRollOn(b, probe, cell) {
  const under = add(cell, b.n, -1);
  if (probe.solid(add(under, b.h))) return true;
  if (!probe.solid(add(under, b.s)) && !probe.solid(add(under, neg(b.s)))) return true;
  return probe.slick?.(under) === true;
}

function recentre(p, b, by) {
  const i = axisOf(b.s);
  const off = p[i] - cellOf(b, p)[i] * b.unit;
  if (Math.abs(off) > by) p[i] -= Math.sign(off) * by;
}

function roll(b) {
  const t = b.table.rolling;
  recentre(b.pos, b, t.recentre);
  const over = !b.riding && !b.floor;
  // the drop puts the speed at nothing, and the roll runs on from there as the game's does
  if (over && b.progress >= t.over[0] && b.progress <= t.over[1]) drop(b);
  if (b.progress >= t.over[0]) b.wrapped = false;
  b.speed = Math.min(b.speed + t.gain, t.top);
  if (turning(b)) b.speed = Math.min(b.speed, b.table.quarter.clamp);
  b.pos = add(b.pos, b.h, b.speed);
  b.spinSpeed = b.speed;
}

// --- the jump, the hop and the fall --------------------------------------------------------

/** The jump's row `i`, its three halfwords scaled by the long jump's measure while its word
    stands, the odd half dropped toward nothing. */
function rowOf(b, i) {
  const row = b.jump.rows[i];
  if (!b.long) return row;
  const [over, under] = b.table.jump.scale;
  return row.map((v) => Math.trunc((v * over) / under));
}

/** The arc's count after a frame of the jump or the hop: one fewer, or nothing where the table's
    skip stands at it, which passes over the rows past the skip; with no skip in the table the
    count falls to nothing by one. */
function countDown(b) {
  const { skip } = b.table.jump;
  b.count = skip !== null && b.count === skip + 1 ? 0 : b.count - 1;
}

function jumping(b, probe, out) {
  const j = b.table.jump;
  countDown(b);
  if (b.count <= 0) {
    b.pos = add(b.saved, b.h, b.long >= j.long ? j.far : j.snap);
    if (land(b, probe, out)) {
      if (!b.riding) b.left = false;
      return;
    }
    b.state = FALL;
    b.speed = 0;
    b.v = -Math.abs(rowOf(b, b.row - 1)[0] - rowOf(b, b.row - 2)[0]);
    b.long = 0;
    return;
  }
  recentre(b.saved, b, j.recentre);
  const [height, right, back] = rowOf(b, b.row++);
  if (b.long) b.long += 1;
  b.pos = add(add(add(b.saved, b.n, height), b.s, right), b.h, -back);
}

function hopping(b, probe, out) {
  countDown(b);
  if (b.count <= 0) {
    b.carry = null;
    if (probe.solid(add(cellOf(b, b.pos), b.n, -1))) {
      b.state = REST;
      b.landed = true;
      out.push({ hopped: true });
      return;
    }
    b.state = FALL;
    // with no constant in the table the fall starts at the last frame's change along the normal
    b.v = b.table.fall.hop ?? b.jump.rows[b.row][0] - b.jump.rows[b.row - 1][0];
    return;
  }
  b.spinSpeed = 0;
  b.row += 1;
  const p = b.carry && probe.carrier?.(b.carry.key);
  if (p) b.saved = add(b.saved, p.step);
  b.pos = add(b.saved, b.n, b.jump.rows[b.row][0]);
}

function falling(b) {
  const f = b.table.fall;
  const t = b.table.rolling;
  b.v = Math.max(b.v + f.gain, f.top);
  if (b.speed > 0) b.speed = 0;
  else if (b.speed < 0) b.speed = Math.min(0, b.speed + t.gain);
  b.pos = add(add(b.pos, b.n, b.v), b.h, b.speed);
  b.spinSpeed = b.forward
    ? Math.min(b.spinSpeed + f.spin.gain, t.top)
    : Math.max(0, b.spinSpeed - f.spin.wane);
}

// --- the landings --------------------------------------------------------------------------

/** The jump's rise along the normal and advance along the heading on the row this frame laid. */
function stepOf(b) {
  const now = rowOf(b, b.row - 1);
  const was = b.row > 1 ? rowOf(b, b.row - 2) : [0, 0, 0];
  return [now[0] - was[0], was[2] - now[2]];
}

// A platform or a block in the arc's last rows, a wall, and a block above unless a leave marks.
function jumpBranch(b, probe, out) {
  const j = b.table.jump;
  if (b.count < j.catch && land(b, probe, out)) return;
  const [rise, advance] = stepOf(b);
  const cell = cellOf(b, b.pos);
  const p = progressOf(b);
  const ahead = add(cell, b.h);
  const up = upOf(b);
  if (p >= j.wall) {
    const wall =
      probe.solid(ahead) ||
      (up >= j.wall && probe.solid(add(ahead, b.n))) ||
      (up < j.low && probe.solid(add(ahead, b.n, -1)));
    if (wall || (b.way !== null && b.way.some((c, i) => c !== b.h[i]))) {
      b.pos = add(b.pos, b.h, -2 * advance);
      b.speed = -advance;
      b.spinSpeed = 0;
      b.state = FALL;
      b.long = 0;
      b.v = rise > 0 ? j.bounce : rise;
      out.push({ met: "wall" });
      return;
    }
    b.way = null;
  }
  if (!b.left) ceiling(b, probe, rise, out);
}

// A platform alone in the arc's last rows, and a block above at the rise the carrying step adds to.
function hopBranch(b, probe, out) {
  if (b.count < b.table.jump.catch && aboard(b, probe, out)) return;
  const rows = b.jump.rows;
  const p = b.carry && probe.carrier?.(b.carry.key);
  ceiling(b, probe, rows[b.row][0] - rows[b.row - 1][0] + (p ? dot(p.step, b.n) : 0), out);
}

// A platform or a block, and where neither takes the ball, the hold off a block at its level.
function fallBranch(b, probe, out) {
  if (land(b, probe, out)) return;
  const f = b.table.fall;
  const cell = cellOf(b, b.pos);
  const p = progressOf(b);
  const [ahead, behind] = f.hold;
  if (p >= ahead && probe.solid(add(cell, b.h))) lay(b, f.wall);
  else if (p < behind && probe.solid(add(cell, b.h, -1))) lay(b, f.behind);
}

/** The landings by the state the frame has left, so a ball dropped this frame is tried now. */
function landings(b, probe, out) {
  if (b.state === JUMP) jumpBranch(b, probe, out);
  else if (b.state === HOP) hopBranch(b, probe, out);
  else if (b.state === FALL) fallBranch(b, probe, out);
}

// --- the frame run -------------------------------------------------------------------------

// The view pitches further down over a fall, and over the jump's last rows, where no block is
// under the ball, by a word that grows faster then slower, and comes back once the ball is over
// a block or at rest, the rate starting over once the ball is neither falling nor in those rows.
function looking(b, probe) {
  const l = b.table.look;
  const w = b.look;
  const aloft = b.state === FALL || (b.state === JUMP && b.count < l.rows);
  if (aloft && !probe.solid(add(cellOf(b, b.pos), b.n, -1))) {
    if (w.word < l.near) w.rate = Math.min(w.rate + 1, l.to);
    else w.rate = Math.max(w.rate - 1, l.least);
    w.word = Math.min(l.far, w.word + w.rate);
    return;
  }
  if (!aloft) w.rate = l.from;
  w.word = Math.max(0, w.word - l.back);
}

/** Whether the point past the ball's centre along the normal has left the lattice far enough to
    be lost. */
const lost = (b) => {
  const [low, high] = b.table.fall.lost;
  return cellOf(b, add(positionOf(b), b.n, b.half)).some((v) => v <= low || v >= high);
};

function wrap(b) {
  const { arc } = b.table.wrap;
  b.marked = "wrap";
  const [dn, dh] = arc[b.arc++];
  b.pos = add(add(b.pos, b.n, dn), b.h, dh);
  if (b.arc < arc.length) return;
  settle(b);
  b.state = ROLLING;
}

function move(b, probe, out) {
  const t = b.table.rolling;
  const cell = cellOf(b, b.pos);
  const atMiddle = b.progress >= t.middle && b.last <= t.middle;
  if (b.progress >= t.middle && b.last < t.middle) out.push({ at: "middle" });
  if (atMiddle && (!b.forward || b.turn)) {
    stop(b, t.middle);
    return;
  }
  if (!mayRollOn(b, probe, cell) && b.progress >= t.middle) {
    if (atMiddle) stop(b, t.middle);
    else {
      b.pos = add(b.pos, b.h, -b.speed);
      b.speed = 0;
      b.state = REST;
    }
    return;
  }
  if (probe.solid(add(cell, b.h)) && b.progress >= t.climb) {
    lay(b, t.touch);
    swap(b, b.n, neg(b.h));
    b.marked = "climb";
    startRamp(b, "climb", b.table.climb.step);
    out.push({ face: "climb" });
    return;
  }
  const under = add(cell, b.n, -1);
  if (probe.solid(under) || b.wrapped || b.last + b.speed < t.wrap) return;
  const behind = add(under, b.h, -1);
  if (probe.solid(add(behind, b.s)) || probe.solid(add(behind, neg(b.s)))) return;
  lay(b, 0);
  b.held = behind;
  swap(b, neg(b.n), b.h);
  b.state = WRAPPING;
  b.arc = 0;
  b.wrapped = true;
  startRamp(b, "wrap", b.table.wrap.step);
  out.push({ face: "wrap" });
}

// A turn pressed while a ramp runs waits for its end, whichever ramp is running by then, and
// past an end that finds a turn asked already.
function ramping(b) {
  const r = b.ramp;
  r.count += 1;
  if (r.count < r.frames) {
    b.frame = offsetFrame(r.from, r.axis, r.step * r.count, b.rules.turn);
    return;
  }
  b.frame = r.to;
  b.ramp = null;
  if (b.turn) return;
  b.turn = b.waiting;
  b.waiting = 0;
}

function acting(b, probe, out) {
  if (b.state === ROLLING) roll(b);
  else if (b.state === WRAPPING) wrap(b);
  else if (b.state === JUMP) jumping(b, probe, out);
  else if (b.state === HOP) hopping(b, probe, out);
  else if (b.state === FALL) falling(b);
  else if (b.state === REST) resting(b);
}

/** The body's turn for the draw; a turn marks it for this frame, a wall and the arc for the
    next. */
function spinning(b) {
  const mark = b.mark;
  b.mark = b.marked;
  b.marked = null;
  if (mark && mark !== "wrap") return;
  const by = mark ? b.table.wrap.body : b.table.spin * b.spinSpeed;
  if (by) b.body = straightened(spun(b.body, b.s, by / b.rules.turn));
}

/** The frame from the requests on: what happened, as events, added to `out`. The last frame's
    landing, on a block or at a hop's end, is cleared first, so a caller between `read` and `run`
    still sees it; the long jump's word is cleared outside the jump's state where it has counted
    past its arming, as the states' dispatcher clears it; while the ball is `frozen` its state
    does nothing, nor the move step nor the landings, and a ramp, the look and the spin go on;
    while `way` holds a direction, the jump's wall test throws the ball back from the wall's
    progress where its heading differs from it and clears it where it lies along; while `lays`
    holds a height, a hop the ball starts riding no platform first lays the centre that far off
    its face, as the rest lays it.
    Between the state and the move step the ball's words for the block under its cell are read,
    whether one is there and whether it is brittle, which the rest state, the roll and the pad's
    reading ask on the next frame, and the probe's `stood`, where it has one, is told the ball,
    which is where the game reads the cells about it; the landings run after the move step by the
    state the frame has left, so a ball dropped from rest, from a roll or at a hop's end is tried
    for a platform and a block on the frame it drops, and held off a wall where neither takes
    it, and the words a landing's frame leaves are read about the centre before it landed, the
    jump's end alone landing the ball within its state, before the read. A landing on a block
    says the speed the ball came down at along the normal as `down`; a landing on a platform, on
    its body or against its end, rides it, said as `rode`, and the jump and the hop leave it,
    said as `alit`, while a ball that rides never drops. The leave marks the ball `left`, which
    spares the jump's rows the drop under a block above until a jump's end lands the ball on a
    block, a landing on a platform there leaving the mark standing. The hop that leaves a
    platform `carry`s the ball with it, each row adding the step the probe's `carrier` names for
    the platform this frame, said as carried as it leaves; a hop's last rows try a platform
    alone, and riding again the platform the carry names is said `again`; the hop's end, the
    drop under a block above and the jump's start end the carry, and a ride leaves it. A hop's
    end on a block is said as `hopped`, and the jump's throw back off a wall or the way, and the
    drop under a block above, as what the ball `met`, a `wall` or the `ceiling`. A lost ball says
    so and stays where it is. */
export function run(b, probe, out) {
  b.landed = false;
  intents(b, probe, out);
  if (b.state !== JUMP && b.long >= b.table.jump.keep) b.long = 0;
  if (!b.frozen) acting(b, probe, out);
  const below = add(cellOf(b, b.pos), b.n, -1);
  b.floor = probe.solid(below);
  b.brittle = probe.brittle?.(below) === true;
  probe.stood?.(b);
  b.last = b.progress;
  b.progress = progressOf(b);
  // the game's move step runs before its landings, so a frame that lands takes no roll of its own
  if (b.state === ROLLING && !b.landed && !b.frozen) move(b, probe, out);
  if (!b.frozen) landings(b, probe, out);
  if (b.ramp) ramping(b);
  if (b.state === REST || b.state === ROLLING) b.held = add(cellOf(b, b.pos), b.n, -1);
  looking(b, probe);
  spinning(b);
  if (b.state === REST) b.rest = { cell: blockUnder(b), face: faceUnder(b), h: b.h };
  if (lost(b)) out.push({ lost: true });
  return out;
}

// --- placing and stepping the ball ---------------------------------------------------------

/** The body as it stands within the ball's frame, each column along the side, the heading and
    the normal. */
function bodyWithin(b) {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const v = b.body.slice(3 * k, 3 * k + 3);
    out.push(dot(b.s, v), dot(b.h, v), dot(b.n, v));
  }
  return out;
}

/** The body in the world that stands within the ball's frame as `within` does. */
function bodyLaid(b, within) {
  const out = [];
  for (let k = 0; k < 3; k++) {
    const [s, h, n] = within.slice(3 * k, 3 * k + 3);
    for (let i = 0; i < 3; i++) out.push(s * b.s[i] + h * b.h[i] + n * b.n[i] || 0);
  }
  return out;
}

/** Stand the ball at rest on `face` of the block at `cell`, heading `h`, laid as `ballAt` lays
    it, a ramp or a look it had gone, its frame cut to the new footing and no leave marked, with
    the body aligned with the frame, or, where `kept`, the body carried onto the new footing as it
    stood within the old frame and the leave's mark kept as it stood. */
export function place(b, cell, face, h, { kept = false } = {}) {
  const was = kept ? { body: bodyWithin(b), left: b.left } : null;
  Object.assign(b, ballAt(b.rules, cell, face, h));
  if (was) Object.assign(b, { body: bodyLaid(b, was.body), left: was.left });
}

/** One game frame, with `b.pad` the pad as held, for a caller with no rules over the ball: what
    happened, as events, a lost ball put back where it last rested. */
export function step(b, probe) {
  const out = [];
  read(b, probe, out);
  run(b, probe, out);
  if (out.some((e) => e.lost)) place(b, b.rest.cell, b.rest.face, b.rest.h);
  return out;
}
