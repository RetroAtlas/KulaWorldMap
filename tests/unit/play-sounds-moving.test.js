import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { positionOf } from "../../public/js/play/ball.js";
import { frame, stand } from "../../public/js/play/rules.js";
import { pointOf } from "../../public/js/play/hazards.js";
import { gameView } from "../../public/js/play/eye.js";
import {
  firstHumOf,
  fromBall,
  fromEye,
  sounded,
  soundsOf,
  spikeMomentOf,
  tagOf,
} from "../../public/js/play/sounds.js";
import { lands, phaseField } from "../../public/js/viewer/motion.js";
import { followedOf, sidesOf } from "../../public/js/viewer/sounds.js";
import {
  CORKSCREW,
  TOP,
  UP,
  level,
  motion,
  object,
  on,
  platform,
  row,
  standing,
  start,
} from "./hazards-level.js";
import { SOUND, called, eyeOf, heard, kinds, sides, tagged, types } from "./play-sounds-run.js";

/** `n` frames at rest: mover `w` after each, where it lay from the ball's centre as the frame began
    and where it stood then, and the voice, the cut voice and the call under `tag`. */
function moved(live, s, n, tag, w) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const centre = [...positionOf(live.ball)];
    const stood = [...w.pos];
    sounded(s, live, frame(live, 0), eyeOf(live));
    const call = s.voices.find((v) => v?.tag === tag && v.start === s.time);
    const cut = s.voices.find((v) => v?.tag === tag && v.cut !== null);
    out.push({
      frame: live.words.frame - 1,
      mover: { ...w },
      at: fromBall(centre, w.pos),
      from: fromBall(centre, stood),
      voice: tagged(s, tag) && { ...tagged(s, tag) },
      cut: cut && { ...cut },
      call: call && { ...call },
    });
  }
  return out;
}

/** A platform running two blocks along +x from the block ahead of the ball's, the ball standing. */
function railed(sound = SOUND) {
  const l = level(
    [
      [17, 17, 17],
      [17, 18, 17],
      [17, 15, 17],
    ],
    [start(), platform(17, 15, 17, [19, 15, 17])],
  );
  const ran = standing(l, { cell: [17, 17, 17], face: TOP, h: UP });
  const live = { ...ran, tables: { ...ran.tables, motion: { ...motion, sound } } };
  const { hum } = sound.kinds[KIND.PLATFORM];
  const record = l.records.findIndex((r) => r.kind === KIND.PLATFORM);
  const tag = tagOf(hum, record);
  return { live, hum, tag, w: live.world.walkers.get(`${cellKey(17, 15, 17)}/null`) };
}

test("a platform hums under its record's tag on the last frame of its dwell, at the sides it is heard at from where it stands less the ball's centre, follows the hum at half from where it stood as each frame it moves began, the frame it arrives on too, and cuts it as it arrives, its first leg silent", () => {
  const { live, hum, tag, w } = railed();
  const frames = moved(live, soundsOf(live), 300, tag, w);
  const { dwell } = motion.kinds[KIND.PLATFORM];
  const [first, second] = frames.filter((f) => f.mover.dwell === dwell).map((f) => f.frame);
  const humming = frames.findIndex((f) => f.voice);
  assert.ok(humming > first, "the first leg silent");
  assert.equal(frames[humming].mover.dwell, hum.dwell);
  const { voice, at, from } = frames[humming];
  assert.deepEqual([called(voice), voice.tag, voice.at], [called(hum), tag, at]);
  assert.deepEqual(from, at, "standing still as it hums");
  assert.deepEqual(sides(voice), sidesOf(hum, at));
  assert.ok(voice.right > voice.left, "louder on the right, where the platform stands");
  for (const f of frames.slice(humming + 1, second)) {
    assert.notDeepEqual(f.at, f.from, `moving on frame ${f.frame}`);
    assert.deepEqual(sides(f.voice), followedOf(hum, f.from), `frame ${f.frame}`);
  }
  assert.equal(frames[second].voice, null, "cut as it arrives");
  assert.deepEqual(
    sides(frames[second].cut),
    followedOf(hum, frames[second].from),
    "followed first",
  );
});

test("where a disc's load lays a platform's dwell past its hum's count, as the Japanese disc's does, the first leg hums on the frame the count comes down to it, the level's first, and follows as the platform moves", () => {
  const japanese = releases[2].objects.motion.sound.kinds[KIND.PLATFORM];
  const { live, hum, tag, w } = railed({
    ...SOUND,
    kinds: { ...kinds, [KIND.PLATFORM]: japanese },
  });
  assert.ok(hum.laid > hum.dwell);
  const frames = moved(live, soundsOf(live), 60, tag, w);
  const humming = frames.findIndex((f) => f.voice);
  assert.equal(humming, firstHumOf(hum));
  assert.deepEqual(sides(frames[humming].voice), sidesOf(hum, frames[humming].from));
  const arrives = frames.findIndex((f) => f.mover.dwell === motion.kinds[KIND.PLATFORM].dwell);
  for (const f of frames.slice(humming + 1, arrives))
    assert.deepEqual(sides(f.voice), followedOf(hum, f.from), `frame ${f.frame}`);
  assert.equal(frames[arrives].voice, null, "cut as it arrives");
});

/** A level with `record` standing beside the ball's row, the ball standing at the row's end. */
function beside(record, blocks = [[record.x, record.y, record.z]]) {
  const l = level([...row(10, 18), ...blocks], [start(), record]);
  return standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
}

test("the fast star sounds under its entry's tag on the frames its sway's angle stands at an angle the table ships, at the sides it is heard at from where it stood as the frame began less the ball's centre, silent ones too, and follows its voice at half on every other frame from there", () => {
  const star = {
    x: 19,
    y: 18,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.CAPTIVATOR_QUICK, { facing: 2 })],
  };
  const live = beside(star);
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  const entry = live.world.captivators.findIndex((c) => c.m.type === TYPE.CAPTIVATOR_QUICK);
  const tag = tagOf(sway, entry);
  const w = live.world.walkers.get(live.world.captivators[entry].slot);
  const frames = moved(live, soundsOf(live), motion.turn + 64, tag, w);
  const calls = frames.filter((f) => f.call);
  assert.deepEqual(
    calls.map((f) => f.frame),
    frames.filter((f) => sway.angles.includes(f.mover.theta)).map((f) => f.frame),
  );
  assert.deepEqual(
    calls.map((f) => f.mover.theta),
    sway.angles,
  );
  for (const f of calls) {
    assert.deepEqual([called(f.call), f.call.tag, f.call.at], [called(sway), tag, f.from]);
    assert.deepEqual(sides(f.call), sidesOf(sway, f.from));
  }
  const [near, far] = calls.map((f) => f.call);
  assert.ok(near.right > near.left, "heard on the right as it swings toward the ball");
  assert.deepEqual(sides(far), [0, 0], "silent as it swings away, a voice taken all the same");
  const after = frames[calls[0].frame + 1];
  assert.notDeepEqual(after.at, after.from);
  assert.deepEqual(sides(after.voice), followedOf(sway, after.from));
});

test("the corkscrew sounds its landing untagged on the frames it lands, at the sides it is heard at from where it stood as the frame began less the ball's centre", () => {
  const live = beside(on(15, CORKSCREW, { colour: 3 }), []);
  const s = soundsOf(live);
  const { bounce } = types[CORKSCREW];
  const [c] = live.world.captivators;
  const calls = [];
  for (let n = 0; n < 400; n++) {
    const centre = positionOf(live.ball);
    sounded(s, live, frame(live, 0), eyeOf(live));
    for (const v of s.voices.filter((v) => v?.start === s.time && v.number === bounce.number))
      calls.push({ n, v, at: fromBall(centre, pointOf(live, c, n - 1)) });
  }
  const landings = [...Array(400).keys()].filter((n) => lands(c.entry, c.m, n));
  assert.deepEqual(
    calls.map((f) => f.n),
    landings,
  );
  for (const { v, at } of calls) {
    assert.deepEqual([called(v), v.tag, v.at], [called(bounce), SOUND.tag.none, at]);
    assert.deepEqual(sides(v), sidesOf(bounce, at));
  }
});

test("the wandering ball sounds its dash untagged on the frame its shake ends, at the sides it is heard at from where it stands less the ball's centre", () => {
  const wanderer = {
    x: 19,
    y: 15,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.CAPTIVATOR_WANDERING, { facing: 4 })],
  };
  const live = beside(
    wanderer,
    [12, 13, 14, 15, 16, 17, 18].map((y) => [19, y, 17]),
  );
  const { dash } = types[TYPE.CAPTIVATOR_WANDERING];
  const w = live.world.walkers.get(live.world.captivators[0].slot);
  const frames = moved(live, soundsOf(live), 260, SOUND.tag.none, w);
  const dashes = frames.filter((f) => f.mover.dashed === f.frame);
  assert.ok(dashes.length >= 2, `${dashes.length} dashes`);
  const calls = frames.filter((f) => f.call?.number === dash.number);
  assert.deepEqual(
    calls.map((f) => f.frame),
    dashes.map((f) => f.frame),
  );
  for (const f of calls) {
    assert.deepEqual([called(f.call), f.call.at], [called(dash), f.at]);
    assert.deepEqual(sides(f.call), sidesOf(dash, f.at));
  }
});

test("the captivators stand while a catch's ending stands, so a fast star caught on the frame it sounds at its sway's end is not heard again", () => {
  const star = {
    x: 19,
    y: 18,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.CAPTIVATOR_QUICK, { facing: 2 })],
  };
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  const swaying = (s) => s.voices.filter((v) => v?.number === sway.number).length;
  const twin = beside(star);
  const ahead = soundsOf(twin);
  let at = 0;
  while (!swaying(ahead) && twin.words.frame < motion.turn)
    at = heard(twin, ahead, 1) && twin.words.frame - 1;
  const live = beside(star);
  const s = soundsOf(live);
  heard(live, s, at);
  const events = frame(live, 0);
  live.words.ending = motion.play.ending.captivator;
  sounded(s, live, events, eyeOf(live));
  assert.equal(swaying(s), 1, "called on the frame the catch comes");
  const w = live.world.walkers.get(live.world.captivators[0].slot);
  heard(live, s, 8);
  assert.ok(sway.angles.includes(w.theta), "the star standing at its sway's end");
  assert.equal(swaying(s), 1, "and not called again");
});

test("the moving spikes sound their rise and their retraction untagged on the frames of their cycle the table ships for their phase, heard from the game's eye at their block's centre, louder on the side of the screen they stand on", () => {
  const spike = (x, f3) => ({
    x,
    y: 17,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.MOVING_SPIKES, { colour: f3 })],
  });
  const spikes = [spike(16, 0), spike(18, 1)];
  const l = level([...row(17, 18), [16, 17, 17], [18, 17, 17]], [start(), ...spikes]);
  const live = standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const { cycle } = motion.types[TYPE.MOVING_SPIKES];
  const heardOn = [];
  for (let n = 0; n < 2 * cycle[0].length; n++) {
    let view = null;
    sounded(s, live, frame(live, 0), () => (view = gameView(live)));
    const calls = s.voices.filter((v) => v?.start === s.time && v.tag === SOUND.tag.none);
    const due = spikes.flatMap((r) => {
      const moment = spikeMomentOf(motion, phaseField(r.on[0]), n);
      if (!moment) return [];
      const at = fromEye(view, [r.x, r.y, r.z], SOUND);
      return [{ call: { ...called(moment), at, sides: sidesOf(moment, at) }, left: r.x < 17 }];
    });
    assert.equal(view !== null, due.length > 0, `the view built on frame ${n}`);
    assert.deepEqual(
      calls.map((v) => ({ ...called(v), at: v.at, sides: sides(v) })),
      due.map((d) => d.call),
      `frame ${n}`,
    );
    for (const { call, left } of due) assert.ok(left === call.sides[0] > call.sides[1], `${n}`);
    heardOn.push(...due.map(() => n));
  }
  assert.equal(heardOn.length, 2 * 2 * spikes.length, "each spike rose and retracted twice");
});

test("a moving spike's rise sounds on the frame its spikes turn deadly, so the ball stood on them the frame before is caught on the frame after, as the hazards read the frame before, in each of its phases", () => {
  const { rise } = types[TYPE.MOVING_SPIKES];
  const caught = (f) => f.events.some((e) => e.dying?.type === TYPE.MOVING_SPIKES);
  const short = { cell: [17, 17, 17], face: TOP, h: UP };
  for (const [phase, { length }] of motion.types[TYPE.MOVING_SPIKES].cycle.entries()) {
    const l = level(row(10, 18), [start(), on(15, TYPE.MOVING_SPIKES, { colour: phase })]);
    const twin = standing(l, short);
    const rose = heard(twin, soundsOf(twin), length).findIndex((f) =>
      f.calls.some((c) => c.number === rise.number),
    );
    assert.ok(rose >= 0, `phase ${phase}: risen within its cycle`);
    const live = standing(l, short);
    const s = soundsOf(live);
    heard(live, s, rose);
    stand(live, { cell: [17, 15, 17], face: TOP, h: UP });
    const [rising, after] = heard(live, s, 2);
    assert.deepEqual(rising.calls, [called(rise)], `phase ${phase}`);
    assert.deepEqual([caught(rising), caught(after)], [false, true], `phase ${phase}`);
  }
});

test("a silent call takes a voice as a heard one does, so a level with more moving spikes than voices fills every voice as they rise together and the rest find none", () => {
  const spikes = Array.from({ length: SOUND.voices + 6 }, (_, i) => ({
    x: 20,
    y: 2 + i,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.MOVING_SPIKES)],
  }));
  const l = level([...row(17, 18), ...spikes.map((r) => [r.x, r.y, r.z])], [start(), ...spikes]);
  const live = standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const { rise } = types[TYPE.MOVING_SPIKES];
  heard(live, s, rise.frames[0] + 1);
  const rising = s.voices.filter((v) => v?.number === rise.number);
  assert.ok(s.voices.every(Boolean), "every voice taken");
  assert.ok(rising.length < spikes.length, `${rising.length} of ${spikes.length} spikes heard`);
  assert.ok(
    rising.some((v) => v.left === 0 && v.right === 0),
    "silent ones among them",
  );
  assert.ok(
    rising.some((v) => v.left > 0 && v.right > 0),
    "beside heard ones",
  );
});
