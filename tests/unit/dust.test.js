import { test } from "node:test";
import assert from "node:assert/strict";
import { objects } from "./fixtures.js";
import { FACE_NORMAL, cellKey } from "../../public/js/format/lattice.js";
import { state } from "../../public/js/viewer/state.js";
import {
  CAP,
  LIFE,
  NEARING,
  PER_BLOCK,
  ageDust,
  burstDust,
  drawDust,
  drawDustLeft,
  dustAlive,
  dustOver,
  resetDust,
  travelDust,
} from "../../public/js/play/dust.js";

state.show.dust = true;

const FRAME = 1 / objects.motion.hz;

// The row of blocks along y at x 17, z 17, the ball on their tops.
const TOP = FACE_NORMAL[0];
const block = (y) => [17, y, 17];
const over = (y) => dustOver(cellKey(...block(y)));

/** The ball's foot on the row's tops at `y`. */
const foot = (y) => [17.5, y, 17];

/** The block whose top the foot `p` lies on. */
const blockOf = (p) => p.map((v, i) => Math.floor(v - 0.5 * TOP[i]));

/** The foot's travel along the tops from `y0` to `y1`, born still where `still`. */
const strewn = (y0, y1, still = false) => travelDust(foot(y0), foot(y1), TOP, blockOf, still);

const BURST = 12;

/** Each core `draw` draws, the canvas it is handed stood in for: where, as "x,y", its radius and
    its alpha. */
function coresOf(draw) {
  const out = [];
  const nothing = () => {};
  const ctx = {
    arc: (px, py, r) =>
      out.push({ at: `${px},${py}`, r, alpha: Number(/\/ (.+)\)$/.exec(ctx.fillStyle)[1]) }),
    save: nothing,
    restore: nothing,
    beginPath: nothing,
    fill: nothing,
    stroke: nothing,
    moveTo: nothing,
    lineTo: nothing,
  };
  draw(ctx);
  return out;
}

/** Each core drawn over the row's block at `y`. */
const cores = (y) => coresOf((ctx) => drawDust(ctx, cellKey(...block(y))));

/** Where each core over the row's block at `y` is drawn, as "x,y". */
const drawn = (y) => cores(y).map((c) => c.at);

test("a burst makes its motes over the block it is given and no other, and the dust is alive", () => {
  resetDust(null);
  assert.ok(!dustAlive());
  // where a gone block stood, over the nearest block still drawn
  burstDust([17.5, 12.5, 17.5], TOP, block(14), BURST, false);
  assert.ok(dustAlive());
  assert.equal(over(14), BURST);
  for (const y of [11, 12, 13, 15]) assert.equal(over(y), 0, `${y}`);
});

test("the dust over a block a burst stands off is drawn as the frame ends where no block's draw has drawn it that frame, for as long as a mote of that burst lives, and the dust of a burst on its block never is", () => {
  resetDust(null);
  const left = () => coresOf(drawDustLeft).map((c) => c.at);
  burstDust(foot(10.5), TOP, block(10), BURST, true);
  burstDust([17.5, 12.5, 17.5], TOP, block(14), BURST, true, true);
  const off = drawn(14);
  assert.ok(off.length > 1);
  assert.deepEqual(left(), []);
  for (let frame = 0; frame < 2; frame++) assert.deepEqual(left(), off, `${frame}`);
  assert.deepEqual(drawn(14), off);
  assert.deepEqual(left(), []);
  ageDust(LIFE[1]);
  strewn(14, 15, true);
  assert.equal(over(14), PER_BLOCK);
  for (let frame = 0; frame < 2; frame++) assert.deepEqual(left(), [], `${frame}`);
});

test("a travel strews so many motes a block over the blocks its path crosses, and over no other", () => {
  resetDust(null);
  strewn(10, 14);
  for (const y of [10, 11, 12, 13]) assert.equal(over(y), PER_BLOCK, `${y}`);
  for (const y of [9, 14]) assert.equal(over(y), 0, `${y}`);
});

test("ageing by less than the shortest life keeps every mote, and on past the longest kills them all", () => {
  resetDust(null);
  burstDust(foot(10.5), TOP, block(10), BURST, false);
  ageDust(LIFE[0] - FRAME);
  assert.equal(over(10), BURST);
  assert.ok(dustAlive());
  ageDust(LIFE[1]);
  assert.equal(over(10), 0);
  assert.ok(!dustAlive());
});

test("the cap holds whatever is strewn, the oldest motes going first", () => {
  resetDust(null);
  // a travel long enough to strew past the cap
  const blocks = Math.ceil(CAP / PER_BLOCK) + 1;
  strewn(0, blocks);
  let all = 0;
  for (let y = 0; y < blocks; y++) all += over(y);
  assert.equal(all, CAP);
  assert.equal(over(0), 0);
  assert.equal(over(blocks - 1), PER_BLOCK);
});

test("a reset empties everything", () => {
  resetDust(null);
  strewn(10, 12);
  burstDust(foot(14.5), TOP, block(14), BURST, false);
  assert.ok(dustAlive());
  resetDust(null);
  assert.ok(!dustAlive());
  for (const y of [10, 11, 14]) assert.equal(over(y), 0, `${y}`);
});

test("a still level's motes stand where they were born over a step, where a moving level's motes lift off", () => {
  // the places a block's motes are drawn at before and after a step, as one set: motes that stand
  // are drawn at no more places than there are motes, whichever motes the twinkle hides in each
  // pass
  const places = (still) => {
    resetDust(null);
    strewn(10, 11, still);
    assert.equal(over(10), PER_BLOCK);
    const seen = new Set(drawn(10));
    ageDust(FRAME);
    for (const p of drawn(10)) seen.add(p);
    return seen.size;
  };
  assert.ok(places(true) <= PER_BLOCK);
  assert.ok(places(false) > PER_BLOCK);
});

test("through a lens a mote is drawn larger than the flat view draws it nearer the eye than the target and smaller further off, and not at all past the eye", (t) => {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.lens = null;
  });
  resetDust(null);
  for (const y of [8, 14]) burstDust(foot(y + 0.5), TOP, block(y), BURST, false);
  Object.assign(state.cam, { yaw: 0, pitch: 10, zoom: 1, panX: 0, panY: 0 });
  state.target = [17.5, 12, 17];
  state.view = { w: 800, h: 600, dpr: 1 };
  const sizes = (y) => cores(y).map((c) => c.r);
  state.lens = null;
  const [far, near] = [sizes(8), sizes(14)];
  state.lens = { p: 1 / 8, dy: 0 };
  const [further, nearer] = [sizes(8), sizes(14)];
  assert.equal(nearer.length, near.length);
  nearer.forEach((r, i) => assert.ok(r > near[i], `${r} against ${near[i]}`));
  assert.equal(further.length, far.length);
  further.forEach((r, i) => assert.ok(r < far[i], `${r} against ${far[i]}`));
  state.lens = { p: 1 / 1.5, dy: 0 };
  assert.deepEqual(sizes(14), []);
  assert.equal(sizes(8).length, far.length);
});

test("through a lens a mote nearing the eye grows no larger than at the depth its fade starts from, is half as strong midway through the fade and gone from its end, and at the target's depth is the flat view's mote", (t) => {
  const was = structuredClone({ cam: state.cam, target: state.target, view: state.view });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.view = was.view;
    state.lens = null;
  });
  resetDust(null);
  burstDust(foot(10.5), TOP, block(10), BURST, true);
  // straight down on the row's tops, so that a block's motes stand at one depth
  Object.assign(state.cam, { yaw: 0, pitch: 90, zoom: 1, panX: 0, panY: 0 });
  state.view = { w: 800, h: 600, dpr: 1 };
  const AWAY = 4;
  /** The block's cores, its motes at `share` of the target's depth from the eye. */
  const nearing = (share) => {
    state.target = [17.5, 10.5, 17 + AWAY * (1 - share)];
    return cores(10);
  };
  const [whole, none] = NEARING;
  state.lens = null;
  const flat = nearing(1);
  assert.ok(flat.length > 1);
  state.lens = { p: 1 / AWAY, dy: 0 };
  assert.deepEqual(nearing(1), flat);
  const alphas = (list) => list.map((c) => c.alpha);
  const nearer = nearing((1 + whole) / 2);
  const held = nearing(whole);
  for (const list of [nearer, held]) assert.deepEqual(alphas(list), alphas(flat));
  flat.forEach((c, i) => {
    assert.ok(nearer[i].r > c.r && nearer[i].r < held[i].r, `${nearer[i].r} from ${c.r}`);
    assert.equal(held[i].r, c.r / whole);
  });
  const midway = nearing((whole + none) / 2);
  assert.ok(midway.length > 1);
  for (const c of midway) {
    const full = held.find((h) => h.r === c.r);
    assert.ok(full, `${c.r} is a radius drawn where the fade starts`);
    assert.ok(Math.abs(c.alpha - full.alpha / 2) < 1e-9, `${c.alpha} against ${full.alpha}`);
  }
  for (const share of [none, none / 2, 0, -1]) assert.deepEqual(nearing(share), [], `${share}`);
});
