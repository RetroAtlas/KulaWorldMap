import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND } from "../../public/js/format/lattice.js";
import { PAD } from "../../public/js/play/ball.js";
import { frame, revive } from "../../public/js/play/rules.js";
import { sounded, soundsOf, tagOf } from "../../public/js/play/sounds.js";
import { TOP, UP, level, platform, play, row, standing, start } from "./hazards-level.js";
import { eyeOf, has, kinds, tagged } from "./play-sounds-run.js";

const START = { cell: [17, 18, 17], face: TOP, h: UP };
const JUMP = PAD.up | PAD.cross;
const FRAMES = 500;
const { hum } = kinds[KIND.PLATFORM];

/** The voice under `tag` as a frame left it, whether the frame called it, or null. */
function heard(s, tag) {
  const v = tag === undefined ? null : tagged(s, tag);
  return v && { called: v.start === s.time };
}

/** Up to `n` frames as play runs them with every death undone: each one's events and hum. */
function forgiven(live, s, n, pad = 0, { tag, until = () => false } = {}) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const events = frame(live, pad);
    sounded(s, live, events, eyeOf(live), live.words.outcome !== 0);
    out.push({ events, hum: heard(s, tag) });
    if (events.some((e) => e.dying || e.ended)) revive(live);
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
function fallen(lost, fall) {
  const { live, s, tag } = railed();
  const frames = forgiven(live, s, lost + 1 - fall, 0, { tag });
  frames.push(...forgiven(live, s, fall, JUMP, { tag, until: has("ended") }));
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

test("a fall the ball is spared cuts no voice and skips no call: a platform under way as the fall ends hums on to its arrival, and one that sets off on the frame after is called on it, as in a run with no fall", () => {
  const { control, fall, sets, arrives } = legs();
  const mid = (sets + arrives) >> 1;
  for (const lost of [mid, sets - 1]) {
    const frames = fallen(lost, fall);
    assert.equal(Boolean(frames[lost].hum), lost === mid, `${lost}: as the fall ends`);
    assert.deepEqual(humming(frames), humming(control), `${lost}: hummed as with no fall`);
  }
});
