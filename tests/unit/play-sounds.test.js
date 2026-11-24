import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD, aloft, blockUnder } from "../../public/js/play/ball.js";
import { frame, restart } from "../../public/js/play/rules.js";
import { SCREEN } from "../../public/js/play/passes.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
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
  row,
  slot,
  standing,
  start,
} from "./hazards-level.js";
import { begin as beginRun, level as keyless, room } from "./rules-level.js";

const SOUND = motion.sound;
const { types, kinds, moments } = SOUND;

const called = ({ number, volume }) => ({ number, volume });

/** The calls made on the frame just run: the voices begun at the table's time now. */
const begun = (s) => s.voices.filter((v) => v?.start === s.time).map(called);

/** Up to `n` frames through the rules and then the sound, until `until`: events and calls a frame. */
function heard(live, s, n, pad = 0, until = () => false) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const events = frame(live, pad);
    sounded(s, live, events);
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
  assert.deepEqual(
    s.voices.filter(Boolean).map((v) => v.tag),
    [SOUND.tag.none],
  );
  assert.equal(s.voices.find(Boolean), begun, "the start's voice rings on");
});

test("where the table frees a cut voice only with its silence, as the Japanese disc's does, the voice holds its entry, marked cut, until the reaper's next pass", () => {
  const passes = releases[2].objects.motion.sound.passes;
  assert.ok(passes.free > SOUND.passes.free);
  const l = level([...row(17, 18), [17, 16, 17, KIND.FIRE], ...row(10, 15)], [start()]);
  const base = begin(l);
  const live = {
    ...base,
    tables: { ...base.tables, motion: { ...motion, sound: { ...SOUND, passes } } },
  };
  const s = soundsOf(live);
  const frames = [];
  for (let i = 0; i < 120 && !frames.some((f) => f.cut); i++) {
    sounded(s, live, frame(live, PAD.up));
    frames.push({ cut: s.voices.find((v) => v?.tag === burn.tag && v.cut !== null) ?? null });
  }
  const { cut } = frames.at(-1);
  assert.ok(cut, "cut, its entry held");
  sounded(s, live, frame(live, PAD.up));
  assert.ok(!s.voices.includes(cut), "freed on the reaper's next pass");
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
