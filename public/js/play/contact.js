// The ball's contact with what stands about it: the pickups within reach of its centre are taken,
// each type by its own case, over the cells about the ball in the game's order.
import { FACE_NORMAL, cellKey, TYPE } from "../format/lattice.js";
import { LAST_KEY, layHeading, TANGENT } from "../viewer/data.js";
import { faceAxes, orbit, pose } from "../viewer/motion.js";
import { cellOf } from "./ball.js";
import { die } from "./hazards.js";
import { drawnAt, took } from "./world.js";

const add = (p, v, k = 1) => p.map((c, i) => c + v[i] * k);
const squared = (a, b) => a.reduce((sum, c, i) => sum + (c - b[i]) ** 2, 0);

/** Where the thing stands this frame, bobbing or circling as the game's draw steps it, and the form
    it shows. */
function placeOf(live, p) {
  const { motion } = live.tables;
  const entry = motion.types[String(p.m.type)];
  const n = FACE_NORMAL[p.m.face];
  const frame = drawnAt(live);
  let at = p.at;
  let form = null;
  if (entry.bob) at = add(at, n, pose(motion, entry, p.m, frame, p.phase).bob);
  if (entry.orbit) {
    const round = orbit(motion, entry, p.slot, frame, p.phase, 0, live.world.orbits);
    const axes = faceAxes(n, layHeading(p.m) ?? TANGENT[p.m.face]);
    at = at.map((c, i) => c + axes[i][0] * round.offset[0] + axes[i][1] * round.offset[1]);
    form = round.form;
  }
  return { at, form };
}

/** The count a thing that turns the clock turns it from and the seconds and points it scores by:
    the release's rules' where they name the hourglass, else its type's own. */
const glassOf = (t, rules) =>
  rules?.hourglass ?? { from: t.clock.from, second: t.clock.second, points: t.points };

function take(live, p, at, out) {
  const w = live.words;
  const { m, take: t } = p;
  const entry = live.tables.motion.types[String(m.type)];
  took(live.world, p.slot);
  let points = p.points;
  let turned = null;
  if (t.clock) {
    const glass = glassOf(t, live.tables.rules);
    turned = { from: w.clock, to: glass.from - w.clock };
    w.clock = turned.to;
    points =
      glass.points === null || glass.second === null
        ? 0
        : glass.points * Math.trunc(w.clock / glass.second);
  }
  w.score += points;
  if (t.fruit) w.fruit |= t.fruit;
  out.push({ took: { key: p.key, face: m.face, type: m.type, variant: m.variant, points, at } });
  if (turned) out.push({ clock: turned });
  if (m.type === TYPE.KEY) {
    w.keys -= 1;
    out.push({ keys: { left: w.keys } });
    if (w.keys === 0) {
      live.circuits.flip(LAST_KEY, drawnAt(live));
      out.push({ opened: {} });
    }
  }
  if (entry.lasts) {
    w.pills[m.type] = entry.lasts.word;
    out.push({ pill: { type: m.type, frames: entry.lasts.word } });
  }
}

/** The walk over the cells about the ball: a pickup still on its face is taken where its place
    lies within its reach of the ball's centre, or, where it shows a hazard's form,
    catches the ball as a captivator does; the cells about a ball riding a platform are the
    platform's own cells, which hold nothing to take. */
export function contact(live, out) {
  const b = live.ball;
  if (b.riding) return;
  const world = live.world;
  const { types } = live.tables.motion;
  const first = add(add(add(cellOf(b), b.n, -1), b.h, -1), b.s);
  for (let up = 0; up < 3; up++)
    for (let on = 0; on < 3; on++)
      for (let over = 0; over < 3; over++) {
        const cell = add(add(add(first, b.n, up), b.h, on), b.s, -over);
        const key = cellKey(...cell);
        for (let face = 0; face < FACE_NORMAL.length; face++) {
          const p = world.pickups.get(`${key}/${face}`);
          if (!p || world.taken.has(p.slot)) continue;
          const { at, form } = placeOf(live, p);
          if (squared(b.pos, at) >= p.take.reach ** 2 + b.radius ** 2) continue;
          const harm = types[String(p.m.type)].harm;
          if (harm?.form !== undefined && form === harm.form)
            die(live, out, "captivator", { freeze: true, mark: true, type: p.m.type });
          else take(live, p, at, out);
        }
      }
}
