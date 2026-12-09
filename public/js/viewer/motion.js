// In the game's units throughout: a frame is the game's frame, counted from the
// level's first frame, a rate is per frame, an angle is in the table's parts of
// a turn, and a reach is in model units.
import { hashes } from "./hash.js";

export const frameAt = (table, ms) => (ms / 1000) * table.hz;

/** A colour or a light times a light, which is in 4096ths a channel. */
export const byLight = (v, light) => v.map((c, ch) => Math.floor((c * light[ch]) / 4096));

// A right-handed turn of `t` turns about the game's model x, y or z, by rows.
function turnAbout(axis, t) {
  const c = Math.cos(t * Math.PI * 2),
    s = Math.sin(t * Math.PI * 2);
  if (axis === 0)
    return [
      [1, 0, 0],
      [0, c, -s],
      [0, s, c],
    ];
  if (axis === 1)
    return [
      [c, 0, s],
      [0, 1, 0],
      [-s, 0, c],
    ];
  return [
    [c, -s, 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}
export const times = (a, b) =>
  a.map((row) => [0, 1, 2].map((j) => row[0] * b[0][j] + row[1] * b[1][j] + row[2] * b[2][j]));
/** Turns of the model about its x, y and z, as the product the type's routine
    makes, or null where it is not turned. */
export function spin(order, angles) {
  let out = null;
  for (const axis of order === "zyx" ? [2, 1, 0] : [0, 1, 2]) {
    if (!angles[axis]) continue;
    const turn = turnAbout(axis, angles[axis]);
    out = out ? times(out, turn) : turn;
  }
  return out;
}
/** Where the game lays its model's x, y and z on a face, by rows: across the
    way the thing points, the way it points, and out of the face. */
export function faceAxes(up, forward) {
  const across = [
    forward[1] * up[2] - forward[2] * up[1],
    forward[2] * up[0] - forward[0] * up[2],
    forward[0] * up[1] - forward[1] * up[0],
  ];
  return [0, 1, 2].map((i) => [across[i], forward[i], up[i]]);
}

const sin = (table, angle) => Math.sin((angle / table.turn) * Math.PI * 2);
const turns = (table, angle) => angle / table.turn;

export function phasesOf(table, x, y, z, face) {
  const next = hashes(x, y, z, face);
  return [next() % table.turn, next() % table.turn, next() % table.turn];
}

// A phase read from a field is in f3, one of four values.
export const phaseField = (m) => m.f[1] & 3;

/**
 * Turns about the thing's own axes, x across the face, y along the normal and
 * z the way it points; a lift and a bob along the normal; a squash, the share
 * of its width it widens by, which it shortens by twice over; and the frame of
 * its model to show. The ball breathes faster the less time the level gives,
 * and an exit turns at its open rate for the `open` frames it has stood open.
 */
export function pose(table, entry, m, frame, phase, time = 0, open = 0) {
  const about = [0, 0, 0];
  const angle = (rate, k) => phase[k] + rate * frame;
  const p = { about, lift: 0, bob: 0, squash: 0, frame: 0 };
  if (entry.turn) about[1] += turns(table, angle(entry.turn, 0));
  if (entry.open) about[1] += turns(table, (entry.open - entry.turn) * open);
  if (entry.tilt)
    about[0] += turns(table, entry.tilt.reach * sin(table, angle(entry.tilt.rate, 1)));
  if (entry.swing) {
    about[2] += turns(
      table,
      entry.swing.reach * sin(table, angle(entry.swing.rate, 1)) + entry.swing.lean,
    );
  }
  if (entry.flip) about[2] += turns(table, angle(entry.flip, 1));
  if (entry.roll) about[0] += turns(table, angle(entry.roll, 0));
  // The game names a tumble's three axes x, y and z, and its z is the normal.
  if (entry.tumble)
    [0, 2, 1].forEach((axis, i) => (about[axis] += turns(table, angle(entry.tumble[i], i))));
  if (entry.bob) p.bob = entry.bob.reach * sin(table, angle(entry.bob.rate, 2));
  if (entry.bounce) {
    // A half sine up and down, and a spin that is the sum of the cosine's
    // steps, which the integral gives in closed form.
    const b = entry.bounce;
    const theta = (entry.phases[phaseField(m)] + b.rate * frame) % b.wrap;
    p.lift = b.rise * sin(table, theta);
    about[1] += (b.spin * sin(table, theta)) / (2 * Math.PI * b.rate);
  }
  if (entry.cycle) {
    const program = entry.cycle[phaseField(m)];
    p.frame = program[Math.floor(frame) % program.length];
  }
  if (entry.breathe) {
    const b = entry.breathe;
    const rate = b.rate + Math.trunc((b.full - b.tick * time) / b.over);
    p.squash = turns(table, b.reach * sin(table, angle(rate, 0)));
  }
  return p;
}

/** Whether the bounce lands on `frame`, its angle crossing a multiple of its wrap since the frame
    before. */
export function lands(entry, m, frame) {
  const { rate, wrap } = entry.bounce;
  const wraps = (f) => Math.floor((entry.phases[phaseField(m)] + rate * f) / wrap);
  return frame > 0 && wraps(frame) > wraps(frame - 1);
}

// An orbit's rate changes with the thing's form, which runs on a clock of its
// own, so the orbit's angle is the sum of every frame's step, kept between
// draws, counted from `since` where it is first asked or the frame goes back.
let orbits = new Map();
export function orbit(table, entry, key, frame, phase, since = frame, kept = orbits) {
  const form = (at) => ((phase[0] + entry.form.rate * at) % table.turn >= entry.form.past ? 1 : 0);
  let s = kept.get(key);
  if (!s || s.at > frame) {
    s = { at: Math.floor(since), angle: phase[2] };
    kept.set(key, s);
  }
  for (const now = Math.floor(frame); s.at < now; s.at++) s.angle += entry.orbit.rate[form(s.at)];
  const angle = s.angle % table.turn;
  const r = entry.orbit.radius;
  return {
    form: form(s.at),
    offset: [r * sin(table, angle), r * sin(table, angle + table.turn / 4)],
    turn: turns(table, table.turn / 4 - angle),
  };
}

export function blockPhase(entry, r, frame) {
  const phase = r.f[0] & 3;
  const k = Math.floor(frame) % entry.cycle[phase].length;
  return { state: entry.cycle[phase][k], level: entry.level[phase][k] };
}

// An invisible block's corner is lit full within the near distance of where
// the ball touches its face and fades in fixed point to nothing at the far
// one, or the other way about where the level turns the light round. The game
// looks only at the blocks in a box of cells the far distance either way of
// the ball on each axis.

export function lightOn(entry, l) {
  const t = entry.turned;
  const turned = l.records.some((r) => r.kind === t.kind && r.f[0] === t.value);
  return turned ? { ...entry, near: t.near, far: t.far, turned } : { ...entry, turned };
}

// The game's square root: its table's row for the square's leading zeros
// gives the root of the power of two below and a straight line to the next.
// A square too small to have a row is well within any near distance.
function root(rows, v) {
  const zeros = Math.clz32(v);
  if (zeros >= rows.length) return 0;
  const [below, step] = rows[zeros];
  const past = 2 ** (31 - zeros);
  return below + Math.floor(((v - past) * step) / past);
}

export function glow(light, d) {
  if (d <= light.near) return light.full;
  const unit = 2 ** light.bits;
  const step = Math.floor((light.full * unit) / (light.far - light.near));
  return Math.max(0, light.full - Math.floor(((d - light.near) * step) / unit));
}

/** Null where no ball's box holds the block at `cell`. */
export function cornersLit(light, balls, cell, corners, block) {
  const holding = balls.filter((b) =>
    b.every(
      (v, i) =>
        Math.floor((v - light.far) / block) <= cell[i] &&
        cell[i] <= Math.floor((v + light.far) / block),
    ),
  );
  if (!holding.length) return null;
  return corners.map((c) => {
    const near = Math.max(
      ...holding.map((b) =>
        glow(
          light,
          root(
            light.root,
            c.reduce((sum, v, i) => sum + (v - b[i]) ** 2, 0),
          ),
        ),
      ),
    );
    return light.turned ? light.full - near : near;
  });
}

/** While the device is on it counts `every` frames down, from `every` as the
    level starts, and turns its light over each time the count runs out; off,
    it drops the light at once and holds the count. A frame's faces take the
    light as it stood the frame before. `presses` are the frames its circuit
    was turned over at. */
export function glowing(every, on, presses, frame) {
  let count = every;
  let lit = false;
  let from = 0;
  const run = (to) => {
    const walks = to - from;
    if (walks <= 0) return;
    if (!on) lit = false;
    else if (walks < count) count -= walks;
    else {
      const past = walks - count;
      if (Math.floor(past / every) % 2 === 0) lit = !lit;
      count = every - (past % every);
    }
  };
  for (const at of presses) {
    if (at >= frame) break;
    run(at);
    on = !on;
    from = at;
  }
  run(Math.floor(frame));
  return lit;
}

export const inReach = (entry, ball, button) =>
  Math.hypot(ball[0] - button[0], ball[1] - button[1], ball[2] - button[2]) < entry.press.reach;

// A boost button's count steps down to flat while a ball is in reach and back
// up after, and the button is drawn that count over full high. The count is
// kept between draws, counted from `since` where it is first asked or the
// frame goes back, and a change in what presses it counts from the frame it is
// found at, so a press after a still spell starts then.
let presses = new Map();
export function press(entry, key, frame, pressed, since = frame) {
  const e = entry.press;
  const now = Math.floor(frame);
  let s = presses.get(key);
  if (!s || s.at > now) {
    s = { at: Math.floor(since), count: e.start, height: 1, pressed };
    presses.set(key, s);
  }
  if (s.pressed !== pressed) {
    s.at = Math.max(s.at, now - 1);
    s.pressed = pressed;
  }
  for (; s.at < now; s.at++) {
    if (pressed) {
      if (s.count > 0) s.count += e.sink;
      s.height = s.count / e.full;
    } else if (s.count < e.full) {
      s.count += e.rise;
      s.height = s.count / e.full;
    } else s.height = 1;
  }
  return { height: s.height, moving: pressed ? s.count > 0 : s.height !== 1 || s.count < e.full };
}

/** A glinting facet's corners on each frame of its glint: up by the rise to
    the top, then down by the fall to their own, the last frame as they were. */
export function glintSteps(entry, corners) {
  const out = [];
  let now = corners;
  for (let rising = true; ;) {
    if (rising) {
      now = now.map((c) => c.map((v) => Math.min(v + entry.rise, entry.top)));
      rising = now.some((c) => c.some((v) => v !== entry.top));
      out.push(now);
      continue;
    }
    now = now.map((c, i) => c.map((v, ch) => Math.max(v - entry.fall, corners[i][ch])));
    out.push(now);
    if (now.every((c, i) => c.every((v, ch) => v === corners[i][ch]))) return out;
  }
}

// Each frame the game runs the glint over every cut at every level of detail,
// each run stepping the generator once, and the map draws the first level.
// `lengths` holds, by cut, the frames a glint of each facet lasts.
let glinting = new WeakMap();
export function glints(entry, lengths, frame) {
  const now = Math.floor(frame);
  let s = glinting.get(entry);
  if (!s || s.at > now) {
    s = { at: -1, state: entry.dice.seed, cuts: lengths.map(() => []) };
    glinting.set(entry, s);
  }
  const { times, plus } = entry.dice;
  while (s.at < now) {
    const at = ++s.at;
    for (let run = 0; run < entry.rows * entry.cuts; run++) {
      s.state = (Math.imul(s.state, times) + plus) >>> 0;
      const facets = run < entry.cuts ? lengths[run] : null;
      if (!facets?.length) continue;
      const live = s.cuts[run];
      for (let i = live.length - 1; i >= 0; i--)
        if (at >= live[i].at + facets[live[i].k]) live.splice(i, 1);
      if (((s.state >>> 16) * entry.chance) >>> 16 !== 0 || live.length >= entry.slots) continue;
      const k = ((s.state & 0xffff) * facets.length) >>> 16;
      if (!live.some((g) => g.k === k)) live.push({ k, at });
    }
  }
  return s.cuts;
}

/** Run `fn` with fresh stores in place of the kept ones, which are back once
    it returns, however it returns, and give back what it returns. */
export function apart(fn) {
  const kept = [orbits, presses, glinting];
  orbits = new Map();
  presses = new Map();
  glinting = new WeakMap();
  try {
    return fn();
  } finally {
    [orbits, presses, glinting] = kept;
  }
}

/** How much of its colour a ball's corner shows, of 256, where its normal
    meets the light at `square` 4096ths of a whole. */
export const lightShare = (light, square) =>
  Math.min(
    255,
    Math.floor(
      (light.base * (light.background + Math.floor((light.colour * square) / 4096))) / 4096,
    ),
  );
