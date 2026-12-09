import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, cellKey } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD } from "../../public/js/play/ball.js";
import { frame, restart, stand } from "../../public/js/play/rules.js";
import { SCREEN, blanksOf } from "../../public/js/play/passes.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import { stopOf } from "../../public/js/viewer/sounds.js";
import { TOP, UP, begin, level, motion, on, row, standing, start } from "./hazards-level.js";
import { begin as beginRun, bounded, room } from "./rules-level.js";
import {
  FIRE,
  LETHARGY,
  SOUND,
  burn,
  called,
  crumbling,
  has,
  kinds,
  moments,
  stepped,
  tagged,
} from "./play-sounds-run.js";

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
    while (s.voices[0] === v && frames < 400) {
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

test("a one-shot begun on a context that did not run is one a draw leaves to its source once the reaper has freed it, and one it stops while the voice stands in the table", () => {
  const FADE = 0.25;
  const live = beginRun(room());
  const s = soundsOf(live);
  sounded(s, live, [{ marked: {} }]);
  const [v] = s.voices;
  for (let frames = 0; s.voices[0] === v && frames < 400; frames++) {
    assert.equal(stopOf(v, FADE, true, false, SOUND), FADE, `standing at ${s.time}`);
    sounded(s, live, []);
  }
  assert.equal(s.voices[0], null);
  assert.equal(stopOf(v, FADE, true, false, SOUND), null);
});

test("a frame's time runs on by the blanks the run's words asked as the frame before left them: one a frame until the lethargy pill is taken, the pill's blanks from the frame after its take, and one again once its screen has cleared", () => {
  const live = begin(level(row(10, 18), [start(), on(16, LETHARGY)]));
  const s = soundsOf(live);
  const waits = [];
  const run = (n, pad, until) => {
    for (let i = 0; i < n; i++) {
      const [asked, before] = [blanksOf(live), s.time];
      const events = frame(live, pad);
      sounded(s, live, events);
      waits.push({ asked, waited: s.time - before, screen: live.words.screen });
      if (until(events)) break;
    }
  };
  run(200, PAD.up, has("took"));
  const taken = waits.length;
  run(400, 0, () => !live.words.screen);
  run(3, 0, () => false);
  assert.deepEqual(
    waits.map((w) => w.waited),
    waits.map((w) => w.asked),
  );
  const { blanks } = motion.types[String(LETHARGY)].lasts;
  const pill = waits.slice(taken, -3);
  assert.ok(pill.length > 1 && blanks > 1, "frames under the pill's screen");
  assert.ok(
    waits.slice(0, taken).every((w) => w.waited === 1),
    "to the take's frame",
  );
  assert.ok(
    pill.every((w) => w.waited === blanks),
    "from the frame after it",
  );
  assert.ok(
    waits.slice(-3).every((w) => w.waited === 1 && !w.screen),
    "once the screen has cleared",
  );
});

test("the outcome's first frame cuts every voice under a tag, and the voices with none ring on", () => {
  const l = level([...row(10, 18).filter(([, y]) => y !== 15), [17, 15, 17, KIND.FIRE]], [start()]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const [begun] = s.voices.filter(Boolean);
  let burning = false;
  for (const more = bounded(); !live.words.outcome && more();) {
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

test("a cut voice stands in the table, marked cut and sounding on, until the reaper's next pass silences it, on the US disc's table as on the Japanese disc's table", () => {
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

/** A Simon room under `passes`, the ball on fire until its loop is called in the first entry and
    then off it, marking a block on each frame after: each frame's time and voices as it left
    them. */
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
  stepped(live, s, 1);
  assert.equal(s.voices.filter(Boolean).length, 2);
  const next = restart(live, at);
  Object.assign(next.words, { wait: 0, guard: 0 });
  const fresh = soundsOf(next);
  assert.deepEqual(fresh.voices.filter(Boolean).map(called), [called(moments.start)]);
  const [first] = stepped(next, fresh, 1);
  assert.deepEqual(first.calls, [called(kinds[KIND.CRUMBLING].break)]);
});

test("a run's sound made past the run's first frame, its frames run unheard, calls nothing of the level's start, which the same run calls before that frame, and a block it finds breaking sounds no break as it breaks again, where a block that stands whole sounds it", () => {
  const at = { cell: [17, 15, 17], face: TOP, h: UP };
  const l = level([...row(15, 18), [17, 15, 19]], [start(), crumbling(15)]);
  const live = standing(l, at);
  assert.deepEqual(soundsOf(live).voices.filter(Boolean).map(called), [called(moments.start)]);
  const key = cellKey(...at.cell);
  assert.deepEqual(frame(live, 0).find((e) => e.broke)?.broke, { key }, "broken unheard");
  const s = soundsOf(live);
  assert.deepEqual(s.voices.filter(Boolean), [], "every voice free");
  const [breaks] = stepped(live, s, 1);
  assert.ok(
    breaks.events.some((e) => e.broke?.key === key),
    "it breaks again",
  );
  assert.deepEqual(breaks.calls, []);
  const whole = standing(l, { ...at, cell: [17, 16, 17] });
  frame(whole, 0);
  stand(whole, at);
  const [first] = stepped(whole, soundsOf(whole), 1);
  assert.deepEqual(
    first.calls,
    [called(kinds[KIND.CRUMBLING].break)],
    "whole as the sound is made",
  );
});
