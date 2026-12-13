import {
  state,
  BLOCK,
  project,
  facing,
  facingAt,
  beyond,
  clipFace,
  facePieces,
  scaleAt,
  screen,
  sliceZ,
  effectsOn,
} from "../state.js";
import { cellKey, FACE_NORMAL, KIND } from "../../format/lattice.js";
import {
  OFF_LATTICE,
  skinsTable,
  motionTable,
  kindMotion,
  modelUnit,
  blockUnits,
  shownOn,
  openFace,
} from "../data.js";
import { blockPhase, lightOn, cornersLit } from "../motion.js";
import { ballsFor } from "./things.js";
import { platformPlace, faceSkin } from "../skins.js";
import { paint, paintPieces, NEUTRAL, REACH } from "./atlas.js";

const rgb = (hex) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

const shade = (hex, f, a = 1) => {
  const c = rgb(hex);
  const t = f >= 1 ? [255, 255, 255] : [14, 19, 30];
  const k = f >= 1 ? f - 1 : 1 - f;
  const m = c.map((v, i) => Math.round(v + (t[i] - v) * k));
  return `rgba(${m[0]} ${m[1]} ${m[2]} / ${a})`;
};

// The six faces of a unit cube: outward normal, the neighbour it hides behind,
// its corners, and the number the game gives it.
export const FACES = [
  {
    n: [0, 0, 1],
    d: [0, 0, 1],
    game: 5,
    c: [
      [0, 0, 1],
      [1, 0, 1],
      [1, 1, 1],
      [0, 1, 1],
    ],
  },
  {
    n: [0, 0, -1],
    d: [0, 0, -1],
    game: 0,
    c: [
      [0, 0, 0],
      [0, 1, 0],
      [1, 1, 0],
      [1, 0, 0],
    ],
  },
  {
    n: [1, 0, 0],
    d: [1, 0, 0],
    game: 1,
    c: [
      [1, 0, 0],
      [1, 1, 0],
      [1, 1, 1],
      [1, 0, 1],
    ],
  },
  {
    n: [-1, 0, 0],
    d: [-1, 0, 0],
    game: 4,
    c: [
      [0, 0, 0],
      [0, 0, 1],
      [0, 1, 1],
      [0, 1, 0],
    ],
  },
  {
    n: [0, 1, 0],
    d: [0, 1, 0],
    game: 2,
    c: [
      [0, 1, 0],
      [0, 1, 1],
      [1, 1, 1],
      [1, 1, 0],
    ],
  },
  {
    n: [0, -1, 0],
    d: [0, -1, 0],
    game: 3,
    c: [
      [0, 0, 0],
      [1, 0, 0],
      [1, 0, 1],
      [0, 0, 1],
    ],
  },
];

const LIGHT = (() => {
  const v = [0.35, -0.55, -0.78];
  const m = Math.hypot(...v);
  return v.map((x) => x / m);
})();

const lit = FACES.map((f) => {
  const d = f.n[0] * LIGHT[0] + f.n[1] * LIGHT[1] + f.n[2] * LIGHT[2];
  return 0.5 + 0.75 * (0.5 + 0.5 * d);
});

// The shipped shade a face wears where the world's table gives none.
const SHADE = FACES.map((f) =>
  f.n[2] < 0 ? 2 : f.n[2] > 0 ? 0 : f.n[0] > 0 || f.n[1] < 0 ? 1 : 0,
);
export const shadeOf = (i, world) => skinsTable()?.shade[world]?.[FACES[i].game] ?? SHADE[i];

/** Whether a block of `kind` builds no face toward the neighbour `nb`. The
    game stands a plain block at a beam's ends before it builds a face, so an
    end hides like one. */
function hiddenBehind(kind, nb, idx) {
  const hides = skinsTable()?.hides;
  if (!hides || kind === undefined) return true;
  const theirs = kindOf(nb, idx, cellKey(nb.x, nb.y, nb.z));
  return (hides.kinds[String(kind)] ?? hides.other).includes(
    theirs === KIND.LASER ? KIND.PLAIN : theirs,
  );
}

// The break makes the faces toward a breaking block active, a platform's faces apart.
const shownToward = (idx, nb, kind) =>
  kind !== KIND.PLATFORM && !!idx.breaking?.has(cellKey(nb.x, nb.y, nb.z));

/** Whether the face `f` of the block at `c` is left out behind its neighbour. */
function hidden(c, idx, f, kind) {
  if (c.size !== undefined) return false;
  const nb = idx.cells.get(cellKey(c.x + f.d[0], c.y + f.d[1], c.z + f.d[2]));
  return !!nb && nb.z >= sliceZ() && hiddenBehind(kind, nb, idx) && !shownToward(idx, nb, kind);
}

/** The cube the block at `c` is drawn as, in blocks: the unit cube at the cell, or for a cell
    carrying its `size` in the game's units the cube of that side about the cell's middle, as the
    game lays a breaking block's faces. */
export function boxOf(c, unit) {
  if (c.size === undefined) return { at: [c.x, c.y, c.z], side: 1 };
  const side = c.size / unit;
  return { at: [c.x, c.y, c.z].map((v) => v + 0.5 - side / 2), side };
}

/** The cube at `c` as the screen has it: its box in blocks, its corner's point and its side in
    pixels. */
function placed(c) {
  const box = boxOf(c, blockUnits());
  const [ox, oy] = screen(...box.at);
  return { ...box, ox, oy, s: state.cam.zoom * BLOCK * box.side };
}

/** Whether the block at a cell has face `g`, in the game's numbering, as the
    game builds it: a face hidden behind its neighbour is built all the same
    where the neighbour is a kind it leaves the face unseen behind, and every
    face of a crumbling block is, unseen until the block breaks. */
export function hasFace(idx, c, g) {
  const n = FACE_NORMAL[g];
  const nb = idx.cells.get(cellKey(c.x + n[0], c.y + n[1], c.z + n[2]));
  const kind = kindOf(c, idx, cellKey(c.x, c.y, c.z));
  if (kind === KIND.CRUMBLING || !nb || !hiddenBehind(kind, nb, idx)) return true;
  const hides = skinsTable().hides;
  const unseen = !(String(kind) in hides.kinds) && hides.unseen;
  return !!unseen && unseen.includes(kindOf(nb, idx, cellKey(nb.x, nb.y, nb.z)));
}

/** A face whose `skin(i)` is null is left undrawn, and one with no skin is
    filled with `colour(i)`. A face toward a block that hides it is left out
    unless that block is breaking up, and a breaking block's own faces are
    drawn whole as it shrinks. */
export function cube(g, c, idx, colour, edge, alpha, skin, kind) {
  if (state.lens) {
    lensCube(g, c, idx, colour, edge, alpha, skin, kind);
    return;
  }
  const { at, side, ox, oy, s } = placed(c);
  for (let i = 0; i < FACES.length; i++) {
    const f = FACES[i];
    if (!facing(f.n) || hidden(c, idx, f, kind)) continue;
    const sk = skin ? skin(i) : undefined;
    if (sk === null) continue;
    const pts = f.c.map(([dx, dy, dz]) => {
      const [px, py] = project(dx, dy, dz);
      return [ox + px * s, oy + py * s];
    });
    g.beginPath();
    pts.forEach(([x, y], k) => (k ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    if (sk) {
      const corners = sk.corners.map(([dx, dy, dz]) =>
        screen(at[0] + dx * side, at[1] + dy * side, at[2] + dz * side),
      );
      g.save();
      g.clip();
      paint(g, corners, sk, shadeOf(i, sk.world), alpha);
      g.restore();
    } else {
      g.fillStyle = colour ? colour(i) : edge;
      g.fill();
    }
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1;
      g.stroke();
    }
  }
}

/** The world points of each face of the cube at `c`, in the order of `FACES`. */
function cornersOf(c) {
  const { at, side } = boxOf(c, blockUnits());
  const point = ([dx, dy, dz]) => [at[0] + dx * side, at[1] + dy * side, at[2] + dz * side];
  return FACES.map((f) => f.c.map(point));
}

const pathOf = (pts) => {
  const path = new Path2D();
  pts.forEach(([x, y], k) => (k ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
};

/** The part of a canvas that shows, in the units its transform `base` draws it in, `REACH` wider;
    null under a turned transform. */
function canvasArea([a, b, c, d, e, f], canvas) {
  if (b || c) return null;
  return {
    x0: -e / a - REACH,
    y0: -f / d - REACH,
    x1: (canvas.width - e) / a + REACH,
    y1: (canvas.height - f) / d + REACH,
  };
}

/** `cube` under a lens: each face turned to the eye, cut at the near plane, its texture in pieces,
    none off the canvas and none the eye skims. */
function lensCube(g, c, idx, colour, edge, alpha, skin, kind) {
  const { at, side } = boxOf(c, blockUnits());
  const point = ([dx, dy, dz]) => [at[0] + dx * side, at[1] + dy * side, at[2] + dz * side];
  const m = g.getTransform();
  const base = [m.a, m.b, m.c, m.d, m.e, m.f];
  const area = canvasArea(base, g.canvas);
  for (let i = 0; i < FACES.length; i++) {
    const f = FACES[i];
    const [x, y, z] = f.c[0];
    if (!facingAt(f.n, at[0] + x * side, at[1] + y * side, at[2] + z * side)) continue;
    if (hidden(c, idx, f, kind)) continue;
    const sk = skin ? skin(i) : undefined;
    if (sk === null) continue;
    const pts = clipFace(f.n, f.c.map(point));
    if (!pts || (area && beyond(pts, area))) continue;
    const path = sk && !edge ? null : pathOf(pts);
    if (sk) {
      const [c0, c1, c2] = sk.corners.map(point);
      const pieces = facePieces(c0, c1, c2, area);
      paintPieces(g, pts, pieces, sk, shadeOf(i, sk.world), alpha, base);
    } else {
      g.fillStyle = colour ? colour(i) : edge;
      g.fill(path);
    }
    if (edge) {
      g.strokeStyle = edge;
      g.lineWidth = 1;
      g.stroke(path);
    }
  }
}

/** The faces of the cube at `c` turned to the eye, cut at the near plane, none the eye skims, and
    given the index, those the frame draws. */
function lensFaces(c, idx = null) {
  const faces = cornersOf(c);
  const kind = idx && kindAt(c, idx);
  return FACES.flatMap((f, i) => {
    if (!facingAt(f.n, ...faces[i][0]) || (idx && hidden(c, idx, f, kind))) return [];
    const pts = clipFace(f.n, faces[i]);
    return pts ? [{ f, pts }] : [];
  });
}

/** Paint the cube at `c` one colour for the pick, under a lens without the faces the frame leaves
    out. */
export function pickCube(g, c, idx, colour) {
  if (state.lens) lensCube(g, c, idx, () => colour, null, 1, null, kindAt(c, idx));
  else cube(g, c, { cells: new Map() }, () => colour, null, 1, null);
}

function kindTint(tint, kind) {
  const c = rgb(tint);
  const k = 0.16 * (Math.min(kind, state.data.styles - 1) / Math.max(1, state.data.styles - 1));
  return (
    "#" +
    c
      .map((n) =>
        Math.round(n * (1 - k) + 232 * k)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

export const litFace = (colour, i) => shade(colour, lit[i]);

export const flatFace = (tint, kind, i) => litFace(kindTint(tint, kind), i);

// How a kind of block reads without its textures, and with them, where only a
// block not there to be stood on keeps its broken outline.
const LOOK = {
  [KIND.FIRE]: { wash: "rgba(255 70 30 / 0.45)" },
  [KIND.ICE]: { wash: "rgba(160 225 255 / 0.45)" },
  [KIND.INVISIBLE]: { alpha: 0.35, dash: [3, 3] },
  [KIND.CRUMBLING]: { wash: "rgba(0 0 0 / 0.3)", dash: [6, 3] },
  [KIND.VANISHING]: { alpha: 0.2, dash: [2, 4] },
};
export const SKINNED_LOOK = {
  [KIND.INVISIBLE]: { alpha: 0.7, dash: [3, 3] },
  [KIND.VANISHING]: { alpha: 0.2, dash: [2, 4] },
};
const GLASS_FACE = 0.5;
// The kinds the game builds on a path of their own, which a hidden level's
// glass leaves out.
const UNGLAZED = new Set([KIND.INVISIBLE, KIND.VANISHING]);
const TRANSLUCENT = 4;
const FADING = 0.6;

/** Held still, a vanishing block looks as it does when it starts to go. */
function vanishingLook(r, frame, skinned) {
  if (!state.show.motion) return { alpha: FADING };
  const { state: step, level } = blockPhase(kindMotion(KIND.VANISHING), r, frame);
  if (step === 0) return (skinned ? SKINNED_LOOK : LOOK)[KIND.VANISHING];
  const k = Math.abs(level - NEUTRAL) / NEUTRAL;
  const wash = level > NEUTRAL ? `rgba(255 255 255 / ${0.8 * k})` : `rgba(0 0 0 / ${0.8 * k})`;
  return { alpha: step >= TRANSLUCENT ? FADING : 1, wash };
}

// A device's light on a face comes in the order of the texture's first turn,
// and is added to the face's colour as the game adds it, a channel that passes
// what it can hold standing at the most it can.
function deviceLight(sums, sk, g, skins) {
  const first = skins.corners[g][0];
  const base = sk.colour ?? [NEUTRAL, NEUTRAL, NEUTRAL];
  return skins.corners[g][sk.turn].map((corner) => {
    const k = first.findIndex((f) => f.every((v, i) => v === corner[i]));
    return sums[k].map((v, ch) => Math.max(0, Math.min(254, (base[ch] & ~1) + v) - base[ch]));
  });
}

const peak = (skins) => Array(3).fill(Math.max(...skins.cycles.invisible.level));

// Near the ball an invisible face is lit corner by corner as the game lights
// it. With the invisible blocks shown, the map's look fills in what the light
// leaves dark; without, a face the light leaves dark is not drawn, as in the
// game. Where the level turns the light round, a face the light reaches is
// drawn as the game draws it there instead. While the frame says every
// invisible block is seen, nothing is lit and every face keeps the look. The
// light returned is that of the level, or null where the kind has none, and is kept
// by the motion table it is read from.
const lights = new WeakMap();
function lightUp(sk, l, home, face, corners) {
  const entry = kindMotion(KIND.INVISIBLE)?.light;
  if (!entry) return null;
  const table = motionTable();
  let kept = lights.get(table);
  if (!kept) lights.set(table, (kept = new WeakMap()));
  if (!kept.has(l)) kept.set(l, lightOn(entry, l));
  const light = kept.get(l);
  const block = 1 / modelUnit();
  const cell = [home.x, home.y, home.z];
  const at = corners.map((c) => c.map((v, i) => (cell[i] + v) * block));
  const levels = cornersLit(light, ballsFor(l, face), cell, at, block);
  if (!levels || (!light.turned && !levels.some(Boolean))) return light;
  sk.shaded = levels;
  sk.fill = !light.turned;
  return light;
}

function kindOf(c, idx, key) {
  if (c.v === OFF_LATTICE) return 0;
  if (c.v < state.data.firstRecord) return c.v;
  return idx.records.get(key)?.[0]?.kind ?? 0;
}

const kindAt = (c, idx) => {
  const home = c.home || c;
  return kindOf(c, idx, cellKey(home.x, home.y, home.z));
};

/** Returns whether the block changes by the next frame. */
export function drawBlock(ctx, c, home, key, ghost, sel, hov, scene) {
  const { l, idx, tint, skins, atlas, look, frame, effect, edges, lights, seeing } = scene;
  let live = false;
  const kind = kindOf(c, idx, key);
  const rec = c.v >= state.data.firstRecord ? idx.records.get(key)?.[0] : null;
  let style = (atlas ? SKINNED_LOOK : LOOK)[kind] || {};
  if (kind === KIND.VANISHING && kindMotion(kind)) {
    live = true;
    style = vanishingLook(rec, frame, !!atlas);
  }
  const base = kindTint(tint, kind);
  const boost = sel ? 0.22 : hov ? 0.12 : 0;
  const glass = look?.glass && !UNGLAZED.has(kind) ? GLASS_FACE : 1;
  const a = (ghost ? 0.16 : 1) * (style.alpha ?? 1) * glass;
  let skin = null;
  if (atlas) {
    const place = c.k !== undefined && rec?.kind === KIND.PLATFORM ? platformPlace(rec, c.k) : null;
    const still = place ? { ...home, [place.axis]: home[place.axis] + c.k } : home;
    const plates = idx.plates.get(key);
    const shown = rec && shownOn(rec, idx.markers.get(key));
    const mark = idx.marked?.get(key);
    skin = (i) => {
      const g = FACES[i].game;
      const plate = plates?.get(g);
      // a mark's age in frames, past any fade while the effects are off
      const marked =
        mark === undefined ? !!shown && openFace(shown, g) : effectsOn() ? frame - mark : Infinity;
      const sk = faceSkin(skins, look, still, g, kind, shown, effect, place, plate, marked);
      if (sk?.live) live = true;
      if (sk && kind === KIND.INVISIBLE) {
        const filled = seeing || state.show.invisible;
        if (!effectsOn()) sk.colour = peak(skins);
        const light =
          seeing || (filled && !effectsOn())
            ? null
            : lightUp(sk, l, home, g, skins.corners[g][sk.turn]);
        if (!filled && light && !sk.shaded && !light.turned) return null;
        if (!filled && light) sk.fill = false;
      }
      const added = !place && lights?.get(`${key}/${g}`);
      if (sk && added && !sk.add) sk.glow = deviceLight(added, sk, g, skins);
      if (!sk) return sk;
      sk.atlas = atlas;
      sk.world = l.theme;
      sk.corners = skins.corners[g][sk.turn];
      return sk;
    };
  }
  cube(
    ctx,
    c,
    idx,
    (i) => shade(base, lit[i] + boost, a),
    edges ? `rgba(9 13 20 / ${0.55 * a})` : null,
    a,
    skin,
    kind,
  );
  if (style.wash) cube(ctx, c, idx, () => style.wash, null, a, null, kind);
  if (style.dash && !ghost && state.show.outlines)
    outline(ctx, c, idx, "rgba(232 238 251 / 0.7)", style.dash);
  if (skin && (sel || hov)) {
    const glow = `rgba(255 255 255 / ${sel ? 0.22 : 0.12})`;
    cube(ctx, c, idx, () => glow, null, a, null, kind);
  }
  return live;
}

const inside = (pts, x, y) => {
  const sides = pts.map(([ax, ay], i) => {
    const [bx, by] = pts[(i + 1) % pts.length];
    return Math.sign((bx - ax) * (y - ay) - (by - ay) * (x - ax));
  });
  return !sides.includes(1) || !sides.includes(-1);
};

const pointsOf = (f, ox, oy, s) =>
  f.c.map(([dx, dy, dz]) => {
    const [px, py] = project(dx, dy, dz);
    return [ox + px * s, oy + py * s];
  });

/** The screen points of a face of the cube at `c`, by the game's number, none where a lens leaves
    the face out. */
export function facePoints(c, game) {
  if (state.lens) {
    const i = FACES.findIndex((f) => f.game === game);
    return clipFace(FACES[i].n, cornersOf(c)[i]) ?? [];
  }
  const { ox, oy, s } = placed(c);
  return pointsOf(
    FACES.find((f) => f.game === game),
    ox,
    oy,
    s,
  );
}

/** The game's number of the face of the block at `c` that the point lies on,
    among the faces turned to the camera, or null where none covers it; under
    a lens, given the index, among the faces the frame draws. */
export function faceAt(c, x, y, idx = null) {
  if (state.lens) return lensFaces(c, idx).find(({ pts }) => inside(pts, x, y))?.f.game ?? null;
  const { ox, oy, s } = placed(c);
  for (const f of FACES) {
    if (!facing(f.n)) continue;
    if (inside(pointsOf(f, ox, oy, s), x, y)) return f.game;
  }
  return null;
}

export const covers = (c, x, y, idx = null) => faceAt(c, x, y, idx) !== null;

export function outlineStroke(ctx, colour, dash = [], zoom = state.cam.zoom) {
  ctx.strokeStyle = colour;
  ctx.lineWidth = 1.6;
  ctx.setLineDash(dash.map((d) => d * Math.max(0.5, zoom)));
}

export function outline(ctx, c, idx, colour, dash = []) {
  ctx.save();
  if (state.lens) {
    outlineStroke(ctx, colour, dash, scaleAt(c.x + 0.5, c.y + 0.5, c.z + 0.5) / BLOCK);
    for (const { pts } of lensFaces(c)) ctx.stroke(pathOf(pts));
    ctx.restore();
    return;
  }
  outlineStroke(ctx, colour, dash);
  const { ox, oy, s } = placed(c);
  for (const f of FACES) {
    if (!facing(f.n)) continue;
    ctx.beginPath();
    pointsOf(f, ox, oy, s).forEach(([x, y], k) => {
      if (k) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    });
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}
