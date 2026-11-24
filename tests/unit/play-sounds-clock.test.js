import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, releases } from "./fixtures.js";
import { end, frame } from "../../public/js/play/rules.js";
import { secondsOf } from "../../public/js/play/phrases.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import { begin, level, motion, play, row, start } from "./hazards-level.js";
import { CLOCK, LETHARGY, PAL, SOUND, eyeOf, heard, sides } from "./play-sounds-run.js";

/** The row run down from `time` seconds over `sound`: its clock before and after each frame, with
    the clock's calls. */
function countedDown(time, sound = SOUND, ready = () => {}) {
  const ran = begin({ ...level(row(10, 18), [start()]), time });
  const live = { ...ran, tables: { ...ran.tables, motion: { ...motion, sound } } };
  ready(live);
  const s = soundsOf(live);
  const { number } = sound.moments.clock;
  const frames = [{ clock: live.words.clock, calls: [] }];
  while (!live.words.outcome && live.words.frame < 2 * time * motion.hz) {
    sounded(s, live, frame(live, 0), eyeOf(live));
    const calls = s.voices.filter((v) => v?.start === s.time && v.number === number);
    frames.push({ clock: live.words.clock, calls: calls.map((v) => ({ ...v })) });
  }
  assert.ok(live.words.outcome, "run down to its outcome");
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
