import {
  state,
  BLOCK,
  NEAR,
  depth,
  facing,
  facingAt,
  keyAt,
  screen,
  sliceZ,
  sortKey,
  viewTo,
} from "../state.js";
import { cellKey, FACE_NORMAL, KIND } from "../../format/lattice.js";
import { motionOf, platformCells } from "../data.js";
import { under } from "../travel.js";
import { drawBeams } from "./beams.js";
import { drawBlock, outline } from "./blocks.js";
import { drawRails } from "./overlays.js";
import { drawThing, quietAmongModels } from "./things.js";

/** Whether a face of the cell `c` turns away from the view, which under a lens depends on where the
    face stands. */
export const away = (face, c) => {
  if (face === null || face === undefined) return false;
  const n = FACE_NORMAL[face];
  if (!state.lens) return !facing(n);
  return !facingAt(n, c.x + 0.5 + n[0] / 2, c.y + 0.5 + n[1] / 2, c.z + 0.5 + n[2] / 2);
};

/** What to draw, back to front. */
export function visible(idx, moving) {
  const out = [];
  for (const cells of [idx.cells, idx.beamCells, idx.railCells]) {
    for (const c of cells.values()) {
      if (c.z < sliceZ() && !state.show.hidden) continue;
      const key = cellKey(c.x, c.y, c.z);
      const r = c.v >= state.data.firstRecord ? idx.records.get(key)?.[0] : null;
      if (r?.kind !== KIND.PLATFORM) {
        const size = cells === idx.cells ? idx.breaking?.get(key) : undefined;
        out.push(size === undefined ? c : { ...c, size });
        // A thing on a face turned away from the view sorts as the cell it
        // stands in, behind its block, so the block hides only what it covers.
        if (cells !== idx.cells) continue;
        for (const m of idx.markers.get(key) || []) {
          if (state.lens ? m.face === null || m.face === undefined : !away(m.face)) continue;
          const n = FACE_NORMAL[m.face];
          const d = sortKey(c.x + n[0], c.y + n[1], c.z + n[2]);
          const e = { x: c.x + n[0], y: c.y + n[1], z: c.z + n[2], d: d + 1e-6, home: c, mark: m };
          if (state.lens) e.tie = keyAt(...[c.x, c.y, c.z].map((v, i) => v + 0.5 + n[i] / 2));
          out.push(e);
        }
        continue;
      }
      const offset = moving?.get(`${key}/null`)?.offset || [0, 0, 0];
      platformCells(r).forEach(([x, y, z], k) =>
        out.push({
          ...c,
          x: x + offset[0],
          y: y + offset[1],
          z: z + offset[2],
          home: c,
          k,
          body: [x, y, z],
        }),
      );
    }
  }
  // A travelling thing sorts just in front of the nearest block it stands
  // over, so neither the block it leaves nor the one it rolls onto paints over
  // it. On a face turned away from the view it sorts behind the furthest, so
  // every block it stands over comes in front. One that hands the frame a
  // depth of its own sorts at that.
  if (moving) {
    for (const going of moving.values()) {
      const { w, offset } = going;
      if (w.face === undefined) continue;
      const at = [w.c.x, w.c.y, w.c.z].map((v, i) => v + 0.5 + offset[i]);
      const e = {
        x: at[0],
        y: at[1],
        z: at[2],
        d: going.depth ?? sortDepth(idx, w, offset),
        home: w.c,
        thing: going,
      };
      if (state.lens) e.tie = keyAt(...at);
      out.push(e);
    }
  }
  // under a lens things that sort as one cell are drawn further first, by the points they stand at
  if (state.lens) {
    const keyed = out.map((e) => [e.d ?? sortKey(e.x, e.y, e.z), e.tie ?? 0, e]);
    keyed.sort((a, b) => b[0] - a[0] || b[1] - a[1]);
    return keyed.map(([, , e]) => e);
  }
  const far = (e) => e.d ?? depth(e.x, e.y, e.z);
  out.sort((a, b) => far(b) - far(a));
  return out;
}

function sortDepth(idx, w, offset) {
  const cells = under(w, offset);
  const blocks = cells.filter((c) => idx.cells.has(cellKey(...c)));
  // over no block, it sorts as if one were under its middle
  const stood = blocks.length ? blocks : cells.slice(0, 1);
  if (state.lens) {
    // the cells it stands in, over the blocks its footprint overlaps, and never one a block fills
    const n = FACE_NORMAL[w.face];
    const home = [w.c.x, w.c.y, w.c.z];
    const at = home.map((v, i) => v + 0.5 + offset[i]);
    const overlaps = (c) => c.every((v, i) => n[i] || Math.abs(v + 0.5 - at[i]) < 1 - 1e-6);
    const up = (c) => c.map((v, i) => (v === home[i] ? v + n[i] : v));
    const open = stood
      .filter(overlaps)
      .map(up)
      .filter((c) => !idx.cells.has(cellKey(...c)));
    const ins = (open.length ? open : [up(cells[0])]).map((c) => sortKey(...c));
    const [x, y, z] = cells[0];
    return away(w.face, { x, y, z }) ? Math.max(...ins) + 1e-6 : Math.min(...ins) - 1e-6;
  }
  const below = stood.map((c) => depth(...c));
  return away(w.face)
    ? Math.max(...below) + depth(...FACE_NORMAL[w.face]) + 1e-6
    : Math.min(...below) - 1e-6;
}

/** Whether a block at the projected corner can reach into the area, which a
    whole cube about its corner is well within twice its side of. */
export function reaches([px, py], area) {
  const r = BLOCK * state.cam.zoom * 2;
  return px >= area.x0 - r && px <= area.x1 + r && py >= area.y0 - r && py <= area.y1 + r;
}

/** The reach about a cell's middle that holds its block and what stands on it, in blocks. */
export const HOLDS = 1.5;
// the offsets of the middle in hand
const off = [0, 0];

// whether a sphere of `HOLDS` stands clear of the plane through a lens's eye and a side of the area
const clear = (inside, side, p, scale) =>
  inside < 0 && inside * inside > HOLDS * HOLDS * (scale * scale + side * side * p * p);

/** Whether the cell at `c` can reach into the area, under a lens by a sphere about its middle,
    where a travelling thing stands already. */
export function inView(c, area) {
  if (!state.lens) return reaches(screen(c.x, c.y, c.z), area);
  const half = c.thing ? 0 : 0.5;
  const w = viewTo(off, 0, c.x + half, c.y + half, c.z + half);
  const { p, dy } = state.lens;
  if (w + HOLDS * p < p * NEAR) return false;
  if (w - HOLDS * p <= p * NEAR) return true;
  // the middle and each side off the lens's middle, in pixels at the target's depth
  const scale = state.cam.zoom * BLOCK;
  const x = off[0] * scale;
  const y = off[1] * scale;
  const left = area.x0 - state.view.w / 2;
  const right = area.x1 - state.view.w / 2;
  const top = area.y0 - state.view.h / 2 - dy;
  const bottom = area.y1 - state.view.h / 2 - dy;
  return !(
    clear(x - left * w, left, p, scale) ||
    clear(right * w - x, right, p, scale) ||
    clear(y - top * w, top, p, scale) ||
    clear(bottom * w - y, bottom, p, scale)
  );
}

/** Paint `cells` in their order where they reach into `view`, each block with
    what stands on it and the block and cell hooks run on it, the block `chosen`
    showing what stands on its turned-away faces: `live` says whether anything
    drawn is moving, and `through` is what is to show through the blocks, each
    entry the arguments of its `drawThing`. */
export function paintCells(
  ctx,
  scene,
  cells,
  {
    view,
    moving = null,
    hooks = { block: [], cell: [] },
    chosen,
    selectedKey = null,
    hoverKey = null,
  },
) {
  const { l, idx, atlas, frame, effect, bounced = frame, since } = scene;
  let live = false;
  const through = [];
  const put = (...t) => {
    if (drawThing(ctx, ...t)) live = true;
    const [m, , , , home, going] = t;
    const covered =
      away(m.face, home) && (state.show.through || cellKey(home.x, home.y, home.z) === chosen);
    if (going?.through) through.push([...t.slice(0, 5), { ...going, shadow: false }, since]);
    else if (covered) through.push(t);
  };
  const mark = (m, c, home, key) => {
    if (moving?.has(`${key}/${m.face}`)) return;
    if (state.show.models && quietAmongModels(m, !!atlas, key === chosen)) return;
    put(m, c, l, motionOf(m)?.bounce ? bounced : frame, home, null, since);
  };

  for (const c of cells) {
    if (!inView(c, view)) continue;
    const home = c.home || c;
    const ghost = home.z < sliceZ();
    if (c.beams) {
      if (drawBeams(ctx, c, ghost, effect)) live = true;
      continue;
    }
    if (c.rails) {
      if (state.show.outlines) drawRails(ctx, c, ghost, moving);
      continue;
    }
    if (c.thing) {
      if (state.show.objects && !ghost) put(c.thing.w.m, home, l, frame, home, c.thing, since);
      continue;
    }
    const key = cellKey(home.x, home.y, home.z);
    if (c.mark) {
      if (state.show.objects && !ghost) mark(c.mark, home, home, key);
      continue;
    }
    const sel = selectedKey === key;
    const hov = hoverKey === key;
    if (drawBlock(ctx, c, home, key, ghost, sel, hov, scene)) live = true;
    for (const fn of hooks.block) fn(ctx, c, home, key, ghost, scene);

    if (state.show.objects && !ghost && !c.k) {
      for (const m of idx.markers.get(key) || [])
        if (state.lens ? m.face === null || m.face === undefined : !away(m.face))
          mark(m, c, home, key);
    }
    if (sel || hov) outline(ctx, c, idx, sel ? "#ffffff" : "#ffffffb0");
    for (const fn of hooks.cell) fn(ctx, c, home, key, ghost, scene);
  }
  return { live, through };
}
