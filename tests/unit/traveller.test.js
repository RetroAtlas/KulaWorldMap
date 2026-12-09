import { test } from "node:test";
import assert from "node:assert/strict";
import { state, eye } from "../../public/js/viewer/state.js";
import { TANGENT, index, layHeading } from "../../public/js/viewer/data.js";
import { faceAxes, orbit } from "../../public/js/viewer/motion.js";
import { probeOf } from "../../public/js/viewer/walk.js";
import { FACE_NORMAL, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { LEFT, PAD, REST, ROLLING } from "../../public/js/play/ball.js";
import { frame, relevel, restart } from "../../public/js/play/rules.js";
import { glowOf, glowStep } from "../../public/js/play/passes.js";
import { gameScreen } from "../../public/js/play/eye.js";
import { frameShown } from "../../public/js/play/world.js";
import {
  bodyOf,
  covered,
  firstStandable,
  flashed,
  glowed,
  markersFor,
  sourceOf,
  startOf,
  tintOf,
} from "../../public/js/play/traveller.js";
import {
  INVINCIBLE,
  TOP,
  begin,
  bounded,
  level,
  motion,
  pill,
  row,
  start,
  steps,
  taken,
  takes,
  until,
} from "./rules-level.js";

const plus = (v) => v.map((x) => x + 0);
const round = (v) => v.map((x) => Math.round(x * 1e6) / 1e6 + 0);

/** The words of a run opened on a level with a start, as the tint reads them. */
const words = () => begin(level(row(10, 18), [start()])).words;

const PLAIN = [4096, 4096, 4096];

const GLOW = motion.types[INVINCIBLE].lasts.glow;

// the glow counter the module keeps, tracked beside it since nothing puts it back
let counter = 0;

/** `n` frames drawn under `live`, the counter stepped where the module steps it. */
function drawn(live, n) {
  for (let i = 0; i < n; i++) {
    const w = live.run.words;
    glowed(live, w);
    if (!live.ended && w.pills[INVINCIBLE] >= 0) counter = glowStep(counter, GLOW);
  }
}

test("the tint raises a channel by the ball's heat, melt or cold and lowers the other two, and is nothing while no word stands and no pill glows", () => {
  const live = { flash: 0 };
  const w = words();
  assert.equal(tintOf(live, w), undefined);
  w.heat = 100;
  assert.deepEqual(tintOf(live, w), [5120, 3892, 3892]);
  w.heat = 400;
  assert.deepEqual(tintOf(live, w), [8192, 3277, 3277]);
  const melting = words();
  melting.melt = 100;
  assert.deepEqual(tintOf(live, melting), [3892, 5120, 3892]);
  const chilled = words();
  chilled.cold = 100;
  assert.deepEqual(tintOf(live, chilled), [3892, 3892, 5120]);
});

test("marked dying, the ball flashes between white and black by an angle that steps each frame the mark stands and starts over as it clears", () => {
  const live = { flash: 0 };
  const w = words();
  w.heat = 100;
  w.dying = 1;
  flashed(live, w);
  assert.equal(live.flash, 1024);
  assert.deepEqual(tintOf(live, w), [8192, 8192, 8192]);
  flashed(live, w);
  flashed(live, w);
  assert.equal(live.flash, 3072);
  assert.deepEqual(tintOf(live, w), [0, 0, 0]);
  flashed(live, w);
  assert.equal(live.flash, 0);
  flashed(live, w);
  w.dying = 0;
  flashed(live, w);
  assert.equal(live.flash, 0);
  assert.deepEqual(tintOf(live, w), [5120, 3892, 3892]);
});

test("the glow lifts the channels in turn by a counter that steps on each frame the ball is drawn under the pill, holds while the level has ended or the word is negative, and runs on across a leave and an enter", () => {
  const glowing = () => {
    const w = words();
    w.pills[INVINCIBLE] = 0;
    return { ended: null, flash: 0, run: { words: w } };
  };
  const first = glowing();
  assert.deepEqual(tintOf(first, first.run.words), PLAIN);
  drawn(first, 10);
  assert.deepEqual(tintOf(first, first.run.words), [16375, 4096, 4096]);
  first.ended = {};
  drawn(first, 5);
  first.ended = null;
  first.run.words.pills[INVINCIBLE] = -1;
  drawn(first, 5);
  first.run.words.pills[INVINCIBLE] = 0;
  assert.deepEqual(tintOf(first, first.run.words), [16375, 4096, 4096]);
  const second = glowing();
  drawn(second, 20);
  assert.deepEqual(tintOf(second, second.run.words), [0, 16309, 4096]);
  drawn(second, 20);
  assert.deepEqual(tintOf(second, second.run.words), [4096, 0, 16177]);
});

test("rolled onto the invincibility pill, the ball's light is the plain light raised by the glow at the counter, stepped on the pill's own frame and each frame after, a channel below nothing held at nothing and each taking its turn, through every frame the word stands and on none after, and a run begun after carries the counter on", () => {
  const { word, step } = motion.types[INVINCIBLE].lasts;
  /** A run rolled onto the pill: on each frame the word stands, the light and the glow at the
      counter, and the light on the three frames after. */
  const lit = () => {
    const run = begin(level(row(2, 18), [start(), pill(16, Number(INVINCIBLE))]));
    const live = { ended: null, flash: 0, run };
    const w = run.words;
    assert.ok(until(run, PAD.up, (_, events) => taken(events, Number(INVINCIBLE))));
    const seen = [];
    for (const more = bounded(2 * word); w.pills[INVINCIBLE] >= 0 && more();) {
      drawn(live, 1);
      seen.push({ tint: tintOf(live, w), lift: glowOf(counter, GLOW, motion.turn) });
      frame(run, 0);
    }
    const after = [];
    for (let i = 0; i < 3; i++) {
      drawn(live, 1);
      after.push(tintOf(live, w));
      frame(run, 0);
    }
    return { seen, after };
  };
  const raised = ({ seen, after }, what) => {
    seen.forEach(({ tint, lift }, k) =>
      assert.deepEqual(
        tint,
        PLAIN.map((v, ch) => Math.max(0, v + lift[ch])),
        `${what}frame ${k}`,
      ),
    );
    assert.deepEqual(after, [undefined, undefined, undefined], `${what}after the word`);
  };
  const first = lit();
  assert.equal(first.seen.length, word / step + 1);
  raised(first, "the first run, ");
  for (const ch of [0, 1, 2])
    assert.ok(
      first.seen.some((s) => s.lift[ch] > PLAIN[ch]),
      `channel ${ch} has its turn`,
    );
  const second = lit();
  assert.equal(second.seen.length, first.seen.length);
  assert.notDeepEqual(second.seen[0].tint, first.seen[0].tint, "carried on from the last run");
  raised(second, "the second run, ");
});

test("the body lies along the face's axes at rest, and mid-roll its rows read back from their components along those axes, the across axis unturned", () => {
  const live = begin(level(row(10, 18), [start()]));
  assert.deepEqual(bodyOf(live.ball).map(plus), [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  assert.ok(until(live, PAD.up, (l) => l.ball.state === ROLLING));
  steps(live, 3, PAD.up);
  const b = live.ball;
  assert.equal(b.state, ROLLING);
  const body = bodyOf(b);
  const f = faceAxes(b.n, b.h);
  const axis = (k) => f.map((r) => r[k]);
  for (let j = 0; j < 3; j++) {
    const back = [0, 1, 2].map((i) => body.reduce((sum, r, k) => sum + r[j] * axis(k)[i], 0));
    assert.deepEqual(round(back), round(b.body.slice(3 * j, 3 * j + 3)), `row ${j}`);
  }
  assert.deepEqual(round(body[0]), [1, 0, 0]);
  assert.notDeepEqual(round(body[1]), [0, 1, 0]);
});

test("a turn in place leaves the body handed to the frame standing through the turn's ramp, other than it was before the turn, and the body in the world as it was", () => {
  const live = begin(level(row(10, 18), [start()]));
  const b = live.ball;
  // a roll turns the body, so that the turn has a turn to keep
  assert.ok(until(live, PAD.up, (l) => l.ball.state === ROLLING));
  assert.ok(until(live, 0, (l) => l.ball.state === REST));
  const before = bodyOf(b).map(round);
  const world = [...b.body];
  assert.notDeepEqual(before, [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
  ]);
  assert.deepEqual(
    frame(live, PAD.left).filter((e) => e.turned),
    [{ turned: LEFT }],
  );
  assert.ok(b.ramp);
  const held = bodyOf(b).map(round);
  assert.notDeepEqual(held, before);
  let frames = 0;
  for (const more = bounded(); b.ramp && more();) {
    frame(live, 0);
    frames++;
    assert.deepEqual(bodyOf(b).map(round), held, `frame ${frames}`);
  }
  assert.ok(frames > 1);
  assert.deepEqual(b.body, world);
});

test("the start the game takes is the level's last start, as the ball stands on it, and null where the level has none or a block stands over it", () => {
  const l = level(row(10, 18), [start()]);
  const s = startOf(l, probeOf(index(l)));
  assert.deepEqual(
    { ...s, h: plus(s.h) },
    {
      cell: [17, 18, 17],
      face: 0,
      h: [0, -1, 0],
      marker: { x: 17, y: 18, z: 17, face: 0, type: 30, f: l.records[0].on[0].f },
    },
  );
  const bare = level(row(10, 18));
  assert.equal(startOf(bare, probeOf(index(bare))), null);
  const roofed = level([...row(10, 18), [17, 18, 16]], [start()]);
  assert.equal(startOf(roofed, probeOf(index(roofed))), null);
});

test("the first face the ball could stand on is the first cell's first free face, the top where nothing stands over it, else the next round", () => {
  const l = level(row(10, 18));
  state.idx = index(l);
  const first = firstStandable(probeOf(state.idx));
  assert.deepEqual({ ...first, h: plus(first.h) }, { cell: [17, 10, 17], face: 0, h: [0, 1, 0] });
  const roofed = level([
    [17, 10, 17],
    [17, 10, 16],
  ]);
  state.idx = index(roofed);
  const side = firstStandable(probeOf(state.idx));
  assert.deepEqual({ ...side, h: plus(side.h) }, { cell: [17, 10, 17], face: 1, h: [0, 1, 0] });
});

test("the ball's six markers take the start's type and fields, or the ball's own type and fields where the level has no start, keyed as the frame's traveller", () => {
  const l = level(row(10, 18), [start()]);
  const s = startOf(l, probeOf(index(l)));
  const six = (base) => FACE_NORMAL.map((_, face) => ({ ...base, id: "ball", face }));
  assert.deepEqual(
    markersFor(s),
    six({ type: 30, f: l.records[0].on[0].f, v: undefined, variant: null }),
  );
  assert.deepEqual(markersFor(null), six({ type: 30, f: [], v: undefined, variant: null }));
});

test("the frame is handed the frame the rules last ran as the game's draw stands at it, the captivators' moves a bouncing thing is posed at and the level's first frame what the draw steps counts from, the ending's view's frames added to the frame alone", () => {
  const l = level(row(10, 18), [start()]);
  const run = begin(l);
  const live = { level: l, run, ended: null };
  steps(run, 30, 0);
  const handed = sourceOf(live, l);
  assert.deepEqual(
    [handed.frame, handed.moved, handed.since],
    [frameShown(run), run.world.moved, 0],
  );
  assert.ok(handed.frame > run.words.frame, "ahead of the run's own by the opening's frames");
  assert.ok(handed.moved < run.words.frame, "and the moves short of it by the hold's");
  live.ended = { frame: 7 };
  const ended = sourceOf(live, l);
  assert.deepEqual([ended.frame, ended.moved], [frameShown(run) + 7, run.world.moved]);
});

test("the frame is handed a store of its own for the orbits it draws, never the store the world keeps for the rules, the same store while the run's world stands and another for a level laid again under the run and for a run started again, and an orbit counted in it from the frame handed stands, at the frame handed, where the contact walk took the thing", () => {
  const entry = motion.types[String(TYPE.HEDGEHOG)];
  const l = level(row(10, 18), [start(), pill(16, TYPE.HEDGEHOG)]);
  const run = begin(l);
  const live = { level: l, run, ended: null };
  const p = run.world.pickups.get(`${cellKey(17, 16, 17)}/${TOP}`);
  p.phase = [entry.form.past - 60 * entry.form.rate, 0, 0];
  const took = takes(run);
  const { frame: shown, since, orbits } = sourceOf(live, l);
  assert.ok(orbits instanceof Map);
  assert.notEqual(orbits, run.world.orbits, "apart from the store the rules count in");
  const { offset } = orbit(motion, entry, p.slot, shown, p.phase, since, orbits);
  const axes = faceAxes(FACE_NORMAL[TOP], layHeading(p.m) ?? TANGENT[TOP]);
  assert.deepEqual(
    round(p.at.map((c, i) => c + axes[i][0] * offset[0] + axes[i][1] * offset[1])),
    round(took.at),
  );
  assert.equal(sourceOf(live, l).orbits, orbits, "the same while the world stands");
  relevel(run, l, index(l));
  const laid = sourceOf(live, l).orbits;
  assert.notEqual(laid, orbits, "another for the level laid again");
  live.run = restart(run);
  assert.notEqual(sourceOf(live, l).orbits, laid, "and for the run started again");
});

test("the frame is handed the shake's shift in canvas pixels, the words' offset scaled from the game's screen by the lesser of the canvas's two ratios and rounded, and nothing with Motion off", () => {
  const l = level(row(10, 18), [start()]);
  const run = begin(l);
  const live = { level: l, run, ended: null };
  const { wide, high } = motion.play.screen;
  const { view, show } = state;
  try {
    state.show = { ...show, motion: true };
    state.view = { w: wide * 2, h: high * 2.5, dpr: 1 };
    assert.deepEqual(sourceOf(live, l).shift, [0, 0]);
    run.words.shift = [2, 1];
    assert.deepEqual(sourceOf(live, l).shift, [4, 2], "the lesser ratio, the width's");
    state.view = { w: wide * 3, h: high * 2.25, dpr: 1 };
    assert.deepEqual(sourceOf(live, l).shift, [5, 2], "the height's, rounded");
    run.words.shift = [0, -1];
    assert.deepEqual(sourceOf(live, l).shift, [0, -2], "up, as the PAL disc's shake jolts");
    state.show = { ...show, motion: false };
    assert.deepEqual(sourceOf(live, l).shift, [0, 0]);
    assert.equal(sourceOf(live, level(row(10, 18), [start()])), null);
  } finally {
    state.view = view;
    state.show = show;
  }
});

test("through a lens the frame is handed the shake's shift in pixels of the game's screen as the lens lays it, rounded", () => {
  const l = level(row(10, 18), [start()]);
  const run = begin(l);
  const live = { level: l, run, ended: null };
  const { view, show, lens, cam } = state;
  try {
    state.show = { ...show, motion: true };
    state.view = { w: 800, h: 600, dpr: 1 };
    state.cam = { ...cam, zoom: 4 };
    state.lens = { p: 0.5, dy: -40 };
    run.words.shift = [2, -1];
    const g = gameScreen();
    assert.deepEqual(sourceOf(live, l).shift, [Math.round(2 * g.across), Math.round(-g.down)]);
  } finally {
    Object.assign(state, { view, show, lens, cam });
  }
});

test("through a lens the ball shows through a block between it and the eye, but not through the block the eye stands in, nor where the way to the eye is open, however far off the eye stands", () => {
  const { target, lens, cam, frame } = state;
  try {
    state.frame = null;
    state.cam = { ...cam, yaw: 0, pitch: 22, panX: 0, panY: -0.5 };
    state.target = [17.5, 17.5, 16.7];
    state.lens = { p: 0.64, dy: 0 };
    const centre = state.target;
    const e = eye();
    const at = (k) => centre.map((v, i) => Math.floor(v + (e[i] - v) * k));
    const probe = (cells) => ({ filled: (c) => cells.some((d) => d.every((v, i) => v === c[i])) });
    assert.equal(covered(probe([]), centre), false);
    assert.equal(covered(probe([at(0.6)]), centre), true);
    assert.equal(covered(probe([e.map(Math.floor)]), centre), false);
    // an eye as far off as an ease from the flat view starts it, the way past the lattice unwalked
    state.lens = { p: 1e-9, dy: 0 };
    const far = eye();
    const near = centre.map((v, i) =>
      Math.floor(v + ((far[i] - v) / Math.hypot(...far.map((w, k) => w - centre[k]))) * 2),
    );
    assert.equal(covered(probe([]), centre), false);
    assert.equal(covered(probe([near]), centre), true);
  } finally {
    Object.assign(state, { target, lens, cam, frame });
  }
});
