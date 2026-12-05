import { test } from "node:test";
import assert from "node:assert/strict";
import { mapData, releases } from "./fixtures.js";
import { end, frame, revive } from "../../public/js/play/rules.js";
import { secondsOf } from "../../public/js/play/phrases.js";
import { sounded, soundsOf, tickOf } from "../../public/js/play/sounds.js";
import { begin, level, motion, play, row, start } from "./hazards-level.js";
import { bounded } from "./rules-level.js";
import { CLOCK, LETHARGY, PAL, SOUND, eyeOf, sides, stepped } from "./play-sounds-run.js";

/** The row run down from `time` seconds over `sound`: its clock before and after each frame, with
    the clock's calls. */
function countedDown(time, sound = SOUND, ready = () => {}) {
  const ran = begin({ ...level(row(10, 18), [start()]), time });
  const live = { ...ran, tables: { ...ran.tables, motion: { ...motion, sound } } };
  ready(live);
  const s = soundsOf(live);
  const { number } = sound.moments.clock;
  const frames = [{ clock: live.words.clock, calls: [] }];
  for (const more = bounded(2 * time * motion.hz); !live.words.outcome && more();) {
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

/** The ticks `tickOf` gives through `frames` under `sound`, each frame's clock against the clock
    the frame before left. */
const ticks = (frames, sound = SOUND) =>
  frames.flatMap((f, i) => {
    const tick = i ? tickOf(f.clock, frames[i - 1].clock, sound) : null;
    return tick ? [tick] : [];
  });

/** A call of the clock's as the tick it plays: its number, its volume and its tag. */
const played = ({ number, volume, tag }) => ({ number, volume, tag });

test("the clock sounds its last seconds on the frames the HUD's count drops under the table's bound, down to its last second, each the tick of the clock it crosses to, heard at the ball, a tagged one a semitone lower", () => {
  const frames = countedDown(25);
  const calls = frames.flatMap((f) => f.calls);
  assert.deepEqual(calledOn(frames), drops(frames, releases[0].rules, CLOCK.below));
  assert.deepEqual(calls.map(played), ticks(frames));
  assert.ok(calls.every((v) => sides(v)[0] === sides(v)[1]));
  const lasts = (tag) => calls.filter((v) => v.tag === tag).map((v) => v.end - v.start)[0];
  assert.ok(lasts(CLOCK.tag) > lasts(SOUND.tag.none), "a low tick lasts longer");
});

test("the PAL disc's clock sounds its last seconds by that disc's own table, on the drops of its HUD's count, each the tick that table gives the clock it crosses to, the first heard", () => {
  const { clock } = PAL.moments;
  const frames = countedDown(25, PAL);
  const calls = frames.flatMap((f) => f.calls);
  assert.deepEqual(calledOn(frames), drops(frames, releases[1].rules, clock.below));
  assert.notEqual(clock.below, CLOCK.below);
  assert.deepEqual(calls.map(played), ticks(frames, PAL));
  assert.ok(calls[0].left > 0, "the first heard");
});

test("the clock's ticks grow louder as the clock runs down, and the first, at a volume of nothing or below, are silent yet take their voices", () => {
  const calls = countedDown(25).flatMap((f) => f.calls);
  assert.ok(calls.slice(1).every((v, k) => v.volume > calls[k].volume));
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
  stepped(live, s, untagged - 1);
  assert.equal(ticking(), false, "the ticks before it gone");
  const events = frame(live, 0);
  end(live, play.ending.exit, events);
  sounded(s, live, events, eyeOf(live));
  assert.equal(ticking(), false);
  stepped(live, s, CLOCK.below);
  assert.equal(ticking(), false);
});

test("on the frame an ending comes that the ball is spared, the clock's last seconds call the tick the clock crosses to, as on any frame, which rings on under its tag, and the tick after it comes as in a run that plays on", () => {
  const control = countedDown(25);
  const [at, next] = calledOn(control).filter((i) => control[i].calls[0].tag === CLOCK.tag);
  const live = begin({ ...level(row(10, 18), [start()]), time: 25 });
  const s = soundsOf(live);
  const ticks = () => s.voices.filter((v) => v?.start === s.time && v.number === CLOCK.number);
  stepped(live, s, at - 1);
  const events = frame(live, 0);
  end(live, play.ending.lost, events);
  sounded(s, live, events, eyeOf(live), true);
  assert.deepEqual(ticks().map(played), control[at].calls.map(played));
  assert.equal(ticks()[0].cut, null, "ringing on");
  revive(live);
  stepped(live, s, next - at);
  assert.deepEqual(ticks().map(played), control[next].calls.map(played), "the tick after it");
});

test("a run weighs its first frame's clock against the clock its start leaves, so the one level whose clock starts under the bound sounds its first tick as the HUD's count first drops", () => {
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
