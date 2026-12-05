import { state, camera, eye, scaleAt } from "../../public/js/viewer/state.js";

/** The view a lens test stands at, turned and panned off the orbit's rest, put back as the test
    found it once it is done. */
const restored = new WeakSet();
export function lensed(t, lens, cam = {}) {
  if (!restored.has(t)) {
    restored.add(t);
    const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
    t.after(() => {
      Object.assign(state.cam, was.cam);
      state.target = was.target;
      state.view = was.view;
      state.frame = null;
      state.lens = null;
    });
  }
  Object.assign(state.cam, { yaw: 37, pitch: 24, zoom: 1.7, panX: 0.4, panY: -0.6, ...cam });
  state.target = [17.5, 16.5, 15.25];
  state.view = { w: 800, h: 600, dpr: 1 };
  state.frame = null;
  state.lens = lens;
}

/** Stand a lens's eye `away` blocks before its target so that `point` is `depth` before the eye's
    plane. */
export function eyeBefore(point, depth, away) {
  const { toward } = camera();
  state.lens = { p: 1 / away, dy: 0 };
  state.target = point.map((v, i) => v + toward[i] * (depth - away));
}

/** A block's pixels `depth` before the eye of the lens that stands. */
export function blockAt(depth) {
  const { toward } = camera();
  return scaleAt(...eye().map((v, i) => v - toward[i] * depth));
}

/** A canvas context that keeps each stroked line's width, dashes and dash offset, and each arc's
    radius. */
export function recorder() {
  const strokes = [];
  const arcs = [];
  let dash = [];
  const ctx = {
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    fill: () => {},
    arc: (x, y, radius) => arcs.push(radius),
    setLineDash: (d) => {
      dash = d;
    },
    stroke: () => strokes.push({ width: ctx.lineWidth, dash, offset: ctx.lineDashOffset }),
  };
  return { ctx, strokes, arcs };
}
