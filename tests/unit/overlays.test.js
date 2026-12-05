import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, annotations, objects, releases } from "./fixtures.js";
import { lensed, eyeBefore, blockAt, recorder } from "./lens-view.js";
import { state, NEAR, ZOOM_MAX, scaleAt } from "../../public/js/viewer/state.js";
import { setAnnotations, setObjects } from "../../public/js/viewer/data.js";
import { setReleases } from "../../public/js/viewer/release.js";
import {
  drawCamera,
  drawRails,
  startCamera,
  MARK_NEAREST,
} from "../../public/js/viewer/draw/overlays.js";

setAnnotations(annotations);
setObjects(objects);
setReleases(releases);
state.data = mapData;

const near = (a, b, eps = 1e-9) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);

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

test("under a lens a platform's route is the flat view's line at the target's depth and larger nearer the eye as a block is, down to the least depth it takes its scale from and no larger nearer, its cell's middle at the eye's plane and behind it too", (t) => {
  lensed(t, null, VIEW);
  const flat = strokeOf(ACROSS);
  const block = scaleAt(...MIDDLE);
  for (const [axis, depth] of [
    [ACROSS, AWAY],
    [ACROSS, AWAY / 2],
    [ACROSS, MARK_NEAREST],
    [ACROSS, 0.3],
    [ACROSS, 2 * NEAR],
    [ALONG, NEAR],
    [ALONG, 0],
    [ALONG, -0.25],
  ]) {
    eyeBefore(MIDDLE, depth, AWAY);
    const times = blockAt(Math.max(depth, MARK_NEAREST)) / block;
    const line = strokeOf(axis);
    near(line.width, flat.width * times);
    line.dash.forEach((d, i) => near(d, flat.dash[i] * times));
    near(line.offset / line.dash[0], flat.offset / flat.dash[0]);
  }
});

test("under a lens the start camera's eye mark is the flat view's disc at the target's depth and larger nearer the eye as a block is, down to the least depth a mark takes its scale from and no larger nearer, and is left out behind the near plane", (t) => {
  lensed(t, null, VIEW);
  const l = mapData.levels.find(({ name }) => name === "LEVEL 1");
  const mark = startCamera(l).eye;
  const discs = () => {
    const { ctx, arcs } = recorder();
    drawCamera(ctx, l);
    return arcs;
  };
  const [flat] = discs();
  const block = scaleAt(...mark);
  for (const depth of [AWAY, AWAY / 2, MARK_NEAREST, 0.3, 0.1, 2 * NEAR]) {
    eyeBefore(mark, depth, AWAY);
    const drawn = discs();
    assert.equal(drawn.length, 1);
    near(drawn[0], (flat * blockAt(Math.max(depth, MARK_NEAREST))) / block);
  }
  eyeBefore(mark, NEAR / 2, AWAY);
  assert.deepEqual(discs(), []);
});
