import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { releases } from "./fixtures.js";
import { PAD } from "../../public/js/play/ball.js";
import { SCREEN } from "../../public/js/play/passes.js";
import { frame, revive } from "../../public/js/play/rules.js";
import { overOf, restood, sounded, soundsOf } from "../../public/js/play/sounds.js";
import { conclude, startGame } from "../../public/js/play/game.js";
import {
  TOP,
  UP,
  begin,
  level,
  motion,
  object,
  on,
  play,
  row,
  standing,
  start,
} from "./hazards-level.js";
import { COUNT, begin as beginRun, counted, room } from "./rules-level.js";
import {
  CLOCK,
  LETHARGY,
  burn,
  eyeOf,
  has,
  kinds,
  moments,
  stepped,
  types,
} from "./play-sounds-run.js";

const JAPANESE = releases[2].objects.motion.sound;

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

test("on the frame the lethargy pill is taken the takes its contact walk makes after it are sent to the reverb too, a pickup's take and a key's take, and a crumbling block's break after them is not, a call of the ball's routine reading the word as the frame found it", () => {
  const ran = beginRun(room());
  const s = soundsOf(ran);
  ran.words.screen = SCREEN.ghost;
  sounded(s, ran, [
    { took: { type: LETHARGY } },
    { pill: { type: LETHARGY } },
    { took: { type: TYPE.COIN } },
    { took: { type: TYPE.KEY } },
    { keys: { left: 1 } },
    { broke: { key: "block" } },
  ]);
  assert.deepEqual(sent(s), [
    [types[LETHARGY].take.number, true],
    [types[TYPE.COIN].take.number, true],
    [types[TYPE.KEY].take.number, true],
    [kinds[KIND.CRUMBLING].break.number, false],
  ]);
});

test("a moving spike whose rise or retraction falls on the frame the lethargy pill is taken is sent to the reverb with the take, the word standing from the take on for the draw's calls, whatever event the frame ends on", () => {
  const spike = { x: 19, y: 16, z: 17, kind: 0, on: [object(TOP, TYPE.MOVING_SPIKES)] };
  const l = level([...row(10, 18), [19, 16, 17]], [start(), on(16, LETHARGY), spike]);
  const run = () => standing(l, { cell: [17, 18, 17], face: TOP, h: UP });
  const { rise, retract } = types[TYPE.MOVING_SPIKES];
  const spiked = (c) => c.number === rise.number || c.number === retract.number;
  const rolling = run();
  const taken = stepped(rolling, soundsOf(rolling), 200, PAD.up, has("took")).length - 1;
  const still = run();
  const rest = stepped(still, soundsOf(still), 400);
  const due = rest.findIndex((f, n) => n >= taken && f.calls.some(spiked));
  const live = run();
  const s = soundsOf(live);
  stepped(live, s, due - taken);
  const events = stepped(live, s, 200, PAD.up, has("took")).at(-1).events;
  assert.equal(live.words.frame - 1, due, "the pill taken on the frame the spike sounds");
  assert.ok(events.at(-1).pill, "the take is not the frame's last event");
  assert.deepEqual(sent(s), [
    [types[LETHARGY].take.number, true],
    [rest[due].calls.find(spiked).number, true],
  ]);
});

test("fire's loop, called ahead of the frame's events, is marked by the word as the frame found it: unsent on the frame a ball standing on fire takes the lethargy pill, and sent on the frame the screen's fade clears the word", () => {
  const fire = { cell: [17, 15, 17], face: TOP, h: UP };
  const taking = standing(
    level(row(10, 18), [start(), { ...on(15, LETHARGY), kind: KIND.FIRE }]),
    fire,
  );
  const s = soundsOf(taking);
  const [first] = stepped(taking, s, 1);
  assert.ok(has("took")(first.events), "the pill taken on the run's first frame");
  assert.deepEqual(sent(s), [
    [burn.number, false],
    [types[LETHARGY].take.number, true],
  ]);
  const fading = standing(
    level([...row(10, 14), [17, 15, 17, KIND.FIRE], ...row(16, 18)], [start()]),
    fire,
  );
  const t = soundsOf(fading);
  t.screen = SCREEN.fade;
  sounded(t, fading, []);
  assert.deepEqual(sent(t), [[burn.number, true]]);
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

test("a level that ends while the lethargy pill's screen stands sends neither its ending's call nor the game's end to the reverb, where a call of the ball's routine on the outcome's first frame is sent, and the game's end comes a blank a pass after that frame", () => {
  const { mark, time, over } = JAPANESE.moments;
  const l = counted(level(row(10, 18), [start(), on(16, LETHARGY)]), 0, 0);
  const ran = beginRun(l, null, startGame());
  const live = { ...ran, tables: { ...ran.tables, motion: { ...motion, sound: JAPANESE } } };
  const s = soundsOf(live, COUNT);
  stepped(live, s, 200, PAD.up, has("took"));
  stepped(live, s, 5);
  assert.equal(live.words.screen, SCREEN.ghost);
  live.words.clock = play.clock.tick;
  const events = frame(live, 0);
  assert.equal(live.words.outcome, play.clock.out, "the clock run out by the rules");
  sounded(s, live, [{ marked: {} }, ...events], eyeOf(live));
  assert.deepEqual(sent(s), [
    [mark.number, true],
    [time.number, false],
  ]);
  const first = s.time;
  conclude(live);
  const at = overOf(over, play.clock.out);
  stepped(live, s, at - 1);
  assert.deepEqual(sent(s), [[over.number, false]]);
  assert.equal(s.time - first, at - 1, "a blank a pass");
});

test("a death undone while the lethargy pill's screen stands leaves the reverb's send as it stood: the clock's last seconds on the frame of the death are sent, and once the ball stands again the frame after sends the ball's routine's calls and its pass waits the pill's blanks", () => {
  const live = begin(level(row(10, 18), [start(), on(16, LETHARGY)]));
  const s = soundsOf(live);
  stepped(live, s, 200, PAD.up, has("took"));
  stepped(live, s, 5);
  s.clock = 2 * CLOCK.every + 1;
  live.words.clock = s.clock;
  Object.assign(live.words, { ending: play.ending.spikes, wait: 2 });
  const events = frame(live, 0);
  assert.equal(live.words.outcome, play.ending.spikes, "the death written by the rules");
  sounded(s, live, events, eyeOf(live), true);
  assert.deepEqual(sent(s), [[CLOCK.number, true]]);
  revive(live);
  restood(s, live, true);
  const before = s.time;
  sounded(s, live, [{ marked: {} }, ...frame(live, 0)], eyeOf(live));
  assert.deepEqual(sent(s), [[moments.mark.number, true]]);
  assert.equal(s.time - before, motion.types[String(LETHARGY)].lasts.blanks);
});
