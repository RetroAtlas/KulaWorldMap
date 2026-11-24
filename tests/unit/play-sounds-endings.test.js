import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD, REST } from "../../public/js/play/ball.js";
import { end, frame, restart } from "../../public/js/play/rules.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import { TOP, UP, begin, level, motion, play, row, standing, start } from "./hazards-level.js";
import {
  ASKS,
  COUNT,
  ROOMS,
  begin as beginRun,
  counted,
  level as keyless,
  room,
} from "./rules-level.js";
import { PAL, SOUND, begun, burn, called, calls, eyeOf, stepped } from "./play-sounds-run.js";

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

/** A Simon room under `sound` and `rules`, its first round done and its second lost: the frames
    after the moves of each. */
function rounds(sound, rules) {
  const first = under(beginRun(room()), sound, rules);
  const s = soundsOf(first, COUNT);
  stepped(first, s, play.start.wait - 1);
  for (let move = 0; move < 2; move++) {
    stepped(first, s, ASKS, PAD.up);
    stepped(first, s, 40, PAD.up, () => first.ball.state === REST);
  }
  const done = stepped(first, s, 60, 0, () => first.words.outcome !== 0);
  const second = restart(first);
  const t = soundsOf(second, COUNT);
  stepped(second, t, play.start.wait - 1);
  stepped(second, t, ROOMS.idle[1], PAD.left);
  const lost = [];
  while (!second.words.outcome && lost.length < 80)
    lost.push({ ...stepped(second, t, 1)[0], ending: second.words.ending });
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
  const frames = stepped(live, s, 200, 0, () => live.words.outcome !== 0);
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
