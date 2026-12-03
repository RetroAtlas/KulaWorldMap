import { test } from "node:test";
import assert from "node:assert/strict";
import { state, NEAR, ZOOM_MAX, camera, eye, scaleAt } from "../../public/js/viewer/state.js";
import { drawRails, RAIL_NEAREST } from "../../public/js/viewer/draw/overlays.js";

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

/** A canvas context that keeps each stroked line's width, dashes and dash offset. */
function recorder() {
  const strokes = [];
  let dash = [];
  const ctx = {
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    setLineDash: (d) => {
      dash = d;
    },
    stroke: () => strokes.push({ width: ctx.lineWidth, dash, offset: ctx.lineDashOffset }),
  };
  return { ctx, strokes };
}

const CELL = [17, 17, 17];
const MIDDLE = CELL.map((v) => v + 0.5);
/** The view looking along y, at a zoom past the orbit's widest, as a lens may stand it. */
const VIEW = { yaw: 0, pitch: 0, zoom: 1.5 * ZOOM_MAX, panX: 0, panY: 0 };
/** The axes of a route across that view and of one along it. */
const [ACROSS, ALONG] = [0, 1];
/** How far the lens's eye stands before the target, in blocks. */
const AWAY = 3;

/** The stroke of `CELL`'s stretch of a route through it along `axis`, the platform at its end. */
function strokeOf(axis) {
  const [a, b] = [[...CELL], [...CELL]];
  a[axis] -= 7;
  b[axis] += 7;
  const [x, y, z] = CELL;
  const { ctx, strokes } = recorder();
  drawRails(ctx, { x, y, z, rails: [{ a, b, axis, cell: a, length: 1 }] }, false, null);
  assert.equal(strokes.length, 1);
  return strokes[0];
}

/** Stand a lens's eye so that `CELL`'s middle is `depth` before the eye's plane. */
function eyeAt(depth) {
  const { toward } = camera();
  state.lens = { p: 1 / AWAY, dy: 0 };
  state.target = MIDDLE.map((v, i) => v + toward[i] * (depth - AWAY));
}

/** A block's pixels `depth` before the eye of the lens that stands. */
function blockAt(depth) {
  const { toward } = camera();
  return scaleAt(...eye().map((v, i) => v - toward[i] * depth));
}

test("under a lens a platform's route is the flat view's line at the target's depth and larger nearer the eye as a block is, down to the least depth it takes its scale from and no larger nearer, its cell's middle at the eye's plane and behind it too", (t) => {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.lens = null;
  });
  Object.assign(state.cam, VIEW);
  state.view = { w: 1280, h: 720, dpr: 1 };
  state.frame = null;
  state.lens = null;
  const flat = strokeOf(ACROSS);
  const block = scaleAt(...MIDDLE);
  for (const [axis, depth] of [
    [ACROSS, AWAY],
    [ACROSS, AWAY / 2],
    [ACROSS, RAIL_NEAREST],
    [ACROSS, 0.3],
    [ACROSS, 2 * NEAR],
    [ALONG, NEAR],
    [ALONG, 0],
    [ALONG, -0.25],
  ]) {
    eyeAt(depth);
    const times = blockAt(Math.max(depth, RAIL_NEAREST)) / block;
    const line = strokeOf(axis);
    near(line.width, flat.width * times);
    line.dash.forEach((d, i) => near(d, flat.dash[i] * times));
    near(line.offset / line.dash[0], flat.offset / flat.dash[0]);
  }
});
