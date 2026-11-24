import { test } from "node:test";
import assert from "node:assert/strict";
import { PAD } from "../../public/js/play/ball.js";
import { SCREEN } from "../../public/js/play/passes.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import { begin, level, on, row, start } from "./hazards-level.js";
import { begin as beginRun, room } from "./rules-level.js";
import { CLOCK, LETHARGY, has, moments, stepped, types } from "./play-sounds-run.js";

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
  stepped(live, s, 200, PAD.up, has("took"));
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
