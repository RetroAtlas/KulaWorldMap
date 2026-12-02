import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD, aloft } from "../../public/js/play/ball.js";
import { end, frame, holds, restart, stand } from "../../public/js/play/rules.js";
import { restood, sounded, soundsOf } from "../../public/js/play/sounds.js";
import { bounded } from "./rules-level.js";
import { TOP, UP, begin, level, motion, play, row, standing, start } from "./hazards-level.js";
import { FIRE, SOUND, burn, called, kinds, tagged } from "./play-sounds-run.js";

const ICE = motion.kinds[String(KIND.ICE)].standing;
const { slide } = kinds[KIND.ICE];

/** `n` frames: the word the hazards read under the ball, whether aloft, and the voice under
    `tag`. */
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

test("under the Japanese disc's level words fire under the ball through a restart calls nothing while Cross held keeps the guard waiting, and the fire's loop on the frame Cross is let go", () => {
  const l = level([...row(10, 18).filter(([, y]) => y !== 15), [17, 15, 17, KIND.FIRE]], [start()]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const jp = releases.find((r) => r.id === "jp").objects.motion.play;
  const again = restart({ ...live, tables: { ...live.tables, motion: { ...motion, play: jp } } });
  const s = soundsOf(again);
  const held = underfoot(again, s, play.start.wait + play.start.guard, PAD.cross, burn.tag);
  const [freed] = underfoot(again, s, 1, 0, burn.tag);
  assert.deepEqual(
    [held.some((f) => f.voice), called(freed.voice)],
    [false, called(burn)],
    "the loop waits on the guard",
  );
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

test("in the air over ice the ice's loop is not called: a jump from a plain block onto ice calls nothing while the ball is in the air over it, and the loop on the first frame it is over ice on the ground", () => {
  const ice = [15, 14, 13, 12].map((y) => [17, y, 17, KIND.ICE]);
  const l = level([...row(16, 18), ...ice, ...row(8, 11)], [start()]);
  const live = standing(l, { cell: [17, 16, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const frames = [
    ...underfoot(live, s, 1, PAD.up | PAD.cross, slide.tag),
    ...underfoot(live, s, 60, PAD.up, slide.tag),
  ];
  const over = frames.findIndex((f) => f.under === ICE);
  const lands = frames.findIndex((f, i) => i > over && !f.up);
  assert.ok(over > 0 && frames[over].up && lands > over, "over ice in the air first");
  assert.ok(
    frames.slice(0, lands).every((f) => !f.voice),
    "not called in the air",
  );
  assert.equal(frames[lands].under, ICE);
  assert.deepEqual(called(frames[lands].voice), called(slide), "called on the ground");
});

test("through the opening's hold, where the hazards are not run, fire's count and ice's flag stand: a ball that starts on ice or on fire calls its loop on the run's first frame, and stood onto the other inside the hold keeps that loop and calls no other until the first frame past the hold", () => {
  const l = level([...row(10, 12), [17, 13, 17, KIND.ICE], [17, 14, 17], [17, 15, 17, KIND.FIRE]]);
  const at = (y) => ({ cell: [17, y, 17], face: TOP, h: UP });
  for (const [from, to, first, other] of [
    [13, 15, slide, burn],
    [15, 13, burn, slide],
  ]) {
    const live = begin(l, at(from));
    const s = soundsOf(live);
    const [{ voice }] = underfoot(live, s, 2, 0, first.tag);
    assert.deepEqual([called(voice), tagged(s, other.tag)], [called(first), null]);
    assert.ok(holds(live), "stood inside the hold");
    stand(live, at(to));
    restood(s, live);
    const held = [];
    for (const more = bounded(); holds(live) && more();) {
      sounded(s, live, frame(live, 0));
      held.push([tagged(s, first.tag), tagged(s, other.tag)]);
    }
    assert.ok(held.every(([kept, begun]) => kept === voice && begun === null));
    const [next] = underfoot(live, s, 1, 0, other.tag);
    assert.deepEqual(called(next.voice), called(other), "called on the first frame past the hold");
    const past = [
      tagged(s, first.tag),
      ...underfoot(live, s, burn.hold, 0, first.tag).map((f) => f.voice),
    ];
    const cut = past.indexOf(null);
    assert.equal(cut, first === burn ? burn.hold - 1 : 0, "cut as on a frame the hazards run");
  }
});

test("fire or ice first under the ball on the frame an outcome comes calls no loop on the passes of the ending after it, which nothing would cut", () => {
  for (const [kind, word, loop] of [
    [KIND.FIRE, FIRE, burn],
    [KIND.ICE, ICE, slide],
  ]) {
    const l = level([...row(17, 18), [17, 16, 17, kind], ...row(10, 15)], [start()]);
    const twin = begin(l);
    const on = underfoot(twin, soundsOf(twin), 120, PAD.up, loop.tag).findIndex((f) => f.voice);
    assert.ok(on > 0, `${kind}: its loop called in a run that plays on`);
    const live = begin(l);
    const s = soundsOf(live);
    underfoot(live, s, on - 1, PAD.up, loop.tag);
    const events = frame(live, PAD.up);
    end(live, play.ending.exit, events);
    sounded(s, live, events);
    assert.equal(live.words.standing, word, `${kind}: the word the outcome's frame leaves`);
    for (let pass = 0; pass < SOUND.voices; pass++) {
      sounded(s, live, []);
      assert.equal(tagged(s, loop.tag), null, `${kind}: pass ${pass}`);
    }
  }
});
