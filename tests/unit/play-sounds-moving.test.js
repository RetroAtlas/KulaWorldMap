import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD, positionOf } from "../../public/js/play/ball.js";
import { end, frame, relevel, stand } from "../../public/js/play/rules.js";
import { pointOf } from "../../public/js/play/hazards.js";
import { drawnAt } from "../../public/js/play/world.js";
import { gameView } from "../../public/js/play/eye.js";
import {
  fromBall,
  fromEye,
  sounded,
  soundsOf,
  spikeMomentOf,
  tagOf,
} from "../../public/js/play/sounds.js";
import { index } from "../../public/js/viewer/data.js";
import { lands, phaseField } from "../../public/js/viewer/motion.js";
import { followedOf, sidesOf } from "../../public/js/viewer/sounds.js";
import {
  CORKSCREW,
  TABLES,
  TOP,
  UP,
  begin,
  level,
  motion,
  object,
  on,
  platform,
  play,
  row,
  standing,
  start,
} from "./hazards-level.js";
import { bounded } from "./rules-level.js";
import {
  SOUND,
  begun,
  called,
  calls,
  eyeOf,
  kinds,
  sides,
  stepped,
  tagged,
  types,
} from "./play-sounds-run.js";

/** `n` frames with `pad` held: mover `w` after each, where it lay from the ball's centre as the
    frame began and where it stood then, the same two `late`, from the ball's centre as the frame
    left it, and the voice, the cut voice and the call under `tag`. */
function moved(live, s, n, tag, w, pad = 0) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const centre = [...positionOf(live.ball)];
    const stood = [...w.pos];
    sounded(s, live, frame(live, pad), eyeOf(live));
    const after = positionOf(live.ball);
    const call = s.voices.find((v) => v?.tag === tag && v.start === s.time);
    const cut = s.voices.find((v) => v?.tag === tag && v.cut !== null);
    out.push({
      frame: live.words.frame - 1,
      mover: { ...w },
      at: fromBall(centre, w.pos),
      from: fromBall(centre, stood),
      late: { at: fromBall(after, w.pos), from: fromBall(after, stood) },
      voice: tagged(s, tag) && { ...tagged(s, tag) },
      cut: cut && { ...cut },
      call: call && { ...call },
    });
  }
  return out;
}

const same = (a, b) => a.every((v, i) => v === b[i]);

const RAIL = [
  [17, 17, 17],
  [17, 18, 17],
  [17, 15, 17],
];
const runner = () => platform(17, 15, 17, [19, 15, 17]);

/** A platform running two blocks along +x from the block ahead of the ball's block, the ball
    standing, its opening over where `opened`, the walkers laid by `kinds`. */
function railed(sound = SOUND, kinds = motion.kinds, opened = true) {
  const l = level(RAIL, [start(), runner()]);
  const tables = { ...TABLES, motion: { ...motion, kinds, sound } };
  const at = { cell: [17, 17, 17], face: TOP, h: UP };
  const live = opened ? standing(l, at, tables) : begin(l, at, tables);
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
  assert.deepEqual([called(voice), voice.tag], [called(hum), tag]);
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

test("a platform's hum is called and followed from the ball's centre as each frame began: a ball rolling past the platform hears each from where the frame found the ball, not from where the frame left it", () => {
  const record = platform(19, 15, 17, [21, 15, 17]);
  const l = level([...row(6, 18), [19, 15, 17]], [start(), record]);
  const live = standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
  const { hum } = kinds[KIND.PLATFORM];
  const tag = tagOf(
    hum,
    l.records.findIndex((r) => r.kind === KIND.PLATFORM),
  );
  const w = live.world.walkers.get(`${cellKey(19, 15, 17)}/null`);
  const frames = moved(live, soundsOf(live), 140, tag, w, PAD.up);
  const from = frames.findIndex((f) => f.voice);
  const to = frames.findIndex((f, i) => i > from && !f.voice);
  assert.ok(from > 0 && to > from + 1, "hummed, moved and arrived");
  const [first, ...followed] = frames.slice(from, to);
  assert.deepEqual(sides(first.voice), sidesOf(hum, first.from));
  assert.notDeepEqual(sidesOf(hum, first.late.from), sidesOf(hum, first.from), "the roll tells");
  for (const f of followed)
    assert.deepEqual(sides(f.voice), followedOf(hum, f.from), `frame ${f.frame}`);
  assert.ok(
    followed.some((f) => !same(followedOf(hum, f.late.from), followedOf(hum, f.from))),
    "the roll tells on a follow",
  );
});

test("where a disc's load lays a platform's dwell past its hum's count, as the Japanese disc's load does, the run's start calls the hum in the run of the routine it comes down to the count in, from where the platform stood less the vector the load hands the routine, both sides at nothing and a voice taken, and the first frame follows it as the platform moves, while a sound made for the run past its first frame calls no such hum", () => {
  const japanese = releases[2].objects.motion;
  const { live, hum, tag, w } = railed(
    { ...SOUND, kinds: { ...kinds, [KIND.PLATFORM]: japanese.sound.kinds[KIND.PLATFORM] } },
    { ...motion.kinds, ...japanese.kinds },
  );
  const due = w.early.filter((run) => run.dwell === hum.dwell);
  assert.equal(due.length, 1, "the count comes down to the hum's count in one run");
  const s = soundsOf(live);
  const voice = tagged(s, tag);
  assert.deepEqual([called(voice), voice.start], [called(hum), 0], "called as the run starts");
  assert.deepEqual(sides(voice), sidesOf(hum, fromBall(hum.loader, due[0].from)));
  assert.deepEqual(sides(voice), [0, 0], "silent");
  const frames = moved(live, s, 60, tag, w);
  const arrives = frames.findIndex((f) => f.mover.dwell === motion.kinds[KIND.PLATFORM].dwell);
  assert.ok(arrives > 0);
  for (const f of frames.slice(0, arrives))
    assert.deepEqual(sides(f.voice), followedOf(hum, f.from), `frame ${f.frame}`);
  assert.equal(frames[arrives].voice, null, "cut as it arrives");
  assert.equal(tagged(soundsOf(live), tag), null, "nor made past the run's first frame");
  const us = railed();
  assert.equal(
    tagged(soundsOf(us.live), us.tag),
    null,
    "where the load lays nothing, no hum before the first frame",
  );
});

test("a frame the opening holds makes none of the calls of what moves: a platform its first frame leaves on its hum's count hums once, though the hold keeps the count there, and moves and follows once the hold is over", () => {
  const { hum } = kinds[KIND.PLATFORM];
  const entry = motion.kinds[KIND.PLATFORM];
  const laid = {
    ...motion.kinds,
    [KIND.PLATFORM]: { ...entry, laid: entry.ahead + 1 + hum.dwell },
  };
  const { live, tag, w } = railed(SOUND, laid, false);
  const { from, to } = live.opening;
  const s = soundsOf(live);
  assert.equal(tagged(s, tag), null);
  const frames = moved(live, s, to + 1, tag, w);
  assert.equal(frames[0].mover.dwell, hum.dwell, "the first frame leaves it on the count");
  assert.deepEqual(
    frames.map((f) => Boolean(f.call)),
    frames.map((_, n) => n === 0),
    "called on the first frame alone",
  );
  assert.ok(
    frames.slice(from, to).every((f) => f.mover.dwell === hum.dwell),
    "held on the count",
  );
  assert.notDeepEqual(frames[to].at, frames[to].from, "moving once the hold is over");
  assert.deepEqual(sides(frames[to].voice), followedOf(hum, frames[to].from), "and followed");
});

test("a hum's tag is the table's tag at a level's first record and the table's step more for each record on, and a fast star's whirr's tag the same by its entry", () => {
  const { hum } = kinds[KIND.PLATFORM];
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  for (const [moment, step] of [
    [hum, hum.per.record],
    [sway, sway.per.entry],
  ]) {
    assert.equal(tagOf(moment, 0), moment.tag);
    for (let n = 0; n < SOUND.voices; n++)
      assert.equal(tagOf(moment, n + 1) - tagOf(moment, n), step, `${moment.number}: ${n}`);
  }
});

test("two platforms of one level hum under a tag each, and the hum of each is followed from its own platform and cut as that platform arrives, the other platform's hum ringing on", () => {
  const second = platform(15, 17, 17, [15, 14, 17]);
  const l = level([...RAIL, [15, 17, 17]], [start(), runner(), second]);
  const { hum } = kinds[KIND.PLATFORM];
  const [first, other] = [runner(), second].map(({ x, y, z }) => {
    const live = standing(l, { cell: [17, 17, 17], face: TOP, h: UP });
    const tag = tagOf(
      hum,
      l.records.findIndex((r) => r.x === x && r.y === y),
    );
    const w = live.world.walkers.get(`${cellKey(x, y, z)}/null`);
    const frames = moved(live, soundsOf(live), 200, tag, w);
    const from = frames.findIndex((f) => f.voice);
    const to = frames.findIndex((f, i) => i > from && !f.voice);
    assert.ok(from > 0 && to > from, `${tag}: hummed and arrived`);
    assert.deepEqual(sides(frames[from].voice), sidesOf(hum, frames[from].at), `${tag}`);
    for (const f of frames.slice(from + 1, to))
      assert.deepEqual(sides(f.voice), followedOf(hum, f.from), `${tag}: frame ${f.frame}`);
    assert.deepEqual(sides(frames[to].cut), followedOf(hum, frames[to].from), `${tag}: cut`);
    return { tag, from, to };
  });
  assert.notEqual(first.tag, other.tag);
  assert.ok(other.from < first.to && first.to < other.to, "the first cut as the other hums on");
});

/** A railed platform stepped until it moves with its hum, then the level laid again under the run
    as the rail's blocks with `blocks` more and `records`: the run, its sound, the hum and the tag
    it stands under. */
function edited(records, blocks = []) {
  const { live, hum, tag, w } = railed();
  const s = soundsOf(live);
  stepped(live, s, 300, 0, () => tagged(s, tag) && w.dwell === 0);
  assert.ok(tagged(s, tag), "humming as the level is laid again");
  const l = level([...RAIL, ...blocks], records);
  relevel(live, l, index(l));
  return { live, s, hum, tag };
}

const humming = (s, hum) => s.voices.filter((v) => v?.number === hum.number && v.cut === null);

test("a level laid again under the run without its humming platform cuts the hum on the first frame after it and no other voice, and no hum is called or stands from there", () => {
  const { live, s, hum } = edited([start()]);
  const others = s.voices.filter((v) => v && v.number !== hum.number);
  assert.ok(others.length, "another voice ringing as the level is laid again");
  stepped(live, s, 1);
  assert.deepEqual(humming(s, hum), [], "cut on the first frame after");
  assert.ok(
    others.every((v) => v.cut === null),
    "and no other voice with it",
  );
  const frames = stepped(live, s, 300);
  assert.ok(!calls(frames).some((c) => c.number === hum.number), "no hum called");
  assert.deepEqual(
    s.voices.filter((v) => v?.number === hum.number),
    [],
    "and none standing",
  );
});

test("a level laid again under the run with a record ahead of its humming platform's record cuts the hum under the tag the platform had on the first frame after it, and the platform, laid as the level's start lays it, hums under its record's tag as it now is on the last frame of its next dwell, the one hum standing", () => {
  const { live, s, hum, tag } = edited([start(), on(10, TYPE.COIN), runner()], [[17, 10, 17]]);
  const now = tagOf(
    hum,
    live.level.records.findIndex((r) => r.kind === KIND.PLATFORM),
  );
  assert.notEqual(now, tag, "the platform's record moved");
  stepped(live, s, 1);
  assert.deepEqual(humming(s, hum), [], "cut on the first frame after");
  const w = live.world.walkers.get(`${cellKey(17, 15, 17)}/null`);
  const frames = stepped(live, s, 300, 0, () => w.dwell === hum.dwell);
  assert.deepEqual(
    frames.map((f) => f.calls.some((c) => c.number === hum.number)),
    frames.map((_, n) => n === frames.length - 1),
    "called on the last frame of its next dwell alone",
  );
  stepped(live, s, 1);
  assert.deepEqual(
    humming(s, hum).map((v) => v.tag),
    [now],
    "one hum as the platform sets off, under the tag as it now is",
  );
});

test("a level laid again under the run with its humming platform's record where it was cuts the hum at the sides it stood at: the platform, laid again under the same tag, moves on the first frame after it, and that frame's follow takes no cut voice", () => {
  const { live, s, hum, tag } = edited([start(), runner()]);
  const record = live.level.records.findIndex((r) => r.kind === KIND.PLATFORM);
  assert.equal(tagOf(hum, record), tag, "under the same tag");
  const stood = sides(tagged(s, tag));
  const w = live.world.walkers.get(`${cellKey(17, 15, 17)}/null`);
  const [first] = moved(live, s, 1, tag, w);
  assert.equal(first.mover.dwell, 0, "moving, so the frame follows under its tag");
  assert.notDeepEqual(followedOf(hum, first.at), stood, "a follow would tell");
  assert.deepEqual([first.voice, sides(first.cut)], [null, stood]);
});

test("a level laid again under the run lays its moving spikes again: a spike the edit adds sounds its rise and its retraction through its next cycle, and one the edit takes away sounds no more", () => {
  const spike = { x: 18, y: 17, z: 17, kind: 0, on: [object(TOP, TYPE.MOVING_SPIKES)] };
  const bare = level(row(17, 18), [start()]);
  const spiked = level([...row(17, 18), [18, 17, 17]], [start(), spike]);
  const { rise, retract } = types[TYPE.MOVING_SPIKES];
  const { length } = motion.types[TYPE.MOVING_SPIKES].cycle[phaseField(spike.on[0])];
  const heard = (frames) =>
    calls(frames).filter((c) => c.number === rise.number || c.number === retract.number);
  for (const [from, to, after] of [
    [bare, spiked, [called(rise), called(retract)]],
    [spiked, bare, []],
  ]) {
    const live = standing(from, { cell: [17, 18, 17], face: TOP, h: UP });
    const s = soundsOf(live);
    assert.deepEqual(heard(stepped(live, s, 1)), [], "the spikes asked for before the edit");
    relevel(live, to, index(to));
    assert.deepEqual(heard(stepped(live, s, length)), after);
  }
});

/** A level with `record` standing beside the ball's row, the ball standing at the row's end. */
function beside(record, blocks = [[record.x, record.y, record.z]]) {
  const l = level([...row(10, 18), ...blocks], [start(), record]);
  return standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
}

/** The frame of a run of `make()` at rest on which `moment` is first called. */
function firstOn(make, moment) {
  const live = make();
  const s = soundsOf(live);
  const sounds = () => begun(s).some((c) => c.number === moment.number);
  return stepped(live, s, motion.turn, 0, sounds).length - 1;
}

const STAR = {
  x: 19,
  y: 18,
  z: 17,
  kind: 0,
  on: [object(TOP, TYPE.CAPTIVATOR_QUICK, { facing: 2 })],
};

test("the fast star sounds under its entry's tag on the frames its sway's angle stands at an angle the table ships, at the sides it is heard at from where the frame's step laid it less the ball's centre as the frame began, silent ones too, and follows its voice at half on every other frame from there", () => {
  const live = beside(STAR);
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
    assert.deepEqual([called(f.call), f.call.tag], [called(sway), tag]);
    assert.notDeepEqual(f.at, f.from);
    assert.deepEqual(sides(f.call), sidesOf(sway, f.at));
  }
  const [near, far] = calls.map((f) => f.call);
  assert.ok(near.right > near.left, "heard on the right as it swings toward the ball");
  assert.deepEqual(sides(far), [0, 0], "silent as it swings away, a voice taken all the same");
  const after = frames[calls[0].frame + 1];
  assert.notDeepEqual(after.at, after.from);
  assert.deepEqual(sides(after.voice), followedOf(sway, after.at));
});

test("two fast stars sound under a tag each, by their entries in the loader's order, and the voice of each follows its own star alone", () => {
  const other = { ...STAR, x: 15, on: [object(TOP, TYPE.CAPTIVATOR_QUICK, { facing: 4 })] };
  const l = level([...row(10, 18), [STAR.x, 18, 17], [other.x, 18, 17]], [start(), STAR, other]);
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  const [right, left] = [0, 1].map((entry) => {
    const live = standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
    const s = soundsOf(live);
    const tag = tagOf(sway, entry);
    const w = live.world.walkers.get(live.world.captivators[entry].slot);
    let first = null;
    for (let n = 0; n < motion.turn && !first?.call; n++) [first] = moved(live, s, 1, tag, w);
    assert.ok(first.call, `${entry}: called under its own tag`);
    assert.deepEqual(sides(first.call), sidesOf(sway, first.at), `${entry}`);
    const [after] = moved(live, s, 1, tag, w);
    assert.deepEqual(sides(after.voice), followedOf(sway, after.at), `${entry}: followed`);
    return after.voice;
  });
  assert.ok(right.right > right.left && left.left > left.right, "each on its own side");
});

test("a fast star's whirr is called and followed from the ball's centre as each frame began: a ball set rolling past the star just before it sounds hears it from where the frame found the ball, not from where the frame left it", () => {
  const star = { ...STAR, y: 17 };
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  const at = firstOn(() => beside(star), sway);
  const roll = 13;
  const live = beside(star);
  const s = soundsOf(live);
  const entry = live.world.captivators.findIndex((c) => c.m.type === TYPE.CAPTIVATOR_QUICK);
  const tag = tagOf(sway, entry);
  const w = live.world.walkers.get(live.world.captivators[entry].slot);
  moved(live, s, at - roll, tag, w);
  const [first, after] = moved(live, s, roll + 2, tag, w, PAD.up).slice(roll);
  assert.ok(first.call, "called as the ball rolls");
  assert.deepEqual(sides(first.call), sidesOf(sway, first.at));
  assert.notDeepEqual(sidesOf(sway, first.late.at), sidesOf(sway, first.at), "the roll tells");
  assert.deepEqual(sides(after.voice), followedOf(sway, after.at));
  assert.notDeepEqual(followedOf(sway, after.late.at), followedOf(sway, after.at), "and again");
});

test("the corkscrew sounds its landing untagged on the frames its move lands it, at the sides it is heard at from where it stood as the frame began, not where its move left it, less the ball's centre as the frame began, the ball rolling by", () => {
  const live = beside({
    x: 18,
    y: 13,
    z: 17,
    kind: 0,
    on: [object(TOP, CORKSCREW, { colour: 3 })],
  });
  const s = soundsOf(live);
  const { bounce } = types[CORKSCREW];
  const [c] = live.world.captivators;
  const calls = [];
  const landings = [];
  for (let n = 0; n < 400; n++) {
    const centre = [...positionOf(live.ball)];
    sounded(s, live, frame(live, PAD.up), eyeOf(live));
    const { moved } = live.world;
    if (lands(c.entry, c.m, moved)) landings.push(n);
    const stood = pointOf(live, c, moved - 1);
    for (const v of s.voices.filter((v) => v?.start === s.time && v.number === bounce.number))
      calls.push({
        n,
        v,
        at: fromBall(centre, stood),
        moved: fromBall(centre, pointOf(live, c, moved)),
        late: fromBall(positionOf(live.ball), stood),
      });
  }
  assert.equal(live.world.moved, 400, "moved on every frame");
  assert.ok(landings.length > 1, String(landings.length));
  assert.deepEqual(
    calls.map((f) => f.n),
    landings,
  );
  for (const { v, at } of calls) {
    assert.deepEqual([called(v), v.tag], [called(bounce), SOUND.tag.none]);
    assert.deepEqual(sides(v), sidesOf(bounce, at));
  }
  const tells = (other) =>
    calls.some((f) => !same(sidesOf(bounce, f[other]), sidesOf(bounce, f.at)));
  assert.ok(tells("moved"), "its move tells on a landing");
  assert.ok(tells("late"), "the ball's roll tells on a landing");
});

const WANDERER = {
  x: 19,
  y: 15,
  z: 17,
  kind: 0,
  on: [object(TOP, TYPE.CAPTIVATOR_WANDERING, { facing: 4 })],
};
const WALK = [12, 13, 14, 15, 16, 17, 18].map((y) => [19, y, 17]);

test("the wandering ball sounds its dash untagged on the frame its shake ends, at the sides it is heard at from where it stands less the ball's centre as the frame began, the ball rolling by", () => {
  const live = beside(WANDERER, WALK);
  const { dash } = types[TYPE.CAPTIVATOR_WANDERING];
  const w = live.world.walkers.get(live.world.captivators[0].slot);
  const frames = moved(live, soundsOf(live), 260, SOUND.tag.none, w, PAD.up);
  const dashes = frames.filter((f) => f.mover.dashed === drawnAt(live, f.frame));
  assert.ok(dashes.length >= 2, `${dashes.length} dashes`);
  const calls = frames.filter((f) => f.call?.number === dash.number);
  assert.deepEqual(
    calls.map((f) => f.frame),
    dashes.map((f) => f.frame),
  );
  for (const f of calls) {
    assert.deepEqual(called(f.call), called(dash));
    assert.deepEqual(sides(f.call), sidesOf(dash, f.at));
  }
  assert.ok(
    calls.some((f) => !same(sidesOf(dash, f.late.at), sidesOf(dash, f.at))),
    "the ball's roll tells on a dash",
  );
});

test("on a frame a platform's hum and a captivator's call both fall on, the hum is called first and takes the earlier voice", () => {
  const cork = { x: 19, y: 18, z: 17, kind: 0, on: [object(TOP, CORKSCREW, { colour: 2 })] };
  const l = level([...RAIL, [19, 18, 17]], [start(), runner(), cork]);
  const live = standing(l, { cell: [17, 17, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const both = [kinds[KIND.PLATFORM].hum, types[CORKSCREW].bounce];
  const together = () => both.every((m) => begun(s).some((c) => c.number === m.number));
  const frames = stepped(live, s, motion.turn, 0, together);
  assert.ok(together(), "a frame both sound on");
  assert.deepEqual(frames.at(-1).calls, both.map(called));
});

test("the captivators stand while a catch's ending stands, so a fast star caught on the frame it sounds at its sway's end is not heard again", () => {
  const { sway } = types[TYPE.CAPTIVATOR_QUICK];
  const swaying = (s) => s.voices.filter((v) => v?.number === sway.number).length;
  const twin = beside(STAR);
  const ahead = soundsOf(twin);
  let at = 0;
  for (const more = bounded(motion.turn); !swaying(ahead) && more();)
    at = stepped(twin, ahead, 1) && twin.words.frame - 1;
  const live = beside(STAR);
  const s = soundsOf(live);
  stepped(live, s, at);
  const events = frame(live, 0);
  live.words.ending = motion.play.ending.captivator;
  sounded(s, live, events, eyeOf(live));
  assert.equal(swaying(s), 1, "called on the frame the catch comes");
  const w = live.world.walkers.get(live.world.captivators[0].slot);
  stepped(live, s, 8);
  assert.ok(sway.angles.includes(w.theta), "the star standing at its sway's end");
  assert.equal(swaying(s), 1, "and not called again");
});

/** A run of `make()` ended by a way out on the frame `moment` is first called with the ball at
    rest: that frame's calls, and those of as many passes of the ending after it as the table has
    voices, each handed what builds the game's view only where `eyed`. */
function endedOn(make, moment, eyed = false) {
  const at = firstOn(make, moment);
  const live = make();
  const s = soundsOf(live);
  stepped(live, s, at);
  const events = frame(live, 0);
  end(live, play.ending.exit, events);
  sounded(s, live, events, eyeOf(live));
  const first = begun(s);
  const after = [];
  for (let pass = 0; pass < SOUND.voices; pass++) {
    sounded(s, live, [], eyed ? eyeOf(live) : null);
    after.push(...begun(s));
  }
  return { first, after };
}

test("once an outcome stands nothing that moves is called again, though the walkers stand where its frame left them: an outcome on the frame a platform stands on its hum's count, a corkscrew lands, a wandering ball's shake ends or a fast star's sway stands at its angle calls that sound once, and no pass of the ending after it calls anything", () => {
  const cases = [
    [() => railed().live, kinds[KIND.PLATFORM].hum],
    [() => beside(on(15, CORKSCREW, { colour: 3 }), []), types[CORKSCREW].bounce],
    [() => beside(WANDERER, WALK), types[TYPE.CAPTIVATOR_WANDERING].dash],
    [() => beside(STAR), types[TYPE.CAPTIVATOR_QUICK].sway],
  ];
  for (const [make, moment] of cases) {
    const { first, after } = endedOn(make, moment);
    assert.deepEqual(first, [called(moment)], `${moment.number}: on the outcome's frame`);
    assert.deepEqual(after, [], `${moment.number}: on the passes after`);
  }
});

test("the moving spikes sound their rise and their retraction untagged on the frames of their cycle the table ships for their phase, counted by the game's draw, heard from the game's eye at their block's centre, louder on the side of the screen they stand on", () => {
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
      const moment = spikeMomentOf(motion, phaseField(r.on[0]), drawnAt(live, n));
      if (!moment) return [];
      const at = fromEye(view, [r.x, r.y, r.z], SOUND);
      return [{ call: { ...called(moment), sides: sidesOf(moment, at) }, left: r.x < 17 }];
    });
    assert.equal(view !== null, due.length > 0, `the view built on frame ${n}`);
    assert.deepEqual(
      calls.map((v) => ({ ...called(v), sides: sides(v) })),
      due.map((d) => d.call),
      `frame ${n}`,
    );
    for (const { call, left } of due) assert.ok(left === call.sides[0] > call.sides[1], `${n}`);
    heardOn.push(...due.map(() => n));
  }
  assert.equal(heardOn.length, 2 * 2 * spikes.length, "each spike rose and retracted twice");
});

test("a moving spike's block is heard from its centre, the cell's own point by the table's shift, as the game's view turns and moves it, in whole units", () => {
  const sound = { from: { eye: { shift: 9 } } };
  assert.deepEqual(
    fromEye((p) => p, [17, 16, 15], sound),
    [8704, 8192, 7680],
  );
  const turned = ([x, y, z]) => [z + 0.4, -x - 0.6, y];
  assert.deepEqual(fromEye(turned, [1, 2, 3], sound), [1536, -513, 1024]);
});

test("what moves is heard from where it stands less the ball's centre along each of the level's axes, in whole units", () => {
  assert.deepEqual(fromBall([8704, 8192, 7680], [9216, 8192, 7168]), [512, 0, -512]);
  assert.deepEqual(fromBall([0.6, -0.6, 2.3], [3, 3, 3]), [2, 4, 1]);
});

test("a moving spike's moment is its rise or its retraction on the frame of its phase's cycle the table gives each, round after round, and nothing on any other frame", () => {
  const spikes = String(TYPE.MOVING_SPIKES);
  const rise = { frames: [3, 4] };
  const retract = { frames: [5, 1] };
  const table = {
    types: { [spikes]: { cycle: [Array(8), Array(6)] } },
    sound: { types: { [spikes]: { rise, retract } } },
  };
  const on = (phase, n, moment) =>
    [...Array(n).keys()].filter((k) => spikeMomentOf(table, phase, k) === moment);
  for (const [phase, n, rises, retractions] of [
    [0, 16, [3, 11], [5, 13]],
    [1, 12, [4, 10], [1, 7]],
  ]) {
    assert.deepEqual(on(phase, n, rise), rises, `phase ${phase}`);
    assert.deepEqual(on(phase, n, retract), retractions, `phase ${phase}`);
    assert.equal(on(phase, n, null).length, n - rises.length - retractions.length);
  }
});

test("a moving spike's rise sounds on the frame its spikes turn deadly, so the ball stood on them the frame before is caught on the frame after, as the hazards read the frame before, in each of its phases", () => {
  const { rise } = types[TYPE.MOVING_SPIKES];
  const caught = (f) => f.events.some((e) => e.dying?.type === TYPE.MOVING_SPIKES);
  const short = { cell: [17, 17, 17], face: TOP, h: UP };
  for (const [phase, { length }] of motion.types[TYPE.MOVING_SPIKES].cycle.entries()) {
    const l = level(row(10, 18), [start(), on(15, TYPE.MOVING_SPIKES, { colour: phase })]);
    const twin = standing(l, short);
    const rose = stepped(twin, soundsOf(twin), length).findIndex((f) =>
      f.calls.some((c) => c.number === rise.number),
    );
    assert.ok(rose >= 0, `phase ${phase}: risen within its cycle`);
    const live = standing(l, short);
    const s = soundsOf(live);
    stepped(live, s, rose);
    stand(live, { cell: [17, 15, 17], face: TOP, h: UP });
    const [rising, after] = stepped(live, s, 2);
    assert.deepEqual(rising.calls, [called(rise)], `phase ${phase}`);
    assert.deepEqual([caught(rising), caught(after)], [false, true], `phase ${phase}`);
  }
});

test("the module calls no moving spike once an outcome stands, whatever it is handed: an ending's passes handed what builds the game's view, which play hands none of them, call no rise after an outcome on the frame of one, though the draw's count stands on that frame", () => {
  const spike = { x: 18, y: 17, z: 17, kind: 0, on: [object(TOP, TYPE.MOVING_SPIKES)] };
  const l = level([...row(17, 18), [18, 17, 17]], [start(), spike]);
  const { rise } = types[TYPE.MOVING_SPIKES];
  const make = () => standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
  const { first, after } = endedOn(make, rise, true);
  assert.deepEqual(first, [called(rise)], "on the outcome's frame");
  assert.deepEqual(after, [], "on the passes after");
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
  const { length } = motion.types[TYPE.MOVING_SPIKES].cycle[0];
  const risen = [...Array(length).keys()].find(
    (n) => spikeMomentOf(motion, 0, drawnAt(live, n)) === rise,
  );
  stepped(live, s, risen + 1);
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
