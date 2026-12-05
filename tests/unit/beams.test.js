import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, annotations, objects, releases } from "./fixtures.js";
import { lensed, eyeBefore, blockAt, recorder } from "./lens-view.js";
import { state, NEAR, ZOOM_MAX, scaleAt } from "../../public/js/viewer/state.js";
import { setAnnotations, setObjects } from "../../public/js/viewer/data.js";
import { setReleases } from "../../public/js/viewer/release.js";
import { drawBeams } from "../../public/js/viewer/draw/beams.js";
import { MARK_NEAREST } from "../../public/js/viewer/draw/overlays.js";

setAnnotations(annotations);
setObjects(objects);
setReleases(releases);
state.data = mapData;

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

const CELL = [17, 17, 17];
const MIDDLE = CELL.map((v) => v + 0.5);
/** The view looking along y, at a zoom past the orbit's widest, as a lens may stand it. */
const VIEW = { yaw: 0, pitch: 0, zoom: 1.5 * ZOOM_MAX, panX: 0, panY: 0 };
/** The axes of a beam across that view and of one along it. */
const [ACROSS, ALONG] = [0, 1];
/** How far the lens's eye stands before the target, in blocks. */
const AWAY = 3;
/** The cell's middle's depths before the eye's plane, and the axis of the beam drawn at each. */
const DEPTHS = [
  [ACROSS, AWAY],
  [ACROSS, AWAY / 2],
  [ACROSS, MARK_NEAREST],
  [ACROSS, 0.3],
  [ACROSS, 2 * NEAR],
  [ALONG, NEAR],
  [ALONG, 0],
  [ALONG, -0.25],
];

/** The stroke of `CELL`'s stretch of a beam through it along `axis`. */
function strokeOf(axis, lit) {
  const [a, b] = [[...CELL], [...CELL]];
  a[axis] -= 3;
  b[axis] += 3;
  const [x, y, z] = CELL;
  const { ctx, strokes } = recorder();
  drawBeams(ctx, { x, y, z, beams: [{ ray: { a, b, axis, lit, colour: 0 }, k: 2 }] }, false, 0);
  assert.equal(strokes.length, 1);
  return strokes[0];
}

test("under a lens a dark beam's dashes are the flat view's at the target's depth and longer nearer the eye as a block is, down to the least depth a mark takes its scale from and no longer nearer, its cell's middle at the eye's plane and behind it too", (t) => {
  const { outlines } = state.show;
  t.after(() => {
    state.show.outlines = outlines;
  });
  state.show.outlines = true;
  lensed(t, null, VIEW);
  const flat = strokeOf(ACROSS, false);
  const block = scaleAt(...MIDDLE);
  for (const [axis, depth] of DEPTHS) {
    eyeBefore(MIDDLE, depth, AWAY);
    const times = blockAt(Math.max(depth, MARK_NEAREST)) / block;
    const line = strokeOf(axis, false);
    assert.equal(line.width, flat.width);
    line.dash.forEach((d, i) => near(d, flat.dash[i] * times));
  }
});

test("under a lens a lit beam the disc shown has no table for is a line the flat view's width at the target's depth and wider nearer the eye as a block is, down to the least depth a mark takes its scale from and no wider nearer", (t) => {
  t.after(() => setObjects(objects));
  setObjects({ ...objects, motion: null });
  lensed(t, null, VIEW);
  const flat = strokeOf(ACROSS, true);
  const block = scaleAt(...MIDDLE);
  for (const [axis, depth] of DEPTHS) {
    eyeBefore(MIDDLE, depth, AWAY);
    const line = strokeOf(axis, true);
    near(line.width, (flat.width * blockAt(Math.max(depth, MARK_NEAREST))) / block);
  }
});
