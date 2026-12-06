import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData } from "./fixtures.js";
import {
  state,
  BLOCK,
  camera,
  clipFace,
  eye,
  levelCentre,
  screen,
  viewW,
} from "../../public/js/viewer/state.js";
import { blockUnits, viewInPlay } from "../../public/js/viewer/data.js";
import { startCamera } from "../../public/js/viewer/draw/overlays.js";
import { FORM } from "../../public/js/play/game.js";
import { probeOf } from "../../public/js/play/world.js";
import { stateOf } from "../../public/js/play/traveller.js";
import {
  arrive,
  easeOn,
  easing,
  eyeOf,
  finishEase,
  focalOf,
  follow,
  frameBall,
  frameEnding,
  gameScreen,
  gameView,
  matOf,
  quatOf,
  radiusOf,
  rocked,
  slerp,
  startEase,
  turning,
  viewNow,
  viewOf,
} from "../../public/js/play/eye.js";
import { rockOf, startShake } from "../../public/js/play/passes.js";
import { end, frame } from "../../public/js/play/rules.js";
import { PAD, blockUnder, positionOf } from "../../public/js/play/ball.js";
import { cellKey } from "../../public/js/format/lattice.js";
import {
  LETHARGY,
  SIMON,
  TOP,
  UP,
  begin,
  bounded,
  level,
  motion,
  opened,
  play,
  row,
  start,
} from "./rules-level.js";

const IDENTITY = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const levelNamed = (name) => mapData.levels.find((l) => l.name === name);
const near = (a, b, what = "") =>
  a.forEach((v, i) => assert.ok(Math.abs(v - b[i]) < 1e-9, `${what}${a} against ${b}`));
const close = (a, b, what = "") => assert.ok(Math.abs(a - b) < 1e-9, `${what}${a} against ${b}`);
const dot = (a, b) => a.reduce((sum, v, i) => sum + v * b[i], 0);
const unit = (q) => Math.abs(Math.hypot(...q) - 1) < 1e-9;
const angle = (a, b) => Math.acos(Math.min(1, Math.abs(dot(a, b))));

/** The view as a page opens it, 800 by 600 with the orbit at its default, Motion and Perspective as
    given. */
function fresh(motionOn = true, perspective = false) {
  state.cam = { yaw: 45, pitch: 35, zoom: 1, panX: 0, panY: 0 };
  state.target = [17, 17, 17];
  state.frame = null;
  state.lens = null;
  state.view = { w: 800, h: 600, dpr: 1 };
  state.show.motion = motionOn;
  state.show.perspective = perspective;
}

/** Play as it is held on `l`, the ball on the start and the view not yet framed. */
function playOn(l = level(row(10, 18), [start()])) {
  const run = begin(l);
  return { level: l, run, probe: probeOf(run), still: null, framed: false, ended: null };
}

const drawnBall = (live) => stateOf(live.run.ball, live.probe);

/** The level ended under `live`, the eye standing by `form`, as the ending is built. */
function ended(live, form = FORM.arcade) {
  live.ended = {
    frame: 0,
    length: Math.floor(motion.turn / play.view.swing),
    theta: 0,
    view: eyeOf(play.view, form),
    radius: radiusOf(live.level),
    free: 0,
    base: 1,
  };
  return live;
}

/** The zoom and the yaw the ending's view draws at, one a frame, through the frames one swing of
    the quicker eye takes, the eye standing by `form`. */
function swings(form) {
  fresh();
  const live = ended(playOn(levelNamed("LEVEL 1")), form);
  frameEnding(live, 600);
  const seen = [];
  for (let i = 0; i < Math.ceil(motion.turn / play.view.bonus.swing) + 1; i++) {
    seen.push({ zoom: state.cam.zoom, yaw: state.cam.yaw });
    turning(live);
  }
  return seen;
}

test("a rotation goes to a quaternion and back, and the slerp stands at its ends, keeps the unit length and the middle between them, and takes the shorter way round", () => {
  const live = playOn();
  const f = live.run.ball.frame;
  for (const m of [viewOf(null, 20, 30), f, viewOf(f, 45, 35)]) {
    const q = quatOf(m);
    assert.ok(unit(q));
    near(matOf(q), m, "back to the matrix: ");
    close(Math.abs(dot(quatOf(matOf(q)), q)), 1, "back to the quaternion: ");
  }
  const a = quatOf(viewOf(null, 45, 35));
  for (const b of [quatOf(viewOf(null, 20, 30)), quatOf(viewOf(null, 45, 35.01))]) {
    near(slerp(a, b, 0), a, "at the start: ");
    close(Math.abs(dot(slerp(a, b, 1), b)), 1, "at the end: ");
    const half = slerp(a, b, 0.5);
    assert.ok(unit(half));
    close(angle(half, a), angle(half, b), "halfway: ");
    near(
      slerp(
        a,
        b.map((v) => -v),
        0.5,
      ),
      half,
      "the shorter way: ",
    );
  }
});

test("the view's rotation is the orbit's basis turned by the frame, as the camera holds it, and the view as it stands is read with its target copied", () => {
  fresh();
  const f = playOn().run.ball.frame;
  const held = () => {
    const c = camera();
    return [...c.right, ...c.up, ...c.toward];
  };
  near(viewOf(null, 45, 35), held(), "no frame: ");
  state.frame = f;
  state.cam.yaw = 20;
  state.cam.pitch = 30;
  near(viewOf(f, 20, 30), held(), "the ball's frame: ");
  Object.assign(state.cam, { zoom: 2, panX: 1, panY: -1 });
  const now = viewNow();
  near(now.rot, held(), "as it stands: ");
  assert.deepEqual([now.zoom, now.panX, now.panY], [2, 1, -1]);
  assert.deepEqual(now.target, state.target);
  assert.notEqual(now.target, state.target);
});

test("the level's radius is half its box's diagonal, in blocks", () => {
  for (const [name, radius] of [
    ["LEVEL 1", 4.06201920231798],
    ["BONUS 17", 20.512191496766015],
    ["SIMON10", 1.6583123951777],
  ])
    close(radiusOf(levelNamed(name)), radius, `${name}: `);
});

test("the ending's view frames the level's middle in what the strip leaves free, zoomed so that the whole level fits, the base zoom standing at the swing's start", () => {
  fresh();
  const live = ended(playOn(levelNamed("LEVEL 1")));
  frameEnding(live, 600);
  const e = live.ended;
  assert.deepEqual(state.target, levelCentre(live.level));
  assert.equal(e.free, 600);
  close(e.base, 1.954982503789402, "the base: ");
  assert.equal(state.cam.zoom, e.base);
  assert.equal(state.cam.panX, 0);
  close(state.cam.panY, 0, "the pan: ");
  frameEnding(live, 500);
  assert.equal(e.free, 500);
  close(e.base, 1.5929487067913646, "the base over a strip: ");
  assert.equal(state.cam.zoom, e.base);
  close(state.cam.panY, 0.9231861823449956, "the pan over a strip: ");
});

test("through one swing of the quicker eye the arcade eye only draws further off than it stood", () => {
  const zooms = swings(FORM.arcade).map((s) => s.zoom);
  assert.ok(zooms.length > 1);
  assert.equal(Math.max(...zooms), zooms[0]);
  assert.ok(Math.min(...zooms) < zooms[0]);
});

test("a Simon room's mode word stands the arcade eye at its ending, which draws further off on every frame through a quarter of its swing and comes back from the frame after, well past a quarter of the quicker eye's swing", () => {
  fresh();
  const live = playOn(levelNamed("SIMON 1"));
  assert.equal(live.run.words.mode, SIMON);
  assert.equal(live.run.words.form, FORM.arcade);
  ended(live, live.run.words.form);
  frameEnding(live, 600);
  const quarter = Math.round(motion.turn / (4 * play.view.swing));
  assert.ok(quarter > motion.turn / (4 * play.view.bonus.swing) + 1);
  const zooms = [state.cam.zoom];
  for (let i = 0; i <= quarter; i++) {
    turning(live);
    zooms.push(state.cam.zoom);
  }
  for (let i = 1; i <= quarter; i++) assert.ok(zooms[i] < zooms[i - 1], `frame ${i}`);
  assert.ok(zooms[quarter + 1] > zooms[quarter]);
});

test("within one swing of its eye a level with no key draws nearer than it stood", () => {
  const zooms = swings(FORM.bonus).map((s) => s.zoom);
  assert.ok(Math.max(...zooms) > zooms[0]);
});

test("a hidden level's eye holds its zoom while its yaw turns", () => {
  const seen = swings(FORM.hidden);
  assert.equal(new Set(seen.map((s) => s.zoom)).size, 1);
  assert.equal(new Set(seen.map((s) => s.yaw)).size, seen.length);
});

test("each frame of the ending's view turns the yaw by the game's third angle and the pitch by its first, and the view says its length has run out on the 341st, one swing of an arcade level's eye", () => {
  fresh();
  const live = ended(playOn(levelNamed("LEVEL 1")));
  frameEnding(live, 600);
  let ran = turning(live);
  assert.equal(ran, false);
  assert.equal(state.cam.yaw, 45.87890625);
  assert.equal(state.cam.pitch, 34.296875);
  for (const more = bounded(); !ran && more();) ran = turning(live);
  assert.equal(live.ended.frame, 341);
});

test("each frame of the ending's view steps the screen's shake, so a shake started on the level's last frames runs on through the view until its frames run out", () => {
  fresh();
  const live = ended(playOn(levelNamed("LEVEL 1")));
  frameEnding(live, 600);
  const { shake } = motion.kinds["6"];
  startShake(live.run, shake);
  turning(live);
  assert.equal(live.run.words.shake.left, shake.frames - 1);
  for (let i = 1; i < shake.frames; i++) turning(live);
  assert.equal(live.run.words.shake.left, 0);
  turning(live);
  assert.equal(live.run.words.shake, null);
  assert.deepEqual(live.run.words.shift, [0, 0]);
});

test("each frame of the ending's view breaks the crumbling blocks on as the game's draw does whatever the outcome, so a block breaking as the level ends shrinks through the view by the table's step and goes on the frame it would have, the fall handed back as an event", () => {
  fresh();
  const crumbling = { x: 17, y: 17, z: 17, kind: 6, type: 1, f: Array(11).fill(0) };
  const l = { ...level(row(10, 18), [start(), crumbling]), min: [17, 10, 17], max: [25, 25, 25] };
  const run = begin(l, { cell: [17, 17, 17], face: TOP, h: UP });
  const live = { level: l, run, probe: probeOf(run), still: null, framed: false, ended: null };
  run.words.wait = 0;
  frame(run, 0);
  const key = cellKey(17, 17, 17);
  const block = run.world.crumbling.get(key);
  const { size, shrink } = motion.kinds["6"];
  assert.deepEqual([block.type, block.size], [3, size - shrink]);
  end(run, play.ending.time, []);
  ended(live);
  frameEnding(live, 600);
  const out = [];
  let frames = 1;
  for (const more = bounded(); !out.some((e) => e.fell) && more();) {
    turning(live, out);
    frames += 1;
    if (block.size >= 0) assert.equal(run.world.breaking.get(key), block.size);
  }
  assert.deepEqual(out, [{ fell: { key } }]);
  assert.equal(frames, Math.floor(size / shrink) + 1, "gone on the frame it would have");
  assert.equal(run.world.breaking.size, 0);
  assert.ok(run.world.gone.has(key));
  assert.equal(turning(live, out), false);
  assert.deepEqual(out, [{ fell: { key } }], "nothing more once the block is gone");
});

test("the view behind the ball stands at yaw 20 and pitch 30 the first time it is framed and keeps them as turned after, zoomed to eight blocks across the smaller of the view's width and what the strip leaves free, within its bounds, and panned so the ball stands a fifth below the middle of the free height", () => {
  fresh();
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  assert.equal(live.framed, true);
  assert.deepEqual(state.target, s.centre);
  assert.equal(state.cam.yaw, 20);
  assert.equal(state.cam.pitch, 30);
  close(state.cam.zoom, 2.2058823529411766, "the zoom: ");
  assert.equal(state.cam.panX, 0);
  close(state.cam.panY, -1.6, "the pan: ");
  state.cam.yaw = 50;
  frameBall(live.level, live, s, 500);
  assert.equal(state.cam.yaw, 50);
  close(state.cam.zoom, 1.838235294117647, "the zoom over a strip: ");
  close(state.cam.panY, -0.8, "the pan over a strip: ");
  frameBall(live.level, live, s, 100);
  assert.equal(state.cam.zoom, 0.8);
  state.view = { w: 2000, h: 2000, dpr: 1 };
  frameBall(live.level, live, s, 2000);
  assert.equal(state.cam.zoom, 3);
});

test("the framer falls back to the level's own fit where the level is not the one played, letting the camera's frame go, and to the ending's view once the level has ended", () => {
  fresh();
  const live = playOn(levelNamed("LEVEL 1"));
  const s = drawnBall(live);
  state.frame = live.run.ball.frame;
  frameBall(live.level, live, s, 600);
  const other = levelNamed("LEVEL 68");
  frameBall(other, live, s, 600);
  assert.equal(state.frame, null);
  assert.deepEqual(state.target, levelCentre(other));
  ended(live);
  frameBall(live.level, live, s, 500);
  assert.deepEqual(state.target, levelCentre(live.level));
  assert.equal(live.ended.free, 500);
  assert.equal(state.cam.zoom, live.ended.base);
});

test("the ease runs from one view to another by the clock it is given, the rotation slerped, the zoom by its logarithm and the rest straight, says when it has ended with its done run, and with Motion off is done at once", () => {
  fresh();
  const from = { rot: viewOf(null, 45, 35), zoom: 1, panX: 0, panY: 0, target: [17, 17, 17] };
  const to = {
    rot: () => viewOf(null, 45, 35),
    zoom: 4,
    panX: 2,
    panY: -2,
    target: () => [10, 10, 10],
  };
  let done = 0;
  startEase(from, to, 600, 1000, () => done++);
  assert.equal(easeOn(), true);
  assert.equal(easing(1300), false);
  assert.equal(done, 0);
  near(state.frame, IDENTITY, "the frame: ");
  near([state.cam.zoom, state.cam.panX, state.cam.panY], [2, 1, -1], "the orbit: ");
  near(state.target, [13.5, 13.5, 13.5], "the target: ");
  assert.equal(easing(1600), true);
  assert.equal(done, 1);
  assert.equal(easeOn(), false);
  startEase(from, to, 600, 2000, () => done++);
  finishEase();
  assert.equal(done, 2);
  assert.equal(easeOn(), false);
  finishEase();
  assert.equal(done, 2);
  fresh(false);
  startEase(from, to, 600, 3000, () => done++);
  assert.equal(done, 3);
  assert.equal(easeOn(), false);
});

test("the ease goes less than a quarter of its way in the first quarter of its time and more than three quarters by the last, and lands exactly on the view it goes to before its done runs, the target a copy of the one handed", () => {
  fresh();
  const from = { rot: viewOf(null, 45, 35), zoom: 1, panX: 0, panY: 0, target: [17, 17, 17] };
  const end = [10, 10, 10];
  const to = { rot: () => viewOf(null, 45, 35), zoom: 4, panX: 2, panY: -2, target: () => end };
  let landed = null;
  startEase(from, to, 600, 1000, () => {
    landed = {
      zoom: state.cam.zoom,
      panX: state.cam.panX,
      panY: state.cam.panY,
      target: state.target,
    };
  });
  const way = () => [
    Math.log(state.cam.zoom) / Math.log(4),
    state.cam.panX / 2,
    state.cam.panY / -2,
  ];
  easing(1150);
  for (const v of way()) assert.ok(v > 0 && v < 0.25, `${v}`);
  easing(1450);
  for (const v of way()) assert.ok(v > 0.75 && v < 1, `${v}`);
  assert.equal(easing(1599), false);
  assert.equal(landed, null);
  assert.equal(easing(1600), true);
  assert.deepEqual(landed, { zoom: 4, panX: 2, panY: -2, target: [10, 10, 10] });
  assert.notEqual(landed.target, end);
});

test("in the flat view the target draws after the ball as drawn, with Motion on approaching over the follow's time and without at once, landing on it within a hair, and the frame is the ball's frame, which the follow reports as it changes", () => {
  fresh();
  const live = playOn();
  const s = drawnBall(live);
  const was = [...state.target];
  assert.equal(follow(live, s, 120), true);
  const k = 1 - Math.exp(-1);
  near(
    state.target,
    was.map((v, i) => v + (s.centre[i] - v) * k),
    "the target: ",
  );
  assert.equal(state.frame, live.run.ball.frame);
  assert.equal(follow(live, s, 120), false);
  state.target = s.centre.map((v) => v + 1e-5);
  follow(live, s, 16);
  assert.deepEqual(state.target, s.centre);
  fresh(false);
  assert.equal(follow(live, s, 16), true);
  assert.deepEqual(state.target, s.centre);
  assert.equal(state.frame, s.frame);
});

test("the pill's roll gives the frame itself while its word is not positive, else the frame rolled about the line of sight, the same array while the frame, the word and the orbit stand", () => {
  fresh();
  const live = playOn();
  const f = live.run.ball.frame;
  assert.equal(rocked(live, f), f);
  live.run.words.pills[LETHARGY] = 1;
  const out = rocked(live, f);
  assert.notEqual(out, f);
  assert.notDeepEqual(out, f);
  for (const k of [0, 3, 6]) assert.ok(unit(out.slice(k, k + 3)), `column ${k / 3}`);
  assert.equal(rocked(live, f), out);
  state.cam.yaw += 1;
  const turned = rocked(live, f);
  assert.notEqual(turned, out);
  assert.equal(rocked(live, f), turned);
  live.run.words.pills[LETHARGY] = 0;
  assert.equal(rocked(live, f), f);
});

test("the pill's roll turns the view about its line of sight by the table's angle for the word, up tipping left for a positive angle, whichever way the orbit stands, and leaves the frame itself where the angle comes to nothing", () => {
  fresh();
  const live = playOn();
  const f = live.run.ball.frame;
  const { word, step, rock } = motion.types[LETHARGY].lasts;
  const angleOf = (w) => rockOf(w, rock, motion.turn);
  /** The view rolled about its toward by `angle`, up tipping left for a positive one. */
  const rolledBy = (view, angle) => {
    const [right, up, toward] = [0, 3, 6].map((k) => view.slice(k, k + 3));
    const c = Math.cos((angle / motion.turn) * 2 * Math.PI);
    const s = Math.sin((angle / motion.turn) * 2 * Math.PI);
    return [
      ...right.map((v, i) => c * v + s * up[i]),
      ...up.map((v, i) => c * v - s * right[i]),
      ...toward,
    ];
  };
  // the word whose scaled angle is a quarter turn, where the sine is one
  const quarter = motion.turn / (4 * rock.scale);
  assert.ok(angleOf(quarter) > 0);
  for (const [yaw, pitch] of [
    [20, 30],
    [45, 35],
  ]) {
    Object.assign(state.cam, { yaw, pitch });
    const rest = viewOf(f, yaw, pitch);
    for (const w of [word, word - step, word - 2 * step, quarter]) {
      live.run.words.pills[LETHARGY] = w;
      const angle = angleOf(w);
      assert.notEqual(angle, 0);
      near(viewOf(rocked(live, f), yaw, pitch), rolledBy(rest, angle), `word ${w} at yaw ${yaw}: `);
    }
  }
  live.run.words.pills[LETHARGY] = 2 * quarter;
  assert.equal(angleOf(2 * quarter), 0);
  assert.equal(rocked(live, f), f);
});

test("the view comes round behind the ball by an ease from the view given, the frame holding that view in the orbit's basis while it runs and cut to the ball's basis as it ends, and without Motion at once", () => {
  fresh();
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  const from = { rot: viewOf(null, 45, 35), zoom: 1, panX: 0, panY: 0, target: [17, 17, 17] };
  arrive(live, from, () => s.centre, 1000);
  assert.equal(easeOn(), true);
  near(viewOf(state.frame, state.cam.yaw, state.cam.pitch), from.rot, "the view held: ");
  assert.equal(easing(1600), true);
  assert.equal(state.frame, live.run.ball.frame);
  assert.equal(easeOn(), false);
  fresh(false);
  arrive(live, from, () => s.centre, 2000);
  assert.equal(easeOn(), false);
  assert.equal(state.frame, live.run.ball.frame);
});

test("with Perspective on the view behind the ball is the game's view the first time it is framed, no yaw and the look's pitch, its eye the look's depths off the ball's centre and the game's screen fitted to the width and the free height, and keeps its turn as turned after", () => {
  fresh(true, true);
  const live = playOn();
  const s = drawnBall(live);
  const view = viewInPlay();
  frameBall(live.level, live, s, 500);
  assert.equal(live.framed, true);
  assert.deepEqual(state.target, s.centre);
  assert.deepEqual([state.cam.yaw, state.cam.pitch], [0, view.pitch * 360]);
  assert.deepEqual([state.cam.panX, state.cam.panY], [0, -view.below]);
  close(1 / state.lens.p, view.ahead, "the eye's distance: ");
  close((state.cam.zoom * BLOCK) / state.lens.p, focalOf(view, 500), "the focal length: ");
  assert.equal(state.lens.dy, -50);
  state.cam.yaw = 30;
  frameBall(live.level, live, s, 600);
  assert.equal(state.cam.yaw, 30);
  assert.equal(state.lens.dy, 0);
});

test("the framing notes whether the game's eye gave the orbit its turn, which the eye's first framing does and the flat view's first framing does not, and the note stands through another level's fit and an ending's view, which give no turn", () => {
  fresh(true, true);
  const live = playOn(levelNamed("LEVEL 1"));
  const s = drawnBall(live);
  const view = viewInPlay();
  /** The view framed afresh on `l`, as it is where Perspective or editing turns. */
  const afresh = (l = live.level) => {
    live.framed = false;
    frameBall(l, live, s, 600);
  };
  afresh();
  assert.equal(live.eyed, true);
  state.show.perspective = false;
  afresh();
  assert.equal(live.eyed, false);
  state.show.perspective = true;
  live.editing = true;
  afresh();
  assert.equal(live.eyed, false);
  // editing ended by a change of level: the level shown is fitted at the flat view's turn
  live.editing = false;
  afresh(levelNamed("LEVEL 68"));
  assert.equal(live.eyed, false);
  assert.deepEqual([state.cam.yaw, state.cam.pitch], [20, 30]);
  afresh();
  assert.equal(live.eyed, true);
  // Perspective turned off at an ending: the ending's view keeps the turn the eye gave
  ended(live);
  state.show.perspective = false;
  afresh();
  assert.equal(live.eyed, true);
  assert.deepEqual([state.cam.yaw, state.cam.pitch], [0, view.pitch * 360]);
});

/** Where point `p`, in game units, stands across, down and ahead of the eye the page draws
    through. */
function seenByPage(p) {
  const unit = blockUnits();
  const { right, up, toward } = camera();
  const e = eye();
  const d = p.map((v, i) => v / unit + 0.5 - e[i]);
  return [dot(right, d), -dot(up, d), -dot(toward, d)].map((v) => v * unit);
}

const POINTS = [
  [17, 17, 17],
  [18, 16, 17],
  [12, 20, 15],
].map((c) => c.map((v) => v * blockUnits()));

test("the game's view places a point of the level across, down and ahead of the game's eye as the eye play draws through with Perspective on, the ball's centre the look's depths below its middle and ahead of it, whichever way the page's view is turned", () => {
  fresh(true, true);
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  follow(live, s, 16);
  const view = gameView(live.run);
  for (const p of POINTS) near(view(p), seenByPage(p), `${p}: `);
  const { below, ahead } = motion.types["30"].look;
  near(view(positionOf(live.run.ball)), [0, below, ahead], "the ball's centre: ");
  state.cam.yaw += 30;
  state.cam.pitch -= 10;
  for (const p of POINTS) near(gameView(live.run)(p), view(p), `turned, ${p}: `);
});

test("the game's view rolls by the pill's angle and pitches further by the fall's word as the eye play draws through does", () => {
  fresh(true, true);
  const live = playOn();
  live.run.words.pills[LETHARGY] = motion.types[LETHARGY].lasts.word;
  live.run.ball.look.word = motion.types["30"].look.near;
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  follow(live, s, 16);
  const still = gameView(playOn().run);
  const view = gameView(live.run);
  for (const p of POINTS) {
    near(view(p), seenByPage(p), `${p}: `);
    assert.notDeepEqual(view(p), still(p));
  }
});

test("with Perspective on the eye behind the ball at the start stands where the start camera says the game's camera rests, and the ball's centre lands below the middle of the game's screen by the look's depths", () => {
  fresh(true, true);
  const l = levelNamed("LEVEL 1");
  const live = playOn(l);
  const s = drawnBall(live);
  state.frame = live.run.ball.frame;
  frameBall(l, live, s, 600);
  near(eye(), startCamera(l).eye, "the eye: ");
  const view = viewInPlay();
  const [x, y] = screen(...s.centre);
  close(x, 400, "across: ");
  close(y - 300, (focalOf(view, 600) * view.below) / view.ahead, "below the middle: ");
});

test("through the game's eye the view's target is the ball as drawn on every frame of a roll and of the stop after it, the ball's centre the look's depths below the eye's middle and ahead of it throughout, where the flat view's target trails the ball", () => {
  const { below, ahead } = motion.types["30"].look;
  /** How far the target stands off the ball as drawn on each frame of a roll, Up held, then let
      go. */
  const trails = (perspective) => {
    fresh(true, perspective);
    const live = playOn(level(row(2, 18), [start()]));
    opened(live.run);
    frameBall(live.level, live, drawnBall(live), 600);
    const from = positionOf(live.run.ball);
    const offs = [];
    for (let n = 0; n < 90; n++) {
      frame(live.run, n < 60 ? PAD.up : 0);
      const s = drawnBall(live);
      follow(live, s, 1000 / motion.hz);
      offs.push(Math.hypot(...s.centre.map((v, i) => v - state.target[i])));
      if (perspective)
        near(seenByPage(positionOf(live.run.ball)), [0, below, ahead], `frame ${n}: `);
    }
    assert.notDeepEqual(positionOf(live.run.ball), from);
    return offs;
  };
  assert.equal(Math.max(...trails(true)), 0);
  assert.ok(Math.max(...trails(false)) > 0);
});

test("through the game's eye at rest the top of a block one up behind the ball, which the eye skims, is left out whole, and the face of a wall beside the ball's lane is cut and kept, through the lethargy pill's rock too, which sways the eye toward the wall", () => {
  fresh(true, true);
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  const b = live.run.ball;
  const under = blockUnder(b).map((v) => v + 0.5);
  // a point as many blocks behind the middle of the block under the ball, aside of it and up
  const at = (back, aside, up) =>
    under.map((v, i) => v - b.h[i] * back + b.s[i] * aside + b.n[i] * up);
  const square = (middle, u, v) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([j, k]) => middle.map((m, i) => m + (u[i] * j + v[i] * k) / 2));
  const behindEye = (face) => face.some((p) => viewW(...p) <= 0);
  const step = square(at(1, 0, 1.5), b.h, b.s);
  const wall = square(at(1, 0.5, 1), b.h, b.n);
  const inward = b.s.map((v) => -v);
  const offs = [];
  for (let word = 0; word <= motion.types[LETHARGY].lasts.word; word++) {
    live.run.words.pills[LETHARGY] = word;
    follow(live, s, 16);
    assert.ok(behindEye(step) && behindEye(wall), `word ${word}`);
    assert.equal(clipFace(b.n, step), null, `word ${word}`);
    assert.ok(clipFace(inward, wall)?.length > 3, `word ${word}`);
    offs.push(dot(inward, eye()) - dot(inward, wall[0]));
  }
  assert.ok(Math.min(...offs) < offs[0], `${Math.min(...offs)} against ${offs[0]}`);
});

test("with Perspective on the game's screen lies about the view's middle, a pixel of it spanning its share of the focal length, and there is none without a lens", () => {
  fresh(true, true);
  const live = playOn();
  frameBall(live.level, live, drawnBall(live), 500);
  const { wide, high } = play.screen;
  const g = gameScreen();
  close(g.left + (wide / 2) * g.across, 400, "the middle across: ");
  close(g.top + (high / 2) * g.down, 300 + state.lens.dy, "the middle down: ");
  const view = viewInPlay();
  close(g.across * wide, 2 * view.halfWide * focalOf(view, 500), "across: ");
  close(g.down * high, 2 * view.halfHigh * focalOf(view, 500), "down: ");
  state.lens = null;
  assert.equal(gameScreen(), null);
});

test("with Perspective on the ending's eye stands the level's radius and the table's offset off its middle at the game's focal length, swinging its reach, and a hidden level's eye holds", () => {
  for (const form of [FORM.arcade, FORM.hidden]) {
    fresh(true, true);
    const live = ended(playOn(levelNamed("LEVEL 1")), form);
    frameEnding(live, 600);
    const e = live.ended;
    const focal = focalOf(viewInPlay(), 600);
    assert.deepEqual(state.target, levelCentre(live.level));
    assert.deepEqual([state.cam.panX, state.cam.panY, state.lens.dy], [0, 0, 0]);
    close(
      blockUnits() / state.lens.p,
      e.radius * blockUnits() + e.view.off,
      "the eye at the start: ",
    );
    const aways = [];
    for (let i = 0; i < 40; i++) {
      turning(live);
      close((state.cam.zoom * BLOCK) / state.lens.p, focal, "the focal length: ");
      aways.push(1 / state.lens.p);
    }
    assert.equal(new Set(aways).size > 1, form === FORM.arcade, `form ${form}`);
  }
});

test("with Perspective on the ending's eye clears the pan the view behind the ball stood at, so it stands off the level's middle along the view alone", () => {
  fresh(true, true);
  const live = playOn(levelNamed("LEVEL 1"));
  frameBall(live.level, live, drawnBall(live), 600);
  assert.notEqual(state.cam.panY, 0);
  state.cam.panX = 0.7;
  ended(live);
  frameBall(live.level, live, drawnBall(live), 600);
  assert.deepEqual([state.cam.panX, state.cam.panY], [0, 0]);
  const { toward } = camera();
  const centre = levelCentre(live.level);
  near(
    eye(),
    centre.map((v, i) => v + toward[i] / state.lens.p),
    "the eye: ",
  );
});

test("the view as it stands is read with a copy of its lens, so the view brought round from the game's eye starts on the lens on screen and carries it to none, and brought round to the game's eye starts flat and lands on the lens framed", () => {
  fresh(true, true);
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 500);
  const eyed = viewNow();
  assert.ok(eyed.lens.p > 0 && eyed.lens.dy < 0);
  assert.deepEqual(eyed.lens, state.lens);
  assert.notEqual(eyed.lens, state.lens);
  state.show.perspective = false;
  frameBall(live.level, live, s, 500);
  assert.equal(viewNow().lens, null);
  arrive(live, eyed, () => s.centre, 1000);
  assert.deepEqual(state.lens, eyed.lens);
  assert.equal(easing(1000), false);
  assert.deepEqual(state.lens, eyed.lens);
  easing(1300);
  assert.ok(state.lens.p > 0 && state.lens.p < eyed.lens.p, `${state.lens.p}`);
  assert.equal(easing(1600), true);
  assert.equal(state.lens, null);
  const flat = viewNow();
  state.show.perspective = true;
  frameBall(live.level, live, s, 500);
  arrive(live, flat, () => s.centre, 2000);
  assert.equal(state.lens, null);
  easing(2300);
  assert.ok(state.lens.p > 0 && state.lens.p < eyed.lens.p, `${state.lens.p}`);
  assert.equal(easing(2600), true);
  assert.deepEqual(state.lens, eyed.lens);
});

test("the ease carries the lens from none to the one it goes to and back by the same share as the rest, lands on that lens or on none, and an ease between flat views carries none", () => {
  fresh();
  const flat = { rot: viewOf(null, 45, 35), zoom: 1, panX: 0, panY: 0, target: [17, 17, 17] };
  const to = {
    rot: () => viewOf(null, 45, 35),
    zoom: 4,
    panX: 0,
    panY: 0,
    target: () => [17, 17, 17],
    lens: { p: 0.5, dy: -20 },
  };
  const shares = () => [
    Math.log(state.cam.zoom) / Math.log(4),
    state.lens.p / 0.5,
    state.lens.dy / -20,
  ];
  startEase({ ...flat, lens: null }, to, 600, 1000, () => {});
  easing(1150);
  const [zoom, ...lens] = shares();
  for (const v of lens) close(v, zoom, "a quarter of the way through: ");
  assert.ok(zoom < 0.25, `${zoom}`);
  assert.equal(easing(1300), false);
  assert.deepEqual(state.lens, { p: 0.25, dy: -10 });
  assert.equal(easing(1600), true);
  assert.deepEqual(state.lens, to.lens);
  assert.notEqual(state.lens, to.lens);
  startEase({ ...flat, lens: to.lens }, { ...to, lens: null }, 600, 2000, () => {});
  easing(2300);
  assert.deepEqual(state.lens, { p: 0.25, dy: -10 });
  easing(2599);
  assert.ok(state.lens.p > 0);
  assert.equal(easing(2600), true);
  assert.equal(state.lens, null);
  startEase(flat, { ...to, lens: undefined }, 600, 3000, () => {});
  easing(3300);
  assert.equal(state.lens, null);
  finishEase();
});

test("with Perspective on the game's screen stands inside the canvas's width and the free height, centred on them and meeting one, whatever their sizes, and holds while the lens eases", () => {
  const { wide, high } = play.screen;
  for (const [w, h, free] of [
    [800, 600, 520],
    [360, 740, 600],
    [1280, 720, 720],
    [1000, 300, 260],
  ]) {
    fresh(true, true);
    state.view = { w, h, dpr: 1 };
    const live = playOn();
    frameBall(live.level, live, drawnBall(live), free);
    const g = gameScreen();
    const [across, down] = [wide * g.across, high * g.down];
    const size = `${w} by ${h}, ${free} free: `;
    assert.ok(g.left > -1e-9 && g.left + across < w + 1e-9, size);
    assert.ok(g.top > -1e-9 && g.top + down < free + 1e-9, size);
    close(g.left + across / 2, w / 2, size);
    close(g.top + down / 2, free / 2, size);
    assert.ok(Math.abs(across - w) < 1e-9 || Math.abs(down - free) < 1e-9, size);
    state.cam.zoom *= 3e-4;
    state.lens = { ...state.lens, p: state.lens.p * 1e-3 };
    assert.deepEqual(gameScreen(), g);
  }
});

test("with Perspective on the ending's eye draws nearer and further, frame by frame, as the flat view's zoom says the level looks, for every eye a level's mode word stands", () => {
  for (const form of [FORM.arcade, FORM.bonus, FORM.hidden]) {
    const run = (perspective) => {
      fresh(true, perspective);
      const live = ended(playOn(levelNamed("LEVEL 1")), form);
      frameEnding(live, 600);
      const seen = [];
      for (let i = 0; i < 120; i++) {
        seen.push(perspective ? 1 / state.lens.p : 1 / state.cam.zoom);
        turning(live);
      }
      return seen;
    };
    const [flat, eyes] = [run(false), run(true)];
    flat.forEach((v, i) => close(eyes[i] / eyes[0], v / flat[0], `form ${form}, frame ${i}: `));
  }
});

test("with Perspective off the ending's view draws through no lens, whatever lens stood before", () => {
  fresh(true, true);
  const live = ended(playOn(levelNamed("LEVEL 1")));
  frameEnding(live, 600);
  assert.notEqual(state.lens, null);
  state.show.perspective = false;
  turning(live);
  assert.equal(state.lens, null);
});

test("while a level is edited with the ball on it, Perspective on, the view behind the ball and the ending's draw through no lens, as the editor's tools draw", () => {
  fresh(true, true);
  const live = { ...playOn(levelNamed("LEVEL 1")), editing: true };
  frameBall(live.level, live, drawnBall(live), 600);
  assert.equal(state.lens, null);
  assert.deepEqual([state.cam.yaw, state.cam.pitch], [20, 30]);
  ended(live);
  frameEnding(live, 600);
  assert.equal(state.lens, null);
});

test("with Perspective off the view behind the ball draws through no lens, whatever lens stood before", () => {
  fresh(true, true);
  const live = playOn();
  const s = drawnBall(live);
  frameBall(live.level, live, s, 600);
  assert.notEqual(state.lens, null);
  state.show.perspective = false;
  live.framed = false;
  frameBall(live.level, live, s, 600);
  assert.equal(state.lens, null);
  assert.deepEqual([state.cam.yaw, state.cam.pitch], [20, 30]);
});
