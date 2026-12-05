import { state, clipPolygon, clipSegment, effectsOn } from "../state.js";
import { kindMotion, litNow, circuitColour } from "../data.js";
import { seed } from "../hash.js";
import { outlineStroke } from "./blocks.js";
import { markW } from "./overlays.js";
import { KIND } from "../../format/lattice.js";

const BLOCK = 512; // the game's units to a block
const INK = [232, 238, 251];
const DARK_DASH = [5, 3];
const DARK_ALPHA = 0.85;
const WHITE = [8, 8, 8];
const SIDES = [
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

// Each of a beam's four lines is two flat quads crossed along it and a line
// down their middle, in its circuit's channels times a level the line steps
// through on its own, from a start the map hashes where the game draws one at
// random.

/** Returns whether any stretch through the cell changes by the next frame. */
export function drawBeams(ctx, c, ghost, frame) {
  const beam = kindMotion(KIND.LASER);
  let live = false;
  for (const { ray, k } of c.beams) {
    const lit = litNow(ray);
    if (!lit && !state.show.outlines) continue;
    const [u, v] = [0, 1, 2].filter((i) => i !== ray.axis);
    const centre = [c.x + 0.5, c.y + 0.5, c.z + 0.5];
    const at = (t, du, dv) => {
      const p = [...centre];
      p[ray.axis] += t;
      p[u] += du;
      p[v] += dv;
      return p;
    };
    const reach = (beam?.reach ?? BLOCK / 2) / BLOCK;
    const ends = clipSegment(at(-reach, 0, 0), at(reach, 0, 0));
    if (!ends) continue;
    const [p, q] = ends;
    ctx.save();
    ctx.globalAlpha = ghost ? 0.16 : 1;
    if (!lit || !beam) {
      const zoom = state.cam.zoom / markW(...centre);
      if (lit) {
        ctx.strokeStyle = `rgb(${INK.join(" ")})`;
        ctx.lineWidth = Math.max(1, 1.2 * zoom);
      } else {
        outlineStroke(ctx, circuitColour(ray.colour) ?? `rgb(${INK.join(" ")})`, DARK_DASH, zoom);
        ctx.globalAlpha *= DARK_ALPHA;
        ctx.lineDashOffset = k * Math.hypot(q[0] - p[0], q[1] - p[1]);
      }
      line(ctx, p, q);
      ctx.restore();
      continue;
    }
    live = true;
    const nozzle = (beam.nozzle ?? 0) / BLOCK;
    const half = (beam.width ?? 0) / 2 / BLOCK;
    ctx.globalCompositeOperation = beam.add ? "lighter" : "source-over";
    ctx.lineWidth = 1;
    SIDES.forEach(([su, sv], n) => {
      const level = effectsOn()
        ? beam.levels[(seed(...ray.a, n) + Math.floor(frame) * beam.step) % beam.levels.length]
        : Math.max(...beam.levels);
      const colour = `rgb(${tint(beam, ray, level).join(" ")})`;
      const du = su * nozzle,
        dv = sv * nozzle;
      ctx.fillStyle = colour;
      ctx.strokeStyle = colour;
      quad(ctx, [
        at(reach, du, dv + half),
        at(reach, du, dv - half),
        at(-reach, du, dv - half),
        at(-reach, du, dv + half),
      ]);
      quad(ctx, [
        at(reach, du + half, dv),
        at(reach, du - half, dv),
        at(-reach, du - half, dv),
        at(-reach, du + half, dv),
      ]);
      const middle = clipSegment(at(-reach, du, dv), at(reach, du, dv));
      if (middle) line(ctx, ...middle);
    });
    ctx.restore();
  }
  return live;
}

const tint = (beam, ray, level) =>
  (beam.colours[ray.colour] ?? WHITE).map((m) => Math.min(255, m * level));

function line(ctx, p, q) {
  ctx.beginPath();
  ctx.moveTo(p[0], p[1]);
  ctx.lineTo(q[0], q[1]);
  ctx.stroke();
}

function quad(ctx, corners) {
  const pts = clipPolygon(corners);
  if (!pts) return;
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
}
