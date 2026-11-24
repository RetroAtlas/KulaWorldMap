import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE, cellKey } from "../../public/js/format/lattice.js";
import { mapData, releases } from "./fixtures.js";
import { PAD, REST, aloft, blockUnder, positionOf } from "../../public/js/play/ball.js";
import { end, frame, restart } from "../../public/js/play/rules.js";
import { SCREEN } from "../../public/js/play/passes.js";
import { secondsOf } from "../../public/js/play/phrases.js";
import { pointOf } from "../../public/js/play/hazards.js";
import { gameView } from "../../public/js/play/eye.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import { lands } from "../../public/js/viewer/motion.js";
import { followedOf, sidesOf } from "../../public/js/viewer/sounds.js";
import {
  CORKSCREW,
  TOP,
  UP,
  begin,
  level,
  link,
  motion,
  object,
  on,
  platform,
  play,
  row,
  slot,
  standing,
  start,
} from "./hazards-level.js";
import {
  ASKS,
  COUNT,
  ROOMS,
  begin as beginRun,
  counted,
  level as keyless,
  room,
} from "./rules-level.js";

const SOUND = motion.sound;
const { types, kinds, moments } = SOUND;

const called = ({ number, volume }) => ({ number, volume });

/** What play hands a frame to build the game's view by, as the frame left the run. */
const eyeOf = (live) => () => gameView(live);

/** The calls made on the frame just run: the voices begun at the table's time now. */
const begun = (s) => s.voices.filter((v) => v?.start === s.time).map(called);

/** Up to `n` frames through the rules and then the sound, until `until`: events and calls a frame. */
function heard(live, s, n, pad = 0, until = () => false) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const events = frame(live, pad);
    sounded(s, live, events, eyeOf(live));
    out.push({ events, calls: begun(s) });
    if (until(events)) break;
  }
  return out;
}

const calls = (frames) => frames.flatMap((f) => f.calls);
const has = (name) => (events) => events.some((e) => e[name]);

/** A crumbling block's record at the row's cell at `y`, whole. */
const crumbling = (y) => ({ x: 17, y, z: 17, kind: KIND.CRUMBLING, type: 1, f: Array(11).fill(0) });

test("a coin's take calls the coin's take on the frame the ball takes it, and nothing before", () => {
  const live = begin(level(row(10, 18), [start(), on(16, TYPE.COIN)]));
  const frames = heard(live, soundsOf(live), 200, PAD.up, has("took"));
  assert.ok(frames.at(-1).events.some((e) => e.took?.type === TYPE.COIN));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.COIN].take)]);
  assert.deepEqual(calls(frames), [called(types[TYPE.COIN].take)]);
});

test("a key's take calls the key's take while keys are left, and the last key's calls the last key in its place as it opens the exits", () => {
  const l = keyless(row(10, 18), [start(), on(16, TYPE.KEY), on(13, TYPE.KEY)], 99, false);
  const live = beginRun(l);
  const frames = heard(live, soundsOf(live), 300, PAD.up, has("opened"));
  assert.deepEqual(
    frames.filter((f) => has("took")(f.events)).map((f) => f.calls),
    [[called(types[TYPE.KEY].take)], [called(types[TYPE.KEY].last)]],
  );
  assert.deepEqual(calls(frames), [called(types[TYPE.KEY].take), called(types[TYPE.KEY].last)]);
});

test("a pill's take calls its type's take, the bouncy pill's a number other than its type", () => {
  const live = begin(level(row(10, 18), [start(), on(16, TYPE.BOUNCY_PILL)]));
  const frames = heard(live, soundsOf(live), 200, PAD.up, has("took"));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.BOUNCY_PILL].take)]);
  assert.notEqual(types[TYPE.BOUNCY_PILL].take.number, TYPE.BOUNCY_PILL);
});

test("a switch's throw calls by the state it stood in, its throw off from on and its throw on from off", () => {
  const switches = [15, 13].map((y) => on(y, TYPE.SWITCH, { colour: 2 }));
  const live = begin(level(row(10, 18), [start(), ...switches]));
  const frames = heard(live, soundsOf(live), 200, PAD.up, () => blockUnder(live.ball)[1] < 13);
  assert.deepEqual(
    frames.filter((f) => has("threw")(f.events)).map((f) => f.calls),
    [[called(types[TYPE.SWITCH].off)], [called(types[TYPE.SWITCH].on)]],
  );
});

test("a teleporter's send calls the send on the frame it sends the ball, and its count's start nothing", () => {
  const near = {
    x: 17,
    y: 15,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.TELEPORTER, { link: link(2) })],
  };
  const far = {
    x: 20,
    y: 12,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.TELEPORTER, { link: link(1) })],
  };
  const live = begin(level([...row(10, 18), [20, 12, 17]], [start(), near, far]));
  const frames = heard(live, soundsOf(live), 300, PAD.up, has("sent"));
  assert.ok(frames.some((f) => has("sending")(f.events)));
  assert.deepEqual(calls(frames), [called(types[TYPE.TELEPORTER].send)]);
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.TELEPORTER].send)]);
});

test("a boost button's launch calls the launch on the frame it launches the ball", () => {
  const live = begin(level(row(5, 18), [start(), on(16, TYPE.BOOST_BUTTON)]));
  live.words.wait = 0;
  const frames = heard(live, soundsOf(live), 200, PAD.up, has("boosted"));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.BOOST_BUTTON].launch)]);
  assert.deepEqual(calls(frames), [called(types[TYPE.BOOST_BUTTON].launch)]);
});

test("a crumbling block's break calls the break once, as the ball first stands on it whole, though the block breaks again on every frame the ball stands there", () => {
  const l = level([...row(15, 18), [17, 15, 19]], [start(), crumbling(15)]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const frames = heard(live, soundsOf(live), 18);
  assert.ok(frames.every((f) => has("broke")(f.events)));
  assert.deepEqual(frames[0].calls, [called(kinds[KIND.CRUMBLING].break)]);
  assert.deepEqual(calls(frames), [called(kinds[KIND.CRUMBLING].break)]);
});

test("the spikes' catch calls their type's catch on the frame they kill the ball", () => {
  const live = begin(level(row(10, 18), [start(), on(15, TYPE.SPIKES)]));
  const frames = heard(live, soundsOf(live), 200, PAD.up, has("dying"));
  assert.ok(frames.at(-1).events.some((e) => e.dying?.type === TYPE.SPIKES));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.SPIKES].catch)]);
});

test("a captivator's catch calls its type's catch, where the hedgehog's catch in its brown form calls nothing, as its take in its green form calls nothing", () => {
  const landed = motion.types[String(CORKSCREW)].phases.indexOf(0);
  const l = level(row(10, 18), [start(), on(15, CORKSCREW, { colour: landed })]);
  const caught = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const [first] = heard(caught, soundsOf(caught), 1);
  assert.ok(first.events.some((e) => e.dying?.type === CORKSCREW));
  assert.deepEqual(first.calls, [called(types[CORKSCREW].catch)]);

  const hedgehog = level(row(10, 18), [start(), on(16, TYPE.HEDGEHOG)]);
  const at = { cell: [17, 16, 17], face: TOP, h: UP };
  const brown = begin(hedgehog, at);
  brown.world.pickups.get(slot([17, 16, 17])).phase = [0, 0, 0];
  brown.words.wait = 0;
  const [touched] = heard(brown, soundsOf(brown), 1);
  assert.ok(touched.events.some((e) => e.dying?.type === TYPE.HEDGEHOG));
  assert.deepEqual(touched.calls, []);
  const green = begin(hedgehog, at);
  green.world.pickups.get(slot([17, 16, 17])).phase = [motion.types[TYPE.HEDGEHOG].form.past, 0, 0];
  const taken = heard(green, soundsOf(green), 5, 0, has("took"));
  assert.ok(taken.at(-1).events.some((e) => e.took?.type === TYPE.HEDGEHOG));
  assert.deepEqual(calls(taken), []);
});

test("a jump's landing on a block and a hop's end call the landing on the frame the ball comes down", () => {
  const live = standing(level(row(10, 18), [start()]), { cell: [17, 18, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const jump = heard(live, s, 40, PAD.up | PAD.cross, (events) =>
    events.some((e) => e.at === "landed"),
  );
  assert.deepEqual(jump.at(-1).calls, [called(moments.land)]);
  assert.deepEqual(calls(jump), [called(moments.land)]);
  const hop = heard(live, s, 40, PAD.cross, has("hopped"));
  assert.deepEqual(hop.at(-1).calls, [called(moments.land)]);
  assert.deepEqual(calls(hop), [called(moments.land)]);
});

test("a landing on a block calls the landing once the view has marked the ball live, after the run's first frame, with no teleporter's mark and the start's guard down, where a landing on a platform, a hop's end and a block met in the air call it whatever those hold", () => {
  const onBlock = [{ at: "landed", down: 0 }];
  const others = [
    [{ rode: { key: "rail" } }, { at: "landed" }],
    [{ hopped: true }],
    [{ met: "wall" }],
    [{ met: "ceiling" }],
  ];
  const callsOn = (out, words = {}, frames = 1) => {
    const live = begin(level(row(10, 18), [start()]));
    Object.assign(live.words, { wait: 0, ...words });
    const s = soundsOf(live);
    for (let f = 1; f < frames; f++) sounded(s, live, []);
    sounded(s, live, out);
    return begun(s);
  };
  const land = [called(moments.land)];
  assert.deepEqual(callsOn(onBlock, {}, 2), land);
  assert.deepEqual(callsOn(onBlock), [], "on the run's first frame");
  assert.deepEqual(callsOn(onBlock, { marker: TYPE.TELEPORTER }, 2), [], "a teleporter's mark");
  assert.deepEqual(callsOn(onBlock, { marker: TYPE.SWITCH }, 2), land, "a switch's mark");
  assert.deepEqual(callsOn(onBlock, { guard: 1 }, 2), [], "the start's guard");
  for (const out of others) {
    assert.deepEqual(callsOn(out), land, JSON.stringify(out));
    assert.deepEqual(callsOn(out, { marker: TYPE.TELEPORTER, guard: 1 }, 2), land);
  }
});

test("a block marked on a level with no key calls the mark at its own volume as the ball first stands on the block", () => {
  const live = beginRun(keyless(row(10, 18), [start()], 99, false));
  const [first] = heard(live, soundsOf(live), 1);
  assert.ok(first.events.some((e) => e.marked));
  assert.deepEqual(first.calls, [called(moments.mark)]);
  assert.notEqual(moments.mark.volume, moments.land.volume);
});

test("a run's sound calls the level's start as it is made, on an arcade level, and nothing in a Simon room", () => {
  const s = soundsOf(begin(level(row(10, 18), [start()])));
  assert.deepEqual(s.voices.filter(Boolean).map(called), [called(moments.start)]);
  assert.equal(s.voices.find(Boolean).start, 0);
  assert.deepEqual(soundsOf(beginRun(room())).voices.filter(Boolean), []);
});

test("a frame's calls take the table's free voices, and a call with none free, or whose number takes no sample, takes none", () => {
  const live = beginRun(room());
  const s = soundsOf(live);
  const marks = Array.from({ length: SOUND.voices + 1 }, () => ({ marked: {} }));
  sounded(s, live, marks);
  assert.equal(s.voices.length, SOUND.voices);
  assert.deepEqual(s.voices.map(called), Array(SOUND.voices).fill(called(moments.mark)));
  const none = SOUND.table.findIndex((sample) => sample < 0);
  const silent = {
    ...live,
    tables: {
      ...live.tables,
      motion: {
        ...motion,
        sound: { ...SOUND, moments: { ...moments, mark: { number: none, volume: 1 } } },
      },
    },
  };
  const quiet = soundsOf(silent);
  sounded(quiet, silent, [{ marked: {} }]);
  assert.deepEqual(quiet.voices.filter(Boolean), []);
});

test("a voice is keyed off on the first frame whose time reaches its sound's end and freed the table's passes after an end on, at full pace and at the lethargy pill's slower pace alike", () => {
  const freed = (screen) => {
    const live = beginRun(room());
    live.words.screen = screen;
    const s = soundsOf(live);
    sounded(s, live, [{ marked: {} }]);
    const [v] = s.voices;
    let reached = null;
    let frames = 1;
    while (s.voices[0] === v) {
      sounded(s, live, []);
      frames += 1;
      if (reached === null && s.time >= v.end) reached = frames;
    }
    return { reached, frames };
  };
  const full = freed(SCREEN.off);
  const slow = freed(SCREEN.ghost);
  assert.equal(full.frames, full.reached + SOUND.passes.ended - 1);
  assert.equal(slow.frames, slow.reached + SOUND.passes.ended - 1);
  assert.ok(slow.frames < full.frames, `${slow.frames} < ${full.frames}`);
});

const FIRE = motion.kinds[String(KIND.FIRE)].standing;
const ICE = motion.kinds[String(KIND.ICE)].standing;
const { burn } = kinds[KIND.FIRE];
const { slide } = kinds[KIND.ICE];

/** The voice standing under `tag`, not cut, or null. */
const tagged = (s, tag) => s.voices.find((v) => v?.tag === tag && v.cut === null) ?? null;

/** `n` frames: the word the hazards read under the ball, whether aloft, and the voice under `tag`. */
function underfoot(live, s, n, pad, tag) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const under = live.words.standing;
    const up = aloft(live.ball);
    sounded(s, live, frame(live, pad));
    out.push({ under, up, voice: tagged(s, tag) });
  }
  return out;
}

test("fire under the ball on the ground calls the fire's loop under its tag where its count stood at nothing, holds the count while the ball stands there, and cuts the loop on the hold's frame off fire", () => {
  const live = begin(level([...row(17, 18), [17, 16, 17, KIND.FIRE], ...row(10, 15)], [start()]));
  const s = soundsOf(live);
  const frames = underfoot(live, s, 120, PAD.up, burn.tag);
  const on = frames.findIndex((f) => f.under === FIRE);
  const off = frames.findIndex((f, i) => i > on && f.under !== FIRE);
  assert.ok(frames.slice(0, on).every((f) => !f.voice));
  const [voice] = [frames[on].voice];
  assert.deepEqual([called(voice), voice.tag], [called(burn), burn.tag]);
  assert.ok(frames.slice(on, off + burn.hold - 1).every((f) => f.voice === voice));
  assert.equal(frames[off + burn.hold - 1].voice, null, "cut on the hold's frame off fire");
});

test("in the air over fire the fire's count neither restarts nor falls: a hop on fire holds the loop while the ball is over fire, cuts it on the hold's frame the ball has risen out of the fire's cell, and calls it again only as the ball is back on the ground", () => {
  const l = level([...row(10, 18).filter(([, y]) => y !== 15), [17, 15, 17, KIND.FIRE]], [start()]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const [first] = underfoot(live, s, 1, 0, burn.tag);
  const hop = underfoot(live, s, 32, PAD.cross, burn.tag);
  const off = hop.findIndex((f) => f.under !== FIRE);
  assert.ok(hop.slice(0, off).some((f) => f.up));
  assert.ok(
    hop.slice(0, off).every((f) => f.voice === first.voice),
    "held over fire",
  );
  assert.equal(hop[off + burn.hold - 2].voice, first.voice);
  assert.equal(hop[off + burn.hold - 1].voice, null, "cut on the hold's frame off fire");
  const back = hop.findIndex((f, i) => i > off && f.under === FIRE);
  const ground = hop.findIndex((f, i) => i > back && !f.up);
  assert.ok(
    hop.slice(back, ground).every((f) => f.up && f.voice === null),
    "not called in the air",
  );
  assert.deepEqual(called(hop[ground].voice), called(burn), "called again on the ground");
});

test("ice under the ball on the ground calls the ice's loop under its tag, which rings on while the ball jumps over ice, and is cut on the first frame the ball's word is anything else", () => {
  const ice = [16, 15, 14, 13, 12].map((y) => [17, y, 17, KIND.ICE]);
  const live = begin(level([...row(17, 18), ...ice, ...row(8, 11)], [start()]));
  const s = soundsOf(live);
  const frames = underfoot(live, s, 60, PAD.up, slide.tag);
  const on = frames.findIndex((f) => f.under === ICE && !f.up);
  const voice = frames[on].voice;
  assert.deepEqual([called(voice), voice.tag], [called(slide), slide.tag]);
  frames.push(...underfoot(live, s, 1, PAD.up | PAD.cross, slide.tag));
  frames.push(...underfoot(live, s, 80, PAD.up, slide.tag));
  const off = frames.findIndex((f, i) => i > on && f.under !== ICE);
  assert.ok(
    frames.slice(on, off).some((f) => f.up),
    "in the air over ice",
  );
  assert.ok(frames.slice(on, off).every((f) => f.voice === voice));
  assert.equal(frames[off].voice, null, "cut on the first frame off ice");
});

test("the outcome's first frame cuts every voice under a tag, and the voices with none ring on", () => {
  const l = level([...row(10, 18).filter(([, y]) => y !== 15), [17, 15, 17, KIND.FIRE]], [start()]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const [begun] = s.voices.filter(Boolean);
  let burning = false;
  while (!live.words.outcome && live.words.frame < 400) {
    sounded(s, live, frame(live, 0));
    burning ||= !!tagged(s, burn.tag);
  }
  assert.ok(burning, "the loop sounded");
  const kept = s.voices.filter(Boolean);
  assert.deepEqual(
    kept.filter((v) => v.cut === null).map((v) => v.tag),
    [SOUND.tag.none],
  );
  assert.ok(
    kept.every((v) => v.tag === SOUND.tag.none || v.cut !== null),
    "the tagged cut",
  );
  assert.equal(s.voices.find(Boolean), begun, "the start's voice rings on");
});

const JAPANESE_PASSES = releases[2].objects.motion.sound.passes;

test("a cut voice stands in the table, marked cut and sounding on, until the reaper's next pass silences it, on the US disc's table as on the Japanese disc's", () => {
  for (const passes of [SOUND.passes, JAPANESE_PASSES]) {
    const l = level([...row(17, 18), [17, 16, 17, KIND.FIRE], ...row(10, 15)], [start()]);
    const base = begin(l);
    const live = {
      ...base,
      tables: { ...base.tables, motion: { ...motion, sound: { ...SOUND, passes } } },
    };
    const s = soundsOf(live);
    let cut = null;
    for (let i = 0; i < 120 && !cut; i++) {
      sounded(s, live, frame(live, PAD.up));
      cut = s.voices.find((v) => v?.tag === burn.tag && v.cut !== null) ?? null;
    }
    assert.ok(cut, "cut, still in the table");
    sounded(s, live, frame(live, PAD.up));
    assert.ok(!s.voices.includes(cut), "gone on the reaper's next pass");
  }
});

/** A Simon room under `passes`, the ball on fire until its loop is called in the first entry and then off it, marking a block on each frame after: each frame's time and voices as it left them. */
function burnedOff(passes) {
  const ran = beginRun(room());
  const live = {
    ...ran,
    tables: { ...ran.tables, motion: { ...motion, sound: { ...SOUND, passes } } },
  };
  live.words.guard = 0;
  const s = soundsOf(live);
  live.words.standing = FIRE;
  for (let i = 0; i < 2; i++) sounded(s, live, []);
  assert.deepEqual(called(s.voices[0]), called(burn));
  live.words.standing = 0;
  const frames = [];
  for (let i = 0; i < burn.hold + 2; i++) {
    sounded(s, live, [{ marked: {} }]);
    frames.push({ time: s.time, voices: s.voices.map((v) => v && { ...v }) });
  }
  return frames;
}

const burns = (v) => v?.tag === burn.tag;

test("a cut voice's entry is free at once on the US and PAL discs, so a call later in the frame of the cut takes it and so ends its sound, and free only with its silence on the Japanese disc", () => {
  assert.deepEqual(releases[1].objects.motion.sound.passes, SOUND.passes);
  const us = burnedOff(SOUND.passes);
  const taken = us.findIndex((f) => !burns(f.voices[0]));
  assert.ok(taken > 0 && us[taken - 1].voices[0].cut === null, "sounding to the frame of its cut");
  const [mark] = us[taken].voices;
  assert.deepEqual([called(mark), mark.start], [called(moments.mark), us[taken].time]);
  assert.ok(!us[taken].voices.some(burns), "and gone from the table");
  const jp = burnedOff(JAPANESE_PASSES);
  const cut = jp.findIndex((f) => f.voices[0].cut !== null);
  assert.equal(cut, taken, "cut on the same frame");
  assert.ok(
    jp[cut].voices.some((v) => v?.start === jp[cut].time && v.number === moments.mark.number),
    "the frame's call takes another entry",
  );
  assert.ok(!jp[cut + 1].voices.some(burns), "and its entry is free on the reaper's next pass");
});

test("a run started again starts its sound afresh, the voices the last left gone, the level's start called again and a block broken before sounding as it breaks again", () => {
  const at = { cell: [17, 15, 17], face: TOP, h: UP };
  const l = level([...row(15, 18), [17, 15, 19]], [start(), crumbling(15)]);
  const live = standing(l, at);
  const s = soundsOf(live);
  heard(live, s, 1);
  assert.equal(s.voices.filter(Boolean).length, 2);
  const next = restart(live, at);
  Object.assign(next.words, { wait: 0, guard: 0 });
  const fresh = soundsOf(next);
  assert.deepEqual(fresh.voices.filter(Boolean).map(called), [called(moments.start)]);
  const [first] = heard(next, fresh, 1);
  assert.deepEqual(first.calls, [called(kinds[KIND.CRUMBLING].break)]);
});

// --- what moves --------------------------------------------------------------------------------

/** `n` frames at rest: mover `w` after each, where it lay from the ball's centre as the frame began and where it stood then, and the voice, the cut voice and the call under `tag`. */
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
      at: w.pos.map((v, k) => v - centre[k]),
      from: stood.map((v, k) => v - centre[k]),
      voice: tagged(s, tag) && { ...tagged(s, tag) },
      cut: cut && { ...cut },
      call: call && { ...call },
    });
  }
  return out;
}

const sides = (v) => [v.left, v.right];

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
  const tag = hum.tag + hum.per.record * l.records.findIndex((r) => r.kind === KIND.PLATFORM);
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
  assert.equal(humming, hum.laid - hum.dwell - 1);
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
  const tag = sway.tag + sway.per.entry * entry;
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
      calls.push({ n, v, at: pointOf(live, c, n - 1).map((p, k) => Math.round(p - centre[k])) });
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
  while (!swaying(ahead)) at = heard(twin, ahead, 1) && twin.words.frame - 1;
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
  const own = types[TYPE.MOVING_SPIKES];
  const { cycle } = motion.types[TYPE.MOVING_SPIKES];
  const { shift } = SOUND.from.eye;
  const heardOn = [];
  for (let n = 0; n < 2 * cycle[0].length; n++) {
    let view = null;
    sounded(s, live, frame(live, 0), () => (view = gameView(live)));
    const calls = s.voices.filter((v) => v?.start === s.time && v.tag === SOUND.tag.none);
    const due = spikes.flatMap((r) => {
      const phase = r.on[0].f[1];
      const moment = [own.rise, own.retract].find(
        (m) => m.frames[phase] === n % cycle[phase].length,
      );
      if (!moment) return [];
      const at = view([r.x, r.y, r.z].map((v) => v << shift)).map(Math.round);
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

// --- the clock's last seconds ------------------------------------------------------------------

const { clock: CLOCK } = moments;
const PAL = releases[1].objects.motion.sound;
const LETHARGY = TYPE.LETHARGY_PILL;

/** The row run down from `time` seconds over `sound`: its clock before and after each frame, with the clock's calls. */
function countedDown(time, sound = SOUND, ready = () => {}) {
  const ran = begin({ ...level(row(10, 18), [start()]), time });
  const live = { ...ran, tables: { ...ran.tables, motion: { ...motion, sound } } };
  ready(live);
  const s = soundsOf(live);
  const { number } = sound.moments.clock;
  const frames = [{ clock: live.words.clock, calls: [] }];
  while (!live.words.outcome) {
    sounded(s, live, frame(live, 0), eyeOf(live));
    const calls = s.voices.filter((v) => v?.start === s.time && v.number === number);
    frames.push({ clock: live.words.clock, calls: calls.map((v) => ({ ...v })) });
  }
  return frames;
}

/** The frames on which the HUD's count, by `rules`, drops while the clock stands under `below`. */
const drops = (frames, rules, below) =>
  frames.flatMap((f, i) => {
    const shown = (g) => secondsOf(g.clock, play, rules);
    return i && f.clock < below && shown(f) < shown(frames[i - 1]) ? [i] : [];
  });

const calledOn = (frames) => frames.flatMap((f, i) => f.calls.map(() => i));

test("the clock sounds its last seconds on the frames the HUD's count drops under the table's bound, down to its last second, low, as it is, low, as it is and as it is on the US disc, a low one a semitone lower", () => {
  const frames = countedDown(25);
  const calls = frames.flatMap((f) => f.calls);
  assert.deepEqual(calledOn(frames), drops(frames, releases[0].rules, CLOCK.below));
  assert.equal(calls.length, CLOCK.below / CLOCK.every);
  assert.ok(calls.every((v) => v.number === CLOCK.number && sides(v)[0] === sides(v)[1]));
  const low = calls.map((v) => v.tag === CLOCK.tag);
  assert.deepEqual(low, Array(4).fill([true, false, true, false, false]).flat());
  assert.ok(calls.every((v) => v.tag === CLOCK.tag || v.tag === SOUND.tag.none));
  const [tagged, plain] = [calls[0], calls[1]].map((v) => v.end - v.start);
  assert.ok(tagged > plain, "a low tick lasts longer");
});

test("the PAL disc's clock sounds its last seconds by that disc's own table, on the drops of its HUD's count, low and as it is by turns from the first, which is heard", () => {
  const { clock } = PAL.moments;
  const frames = countedDown(25, PAL);
  const calls = frames.flatMap((f) => f.calls);
  assert.deepEqual(calledOn(frames), drops(frames, releases[1].rules, clock.below));
  assert.notEqual(clock.below, CLOCK.below);
  assert.deepEqual(
    calls.map((v) => v.tag === clock.tag),
    calls.map((_, k) => k % 2 === 0),
  );
  assert.ok(calls[0].left > 0, "the first heard");
});

test("the clock's ticks grow louder by the table's step a tick as the clock runs down, and the first, at a volume of nothing or below, are silent yet take their voices", () => {
  const calls = countedDown(25).flatMap((f) => f.calls);
  const steps = calls.slice(1).map((v, k) => v.volume - calls[k].volume);
  assert.deepEqual([...new Set(steps)], [CLOCK.louder.per * CLOCK.every]);
  const silent = calls.filter((v) => v.left === 0 && v.right === 0);
  assert.ok(silent.length > 0, "some silent");
  assert.deepEqual(silent, calls.slice(0, silent.length), "the first ones");
  assert.ok(silent.every((v) => v.volume <= 0));
  assert.ok(calls.slice(silent.length).every((v) => v.left > 0));
});

test("under the lethargy pill, which steps the clock several ticks a frame, the clock's last seconds still sound once at each drop of the HUD's count", () => {
  const word = motion.types[String(LETHARGY)].lasts.word;
  const frames = countedDown(25, SOUND, (live) => (live.words.pills[LETHARGY] = word));
  const hurried = frames.slice(1).filter((f, i) => frames[i].clock - f.clock > play.clock.tick);
  assert.ok(
    hurried.some((f) => f.calls.length),
    "a tick on a hurried frame",
  );
  assert.deepEqual(calledOn(frames), drops(frames, releases[0].rules, CLOCK.below));
});

test("the clock's last seconds call nothing on the frame an outcome comes, though the clock crosses to a tick under no tag on it, which the outcome's cut would leave ringing, nor after", () => {
  const untagged = countedDown(25).findIndex((f) => f.calls.some((v) => v.tag === SOUND.tag.none));
  const live = begin({ ...level(row(10, 18), [start()]), time: 25 });
  const s = soundsOf(live);
  const ticking = () => s.voices.some((v) => v?.number === CLOCK.number);
  heard(live, s, untagged - 1);
  assert.equal(ticking(), false, "the ticks before it gone");
  const events = frame(live, 0);
  end(live, play.ending.exit, events);
  sounded(s, live, events, eyeOf(live));
  assert.equal(ticking(), false);
  heard(live, s, CLOCK.below);
  assert.equal(ticking(), false);
});

test("a run weighs its first frame's clock against its level's own start, so the one level whose clock starts under the bound sounds its first tick as the HUD's count first drops", () => {
  const l = mapData.levels.find((l) => l.pack === "/ARCTIC/ARCTIC.PAK" && l.index === 2);
  const live = begin(l);
  const frames = [{ clock: live.words.clock, calls: [] }];
  assert.ok(frames[0].clock < CLOCK.below);
  const s = soundsOf(live);
  for (let n = 0; n < 2 * CLOCK.every; n++) {
    sounded(s, live, frame(live, 0), eyeOf(live));
    const calls = s.voices.filter((v) => v?.start === s.time && v.number === CLOCK.number);
    frames.push({ clock: live.words.clock, calls });
  }
  const [first] = calledOn(frames);
  assert.equal(first, drops(frames, releases[0].rules, CLOCK.below)[0]);
  assert.ok(first > 1, "not on the run's first frame");
});

// --- the Japanese disc's endings ---------------------------------------------------------------

const JAPANESE = releases[2];
const ENDINGS = JAPANESE.objects.motion.sound.moments;

/** `ran` under a disc's `sound` table and `rules`, the Japanese disc's unless others are given. */
const under = (ran, sound = JAPANESE.objects.motion.sound, rules = JAPANESE.rules) => ({
  ...ran,
  tables: { ...ran.tables, motion: { ...motion, sound }, rules },
});

/** The calls of the frame the run is ended on by `code`. */
function endedWith(live, s, code) {
  const events = frame(live, 0);
  end(live, code, events);
  sounded(s, live, events, eyeOf(live));
  return begun(s);
}

/** A Simon room under `sound` and `rules`, its first round done and its second lost: the frames after the moves of each. */
function rounds(sound, rules) {
  const first = under(beginRun(room()), sound, rules);
  const s = soundsOf(first, COUNT);
  heard(first, s, play.start.wait - 1);
  for (let move = 0; move < 2; move++) {
    heard(first, s, ASKS, PAD.up);
    heard(first, s, 40, PAD.up, () => first.ball.state === REST);
  }
  const done = heard(first, s, 60, 0, () => first.words.outcome !== 0);
  const second = restart(first);
  const t = soundsOf(second, COUNT);
  heard(second, t, play.start.wait - 1);
  heard(second, t, ROOMS.idle[1], PAD.left);
  const lost = [];
  while (!second.words.outcome && lost.length < 80)
    lost.push({ ...heard(second, t, 1)[0], ending: second.words.ending });
  return { first, done, second, lost };
}

test("on the Japanese disc a way out calls the table's way out on its outcome's first frame, and the perfect way out in its place where the end screen calls it perfect, the lesson told by the pack's count the run's sound is made with", () => {
  const { best, lesson } = JAPANESE.rules.perfect;
  const { slots } = play.next;
  const ends = (slot, score, count = COUNT) => {
    const live = under(beginRun(counted(keyless(row(10, 18), [start()]), 0, slot)));
    live.words.score = score;
    return endedWith(live, soundsOf(live, count), play.ending.exit);
  };
  assert.deepEqual(ends(slots - 1, best[slots - 1]), [called(ENDINGS.perfect)]);
  assert.deepEqual(ends(slots - 1, best[slots - 1] - 1), [called(ENDINGS.done)]);
  assert.deepEqual(ends(COUNT - 1, lesson), [called(ENDINGS.perfect)]);
  assert.deepEqual(
    ends(COUNT - 1, lesson, COUNT + 1),
    [called(ENDINGS.done)],
    "the lesson by the count",
  );
  assert.notDeepEqual(ENDINGS.perfect, ENDINGS.done);
});

test("on the Japanese disc the clock run out calls the table's time on its outcome's first frame, untagged, so it rings on past the cut of the fire's loop, and any other death nothing", () => {
  const l = level([...row(10, 18).filter(([, y]) => y !== 15), [17, 15, 17, KIND.FIRE]], [start()]);
  const live = under(standing({ ...l, time: 1 }, { cell: [17, 15, 17], face: TOP, h: UP }));
  const s = soundsOf(live, COUNT);
  const frames = heard(live, s, 200, 0, () => live.words.outcome !== 0);
  assert.equal(live.words.outcome, play.clock.out);
  assert.deepEqual(frames.at(-1).calls, [called(ENDINGS.time)]);
  assert.notEqual(
    s.voices.find((v) => v?.tag === burn.tag)?.cut ?? null,
    null,
    "the fire's loop cut",
  );
  assert.ok(
    s.voices.some((v) => v?.number === ENDINGS.time.number && v.cut === null),
    "the time ringing",
  );
  for (const code of Object.values(play.ending).filter((c) => c < 0 && c !== play.clock.out)) {
    const lost = under(begin(level(row(10, 18), [start()])));
    assert.deepEqual(endedWith(lost, soundsOf(lost, COUNT), code), [], `${code}`);
  }
});

test("on the Japanese disc a Simon room failed calls the table's wrong move on the frame its verdict becomes the room's ending, and nothing on its outcome's first frame, where a room done calls the way out", () => {
  const { first, done, second, lost } = rounds(JAPANESE.objects.motion.sound, JAPANESE.rules);
  assert.equal(first.words.outcome, play.ending.exit);
  assert.deepEqual(done.at(-1).calls, [called(ENDINGS.done)], "a room done");
  assert.deepEqual(calls(done.slice(0, -1)), []);
  assert.equal(second.words.outcome, play.ending.simon);
  const judged = lost.findIndex((f) => f.ending === play.ending.simon);
  assert.ok(judged > 0, "judged once the ball rests");
  assert.deepEqual(lost[judged].calls, [called(ENDINGS.wrong)]);
  assert.deepEqual(calls(lost), [called(ENDINGS.wrong)]);
  assert.deepEqual(lost.at(-1).calls, [], "the outcome's first frame");
});

test("on the US and PAL discs, whose tables ship the endings null, no way out, clock run out or failed Simon room calls anything", () => {
  for (const sound of [SOUND, PAL]) {
    for (const code of [play.ending.exit, play.ending.hidden, play.clock.out]) {
      const live = under(begin(level(row(10, 18), [start()])), sound, null);
      assert.deepEqual(endedWith(live, soundsOf(live, COUNT), code), [], `${code}`);
    }
    const { done, lost } = rounds(sound, null);
    assert.deepEqual(calls([...done, ...lost]), []);
  }
});

// --- the hall -------------------------------------------------------------------------------------

/** The voices the frame just run began, by number, each with whether it is sent to the reverb. */
const sent = (s) => s.voices.filter((v) => v?.start === s.time).map((v) => [v.number, v.reverb]);

test("a voice keyed on while the lethargy pill's mode word stands is sent to the reverb and keeps it for its life, and one keyed on once the word has cleared is not", () => {
  const live = beginRun(room());
  live.words.screen = SCREEN.ghost;
  const s = soundsOf(live);
  sounded(s, live, [{ marked: {} }]);
  const [first] = s.voices.filter(Boolean);
  live.words.screen = SCREEN.off;
  sounded(s, live, []);
  sounded(s, live, [{ marked: {} }]);
  assert.ok(s.voices.includes(first), "the first rings on");
  assert.deepEqual(
    s.voices.filter(Boolean).map((v) => v.reverb),
    [true, false],
  );
});

test("the lethargy pill's own take is sent to the reverb, its case writing the mode word before its call, where a call the ball's routine makes before the take on that frame is not", () => {
  const live = begin(level(row(10, 18), [start(), on(16, LETHARGY)]));
  const s = soundsOf(live);
  heard(live, s, 200, PAD.up, has("took"));
  assert.deepEqual(sent(s), [[types[LETHARGY].take.number, true]]);
  const ran = beginRun(room());
  const t = soundsOf(ran);
  ran.words.screen = SCREEN.ghost;
  sounded(t, ran, [{ marked: {} }, { took: { type: LETHARGY } }, { pill: { type: LETHARGY } }]);
  assert.deepEqual(sent(t), [
    [moments.mark.number, false],
    [types[LETHARGY].take.number, true],
  ]);
});

test("on the frame the screen's fade clears the mode word, a call of the ball's routine is still sent to the reverb and the clock's last seconds, after the screen's step, are not", () => {
  const live = begin({ ...level(row(10, 18), [start()]), time: 25 });
  const s = soundsOf(live);
  s.screen = SCREEN.fade;
  s.clock = 2 * CLOCK.every;
  Object.assign(live.words, { screen: SCREEN.off, clock: 2 * CLOCK.every - 1 });
  sounded(s, live, [{ marked: {} }]);
  assert.deepEqual(sent(s), [
    [moments.mark.number, true],
    [CLOCK.number, false],
  ]);
});
