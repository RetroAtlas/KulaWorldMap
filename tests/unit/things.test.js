import { test } from "node:test";
import assert from "node:assert/strict";
import { objects, mapData } from "./fixtures.js";
import { lensed } from "./lens-view.js";
import { FACE_NORMAL, KIND, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { state, screen, camera } from "../../public/js/viewer/state.js";
import {
  setObjects,
  startsOf,
  markerModel,
  motionOf,
  modelUnit,
  TANGENT,
} from "../../public/js/viewer/data.js";
import { apart, spin, times, faceAxes, pose } from "../../public/js/viewer/motion.js";
import {
  thingDisc,
  ballsFor,
  ballsWith,
  stillWith,
  restOf,
  squashed,
  shadowStrength,
  drawThing,
} from "../../public/js/viewer/draw/things.js";
import { paintCells } from "../../public/js/viewer/draw/cells.js";

setObjects(objects);
state.data = mapData;

const levelNamed = (name) => mapData.levels.find((l) => l.name === name);
const unit = modelUnit();
const near = (a, b, eps = 1e-12) => assert.ok(Math.abs(a - b) < eps, `${a} != ${b}`);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const lifted = (c, face, by) =>
  [c.x, c.y, c.z].map((v, i) => v + 0.5 + FACE_NORMAL[face][i] * (0.5 + by));

test("a thing with no entry of its own stands its reach below its origin off the face, and its disc with it", () => {
  const l = levelNamed("LEVEL 1");
  const [m] = startsOf(l);
  const model = markerModel(m, l);
  assert.equal(motionOf(m).entry, undefined);
  const reach = -model.box[0][1] * unit;
  const rest = restOf(motionOf(m), model, unit);
  assert.ok(rest > reach && rest < reach + 0.05, `${rest}`);
  const [x, y, r] = thingDisc(m, m, l);
  assert.deepEqual([x, y], screen(...lifted(m, m.face, rest)));
  assert.ok(r > 0);
});

test("under a lens a thing's disc is larger the nearer the eye it stands, and one past the eye has none to be picked by", (t) => {
  const l = levelNamed("LEVEL 1");
  const [m] = startsOf(l);
  const was = structuredClone({ cam: state.cam, target: state.target, models: state.show.models });
  t.after(() => {
    Object.assign(state.cam, was.cam);
    state.target = was.target;
    state.show.models = was.models;
    state.lens = null;
  });
  state.target = [m.x + 0.5, m.y + 0.5, m.z + 0.5];
  const { toward } = camera();
  for (const models of [true, false]) {
    state.show.models = models;
    state.lens = null;
    const flat = thingDisc(m, m, l)[2];
    state.lens = { p: 0.5, dy: 0 };
    const at = (k) =>
      thingDisc(m, { x: m.x + toward[0] * k, y: m.y + toward[1] * k, z: m.z + toward[2] * k }, l);
    const [far, close] = [at(-3), at(1)].map(([, , r]) => r);
    assert.ok(close > far, `${close} against ${far}`);
    assert.ok(Number.isFinite(flat));
    for (const k of [6, 40]) assert.deepEqual(at(k), [0, 0, 0]);
  }
});

test("a thing the game keeps an entry for stands where the entry puts it", () => {
  const l = levelNamed("LEVEL 1");
  const model = markerModel(startsOf(l)[0], l);
  const wheel = objects.motion.types[51];
  assert.equal(restOf(wheel, model, unit), wheel.entry.stand * unit);
});

test("a module may stand its ball's points in place of the level's starts, and null leaves them", () => {
  const l = levelNamed("LEVEL 1");
  const half = 0.5 / unit;
  const starts = startsOf(l).map((s) =>
    [s.x, s.y, s.z].map((v, i) => (v + 0.5) / unit + FACE_NORMAL[s.face][i] * half),
  );
  assert.ok(starts.length > 0);
  assert.deepEqual(ballsFor(l, 0), starts);
  const asked = [];
  ballsWith((level, face) => {
    asked.push([level, face]);
    return [[1, 2, 3]];
  });
  assert.deepEqual(ballsFor(l, 2), [[1, 2, 3]]);
  assert.deepEqual(asked, [[l, 2]]);
  ballsWith(() => null);
  assert.deepEqual(ballsFor(l, 0), starts);
  // the balls stood on the pointed-at blocks come after either
  state.hover = { x: 1, y: 2, z: 3, key: 0 };
  ballsWith(() => [[9, 9, 9]]);
  const [own, pointed] = ballsFor(l, 0);
  assert.deepEqual(own, [9, 9, 9]);
  assert.deepEqual(pointed, [1.5 / unit, 2.5 / unit, 3.5 / unit - half]);
  state.hover = null;
  ballsWith(null);
  assert.deepEqual(ballsFor(l, 0), starts);
});

test("inside stillWith the things read the level's own starts whatever a module stands, and the module's points again after, also when fn throws", () => {
  const l = levelNamed("LEVEL 1");
  ballsWith(null);
  const starts = ballsFor(l, 0);
  ballsWith(() => [[9, 9, 9]]);
  assert.deepEqual(ballsFor(l, 0), [[9, 9, 9]]);
  assert.deepEqual(
    stillWith(() => ballsFor(l, 0)),
    starts,
  );
  assert.deepEqual(ballsFor(l, 0), [[9, 9, 9]]);
  assert.throws(
    () =>
      stillWith(() => {
        assert.deepEqual(ballsFor(l, 0), starts);
        throw new Error("mid-paint");
      }),
    /mid-paint/,
  );
  assert.deepEqual(ballsFor(l, 0), [[9, 9, 9]]);
  ballsWith(null);
});

test("the ball's shadow is full at rest, fades as the ball rises and is gone a block up, and the corkscrew's shadow thins by its bounce", () => {
  const ball = objects.motion.types[30].shadow;
  assert.equal(shadowStrength(ball, 0, 100), 128);
  assert.equal(shadowStrength(ball, 0, 306), 64);
  assert.equal(shadowStrength(ball, 0, 512), 0);
  assert.equal(shadowStrength(objects.motion.types[56].shadow, 1, 0), 80);
  assert.equal(shadowStrength(objects.motion.types[50].shadow, 0, 0), 128);
});

test("a squash lies along the face however the body has rolled, and at rest as the vertices were squashed", () => {
  const face = faceAxes(FACE_NORMAL[0], TANGENT[0]);
  const up = FACE_NORMAL[0];
  const wide = 1.05;
  const tall = 0.9;
  // a quarter roll about the across axis turns the model's forward axis out of
  // the face, where the body is short, not wide
  const rolled = times(squashed(face, wide, tall), spin("xyz", [0.25, 0, 0]));
  const forward = [0, 1, 2].map((i) => rolled[i][1]);
  near(Math.abs(dot(forward, up)), tall);
  near(Math.hypot(...forward), tall);
  const across = [0, 1, 2].map((i) => rolled[i][0]);
  near(Math.hypot(...across), wide);
  near(dot(across, up), 0);
  // the half turn the ball takes ahead of its spin leaves the squash where
  // the vertices had it
  const before = spin("xyz", [0.5, 0, 0]);
  const laid = times(face, before);
  const rest = times(squashed(face, wide, tall), before);
  for (const [x, y, z] of [
    [1, 0, 0],
    [0, 1, 0],
    [0, 0, 1],
    [0.3, -0.4, 0.5],
  ]) {
    const was = laid.map((row) => row[0] * x * wide + row[1] * y * wide + row[2] * z * tall);
    const now = rest.map((row) => row[0] * x + row[1] * y + row[2] * z);
    was.forEach((v, i) => near(v, now[i], 1e-15));
  }
});

// a path that stands in for the canvas's, which a block's face is filled through
globalThis.Path2D = class {
  moveTo() {}
  lineTo() {}
  closePath() {}
};

/** A canvas context that keeps the points of every polygon filled, the paths filled, and the
    placing and the image of every sprite drawn. */
function recorder() {
  const polys = [];
  const paths = [];
  const sprites = [];
  const images = [];
  let ring = [];
  let placed = null;
  const ctx = {
    canvas: { width: 800, height: 600 },
    globalCompositeOperation: "source-over",
    globalAlpha: 1,
    fillStyle: null,
    beginPath: () => {
      ring = [];
    },
    moveTo: (x, y) => ring.push([x, y]),
    lineTo: (x, y) => ring.push([x, y]),
    closePath: () => {},
    fill: (path) => (path ? paths.push(path) : polys.push(ring)),
    clip: () => {},
    save: () => {},
    restore: () => {},
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0, transformPoint: (p) => p }),
    setTransform: (...t) => {
      placed = t;
    },
    fillRect: () => {},
    drawImage: (image) => {
      sprites.push(placed);
      images.push(image);
    },
  };
  return { ctx, polys, paths, sprites, images };
}

/** What `fn` returns with the page's canvas and point stood in for, on a view of 800 by 600. */
function onPage(fn) {
  const canvas = () => ({
    getContext: () => ({
      createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }),
      putImageData: () => {},
    }),
  });
  globalThis.document = { createElement: canvas };
  globalThis.DOMPoint = class {
    constructor(x, y) {
      this.x = x;
      this.y = y;
    }
  };
  const view = state.view;
  state.view = { w: 800, h: 600, dpr: 1 };
  try {
    return fn();
  } finally {
    state.view = view;
    delete globalThis.document;
    delete globalThis.DOMPoint;
  }
}

/** LEVEL 1's start drawn as a traveller `going` at `frame`: the polygons' points and the shadow's
    placing and image. */
function drawnBall(going, frame = 1) {
  const l = levelNamed("LEVEL 1");
  const [m] = startsOf(l);
  const { ctx, polys, sprites, images } = recorder();
  onPage(() => {
    const w = { c: m, m, face: m.face };
    drawThing(ctx, m, m, l, frame, m, {
      w,
      offset: [0, 0, 0],
      fwd: [0, -1, 0],
      height: 100,
      ...going,
    });
  });
  return { polys, sprites, images };
}

/** LESSON's first boost button drawn at each of `frames` handed `since`, a ball hovered in reach:
    the last draw's polygons. */
function pressedButton(frames, since) {
  const l = mapData.levels.find((x) => x.pack === "/HIRO/HIRO.PAK" && x.index === 19);
  const r = l.records.find((x) => x.on?.some((o) => o.type === TYPE.BOOST_BUTTON));
  const m = r.on.find((o) => o.type === TYPE.BOOST_BUTTON);
  const { ctx, polys } = recorder();
  const { hover, show } = state;
  Object.assign(state, { hover: r, show: { ...show, motion: true, models: true } });
  try {
    return apart(() =>
      frames.map((f) => {
        polys.length = 0;
        drawThing(ctx, m, r, l, f, r, null, since);
        return structuredClone(polys);
      }),
    ).at(-1);
  } finally {
    Object.assign(state, { hover, show });
  }
}

test("a boost button first drawn at a frame counts its press from the frame the draw is handed as `since`, as one drawn from that frame on stands, and from the frame it is first drawn at where none is handed", () => {
  const stepped = pressedButton([0, 50]);
  assert.ok(stepped.length > 0);
  assert.deepEqual(pressedButton([50], 0), stepped, "counted from the frame handed");
  assert.notDeepEqual(pressedButton([50]), stepped, "full on the frame first drawn, unhanded");
});

test("a traveller's body is drawn in place of the thing's spin, after the squash, and the shadow is laid as before", () => {
  const same = (a, b) => {
    assert.equal(a.length, b.length);
    a.forEach((ring, k) =>
      ring.forEach(([x, y], i) => {
        near(x, b[k][i][0]);
        near(y, b[k][i][1]);
      }),
    );
  };
  const l = levelNamed("LEVEL 1");
  const [m] = startsOf(l);
  // the ball breathes at this frame, so the squash is in the draw
  assert.notEqual(pose(objects.motion, motionOf(m), m, 1, [0, 0, 0], l.time).squash, 0);
  const roll = 0.3;
  const spun = drawnBall({ about: [roll, 0, 0] });
  const bodied = drawnBall({ body: spin("xyz", [roll, 0, 0]) });
  assert.ok(spun.polys.length > 0);
  assert.equal(spun.sprites.length, 1);
  same(spun.polys, bodied.polys);
  assert.deepEqual(bodied.sprites, spun.sprites);
  // a body handed with a spin is drawn by the body alone
  const both = drawnBall({ about: [roll, 0, 0], body: spin("xyz", [0.1, 0, 0]) });
  const alone = drawnBall({ body: spin("xyz", [0.1, 0, 0]) });
  same(both.polys, alone.polys);
  // a body turned about the face turns the ball and leaves its shadow where it was
  const yawed = drawnBall({ body: spin("xyz", [0, 0, 0.25]) });
  const still = drawnBall({});
  assert.notDeepEqual(yawed.polys, still.polys);
  assert.deepEqual(yawed.sprites, still.sprites);
});

/** A view whose middle stands a block to the left of LEVEL 1's ball, the eye of its lens `ahead`
    blocks of the view behind the ball's centre, the pitch as given: the ball as drawn. */
function ballBeside(t, lens, ahead, pitch = 24) {
  const l = levelNamed("LEVEL 1");
  const [m] = startsOf(l);
  const centre = lifted(m, m.face, restOf(motionOf(m), markerModel(m, l), unit));
  lensed(t, lens, { pitch, panX: 0, panY: 0 });
  const { right, toward } = camera();
  state.target = centre.map((v, i) => v - right[i] + toward[i] * (ahead - 3));
  return drawnBall({});
}

const LENS = { p: 1 / 3, dy: 0 };
const MIDDLE = 400;
const rightOf = ({ polys }) => polys.flat().every(([x]) => x > MIDDLE);

test("under a lens a thing the eye's plane cuts is filled in no polygon a corner of which stands behind the eye, where it would land across the view's middle, and its shadow is not laid where a corner of the shadow's square stands behind the near plane", (t) => {
  // right of the view's middle, so every point of the ball before the eye lands right of it
  const flat = ballBeside(t, null, 2);
  assert.ok(flat.polys.length > 0 && rightOf(flat));
  const before = ballBeside(t, LENS, 2);
  assert.ok(before.polys.length > 0 && rightOf(before));
  assert.equal(before.sprites.length, 2);
  const cut = ballBeside(t, LENS, 0);
  assert.ok(cut.polys.length > 0 && cut.polys.length < before.polys.length, `${cut.polys.length}`);
  assert.ok(rightOf(cut));
  assert.deepEqual(cut.sprites, []);
});

test("under a lens a shadow is laid in two halves that meet along the diagonal of its square, each by a map of its own, and not at all on a face the eye stands behind", (t) => {
  const { sprites, images } = ballBeside(t, LENS, 2);
  const n = images[0].width;
  const at = ([a, b, c, d, e, f], u, v) => [a * u + c * v + e, b * u + d * v + f];
  const apartBy = (u, v) => {
    const [[x0, y0], [x1, y1]] = sprites.map((map) => at(map, u, v));
    return Math.hypot(x1 - x0, y1 - y0);
  };
  near(apartBy(n, 0), 0, 1e-9);
  near(apartBy(0, n), 0, 1e-9);
  // in perspective the square is no parallelogram, so the halves part off the diagonal
  assert.ok(apartBy(n, n) > 1, `${apartBy(n, n)}`);
  const under = ballBeside(t, LENS, 2, -24);
  assert.ok(under.polys.length > 0);
  assert.deepEqual(under.sprites, []);
});

const NO_SIDES = { x0: -Infinity, y0: -Infinity, x1: Infinity, y1: Infinity };
/** The place in a frame's order of the thing `m` at rest on the block `r`. */
const placeOf = (r, m) => {
  const n = FACE_NORMAL[m.face];
  return { x: r.x + n[0], y: r.y + n[1], z: r.z + n[2], home: r, mark: m };
};

/** What the cells' painter fills of the thing `m` at rest on the block `r` of `l`, alone in its
    cell, by a scene's clock. */
function painted(l, r, m, clock) {
  const { ctx, polys } = recorder();
  const scene = { l, idx: { markers: new Map() }, atlas: null, since: 0, ...clock };
  onPage(() => apart(() => paintCells(ctx, scene, [placeOf(r, m)], { view: NO_SIDES })));
  return polys;
}

/** What the thing `m` on the block `r` of `l` is drawn as at `frame`. */
function posed(l, r, m, frame) {
  const { ctx, polys } = recorder();
  onPage(() => apart(() => drawThing(ctx, m, r, l, frame, r, null, 0)));
  return polys;
}

/** LESSON, the first of its blocks a thing of `type` stands on, and the thing. */
function lessonOf(type) {
  const l = mapData.levels.find((x) => x.pack === "/HIRO/HIRO.PAK" && x.index === 19);
  const r = l.records.find((x) => x.on?.some((o) => o.type === type));
  return [l, r, r.on.find((o) => o.type === type)];
}

test("the cells' painter poses a thing that bounces by the moves its scene hands it, every other thing by the scene's frame, and a thing that bounces by the frame too where the scene hands no moves", () => {
  const bouncer = lessonOf(TYPE.CAPTIVATOR_BOUNCING);
  const coin = lessonOf(TYPE.COIN);
  assert.ok(motionOf(bouncer[2]).bounce && !motionOf(coin[2]).bounce);
  const [frame, bounced] = [40, 7];
  for (const thing of [bouncer, coin]) {
    assert.ok(posed(...thing, frame).length > 0);
    assert.notDeepEqual(posed(...thing, frame), posed(...thing, bounced));
  }
  assert.deepEqual(painted(...bouncer, { frame, bounced }), posed(...bouncer, bounced));
  assert.deepEqual(painted(...coin, { frame, bounced }), posed(...coin, frame));
  assert.deepEqual(painted(...bouncer, { frame }), posed(...bouncer, frame));
});

test("the cells' painter draws a thing that circles by the store its scene hands, counted from the scene's `since` whatever the frame's own store holds of it, and by the frame's own store, left as it stood, where the scene hands none", () => {
  const l = mapData.levels.find((x) => x.pack === "/HILLS/HILLS.PAK" && x.index === 19);
  const r = l.records.find((x) => x.on?.some((o) => o.type === TYPE.HEDGEHOG));
  const hedgehog = r.on.find((o) => o.type === TYPE.HEDGEHOG);
  const paint = (clock) => {
    const { ctx, polys } = recorder();
    const scene = { l, idx: { markers: new Map() }, atlas: null, since: 0, ...clock };
    onPage(() => paintCells(ctx, scene, [placeOf(r, hedgehog)], { view: NO_SIDES }));
    return polys;
  };
  const fromFirst = apart(() => paint({ frame: 300 }));
  assert.ok(fromFirst.length > 0);
  apart(() => {
    onPage(() => drawThing(recorder().ctx, hedgehog, r, l, 200));
    const fromOwn = paint({ frame: 300 });
    assert.notDeepEqual(fromOwn, fromFirst, "its own store counts on from the frame first drawn");
    assert.deepEqual(paint({ frame: 300, orbits: new Map() }), fromFirst);
    assert.deepEqual(paint({ frame: 300 }), fromOwn, "its own store as it stood");
  });
});

test("under a lens the cells' painter draws a thing on a face at its own place in the order and not with its block", (t) => {
  const [l, r, coin] = lessonOf(TYPE.COIN);
  const key = cellKey(r.x, r.y, r.z);
  const idx = {
    cells: new Map([[key, { x: r.x, y: r.y, z: r.z, v: KIND.PLAIN }]]),
    records: new Map(),
    markers: new Map([[key, [coin]]]),
  };
  const scene = { l, idx, tint: "#93a8d4", atlas: null, frame: 40, effect: 0, since: 0 };
  const paint = (cell) => {
    const { ctx, polys, paths } = recorder();
    onPage(() => apart(() => paintCells(ctx, scene, [cell], { view: NO_SIDES })));
    return { polys, faces: paths.length };
  };
  lensed(t, LENS);
  state.target = [r.x + 0.5, r.y + 0.5, r.z + 0.5];
  const thing = posed(l, r, coin, 40);
  assert.ok(thing.length > 0);
  const block = paint(idx.cells.get(key));
  assert.ok(block.faces > 0);
  assert.deepEqual(block.polys, []);
  assert.deepEqual(paint(placeOf(r, coin)), { polys: thing, faces: 0 });
});
