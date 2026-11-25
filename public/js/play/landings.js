// The ball's landings, on a platform and on a block, the drop under a block above, and its ride.
import { FALL, REST, add, axisOf, cellOf, dot, positionOf, progressOf, upOf } from "./measure.js";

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
