import assert from "node:assert/strict";
import { objects } from "./fixtures.js";
import { cellKey } from "../../public/js/format/lattice.js";
import { probeOf } from "../../public/js/viewer/walk.js";
import { FALL, PAD, REST, ballAt, heightOf, moving, step } from "../../public/js/play/ball.js";

export const table = objects.motion.types[30];

export const UNIT = objects.block;

export const TURN = objects.motion.turn;

export const RULES = { table, turn: TURN, unit: UNIT, jump: objects.jump };

export const JUMPS = objects.jump;

export const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

export const nearly = (f, g) => f.forEach((v, i) => near(v, g[i], 1e-9));

/** The body aligned with the ball's frame: the side, the heading and the normal its columns. */
export const aligned = (b) => [...b.s, ...b.h, ...b.n];

/** A lattice of the cells given, probed as the planner probes a level. */
export const lattice = (...cells) =>
  probeOf({
    records: new Map(),
    cells: new Map(cells.map((c) => [cellKey(...c), { x: c[0], y: c[1], z: c[2] }])),
  });

/** A row of blocks along y at x 17, z 17, from `from` to `to`. */
export const row = (from, to, more = []) => {
  const cells = [];
  for (let y = from; y <= to; y++) cells.push([17, y, 17]);
  return lattice(...cells, ...more);
};

export const UP = [0, -1, 0];

export const TOP = 0;

/** Run `n` frames with `pad` held, collecting the events. */
export function run(b, probe, n, pad) {
  const out = [];
  for (let i = 0; i < n; i++) {
    b.pad = pad;
    out.push(...step(b, probe));
  }
  return out;
}

export const rest = (b, probe) => {
  let n = 0;
  while (moving(b) && n < 1000) {
    b.pad = 0;
    step(b, probe);
    n++;
  }
  return n;
};

export const RIDE = objects.motion.kinds["5"].ride;

export const RIDDEN = { ...RULES, ride: RIDE };

/** `lattice` with a platform whose blocks stand on the `body` cells at home, laid along one axis
    from the first, and are carried `travel()` units from them: solid where the lattice is or
    where the body stands now, and to the ball `b` while it rides the body at home alone;
    `platform` names the cells of the run `lane`, or the body's cells now where no run is given,
    with the run's axis, the first block's centre as carried and the count of blocks, and
    `carrier` names it by its key with its `step()` this frame. */
export function carried(
  lattice,
  body,
  travel,
  b,
  key = "rail",
  lane = null,
  step = () => [0, 0, 0],
) {
  const same = (a, c) => a.every((v, i) => v === c[i]);
  const axis = body.length > 1 ? body[1].findIndex((v, i) => v !== body[0][i]) : 0;
  const now = () => {
    const by = travel().map((v) => Math.floor((v + UNIT / 2) / UNIT));
    return body.map((c) => c.map((v, i) => v + by[i]));
  };
  const on = (cells, cell) => cells.some((c) => same(c, cell));
  const named = () => ({
    key,
    travel: travel(),
    axis,
    at: body[0].map((v, i) => v * UNIT + travel()[i]),
    count: body.length,
  });
  return {
    ...lattice,
    solid: (cell) => (b.riding ? on(body, cell) : lattice.solid(cell) || on(now(), cell)),
    platform: (cell) => (on(lane ?? now(), cell) ? named() : null),
    carrier: (k) => (k === key ? { ...named(), step: step() } : null),
  };
}

/** A ball with its normal out of `face`, heading `h`, let fall from `pos` over `lattice` and the
    platform whose blocks stand on `body` at home, carried `travel`, named along the run `lane`
    where one is given: the ball, its probe and each frame's events, run while it falls, for at
    most `n` frames. */
export function fallen(lattice, face, h, body, travel, pos, n = 60, lane = null) {
  const b = ballAt(RIDDEN, [17, 17, 17], face, h);
  const probe = carried(lattice, body, () => travel, b, "rail", lane);
  b.pos = pos;
  b.state = FALL;
  b.v = table.fall.start;
  const frames = [];
  for (let f = 0; f < n && b.state === FALL; f++) frames.push(run(b, probe, 1, 0));
  return { b, probe, frames };
}

/** The blocks of the platform `travelling` lays: three along x at home from (17, 15, 17). */
const BODY = [
  [17, 15, 17],
  [18, 15, 17],
  [19, 15, 17],
];

/** A ball at rest riding the block of the platform `BODY` at `x`, its middle one unless given, over
    a lattice of `cells`, by `rules`, the platform travelling `speed` a frame toward +x: the ball,
    its probe and a frame that moves the platform as the walkers do, takes a riding ball's travel
    afresh as the hazards do and runs the ball. */
export function travelling(speed, rules = RIDDEN, cells = [], x = 18) {
  const at = { travel: [0, 0, 0], step: [0, 0, 0] };
  const b = ballAt(rules, [17, 17, 17], TOP, UP);
  const probe = carried(
    lattice(...cells),
    BODY,
    () => at.travel,
    b,
    "rail",
    null,
    () => at.step,
  );
  b.pos = [x * UNIT, 15 * UNIT, 17 * UNIT - UNIT / 2 - rules.table.rolling.resume - 300];
  b.state = FALL;
  b.v = rules.table.fall.start;
  for (let f = 0; f < 60 && !b.riding; f++) run(b, probe, 1, 0);
  run(b, probe, 1, 0);
  assert.deepEqual(
    [b.riding, b.state, heightOf(b)],
    [{ key: "rail" }, REST, rules.table.rolling.resume],
  );
  const frame = (pad) => {
    at.step = [speed, 0, 0];
    at.travel = at.travel.map((v, i) => v + at.step[i]);
    if (b.riding) b.travel = at.travel;
    return run(b, probe, 1, pad);
  };
  return { b, probe, frame };
}

/** Hops off the platform `travelling` lays with Cross held, `n` of them, each to the frame it rides
    again: the frame of its hop it boards on, the height it started from and the one the board
    leaves, and how far along the run it boards from where it left, in the platform's frame. */
export function heldHops({ b, frame }, n) {
  const hops = [];
  for (let i = 0; i < n; i++) {
    const [start, from] = [heightOf(b), b.pos[0]];
    let k = 0;
    do {
      frame(PAD.cross);
      k++;
    } while (!b.riding && k < 40);
    hops.push({ k, start, height: heightOf(b), along: b.pos[0] - from });
  }
  return hops;
}
