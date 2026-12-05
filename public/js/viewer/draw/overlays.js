import {
  state,
  BLOCK,
  clipPolygon,
  clipSegment,
  inFront,
  scaleAt,
  screen,
  viewW,
} from "../state.js";
import { cellKey, FACE_NORMAL } from "../../format/lattice.js";
import { startsOf, markerHeading, cross, viewInPlay } from "../data.js";
import { bow, arrow } from "./arrow.js";

/** The least depth before a lens's eye that a mark takes its scale from, in blocks. */
export const MARK_NEAREST = 1 / 2;

/** The divisor a mark at a point takes its scale by: the point's own under a lens, and no smaller
    than at the least depth; 1 without a lens. */
export function markW(x, y, z) {
  const { lens } = state;
  return lens ? Math.max(viewW(x, y, z), lens.p * MARK_NEAREST) : 1;
}

// A route is drawn a cell at a time, its dashes carried across the cells so it
// reads as one line, and left out inside the platform's own blocks wherever
// they have got to.
export function drawRails(ctx, c, ghost, moving) {
  const { lens } = state;
  // the divisor at the cell's middle, and no smaller than at the least depth
  const w = lens ? Math.max(viewW(c.x + 0.5, c.y + 0.5, c.z + 0.5), lens.p * MARK_NEAREST) : 1;
  const zoom = state.cam.zoom / w;
  for (const { a, b, axis, cell, length } of c.rails) {
    const lo = Math.min(a[axis], b[axis]) + 0.5;
    const hi = Math.max(a[axis], b[axis]) + 0.5;
    const at = (v) => {
      const p = [c.x + 0.5, c.y + 0.5, c.z + 0.5];
      p[axis] = v;
      return p;
    };
    const offset = moving?.get(`${cellKey(...cell)}/null`)?.offset ?? [0, 0, 0];
    const near = cell[axis] + offset[axis];
    const far = near + length;
    const t = [c.x, c.y, c.z][axis];
    const from = Math.max(t, lo);
    const to = Math.min(t + 1, hi);
    let block;
    if (lens) block = (state.cam.zoom * BLOCK) / w;
    else {
      const [p, q] = [screen(...at(lo)), screen(...at(lo + 1))];
      block = Math.hypot(q[0] - p[0], q[1] - p[1]);
    }
    ctx.save();
    ctx.strokeStyle = "rgba(232 238 251 / 0.5)";
    ctx.globalAlpha = ghost ? 0.16 : 1;
    ctx.lineWidth = Math.max(1, 1.5 * zoom);
    ctx.setLineDash([2 * zoom, 5 * zoom]);
    for (const [s, e] of [
      [from, Math.min(to, near)],
      [Math.max(from, far), to],
    ]) {
      if (e <= s) continue;
      ctx.lineDashOffset = (s - lo) * block;
      const seg = clipSegment(at(s), at(e));
      if (!seg) continue;
      const [u, v] = seg;
      ctx.beginPath();
      ctx.moveTo(u[0], u[1]);
      ctx.lineTo(v[0], v[1]);
      ctx.stroke();
    }
    ctx.restore();
  }
}

const LINK_HOVER = 0.3;
const LINK_RIM = "rgba(9 13 20 / 0.8)";
export function drawLink(ctx, from, to, colour, dark) {
  const at = (c) => {
    const n = FACE_NORMAL[c.face];
    return [c.x, c.y, c.z].map((v, i) => v + 0.5 + n[i] * (0.5 + LINK_HOVER));
  };
  const [a, b] = [at(from), at(to)];
  if (!inFront(...a) || !inFront(...b)) return;
  const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
  const block = state.lens ? scaleAt(...a) : state.cam.zoom * BLOCK;
  const width = clamp(block / 16, 1.75, 3);
  const head = clamp(block / 3, 9, 15);
  const curve = bow(...screen(...a), ...screen(...b), { min: 2 * head, loop: 3 * head });
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const [ink, rim] of [
    [LINK_RIM, 3],
    [colour, 0],
  ]) {
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineWidth = width + rim;
    ctx.setLineDash(dark ? [2 * width, 4 * width] : []);
    arrow(ctx, curve, head);
    if (rim) ctx.stroke();
  }
  ctx.restore();
}

export function label(ctx, text, x, y, colour) {
  ctx.font = "11px ui-sans-serif, system-ui, sans-serif";
  ctx.lineJoin = "round";
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(9 13 20 / 0.85)";
  ctx.strokeText(text, x, y);
  ctx.fillStyle = colour;
  ctx.fillText(text, x, y);
}

// The ball's centre stands a radius off its face, in blocks.
const RADIUS = 100 / 512;

const along = (p, ...terms) => terms.reduce((q, [k, v]) => q.map((c, i) => c + k * v[i]), p);

/** Where the game's camera rests behind the ball on its start, and the corners
    of what it sees at the depth of the ball's centre. */
export function startCamera(l) {
  const start = startsOf(l).at(-1);
  const heading = start && markerHeading(start);
  if (!heading) return null;
  const view = viewInPlay();
  const up = FACE_NORMAL[start.face];
  const right = cross(heading, up);
  const pitch = view.pitch * 2 * Math.PI;
  const [c, s] = [Math.cos(pitch), Math.sin(pitch)];
  const ahead = along([0, 0, 0], [c, heading], [-s, up]);
  const down = along([0, 0, 0], [-c, up], [-s, heading]);
  const centre = along([start.x + 0.5, start.y + 0.5, start.z + 0.5], [0.5 + RADIUS, up]);
  const eye = along(centre, [-view.ahead, ahead], [-view.below, down]);
  const sees = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([x, y]) =>
    along(
      eye,
      [view.ahead, ahead],
      [x * view.ahead * view.halfWide, right],
      [y * view.ahead * view.halfHigh, down],
    ),
  );
  return { eye, sees };
}

export function drawCamera(ctx, l) {
  const camera = startCamera(l);
  if (!camera) return;
  const corners = clipPolygon(camera.sees);
  const rays = camera.sees.map((p) => clipSegment(camera.eye, p)).filter(Boolean);
  const colour = "#ffcf6f";
  ctx.save();
  ctx.strokeStyle = colour;
  ctx.fillStyle = colour;
  ctx.lineWidth = 1.5;
  if (corners) {
    ctx.globalAlpha = 0.12;
    ctx.beginPath();
    corners.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.stroke();
  }
  ctx.beginPath();
  for (const [[ex, ey], [x, y]] of rays) {
    ctx.moveTo(ex, ey);
    ctx.lineTo(x, y);
  }
  ctx.stroke();
  if (inFront(...camera.eye)) {
    const [ex, ey] = screen(...camera.eye);
    ctx.beginPath();
    ctx.arc(ex, ey, Math.max(3, 3 * (state.cam.zoom / markW(...camera.eye))), 0, 7);
    ctx.fill();
  }
  ctx.restore();
}

export function drawBase(ctx, l) {
  const [x0, y0] = l.min,
    [x1, y1, z1] = l.max;
  const z0 = z1 + 1;
  ctx.strokeStyle = "#ffffff20";
  ctx.lineWidth = 1;
  const line = (a, b) => {
    const seg = clipSegment(a, b);
    if (!seg) return;
    const [p, q] = seg;
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    ctx.lineTo(q[0], q[1]);
    ctx.stroke();
  };
  for (let x = x0; x <= x1 + 1; x++) line([x, y0, z0], [x, y1 + 1, z0]);
  for (let y = y0; y <= y1 + 1; y++) line([x0, y, z0], [x1 + 1, y, z0]);
}

export function drawScale(ctx) {
  if (state.lens) return;
  const n = 4;
  const px = 18,
    py = state.view.h - 26;
  const len = n * BLOCK * state.cam.zoom;
  ctx.strokeStyle = "#b3c0d4";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.lineTo(px + len, py);
  ctx.stroke();
  label(ctx, `${n} blocks`, px, py - 6, "#b3c0d4");
}
