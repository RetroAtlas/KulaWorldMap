import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { PAD } from "../../public/js/play/ball.js";
import { frame, revive, stand } from "../../public/js/play/rules.js";
import { restood, sounded, soundsOf, tagOf } from "../../public/js/play/sounds.js";
import {
  CORKSCREW,
  TOP,
  UP,
  level,
  on,
  platform,
  play,
  row,
  standing,
  start,
} from "./hazards-level.js";
import {
  begun,
  burn,
  called,
  calls,
  eyeOf,
  has,
  kinds,
  sides,
  stepped,
  tagged,
  types,
} from "./play-sounds-run.js";

const START = { cell: [17, 18, 17], face: TOP, h: UP };
const JUMP = PAD.up | PAD.cross;
const FRAMES = 500;
const { hum } = kinds[KIND.PLATFORM];

/** The voice under `tag` as a frame left it: its sides and whether the frame called it, or null. */
function heard(s, tag) {
  const v = tag === undefined ? null : tagged(s, tag);
  return v && { sides: sides(v), called: v.start === s.time };
}

/** Up to `n` frames as play runs them with every death undone: each one's events, calls and hum. */
function forgiven(live, s, n, pad = 0, how = {}) {
  const { to, tag, until = () => false, told = true, stood = true } = how;
  const out = [];
  for (let i = 0; i < n; i++) {
    const events = frame(live, pad);
    sounded(s, live, events, eyeOf(live), told && live.words.outcome !== 0);
    out.push({ events, calls: begun(s), hum: heard(s, tag) });
    if (events.some((e) => e.dying || e.ended)) {
      revive(live, to);
      if (stood) restood(s, live, true);
    }
    if (until(events)) break;
  }
  return out;
}

/** A platform running beside the two blocks the ball stands at the end of, and its hum's tag. */
function railed() {
  const l = level([...row(17, 18), [19, 17, 17]], [start(), platform(19, 17, 17, [21, 17, 17])]);
  const live = standing(l, START);
  const tag = tagOf(
    hum,
    l.records.findIndex((r) => r.kind === KIND.PLATFORM),
  );
  return { live, s: soundsOf(live), tag };
}

/** The hum through a run whose jump off the level ends on frame `lost`, the ball spared it. */
function fallen(lost, fall, how = {}) {
  const { live, s, tag } = railed();
  const frames = forgiven(live, s, lost + 1 - fall, 0, { tag });
  frames.push(...forgiven(live, s, fall, JUMP, { ...how, tag, until: has("ended") }));
  assert.equal(frames.length, lost + 1);
  assert.equal(frames[lost].events.find((e) => e.ended)?.ended.code, play.ending.lost);
  frames.push(...forgiven(live, s, FRAMES - frames.length, 0, { tag }));
  return frames;
}

/** A run with no fall, a fall's frames, and the frames the hum is called and cut on after one. */
function legs() {
  const { live, s, tag } = railed();
  const control = forgiven(live, s, FRAMES, 0, { tag });
  const twin = railed();
  const fall = forgiven(twin.live, twin.s, FRAMES, JUMP, { until: has("ended") }).length;
  const sets = control.findIndex((f, i) => i > fall && f.hum?.called);
  const arrives = control.findIndex((f, i) => i > sets && !f.hum);
  assert.ok(sets > 0 && arrives > sets + 2 && arrives < FRAMES);
  return { control, fall, sets, arrives };
}

const humming = (frames) => frames.map((f) => Boolean(f.hum));
const hums = (frames, from) => frames.slice(from).map((f) => f.hum);

test("a fall the ball is spared cuts no voice and skips no call: a platform under way as the fall ends hums on to its arrival, and one that sets off on the frame after is called on it, as in a run with no fall", () => {
  const { control, fall, sets, arrives } = legs();
  const mid = (sets + arrives) >> 1;
  for (const lost of [mid, sets - 1]) {
    const frames = fallen(lost, fall);
    assert.equal(Boolean(frames[lost].hum), lost === mid, `${lost}: as the fall ends`);
    assert.deepEqual(humming(frames), humming(control), `${lost}: hummed as with no fall`);
  }
});

test("from the frame after a fall the ball is spared, a platform's hum is called and followed from where the ball is put back, as in a run with no fall", () => {
  const { control, fall, sets, arrives } = legs();
  const mid = (sets + arrives) >> 1;
  assert.notDeepEqual(control[mid + 1].hum.sides, [0, 0], "heard beside the ball");
  for (const lost of [mid, sets - 1])
    assert.deepEqual(hums(fallen(lost, fall), lost + 1), hums(control, lost + 1), `${lost}`);
});

test("either telling alone leaves the frame after a fall undone its calls: a fall its frame's sound is not told of is cut on that frame as an ending is, one the sound is not told the ball stands again after hums on, and after each a platform that sets off on the frame after is called on it", () => {
  const { control, fall, sets } = legs();
  const untold = { told: false };
  assert.equal(fallen(sets + 1, fall, untold)[sets + 1].hum, null, "cut as the fall ends");
  assert.deepEqual(hums(fallen(sets - 1, fall, untold), sets), hums(control, sets));
  const unstood = { stood: false };
  assert.ok(fallen(sets + 1, fall, unstood)[sets + 1].hum, "humming as the fall ends");
  assert.deepEqual(humming(fallen(sets - 1, fall, unstood)), humming(control));
});

test("a ball caught and spared leaves no captivator standing in the sound: a corkscrew that catches the ball on the frame before it lands sounds its landing on the frame after, from where the ball is put back", () => {
  const l = level(row(10, 18), [start(), on(15, CORKSCREW, { colour: 3 })]);
  const { bounce } = types[CORKSCREW];
  const landing = (s) => s.voices.find((v) => v?.start === s.time && v.number === bounce.number);
  const twin = standing(l, START);
  const t = soundsOf(twin);
  const lands = stepped(twin, t, FRAMES, 0, () => Boolean(landing(t))).length - 1;
  assert.ok(lands > 1 && landing(t), "lands with the ball out of its reach");
  const live = standing(l, START);
  const s = soundsOf(live);
  stepped(live, s, lands - 1);
  stand(live, { cell: [17, 15, 17], face: TOP, h: UP });
  restood(s, live);
  const [caught, after] = forgiven(live, s, 2, 0, { to: START });
  assert.ok(
    caught.events.some((e) => e.dying?.type === CORKSCREW),
    "caught as it comes down",
  );
  assert.deepEqual(
    after.events.filter((e) => e.dying),
    [],
    "out of its reach where it is put",
  );
  assert.deepEqual(after.calls, [called(bounce)]);
  assert.deepEqual(sides(landing(s)), sides(landing(t)));
});

test("the frame after the ball stands again reads what is under it as it now stands: a ball spared a fall and put back on the fire block it jumped from, and a ball put on fire, call the fire's loop on their first frame there", () => {
  const l = level([...row(18, 18), [17, 17, 17, KIND.FIRE]], [start()]);
  const fire = { cell: [17, 17, 17], face: TOP, h: UP };
  const jumped = standing(l, fire);
  const s = soundsOf(jumped);
  const fall = forgiven(jumped, s, FRAMES, JUMP, { until: has("ended") });
  assert.equal(fall.at(-1).events.find((e) => e.ended)?.ended.code, play.ending.lost);
  assert.equal(tagged(s, burn.tag), null, "the loop cut on the way down");
  assert.deepEqual(forgiven(jumped, s, 1)[0].calls, [called(burn)], "put back on the fire");
  const put = standing(l, START);
  const t = soundsOf(put);
  assert.deepEqual(calls(stepped(put, t, 3)), []);
  stand(put, fire);
  restood(t, put);
  assert.deepEqual(stepped(put, t, 1)[0].calls, [called(burn)], "put on the fire");
});

test("a ball spared a death and put back where it dies again on every frame calls the spikes' catch for the first death alone, and again for a death that follows a frame with none and for one a ball put on the spikes dies", () => {
  const spikes = { cell: [17, 16, 17], face: TOP, h: UP };
  const live = standing(level(row(10, 18), [start(), on(16, TYPE.SPIKES)]), START);
  const s = soundsOf(live);
  const caught = [called(types[TYPE.SPIKES].catch)];
  const spiked = (f) => f.events.some((e) => e.dying?.type === TYPE.SPIKES);
  stepped(live, s, 1, JUMP);
  const jump = forgiven(live, s, 60, PAD.up, { until: has("dying") });
  assert.ok(spiked(jump.at(-1)), "the jump comes down on the spikes");
  assert.deepEqual(jump.at(-1).calls, caught);
  const held = forgiven(live, s, 40, PAD.up);
  assert.ok(held.every(spiked), "a death on every frame the key is held");
  assert.deepEqual(calls(held), [], "and no catch for them");
  forgiven(live, s, 1, PAD.up, { to: START });
  const roll = forgiven(live, s, 60, PAD.up, { until: has("dying") });
  assert.ok(roll.length > 1 && spiked(roll.at(-1)), "rolled back onto the spikes");
  assert.deepEqual(roll.at(-1).calls, caught, "after frames with no death");
  stand(live, spikes);
  restood(s, live);
  const [put] = forgiven(live, s, 1);
  assert.ok(spiked(put), "put on the spikes");
  assert.deepEqual(put.calls, caught, "a ball put there is spared no death");
});
