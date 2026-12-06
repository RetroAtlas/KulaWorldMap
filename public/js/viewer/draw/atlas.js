import { emit } from "../ui/dom.js";
import { BASE, current, releaseOf } from "../release.js";
import { RIM, outset, tileOf } from "../state.js";

// A world's atlas is one row per shade the game ships a texture pre-lit in
// and, along the row, every texture of the world in order. A disc that draws
// a world otherwise names sheets of the atlas's size, transparent but for the
// cells it changes, and its atlas of the world is the base's atlas with them drawn
// over it; each atlas is kept by disc and world, which its key names. An atlas
// that fails to land stays failed, so the level shown asks for it once, and
// warm() forgets a failed one as it passes, so a later level of the world asks
// once more; a sheet that fails is forgotten at once, so the next atlas drawn
// with it asks again.
const ATLAS = { size: 64, worlds: new Map(), sheets: new Map(), discs: new Map() };

/** Fetch `src` into `img`, resolving to whether it landed. */
const landing = (img, src) =>
  new Promise((settled) => {
    img.addEventListener("load", () => settled(true), { once: true });
    img.addEventListener("error", () => settled(false), { once: true });
    img.src = src;
  });

function load(world, img) {
  const a = { img, key: `${BASE}/${world}`, ready: false };
  a.landed = landing(img, `tex/${world}.png`).then((ok) => {
    if (ok) {
      a.ready = true;
      emit("atlas-loaded", world);
    }
    return ok;
  });
  ATLAS.worlds.set(world, a);
  return a;
}

// A sheet that fails to land is forgotten, so that the next atlas asks again.
function sheet(path, img) {
  const s = { img };
  s.landed = landing(img, path).then((ok) => {
    if (!ok && ATLAS.sheets.get(path) === s) ATLAS.sheets.delete(path);
    return ok;
  });
  ATLAS.sheets.set(path, s);
  return s;
}

const sheetsOf = (disc, world) => releaseOf(disc)?.art?.sheets?.[world] ?? [];
const discKey = (disc, world) => `${disc}/${world}`;

/** The disc's atlas of `world`, drawn once the base atlas and every sheet
    have landed, the sheets over the base in the order the disc names them,
    and failed where any of them fails. */
function composite(disc, world, base, paths, image = () => new Image()) {
  const key = discKey(disc, world);
  let c = ATLAS.discs.get(key);
  if (c) return c;
  const parts = [base, ...paths.map((path) => ATLAS.sheets.get(path) ?? sheet(path, image()))];
  c = { img: null, key, ready: false };
  c.landed = Promise.all(parts.map((p) => p.landed)).then((landed) => {
    if (!landed.every(Boolean)) return false;
    const cv = document.createElement("canvas");
    cv.width = base.img.naturalWidth;
    cv.height = base.img.naturalHeight;
    const g = cv.getContext("2d");
    for (const p of parts) g.drawImage(p.img, 0, 0);
    c.img = cv;
    c.ready = true;
    emit("atlas-loaded", world);
    return true;
  });
  ATLAS.discs.set(key, c);
  return c;
}

/** The atlas of `world` on the disc shown once it is ready, its `img` to draw
    from and its `key`, or null while it is on its way. */
export function atlasFor(world) {
  const base = ATLAS.worlds.get(world) ?? load(world, new Image());
  const disc = current();
  const paths = sheetsOf(disc, world);
  const a = paths.length ? composite(disc, world, base, paths) : base;
  return a.ready ? a : null;
}

/** Whether the atlas of `world` on the disc shown is ready to draw from, asked
    without starting a fetch, so a world never asked for answers false. */
export function landed(world) {
  const disc = current();
  const a = sheetsOf(disc, world).length
    ? ATLAS.discs.get(discKey(disc, world))
    : ATLAS.worlds.get(world);
  return a?.ready ?? false;
}

/** Fetch the atlases of `worlds` ahead of their levels, one at a time and
    behind whatever the page asks for itself, and behind each the sheets the
    disc shown draws over it. One that fails is forgotten, of the base or of the
    disc, fetched here or found, so that a level of its world asks again. */
export async function warm(worlds) {
  const lowly = () => Object.assign(new Image(), { fetchPriority: "low" });
  for (const world of worlds) {
    const base = ATLAS.worlds.get(world) ?? load(world, lowly());
    if (!(await base.landed)) {
      if (ATLAS.worlds.get(world) === base) ATLAS.worlds.delete(world);
      continue;
    }
    const disc = current();
    const paths = sheetsOf(disc, world);
    if (!paths.length) continue;
    const c = composite(disc, world, base, paths, lowly);
    if (!(await c.landed) && ATLAS.discs.get(c.key) === c) ATLAS.discs.delete(c.key);
  }
}

export const NEUTRAL = 128; // the brightness at which a face is its own colour

// A face shaded between its corners is drawn through a two by two mask whose
// pixels' middles land on the corners, so the canvas's smoothing interpolates
// between them.
let shading = null;
function shaded(sk, shade, corners, mode) {
  const n = ATLAS.size;
  if (!shading) {
    const canvas = (w) => Object.assign(document.createElement("canvas"), { width: w, height: w });
    const mask = canvas(2);
    const face = canvas(n);
    const mg = mask.getContext("2d");
    shading = { mask, face, mg, fg: face.getContext("2d"), img: mg.createImageData(2, 2) };
  }
  const { mask, face, mg, fg, img } = shading;
  corners.forEach((rgba, k) => img.data.set(rgba.map(Math.round), 4 * k));
  mg.putImageData(img, 0, 0);
  fg.globalCompositeOperation = "copy";
  fg.drawImage(sk.atlas.img, sk.tex * n + 0.5, shade * n + 0.5, n - 1, n - 1, 0, 0, n, n);
  fg.globalCompositeOperation = mode;
  fg.drawImage(mask, -n / 2, -n / 2, 2 * n, 2 * n);
  return face;
}
const through = (sk, shade, levels) =>
  shaded(
    sk,
    shade,
    levels.map((v) => [255, 255, 255, (255 * Math.min(v, NEUTRAL)) / NEUTRAL]),
    "destination-in",
  );

// A light holds while it is on, so a texture times a light is drawn once and kept.
const KEPT = 256;
const kept = new Map();
function litFace(sk, shade, pass) {
  const key = `${sk.atlas.key}/${sk.tex}/${shade}/${pass.flat().join()}`;
  let face = kept.get(key);
  if (!face) {
    if (kept.size >= KEPT) kept.clear();
    const n = ATLAS.size;
    face = Object.assign(document.createElement("canvas"), { width: n, height: n });
    const g = face.getContext("2d");
    g.globalCompositeOperation = "copy";
    g.drawImage(shaded(sk, shade, pass, "multiply"), 0, 0);
    kept.set(key, face);
  }
  return face;
}

/** Map the texture's top left, top right and bottom left onto the three
    points given, which an affine transform lands exactly since the view is
    orthographic. The skin names the atlas it is drawn from. A face shaded
    between its corners is drawn through their brightnesses, and where `fill`
    says so its colour fills in as much as each corner falls short of full. A
    light is added once the face is drawn through its colour, so the colour
    does not scale it. */
export function paint(g, [p0, p1, p3], sk, shade, alpha) {
  const n = ATLAS.size;
  const ex = [(p1[0] - p0[0]) / n, (p1[1] - p0[1]) / n];
  const ey = [(p3[0] - p0[0]) / n, (p3[1] - p0[1]) / n];
  const m = g.getTransform();
  const base = [m.a, m.b, m.c, m.d, m.e, m.f];
  g.transform(ex[0], ex[1], ey[0], ey[1], p0[0], p0[1]);
  if (sk.add) g.globalCompositeOperation = "lighter";
  if (!sk.shaded || sk.fill) {
    const level = sk.colour ? (sk.colour[0] + sk.colour[1] + sk.colour[2]) / 3 : NEUTRAL;
    g.globalAlpha = sk.add ? alpha * Math.min(1, level / NEUTRAL) : alpha;
    if (sk.shaded)
      g.drawImage(
        through(
          sk,
          shade,
          sk.shaded.map((v) => NEUTRAL - v),
        ),
        0,
        0,
      );
    else g.drawImage(sk.atlas.img, sk.tex * n + 0.5, shade * n + 0.5, n - 1, n - 1, 0, 0, n, n);
  }
  if (sk.shaded) {
    g.globalAlpha = alpha;
    g.drawImage(through(sk, shade, sk.shaded), 0, 0);
  }
  g.setTransform(...base);
  colourOver(g, sk, alpha);
  if (sk.glow) {
    g.transform(ex[0], ex[1], ey[0], ey[1], p0[0], p0[1]);
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = alpha;
    for (const pass of glowPasses(sk)) g.drawImage(litFace(sk, shade, pass), 0, 0);
    g.setTransform(...base);
  }
  g.globalCompositeOperation = "source-over";
  g.globalAlpha = 1;
}

/** The face's colour over what is drawn of it, on the path the canvas holds. */
function colourOver(g, sk, alpha) {
  if (!sk.colour || sk.add) return;
  const [r, gg, b] = sk.colour;
  if (r === gg && gg === b) {
    if (r !== NEUTRAL) {
      g.globalCompositeOperation = "source-over";
      g.fillStyle =
        r < NEUTRAL
          ? `rgba(0 0 0 / ${alpha * (1 - r / NEUTRAL)})`
          : `rgba(255 255 255 / ${alpha * Math.min(1, (r - NEUTRAL) / NEUTRAL)})`;
      g.fill();
    }
  } else {
    g.globalCompositeOperation = "multiply";
    const ch = (v) => Math.min(255, Math.round((v * 255) / NEUTRAL));
    g.fillStyle = `rgba(${ch(r)} ${ch(gg)} ${ch(b)} / ${alpha})`;
    g.fill();
  }
}

// a multiply takes a texel at most once over, so a gain past it is added again
function glowPasses(sk) {
  const passes = [];
  let gain = sk.glow.map((rgb) => rgb.map((v) => (v * 255) / NEUTRAL));
  while (gain.some((rgb) => rgb.some((v) => v > 0))) {
    passes.push(
      gain.map((rgb) => [...rgb.map((v) => Math.round(Math.max(0, Math.min(255, v)))), 255]),
    );
    gain = gain.map((rgb) => rgb.map((v) => v - 255));
  }
  return passes;
}

// how far an opaque face's piece moves each edge out, in the canvas's pixels, which holds whole
// every pixel the edge crosses
const OVERLAP = 1;

/** The pixels a face's pieces and outline can reach past where they stand. */
export const REACH = 2;

// how far past each side a texture's canvas carries its edge on, in texels, so a piece whose map
// reads a little past the edge reads the edge
const GUTTER = 32;

// A texture of an atlas on a canvas of its own, its edge carried on round it, kept by its atlas.
let textures = new WeakMap();
let held = 0;
function textureOf(sk, shade) {
  let row = textures.get(sk.atlas);
  if (!row) textures.set(sk.atlas, (row = new Map()));
  const n = ATLAS.size;
  const key = sk.tex * n + shade;
  let cell = row.get(key);
  if (!cell) {
    if (held >= KEPT) {
      textures = new WeakMap();
      textures.set(sk.atlas, (row = new Map()));
      held = 0;
    }
    held += 1;
    const side = n + 2 * GUTTER;
    cell = Object.assign(document.createElement("canvas"), { width: side, height: side });
    const c = cell.getContext("2d");
    c.imageSmoothingEnabled = false;
    const [x, y] = [sk.tex * n, shade * n];
    c.drawImage(sk.atlas.img, x, y, n, n, GUTTER, GUTTER, n, n);
    c.drawImage(sk.atlas.img, x, y, 1, n, 0, GUTTER, GUTTER, n);
    c.drawImage(sk.atlas.img, x + n - 1, y, 1, n, GUTTER + n, GUTTER, GUTTER, n);
    c.drawImage(cell, 0, GUTTER, side, 1, 0, 0, side, GUTTER);
    c.drawImage(cell, 0, GUTTER + n - 1, side, 1, 0, GUTTER + n, side, GUTTER);
    row.set(key, cell);
  }
  return cell;
}

// A texture's mean colour, kept on its canvas.
function meanOf(cell) {
  if (!cell.mean) {
    const n = ATLAS.size;
    const { data } = cell.getContext("2d").getImageData(GUTTER, GUTTER, n, n);
    const sum = [0, 0, 0];
    for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c] += data[i + c];
    cell.mean = `rgb(${sum.map((v) => Math.round((4 * v) / data.length)).join(" ")})`;
  }
  return cell.mean;
}

// A texture as a pattern its pieces are filled from.
const patterns = new WeakMap();
function patternOf(g, sk, shade) {
  let kept = patterns.get(g);
  if (!kept) patterns.set(g, (kept = new Map()));
  const cell = textureOf(sk, shade);
  let pattern = kept.get(cell);
  if (!pattern) {
    if (kept.size >= KEPT) kept.clear();
    pattern = g.createPattern(cell, "repeat");
    kept.set(cell, pattern);
  }
  return pattern;
}

/** The path of the face of outline `pts`. */
function outlined(g, pts) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
}

/** Lay `image`, a texture's size, a piece at a time, each in a clip of its own: a layer that is
    added or shows through would be laid twice where its pieces overlap. */
function laid(g, pieces, image) {
  const n = ATLAS.size;
  for (const { ring, map } of pieces) {
    g.save();
    g.beginPath();
    widened(g, ring, 0);
    g.clip();
    g.transform(map[0] / n, map[1] / n, map[2] / n, map[3] / n, map[4], map[5]);
    g.drawImage(image, 0, 0);
    g.restore();
  }
}

/** Fill the path the canvas holds from the pattern it is set to, read through `map`: a pattern is
    read through the transform at the fill, after the path is laid in the canvas's own transform. */
function patterned(g, base, map) {
  const k = 1 / (ATLAS.size - 1);
  const a = map[0] * k;
  const b = map[1] * k;
  const c = map[2] * k;
  const d = map[3] * k;
  const e = map[4] - (a + c) * (GUTTER + 0.5);
  const f = map[5] - (b + d) * (GUTTER + 0.5);
  g.setTransform(
    base[0] * a + base[2] * b,
    base[1] * a + base[3] * b,
    base[0] * c + base[2] * d,
    base[1] * c + base[3] * d,
    base[0] * e + base[2] * f + base[4],
    base[1] * e + base[3] * f + base[5],
  );
  g.fill();
}

/** Fill the face's pieces from `pattern`, each `opaque` piece past its edges. */
function filled(g, pts, pieces, base, pattern, opaque) {
  const [A, B, C, D, E, F] = base;
  g.fillStyle = pattern;
  // a face in one piece is its own outline, which needs no clip and overlaps nothing
  if (pieces.length === 1 && pieces[0].uv) {
    outlined(g, pts);
    patterned(g, base, pieces[0].map);
    g.setTransform(A, B, C, D, E, F);
    return;
  }
  // in the units the canvas draws in, and small enough for a corner cut square to stay in reach
  const over = opaque ? Math.min(REACH / 2, OVERLAP / Math.hypot(A, B)) : 0;
  g.save();
  outlined(g, pts);
  g.clip();
  for (const { ring, map } of pieces) {
    g.setTransform(A, B, C, D, E, F);
    g.beginPath();
    widened(g, ring, over);
    patterned(g, base, map);
  }
  g.restore();
}

const tile = new Float64Array(10);

/** Lay the texture on the canvas `cell` beneath a hole cut for the face: the outline is cut out of
    what the canvas holds, as much as the face covers of each pixel, and each piece's share laid
    under what is left in whole texels with room to spare. The hole takes of a tile only what it
    lacks, so the tiles overlap and none is clipped. */
function beneath(g, pts, pieces, base, cell) {
  const n = ATLAS.size;
  const scale = Math.hypot(base[0], base[1]);
  let slack = 0;
  for (const piece of pieces) slack = Math.max(slack, piece.off * scale);
  outlined(g, pts);
  g.globalCompositeOperation = "destination-out";
  g.fillStyle = "#000";
  g.fill();
  g.globalCompositeOperation = "destination-over";
  g.globalAlpha = 1;
  let reached = true;
  for (const piece of pieces) {
    reached = tileOf(tile, piece, base, n, GUTTER, slack) && reached;
    const x = tile[6];
    const y = tile[7];
    const w = tile[8];
    const h = tile[9];
    g.setTransform(tile[0], tile[1], tile[2], tile[3], tile[4], tile[5]);
    g.drawImage(cell, x + GUTTER, y + GUTTER, w, h, x, y, w, h);
  }
  g.setTransform(base[0], base[1], base[2], base[3], base[4], base[5]);
  // a face too thin for its texture's edge to reach round it takes the texture's mean colour in
  // what is left of the hole along its rim
  if (!reached) {
    const [colour, width] = [g.strokeStyle, g.lineWidth];
    g.closePath();
    g.strokeStyle = meanOf(cell);
    g.lineWidth = (2 * (RIM + slack)) / scale;
    g.stroke();
    g.strokeStyle = colour;
    g.lineWidth = width;
  }
  g.globalCompositeOperation = "source-over";
}

// Apple's WebKit paints a canvas through CoreGraphics, which builds a tile for every fill from a
// pattern and lays a canvas's own texels at the cost of a fill of one colour; nothing cheaper than
// the gesture events it alone ships tells it from the other engines.
const UNDER = typeof GestureEvent === "function";

/** `paint` under a lens, on the face of outline `pts`, on a canvas whose own transform is `base`:
    each of its `pieces` lands its share of the texture by its own map. With `under`, a plain
    texture that is not added is laid beneath a hole cut for the face in what the canvas holds,
    which must hide all behind it there. */
export function paintPieces(g, pts, pieces, sk, shade, alpha, base, under = UNDER) {
  if (!pieces.length) return;
  if (sk.add) g.globalCompositeOperation = "lighter";
  if (!sk.shaded || sk.fill) {
    const level = sk.colour ? (sk.colour[0] + sk.colour[1] + sk.colour[2]) / 3 : NEUTRAL;
    g.globalAlpha = sk.add ? alpha * Math.min(1, level / NEUTRAL) : alpha;
    if (sk.shaded)
      laid(
        g,
        pieces,
        through(
          sk,
          shade,
          sk.shaded.map((v) => NEUTRAL - v),
        ),
      );
    else if (under && !sk.add && pieces[0].uv) beneath(g, pts, pieces, base, textureOf(sk, shade));
    else filled(g, pts, pieces, base, patternOf(g, sk, shade), alpha >= 1 && !sk.add);
  }
  if (sk.shaded) {
    g.globalAlpha = alpha;
    laid(g, pieces, through(sk, shade, sk.shaded));
  }
  if (sk.colour && !sk.add) {
    outlined(g, pts);
    colourOver(g, sk, alpha);
  }
  if (sk.glow) {
    g.globalCompositeOperation = "lighter";
    g.globalAlpha = alpha;
    for (const pass of glowPasses(sk)) laid(g, pieces, litFace(sk, shade, pass));
  }
  // put back only what a layer above changed
  if (sk.add || sk.colour || sk.glow) g.globalCompositeOperation = "source-over";
  if (sk.add || alpha !== 1) g.globalAlpha = 1;
}

const wide = new Float64Array(16);

/** The path of the piece `ring`, each edge moved `over` pixels out along its own normal. */
function widened(g, ring, over) {
  if (!over) {
    g.moveTo(ring[0], ring[1]);
    for (let i = 2; i < ring.length; i += 2) g.lineTo(ring[i], ring[i + 1]);
    return;
  }
  const n = outset(wide, ring, over, REACH);
  g.moveTo(wide[0], wide[1]);
  for (let i = 2; i < n; i += 2) g.lineTo(wide[i], wide[i + 1]);
}
