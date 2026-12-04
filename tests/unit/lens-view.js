import { state } from "../../public/js/viewer/state.js";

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
