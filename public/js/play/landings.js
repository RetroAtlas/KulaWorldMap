// The ball's landings and its ride, and the landings a frame tries by the state it has left.
import {
  FALL,
  HOP,
  JUMP,
  REST,
  add,
  axisOf,
  cellOf,
  dot,
  lay,
  positionOf,
  progressOf,
  rowOf,
  upOf,
} from "./measure.js";

/** Whether the ball's face lies along the run of the platform `p`. */
const alongRun = (b, p) => axisOf(b.n) === p.axis;

/** Whether the centre lies, along the run alone, no further than the table's reach and `slack`
    past either end block's centre of the platform `p`, where it stands now. */
function withinRun(b, p, slack) {
  const i = p.axis;
  const reach = b.rules.ride.body.ends + slack;
  const far = p.at[i] + (p.count - 1) * b.unit;
  return b.pos[i] + reach >= p.at[i] && far + reach >= b.pos[i];
}

/** Ride the platform `p` at rest: the position made relative to the platform's position, in which
    the platform's blocks stand at home and are all the probe calls solid, the height as it came;
    riding again the platform a hop carried the ball off is said `again`. */
function ride(b, p, out) {
  const again = b.carry?.key === p.key;
  b.pos = add(b.pos, p.travel, -1);
  b.riding = { key: p.key };
  b.travel = p.travel;
  b.v = 0;
  b.speed = 0;
  b.long = 0;
  b.state = REST;
  b.progress = progressOf(b);
  if (again) out.push({ rode: { key: p.key, again } }, { at: "landed", again });
  else out.push({ rode: { key: p.key } }, { at: "landed" });
}

// The body landing: the cell a block under the centre is a platform's body now, the ball's face
// lies across its run, the centre is at most the table's height off the face and lies within the
// body along the run.
function board(b, probe, out) {
  const under = cellOf(b, add(b.pos, b.n, -b.unit));
  const p = probe.platform(under);
  if (!p || alongRun(b, p)) return false;
  if (dot(add(b.pos, under, -b.unit), b.n) - b.half > b.rules.ride.body.off) return false;
  if (!withinRun(b, p, 0)) return false;
  ride(b, p, out);
  return true;
}

// The end landing: the platform whose body the ball's own cell lies in, else the one the cell a
// block under the centre lies in, with the ball's face along its run and the centre within the
// table's slack past either end face; the centre is laid along the run the rest height off the
// end face the normal points out of.
function dock(b, probe, out) {
  const p = probe.platform(cellOf(b, b.pos)) ?? probe.platform(cellOf(b, add(b.pos, b.n, -b.unit)));
  if (!p || !alongRun(b, p)) return false;
  if (!withinRun(b, p, b.rules.ride.end.tolerance)) return false;
  const i = p.axis;
  const end = p.at[i] + (b.n[i] > 0 ? (p.count - 1) * b.unit : 0);
  b.pos[i] = end + b.n[i] * (b.half + b.radius);
  ride(b, p, out);
  return true;
}

/** Land on a platform alone, by the body landing and, where it finds nothing, the end landing. */
export const aboard = (b, probe, out) =>
  !!(b.rules.ride && probe.platform && (board(b, probe, out) || dock(b, probe, out)));

/** Land on a platform first, by the body landing and, where it finds nothing, the end landing,
    riding it, else where the point the radius under the centre lies in a block at a cell the probe
    names no platform at: laid the radius off its face at rest, the speed the top where the roll is
    asked, which a landing short of the middle's third with no jump asked asks itself, a request
    the pad's reading replaces on the frame after, and the speed as the air left it otherwise,
    for the roll asked next; the long jump's word is cleared, and the landing says the speed the
    ball came down at. */
export function land(b, probe, out) {
  if (aboard(b, probe, out)) return true;
  const block = cellOf(b, add(b.pos, b.n, -b.radius));
  if (!probe.solid(block) || probe.platform?.(block)) return false;
  const i = axisOf(b.n);
  b.pos[i] = block[i] * b.unit + b.n[i] * (b.half + b.radius);
  const down = b.v;
  b.v = 0;
  b.landed = true;
  b.long = 0;
  b.state = REST;
  b.progress = progressOf(b);
  if (b.progress < b.table.fall.short && !b.wantJump) b.forward = true;
  if (b.forward) b.speed = b.table.rolling.top;
  out.push({ at: "landed", down });
  return true;
}

// Rising into a block over the ball, or ahead and above from the wall's progress, or behind and
// above short of the ball's radius, drops it at its rise reversed.
export function ceiling(b, probe, rise, out) {
  const j = b.table.jump;
  if (rise <= 0 || upOf(b) < j.wall) return false;
  const cell = cellOf(b, b.pos);
  const p = progressOf(b);
  const over = add(cell, b.n);
  const above = (c) => {
    const platform = b.rules.ride && probe.platform?.(c);
    return platform ? withinRun(b, platform, b.rules.ride.end.tolerance) : probe.solid(c);
  };
  const hit =
    above(over) ||
    (p >= j.wall && above(add(over, b.h))) ||
    (p <= b.radius && above(add(over, b.h, -1)));
  if (!hit) return false;
  b.pos = add(b.pos, b.n, -2 * rise);
  b.state = FALL;
  b.speed = 0;
  b.spinSpeed = 0;
  b.long = 0;
  b.carry = null;
  b.v = -rise;
  out.push({ met: "ceiling" });
  return true;
}

/** Off the platform the ball rides, where it rides one: its position, and the block it holds
    under it, the level's again and its travel nothing. */
export function alight(b) {
  if (!b.riding) return;
  b.pos = positionOf(b);
  b.held = add(cellOf(b, b.pos), b.n, -1);
  b.riding = null;
  b.travel = null;
}

/** The forward jump and the hop alone take the ball off its platform, marking that it has left
    one, at the platform's position as the probe names it this frame, said as carried where the
    hop's carry names the platform. */
export function leaving(b, probe, out) {
  if (!b.riding) return;
  const { key } = b.riding;
  out.push({ alit: b.carry?.key === key ? { key, carried: true } : { key } });
  b.left = true;
  b.travel = probe.carrier?.(key)?.travel ?? b.travel;
  alight(b);
}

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
export function landings(b, probe, out) {
  if (b.state === JUMP) jumpBranch(b, probe, out);
  else if (b.state === HOP) hopBranch(b, probe, out);
  else if (b.state === FALL) fallBranch(b, probe, out);
}
