import { test } from "node:test";
import assert from "node:assert/strict";
import { objects, releases } from "./fixtures.js";
import { cellKey } from "../../public/js/format/lattice.js";
import { index } from "../../public/js/viewer/data.js";
import { dice } from "../../public/js/viewer/travel.js";
import {
  FALL,
  HOP,
  JUMP,
  LEFT,
  PAD,
  REST,
  ROLLING,
  blockUnder,
  faceUnder,
  heightOf,
} from "../../public/js/play/ball.js";
import {
  asksPress,
  end,
  frame,
  guardWaits,
  heeds,
  openingOf,
  relevel,
  restart,
  revive,
  stand,
  startRun,
} from "../../public/js/play/rules.js";
import { FORM } from "../../public/js/play/game.js";
import { drawnAt, probeOf, shiftOf } from "../../public/js/play/world.js";
import { recorder, replayDriver } from "../../public/js/play/drive.js";
import {
  ASKS,
  LETHARGY,
  ROLL,
  SIMON,
  TABLES,
  TOP,
  UNIT,
  UP,
  begin,
  bounded,
  circuits,
  level,
  motion,
  object,
  opened,
  play,
  room,
  row,
  settings,
  start,
  steps,
  until,
} from "./rules-level.js";

const PILLS = Object.keys(motion.types).filter((t) => motion.types[t].lasts);

// the Japanese disc's level words over the base's table
const JAPANESE = {
  ...TABLES,
  motion: { ...motion, play: releases.find((r) => r.id === "jp").objects.motion.play },
};

/** A run of `l` restarted after an ending, under `tables`. */
const restarted = (l, tables) => restart(startRun(l, index(l), tables, circuits()));

// the Japanese disc's ball and level words over the base's table, and the PAL disc's ball and arc
const jp = releases.find((r) => r.id === "jp").objects.motion;
const OWN = {
  ...TABLES,
  motion: { ...motion, play: jp.play, types: { ...motion.types, ...jp.types } },
};
const eu = releases.find((r) => r.id === "eu").objects;
const PAL = {
  ...TABLES,
  motion: { ...motion, types: { ...motion.types, 30: eu.motion.types["30"] } },
  jump: eu.jump,
};

/** A run of `l` under `tables`, past its opening, with Hold to hop on where `hold`. */
function ready(l, tables, hold = false) {
  const live = opened(startRun(l, index(l), tables, circuits()));
  live.hold = hold;
  return live;
}

/** `n` frames of `pads(k)`, `k` the frames the hop under way has run: each hop's first frame, and
    its end's frame and height. */
function hopped(live, n, pads) {
  const starts = [];
  const ends = [];
  let k = 0;
  for (let f = 0; f < n; f++) {
    const was = live.ball.state;
    frame(live, pads(k));
    const now = live.ball.state;
    if (now === HOP && was !== HOP) starts.push(f);
    if (was === HOP && now !== HOP) ends.push({ at: f, height: heightOf(live.ball) });
    k = now === HOP ? k + 1 : 0;
  }
  return { starts, ends };
}

// the frames a hop runs to its end under the base's arc, which the Japanese disc's arc is
const SPAN =
  hopped(ready(level(row(10, 18), [start()]), TABLES), 60, () => PAD.cross).ends[0].at + 1;

test("a run opens as the level's start sets the words: the clock where the game's clock stands at its first read of the pad, the pad dead, the keys counted", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 12, z: 17, kind: 0, on: [object(0, 31)] }]);
  const live = begin(l);
  const w = live.words;
  assert.equal(w.clock, 99 * play.clock.second - openingOf(play).behind * play.clock.tick);
  assert.equal(w.wait, play.start.wait);
  assert.equal(w.guard, 0);
  assert.equal(w.frame, 0);
  assert.equal(w.keys, 2);
  assert.equal(w.bonus, false);
  assert.equal(w.unmarked, live.world.counted.size);
  assert.equal(w.mode, 0);
  assert.deepEqual([w.score, w.outcome, w.result, w.ending, w.frozen, w.dying], [0, 0, 0, 0, 0, 0]);
  assert.equal(w.send, -1);
  assert.deepEqual(w.pills, Object.fromEntries(PILLS.map((t) => [t, -1])));
  assert.equal(w.standing, 30, "the start's own slot under the ball");
  assert.deepEqual(blockUnder(live.ball), [17, 18, 17]);
  assert.equal(faceUnder(live.ball), TOP);
  assert.deepEqual(
    live.ball.h.map((v) => v + 0),
    UP,
  );
  assert.equal(live.level, l);
  assert.equal(live.at, null);

  const bonus = begin(level(row(10, 18), [start()], 99, false));
  assert.equal(bonus.words.keys, 0);
  assert.equal(bonus.words.bonus, true, "a level with no key plays as a bonus level");

  const at = { cell: [17, 12, 17], face: TOP, h: [1, 0, 0] };
  const placed = begin(l, at);
  assert.deepEqual(blockUnder(placed.ball), [17, 12, 17]);
  assert.deepEqual(placed.ball.h, [1, 0, 0]);
  assert.equal(placed.at, at);
  assert.throws(() => begin(level(row(10, 18))), /no start/);
});

test("the clock ticks once a frame and the level ends with the clock's code as it reaches nothing", () => {
  const l = level(row(10, 18), [start()], 2);
  const live = begin(l);
  const ticks = live.words.clock / play.clock.tick;
  assert.deepEqual(steps(live, ticks - 1), []);
  assert.equal(live.words.clock, play.clock.tick);
  assert.equal(live.words.outcome, 0);
  const last = frame(live, 0);
  assert.deepEqual(last, [{ ended: { code: play.clock.out, score: 0, clock: 0 } }]);
  assert.equal(play.clock.out, play.ending.time);
  assert.equal(live.words.outcome, play.clock.out);
  assert.equal(live.words.frame, ticks, "the frame the clock ran out on ran to its end");
  assert.deepEqual(frame(live, PAD.up), [], "and nothing runs after");
  assert.equal(live.words.frame, ticks);
  assert.equal(live.ball.state, REST);
});

test("a run's clock is filled by the release's rules where they are handed in, the level's time in that disc's ticks a second and the clock its start makes of one it swaps, 4950 for 99 seconds on the US and PAL discs and 7140 on the Japanese, as a level with no trailer gets there, ticking once a frame on each, and by the table's second where none are, each less the opening's ticks", () => {
  const l = level(row(10, 18), [start()]);
  const under = (rules, on = l) => startRun(on, index(on), { ...TABLES, rules }, circuits());
  const flown = openingOf(play).behind * play.clock.tick;
  const filled = releases.map((r) => under(r.rules).words.clock + flown);
  assert.deepEqual(filled, [4950, 4950, 7140]);
  assert.deepEqual(
    filled,
    releases.map((r) => r.rules.clock.default),
  );
  for (const r of releases) {
    const live = under(r.rules);
    steps(live, 10);
    assert.equal(live.words.clock + flown, r.rules.clock.default - 10 * play.clock.tick, r.id);
  }
  const jp = releases.find((r) => r.id === "jp").rules;
  assert.equal(under(jp, level(row(10, 18), [start()], 50)).words.clock + flown, 3000);
  assert.equal(under(null).words.clock + flown, 99 * play.clock.second);
});

test("the clock stands while the ball is on a clock face and runs again as it rolls off", () => {
  const l = level(row(10, 18), [start(29)]);
  const live = begin(l);
  assert.equal(live.words.standing, play.clock.face);
  const full = 99 * play.clock.second;
  steps(live, 30, PAD.up);
  assert.equal(live.words.clock, full, "the ball still over the clock");
  assert.equal(live.ball.state, ROLLING);
  assert.deepEqual(
    blockUnder(live.ball),
    [17, 17, 17],
    "its centre over the next block as the frame ends",
  );
  frame(live, PAD.up);
  assert.equal(live.words.clock, full - play.clock.tick, "which the next frame's tick reads");
  steps(live, 10, PAD.up);
  assert.equal(live.words.clock, full - 11 * play.clock.tick);
});

test("a run keeps the game's mode word by the level's pack or its mark as a room and the level's mode word by its keys, its settings record and that mode, and the clock stands in the Simon rooms", () => {
  const full = 99 * play.clock.second;
  const keyed = begin(level(row(10, 18), [start()]));
  assert.deepEqual(
    [keyed.words.mode, keyed.words.form, keyed.words.bonus],
    [0, FORM.arcade, false],
  );
  const none = begin(level(row(10, 18), [start()], 99, false));
  assert.deepEqual([none.words.mode, none.words.form, none.words.bonus], [0, FORM.bonus, true]);
  const hidden = begin(level(row(10, 18), [start(), settings(objects.skins.hidden.type)]));
  assert.equal(hidden.words.keys, 1);
  assert.deepEqual([hidden.words.form, hidden.words.bonus], [FORM.hidden, false]);
  const keyless = begin(
    level(row(10, 18), [start(), settings(objects.skins.hidden.type)], 99, false),
  );
  assert.deepEqual(
    [keyless.words.form, keyless.words.bonus],
    [FORM.hidden, true],
    "the flag stands over the key count, which the bonus flag keeps",
  );
  const unflagged = begin(level(row(10, 18), [start(), settings(0)], 99, false));
  assert.equal(unflagged.words.form, FORM.bonus, "a settings record without the flag");
  const room = begin({ ...level(row(10, 18), [start()], 99, false), pack: objects.skins.copycat });
  assert.deepEqual(
    [room.words.mode, room.words.form, room.words.bonus, room.words.keys],
    [SIMON, FORM.arcade, false, 0],
  );
  steps(room, 60, PAD.up);
  assert.equal(room.words.clock, full, "the clock stands in the Simon rooms");
  assert.equal(room.world.marked.size, 0, "and no block is marked");
  assert.equal(room.words.outcome, 0);
  const marked = begin({ ...level(row(10, 18), [start()], 99, false), simon: true });
  assert.deepEqual(
    [marked.words.mode, marked.words.form, marked.words.bonus, marked.words.keys],
    [SIMON, FORM.arcade, false, 0],
    "a level marked a room plays in the rooms' mode",
  );
  steps(marked, 60, PAD.up);
  assert.equal(marked.words.clock, full);
  assert.equal(marked.world.marked.size, 0);
  const inert = begin({ ...level(row(10, 18), [start()]), simon: true });
  assert.deepEqual(
    [inert.words.mode, inert.words.form, inert.words.bonus],
    [0, FORM.arcade, false],
    "which a key makes an arcade level all the same",
  );
  const arcade = begin(level(row(10, 18), [start()]));
  const started = arcade.words.clock;
  steps(arcade, 60, PAD.up);
  assert.equal(arcade.words.clock, started - 60 * play.clock.tick, "the arcade's clock falls");
});

test("a level opens with the pad dead for 19 frames, read from the 20th", () => {
  const live = begin(level(row(10, 18), [start()]));
  const at = [...live.ball.pos];
  const dead = play.start.wait - 1;
  const heeded = [];
  for (let f = 1; f <= dead; f++) {
    heeded.push(heeds(live));
    assert.deepEqual(frame(live, PAD.up), []);
  }
  assert.deepEqual(heeded, Array(dead).fill(false));
  assert.equal(live.ball.state, REST);
  assert.deepEqual(live.ball.pos, at);
  assert.equal(live.ball.forward, false);
  assert.equal(live.words.wait, 1);
  assert.equal(heeds(live), true, "the frame the wait runs out on reads the pad");
  frame(live, PAD.up);
  assert.equal(heeds(live), true);
  assert.equal(live.words.wait, 0);
  assert.equal(live.ball.state, ROLLING);
  assert.equal(live.ball.speed, motion.types["30"].rolling.gain);
  assert.equal(live.words.frame, play.start.wait);
});

test("the opening holds the walkers and the hazards from its second frame to short of the frames before the first read that the game runs them on, as the game's flight holds them, and a Simon room holds nothing", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] }]);
  const live = begin(l);
  const { from, to } = openingOf(play);
  assert.deepEqual(live.opening, openingOf(play));
  assert.ok(from > 0 && to > from && to < play.start.wait - 1, "run on the first and the last");
  const star = [...live.world.walkers.values()][0];
  live.words.pills[LETHARGY] = play.start.wait;
  const ran = [];
  for (const more = bounded(); !heeds(live) && more();) {
    const [pos, word] = [[...star.pos], live.words.pills[LETHARGY]];
    frame(live, 0);
    ran.push([star.pos.some((v, i) => v !== pos[i]), live.words.pills[LETHARGY] !== word]);
  }
  assert.equal(ran.length, play.start.wait - 1);
  assert.deepEqual(
    ran,
    ran.map((_, n) => Array(2).fill(n < from || n >= to)),
    "the star and the hazards' pill standing on the frames held alone",
  );
  assert.equal(star.at, drawnAt(live), "the star's frames kept in step with the game's draw");
  assert.equal(
    live.world.moved,
    ran.filter(([moved]) => moved).length,
    "the captivators' moves counted on the frames they run alone",
  );
  assert.deepEqual(begin(room()).opening, { from: 0, to: 0, asleep: 0, wakes: 0, behind: 0 });
});

test("the opening holds the contact walk from its second frame to short of its first read of the pad, as the game's flight leaves its ball not live from its second frame to short of its own, so a ball put down over a coin takes it on the first frame, and one that starts again over it on the frame of that read rather than on the frame its guard clears, under the Japanese disc's table too", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 16, z: 17, kind: 0, on: [object(0, 37)] }]);
  const at = { cell: [17, 16, 17], face: TOP, h: UP };
  const { asleep, wakes } = openingOf(play);
  assert.ok(asleep > 0 && wakes > asleep);
  // the frames, from 0, the run first reads the pad on, clears its guard on and takes the coin on
  const firsts = (live) => {
    const seen = { read: null, clear: null, took: null };
    for (let n = 0; n < 40 && seen.took === null; n++) {
      if (seen.read === null && heeds(live)) seen.read = n;
      if (frame(live, 0).some((e) => e.took)) seen.took = n;
      if (seen.clear === null && live.words.guard === 0) seen.clear = n;
    }
    return seen;
  };
  assert.equal(firsts(begin(l, at)).took, 0, "put down afresh");
  const again = firsts(restart(begin(l, at)));
  assert.deepEqual([again.took, again.read], [wakes, wakes]);
  assert.ok(again.clear < again.took, "the guard cleared on a frame the walk was held");
  const japanese = firsts(restart(startRun(l, index(l), JAPANESE, circuits(), at)));
  assert.deepEqual(japanese, again, "as under the Japanese disc's table");
});

test("a run's clock starts where the game's clock stands at its first read of the pad, ticked through the frames that comes after play's first read, but for a ball on a clock face, a Simon room and a clock the fly-in would run out, which a tick is left of", () => {
  const full = 99 * play.clock.second;
  const ticks = openingOf(play).behind * play.clock.tick;
  assert.ok(ticks > 0);
  assert.equal(begin(level(row(10, 18), [start()])).words.clock, full - ticks);
  assert.equal(begin(level(row(10, 18), [start(29)])).words.clock, full, "standing on a clock");
  assert.equal(begin(room()).words.clock, full, "in a Simon room, which no fly-in opens");
  assert.ok(play.clock.second <= ticks);
  assert.equal(begin(level(row(10, 18), [start()], 1)).words.clock, play.clock.tick);
});

test("a run put on a station, as it starts or as it starts again after an ending, judges the clock's exception where it is put rather than at the level's start, and starts again from the level's start: put on a clock face it keeps a full clock, and put off the start's clock face it ticks the opening's ticks off", () => {
  const full = 99 * play.clock.second;
  const ticks = openingOf(play).behind * play.clock.tick;
  const away = { cell: [17, 12, 17], face: TOP, h: UP };
  const clocked = level(row(10, 18), [
    start(),
    { x: 17, y: 12, z: 17, kind: 0, on: [object(0, play.clock.face)] },
  ]);
  const onStart = level(row(10, 18), [start(29)]);
  assert.equal(begin(clocked).words.clock, full - ticks, "the level's own start");
  assert.equal(begin(onStart).words.clock, full, "the start's own clock face");
  const ways = {
    "as it starts": (l) => startRun(l, index(l), TABLES, circuits(), null, null, null, away),
    "as it starts again": (l) => restart(begin(l), undefined, { put: away }),
  };
  for (const [way, put] of Object.entries(ways)) {
    const there = put(clocked);
    const stands = [blockUnder(there.ball), there.words.standing];
    assert.deepEqual(stands, [away.cell, play.clock.face], way);
    assert.equal(there.words.clock, full, `put on a clock face ${way}`);
    assert.equal(there.at, null, way);
    assert.deepEqual(blockUnder(restart(there).ball), [17, 18, 17], `started again, put ${way}`);
    assert.equal(put(onStart).words.clock, full - ticks, `put off the start's clock face ${way}`);
  }
});

test("Left held from a level's first frame turns on the 26th frame, the opening's wait plus the repeat count, the frames before having seen it held", () => {
  const live = begin(level(row(10, 18), [start()]));
  const turns = play.start.wait + ROLL.repeat;
  assert.equal(turns, 26);
  assert.deepEqual(
    steps(live, turns - 1, PAD.left).filter((e) => e.turned),
    [],
  );
  assert.equal(live.ball.turn, 0);
  assert.equal(live.ball.since, ROLL.repeat, "the count stepped on each frame that read");
  assert.deepEqual(
    frame(live, PAD.left).filter((e) => e.turned),
    [{ turned: LEFT }],
  );
  assert.equal(live.words.frame, turns);
});

test("a Left pressed on a frame the pad is not read for, and still held as reading resumes, turns only once the repeat count has passed", () => {
  const live = begin(level(row(10, 18), [start()]));
  steps(live, play.start.wait);
  assert.deepEqual(
    frame(live, PAD.left).filter((e) => e.turned),
    [{ turned: LEFT }],
  );
  frame(live, 0);
  // a wait set as a teleporter sets one, from the turn's ramp to past its end
  live.words.wait = motion.types["30"].quarter.frames + 2;
  const unread = [];
  for (const more = bounded(); !heeds(live) && more();) unread.push(...frame(live, PAD.left));
  assert.deepEqual(
    unread.filter((e) => e.turned),
    [],
  );
  assert.equal(live.ball.ramp, null);
  assert.deepEqual(
    steps(live, ROLL.repeat, PAD.left).filter((e) => e.turned),
    [],
    "held on the frame before, Left is no press",
  );
  assert.deepEqual(
    frame(live, PAD.left).filter((e) => e.turned),
    [{ turned: LEFT }],
    "until the count has passed the repeat",
  );
});

test("with no repeat in the table, as the Japanese disc counts none, a Left pressed and held on turns once, where the base's table turns again once the count has passed the repeat", () => {
  const ball = motion.types["30"];
  const noRepeat = {
    ...TABLES,
    motion: {
      ...motion,
      types: { ...motion.types, 30: { ...ball, rolling: { ...ROLL, repeat: null } } },
    },
  };
  const l = level(row(10, 18), [start()]);
  const held = ball.quarter.frames + ROLL.repeat + 4;
  const again = [];
  for (const tables of [TABLES, noRepeat]) {
    const live = startRun(l, index(l), tables, circuits());
    steps(live, play.start.wait);
    assert.deepEqual(
      frame(live, PAD.left).filter((e) => e.turned),
      [{ turned: LEFT }],
    );
    again.push(steps(live, held, PAD.left).filter((e) => e.turned));
    assert.equal(live.ball.previous, PAD.left);
  }
  assert.equal(
    again[0].length,
    1,
    "the base's table turns again once the count has passed the repeat",
  );
  assert.deepEqual(again[1], [], "a table with no repeat turns once");
});

test("the guard a restart sets holds for 18 frames and clears on the 19th, and Cross held keeps it standing", () => {
  const l = level(row(10, 18), [start()]);
  const live = restart(begin(l));
  assert.equal(live.words.guard, 1);
  const seen = [];
  for (let f = 1; f <= play.start.guard - 1; f++) {
    frame(live, 0);
    seen.push(live.words.guard);
  }
  assert.deepEqual(
    seen,
    Array.from({ length: play.start.guard - 1 }, (_, i) => (i + 2) % play.start.guard),
  );
  assert.equal(seen.at(-1), 0);

  const held = restart(begin(l));
  held.words.wait = 0;
  held.words.pad = PAD.up;
  held.ball.since = 3;
  frame(held, PAD.cross);
  assert.equal(held.words.guard, 2, "Cross held reads nothing and leaves the guard counting");
  assert.equal(held.ball.state, REST);
  assert.deepEqual(
    [held.words.pad, held.ball.since],
    [PAD.cross, 3],
    "the frame's word kept, read or not, and the count untouched",
  );
  frame(held, 0);
  assert.equal(held.words.guard, 0, "Cross up clears it as the pad is read");
  frame(held, PAD.cross);
  assert.equal(held.ball.state, HOP);
});

test("on the Japanese disc the guard a restart sets outside the Simon rooms is not counted: it stands through the frames the opening holds and clears on the frame after them with Cross up, the pad unread, so a level with no key marks its first block on the frame the US disc does, and Cross held on that frame leaves both to the first read with Cross up", () => {
  assert.equal(JAPANESE.motion.play.start.counted, SIMON);
  const l = level(row(10, 18), [start()], 99, false);
  const { to } = openingOf(JAPANESE.motion.play);
  // the frames, from 0, a restart clears its guard on, marks its block on and reads the pad on
  const firsts = (tables, held = () => false) => {
    const live = restarted(l, tables);
    const seen = { clear: null, marked: null, read: null };
    for (let n = 0; n < 40 && seen.read === null; n++) {
      if (heeds(live)) seen.read = n;
      const events = frame(live, held(n) ? PAD.cross : 0);
      if (seen.clear === null && live.words.guard === 0) seen.clear = n;
      if (seen.marked === null && events.some((e) => e.marked)) seen.marked = n;
    }
    return seen;
  };
  assert.equal(guardWaits(restarted(l, JAPANESE)), true);
  const { read } = firsts(TABLES);
  assert.ok(to < read, "a frame the pad is not read on");
  assert.deepEqual(firsts(JAPANESE), { clear: to, marked: to, read });
  assert.deepEqual(firsts(JAPANESE), firsts(TABLES), "as under the US disc's table");
  const there = (n) => n === to;
  assert.deepEqual(firsts(JAPANESE, there), { clear: read, marked: read, read });
  assert.equal(firsts(TABLES, there).marked, to, "the US disc's count asks no pad");
  assert.equal(guardWaits(restarted(l, TABLES)), false);
});

test("on the Japanese disc Cross first down on a restart's first read of the pad hops the ball there, its guard cleared the frame before", () => {
  const live = restarted(level(row(10, 18), [start()]), JAPANESE);
  for (const more = bounded(); !heeds(live) && more();) frame(live, 0);
  assert.deepEqual([live.words.guard, live.ball.state], [0, REST]);
  frame(live, PAD.cross);
  assert.equal(live.ball.state, HOP);
});

test("on the Japanese disc a ball put on a boost button as a level starts again, where no frame reads the pad, is not launched and the guard stands through the opening, where the US disc's count clears the guard and its hazards launch the ball once", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 16, z: 17, kind: 0, on: [object(0, 10)] }]);
  const put = { cell: [17, 16, 17], face: TOP, h: UP };
  const through = (tables) => {
    const live = restart(startRun(l, index(l), tables, circuits()), undefined, { put });
    return [steps(live, play.start.wait).filter((e) => e.boosted).length, live.words.guard];
  };
  assert.deepEqual(through(JAPANESE), [0, 1], "nothing launched and the guard standing");
  assert.deepEqual(through(TABLES), [1, 0]);
});

test("on the Japanese disc Cross held keeps a restart's guard standing and the ball still until it is let go, the next read clearing it and Cross then hopping the ball", () => {
  const live = restarted(level(row(10, 18), [start()]), JAPANESE);
  assert.deepEqual(steps(live, play.start.wait + play.start.guard, PAD.cross), []);
  assert.deepEqual([live.words.guard, live.ball.state, guardWaits(live)], [1, REST, true]);
  frame(live, 0);
  assert.equal(live.words.guard, 0, "Cross let go, the read clears it");
  frame(live, PAD.cross);
  assert.equal(live.ball.state, HOP);
});

test("on the Japanese disc a Simon room counts the guard a restart sets as the US disc counts it, so it clears before the pad is read", () => {
  const guards = (tables) => {
    const live = restarted(room(), tables);
    return Array.from({ length: play.start.wait - 1 }, () => (frame(live, 0), live.words.guard));
  };
  assert.deepEqual(guards(JAPANESE), guards(TABLES));
  assert.ok(guards(JAPANESE).includes(0), "cleared by its count in the opening");
  assert.equal(guardWaits(restarted(room(), JAPANESE)), false);
});

test("with Hold to hop off the Japanese table hops the ball once for Cross held and asks a new press, where with it on Cross held hops it on and on as the base's table does, and the US and PAL tables play as they do with it on", () => {
  const l = level(row(10, 18), [start()]);
  const hops = (tables, hold) =>
    hopped(ready(l, tables, hold), 3 * SPAN, () => PAD.cross).starts.length;
  const held = (tables, hold) => {
    const live = ready(l, tables, hold);
    return { said: steps(live, 3 * SPAN, PAD.cross), pos: live.ball.pos, asks: asksPress(live) };
  };
  const on = { hops: hops(OWN, true), us: held(TABLES, true), pal: held(PAL, true) };
  assert.deepEqual([on.hops, asksPress(ready(l, OWN, true))], [hops(TABLES), false]);
  assert.ok(on.hops > 1);
  assert.deepEqual([hops(OWN), asksPress(ready(l, OWN))], [1, true]);
  assert.deepEqual([held(TABLES), held(PAL)], [on.us, on.pal]);
});

test("with Hold to hop off the Japanese table keeps a press made in the air and hops the ball on the frame after the hop's end where Cross is held then, from the face, so hops strung so end at one height where with it on they sink a hop's sink each, and a press let go before the end is lost", () => {
  const l = level(row(10, 18), [start()]);
  const again = (k) => (k === 1 ? 0 : PAD.cross);
  const sunk = hopped(ready(l, OWN, true), 3 * SPAN, again);
  const strung = hopped(ready(l, OWN), 3 * SPAN, again);
  assert.equal(strung.ends.length, 3);
  assert.deepEqual(strung.starts, sunk.starts, "the frame after each end, as Cross held hops");
  assert.deepEqual(
    strung.starts.slice(1),
    strung.ends.slice(0, strung.starts.length - 1).map((e) => e.at + 1),
  );
  const [first] = sunk.ends;
  assert.deepEqual(
    strung.ends.map((e) => e.height),
    strung.ends.map(() => first.height),
  );
  assert.deepEqual(
    sunk.ends.map((e) => e.height),
    sunk.ends.map((_, i) => ROLL.resume - (i + 1) * (ROLL.resume - first.height)),
  );
  const live = ready(l, OWN);
  frame(live, PAD.cross);
  frame(live, 0);
  frame(live, PAD.cross);
  assert.deepEqual([live.ball.state, live.words.pressed], [HOP, 1], "kept in the air");
  for (const more = bounded(); live.ball.state === HOP && more();) frame(live, 0);
  frame(live, 0);
  assert.deepEqual([live.ball.state, live.words.pressed], [REST, 0], "let go and lost");
});

test("with Hold to hop off a Japanese Simon room latches Cross on a new press alone, so Cross held from the first frame at rest makes no move, where the base's room makes the hop, and pressed again it makes one", () => {
  const moves = (tables, pads, hold) => {
    const live = ready(room(), tables, hold);
    for (const pad of pads) frame(live, pad);
    return live.words.index;
  };
  const held = Array(ASKS).fill(PAD.cross);
  assert.deepEqual([moves(TABLES, held, true), moves(OWN, held, true)], [1, 1]);
  assert.deepEqual(
    [moves(OWN, held), moves(OWN, [...held, 0, ...held]), moves(TABLES, held)],
    [0, 1, 1],
  );
});

test("Hold to hop turned off while Cross is held under the Japanese table stops the hops from the next frame, the hop under way running to its end, and turned on again lets the held Cross hop the ball from the frame after", () => {
  const live = ready(level(row(10, 18), [start()]), OWN, true);
  frame(live, PAD.cross);
  assert.equal(live.ball.state, HOP);
  live.hold = false;
  const after = hopped(live, 2 * SPAN, () => PAD.cross);
  assert.deepEqual([after.starts, after.ends.length, live.ball.state], [[], 1, REST]);
  live.hold = true;
  frame(live, PAD.cross);
  assert.equal(live.ball.state, HOP);
});

test("a run starts with Hold to hop off, so under the Japanese table it asks a new press for the jump until its caller sets the choice, and a restart carries the choice on, on or off", () => {
  const l = level(row(10, 18), [start()]);
  const live = startRun(l, index(l), OWN, circuits());
  const asks = (run) => [asksPress(run), asksPress(restart(run))];
  assert.deepEqual([live.hold, ...asks(live)], [false, true, true]);
  live.hold = true;
  assert.deepEqual([restart(live).hold, ...asks(live)], [true, false, false]);
});

test("with Hold to hop off a frame of Up under the Japanese table leaves the ball rolling, as far on and as fast as with it on", () => {
  const rolled = (hold) => {
    const live = ready(level(row(10, 18), [start()]), OWN, hold);
    frame(live, PAD.up);
    return [live.ball.state, live.ball.speed, live.ball.pos];
  };
  assert.equal(rolled(false)[0], ROLLING);
  assert.deepEqual(rolled(false), rolled(true));
});

test("a wait holds the pad off and clears the ball's requests, and its ending becomes the result as it runs out", () => {
  const live = begin(level(row(10, 18), [start()]));
  const started = live.words.clock;
  Object.assign(live.words, { ending: play.ending.exit, wait: play.wait.exit });
  assert.deepEqual(steps(live, play.wait.exit - 1, PAD.up), []);
  assert.equal(live.ball.state, REST);
  assert.equal(live.ball.forward, false);
  assert.equal(live.words.result, 0);
  const last = frame(live, PAD.up);
  assert.deepEqual(
    last.filter((e) => e.ended),
    [
      {
        ended: {
          code: play.ending.exit,
          score: 0,
          clock: started - play.wait.exit * play.clock.tick,
        },
      },
    ],
  );
  assert.equal(live.words.result, play.ending.exit);
  assert.equal(live.words.outcome, play.ending.exit);
  assert.deepEqual(frame(live, PAD.up), []);
});

test("the spikes' ending becomes the outcome a frame before its wait runs out", () => {
  const live = begin(level(row(10, 18), [start()]));
  Object.assign(live.words, { ending: play.ending.spikes, wait: play.wait.spikes });
  assert.deepEqual(steps(live, play.wait.spikes - 2), []);
  const early = frame(live, 0);
  assert.equal(live.words.wait, 1);
  assert.deepEqual(
    early.map((e) => e.ended?.code),
    [play.ending.spikes],
  );
  assert.equal(live.words.result, 0, "written into the outcome and not the result");
  assert.equal(live.words.outcome, play.ending.spikes);
  assert.deepEqual(frame(live, 0), []);
});

test("a pill that hurries the clock ticks it more from the hazards' slot, which the guard holds off", () => {
  const hurry = PILLS.find((t) => motion.types[t].lasts.ticks);
  const extra = motion.types[hurry].lasts.ticks;
  const live = begin(level(row(10, 18), [start()]));
  const full = live.words.clock;
  live.words.pills[hurry] = 0;
  frame(live, 0);
  assert.equal(live.words.clock, full - play.clock.tick - extra);
  const guarded = restart(begin(level(row(10, 18), [start()])));
  guarded.words.pills[hurry] = 0;
  frame(guarded, 0);
  assert.equal(
    guarded.words.clock,
    full - play.clock.tick,
    "the hazards stand off under the guard",
  );
});

test("a frame runs in the game's order: the pad read, the walkers stepped, then the ball run", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] }]);
  const live = begin(l);
  live.words.wait = 0;
  const log = [];
  const { value } = live.world.probe;
  live.world.probe = {
    ...live.world.probe,
    value(...cell) {
      log.push("ball");
      return value(...cell);
    },
  };
  live.world.walkers = new (class extends Map {
    values() {
      log.push("walkers");
      return super.values();
    }
  })(live.world.walkers);
  frame(live, PAD.up);
  assert.equal(log[0], "ball", "the pad's read asks the lattice first");
  assert.ok(log.includes("walkers"));
  assert.ok(
    log.lastIndexOf("ball") > log.lastIndexOf("walkers"),
    "and the ball runs after the walkers",
  );
  assert.equal(live.ball.state, ROLLING);
});

test("a frame leaves the words the game's order implies: the clock ticked, the wait counted, the star stepped and the ball still", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] }]);
  const live = begin(l);
  const star = [...live.world.walkers.values()][0];
  const home = [...star.pos];
  const at = [...live.ball.pos];
  const started = live.words.clock;
  assert.deepEqual(frame(live, PAD.up), []);
  const w = live.words;
  assert.equal(w.frame, 1);
  assert.equal(w.clock, started - play.clock.tick);
  assert.equal(w.wait, play.start.wait - 1);
  assert.equal(w.guard, 0);
  assert.equal(star.at, drawnAt(live, 1), "at the frame of the game's draw after the first");
  assert.notDeepEqual(star.pos, home, "the star has taken its first step");
  assert.deepEqual(live.ball.pos, at, "the ball has not, the pad being dead");
  assert.equal(w.standing, 30);
});

test("restart puts every word back, the ball on the start, the walkers laid anew and the dice reseeded", () => {
  // the captivators on blocks of their own, out of the ball's way and reach
  const l = level(
    [...row(10, 18), [20, 10, 17], [20, 14, 17]],
    [
      start(),
      { x: 20, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] },
      { x: 20, y: 14, z: 17, kind: 0, on: [object(0, 53, 4)] },
    ],
  );
  const live = begin(l);
  steps(live, 120, PAD.up);
  assert.notDeepEqual(blockUnder(live.ball), [17, 18, 17]);
  assert.ok(live.words.clock < 99 * play.clock.second);
  live.world.roll(4);
  const fresh = begin(l);
  const again = restart(live);
  assert.deepEqual(again.words, { ...fresh.words, guard: 1 });
  assert.deepEqual(again.ball.pos, fresh.ball.pos);
  assert.deepEqual(again.ball.h, fresh.ball.h);
  assert.deepEqual(blockUnder(again.ball), [17, 18, 17]);
  const walkers = (run) =>
    [...run.world.walkers.values()].map((w) => ({ at: w.at, pos: [...w.pos] }));
  assert.deepEqual(walkers(again), walkers(fresh));
  assert.equal(walkers(again)[0].at, drawnAt(again), "laid at the game's draw's frame");
  assert.ok(live.world.moved > 0);
  assert.equal(again.world.moved, 0, "the captivators' moves counted afresh");
  assert.equal(again.world.roll(4), dice(motion.dice)(4), "the first draw is a fresh seed's");
  assert.equal(again.level, l);
  assert.equal(again.idx, live.idx);
  assert.notEqual(again.world, live.world);
  assert.equal(again.world.taken.size, 0);
  assert.equal(live.words.frame, 120, "the run restarted from is left as it was");
});

test("restart stands the ball at the station it is given once the level's start has been edited away", () => {
  const l = level(row(10, 18), [start()]);
  const live = begin(l);
  steps(live, 30, PAD.up);
  const bare = level(row(10, 18));
  relevel(live, bare, index(bare));
  assert.throws(() => restart(live), /no start/);
  const at = { cell: [17, 15, 17], face: TOP, h: [1, 0, 0] };
  const again = restart(live, at);
  assert.deepEqual(blockUnder(again.ball), [17, 15, 17]);
  assert.deepEqual(again.ball.h, [1, 0, 0]);
  assert.equal(again.at, at);
  assert.equal(again.level, bare);
  assert.deepEqual([again.words.guard, again.words.wait], [1, play.start.wait]);
});

test("a lost ball ends the run with the lattice's code, and revive puts it back on its last rest", () => {
  const live = begin(level([[17, 18, 17]], [start()]));
  const events = steps(live, 400, PAD.up | PAD.cross);
  const ended = events.find((e) => e.ended);
  assert.ok(ended, "the jump off the block fell off the lattice");
  assert.equal(ended.ended.code, play.ending.lost);
  assert.ok(
    events.some((e) => e.lost && e.at === ended.at),
    "in the frame the ball was lost",
  );
  assert.equal(events.filter((e) => e.ended).length, 1);
  assert.equal(live.words.outcome, play.ending.lost);
  assert.equal(live.ball.state, FALL, "left where it fell");
  const before = live.words.frame;
  revive(live);
  assert.equal(live.words.outcome, 0);
  assert.deepEqual(blockUnder(live.ball), [17, 18, 17]);
  assert.equal(live.ball.state, REST);
  assert.equal(live.words.standing, 30);
  assert.equal(live.words.frame, before, "the frame count runs on");
  frame(live, 0);
  assert.equal(live.words.frame, before + 1);
});

test("a fresh run, a restart, stand and revive, as Forgive asks it, lay the ball with no platform's leave marked, so a jump under a block above is dropped again", () => {
  const l = level([...row(10, 18), [17, 17, 15]], [start()]);
  const live = begin(l);
  assert.equal(live.ball.left, false, "a fresh run");
  live.ball.left = true;
  assert.equal(restart(live).ball.left, false, "a restart");
  stand(live, { cell: [17, 16, 17], face: TOP, h: UP });
  assert.equal(live.ball.left, false, "stand");
  live.ball.left = true;
  revive(live, { cell: [17, 18, 17], face: TOP, h: UP });
  assert.equal(live.ball.left, false, "revive");
  const met = [];
  until(live, PAD.up | PAD.cross, (_, events) => {
    met.push(...events.filter((e) => e.met));
    return live.ball.state === FALL;
  });
  assert.deepEqual(met, [{ met: "ceiling" }]);
});

/** A platform of two blocks along y, its record at (17, 12, 17), running toward -y to y 10. */
const RAIL = {
  x: 17,
  y: 12,
  z: 17,
  kind: 5,
  type: 3,
  f: [2, 1, 17, 10, 17, 17, 12, 17, -1, -1, -1],
  length: 2,
};

test("a hop's carry is dropped by a relevel that loses its platform and kept by one that keeps it, and stand and revive, as Forgive asks it, lay the ball with none", () => {
  const l = level([...row(14, 18), [17, 12, 17]], [start(), RAIL]);
  const live = begin(l);
  const key = cellKey(17, 12, 17);
  live.ball.carry = { key };
  relevel(live, l, index(l));
  assert.deepEqual(live.ball.carry, { key }, "the platform kept");
  const bare = level(row(14, 18), [start()]);
  relevel(live, bare, index(bare));
  assert.equal(live.ball.carry, null, "the platform gone");
  live.ball.carry = { key };
  stand(live, { cell: [17, 16, 17], face: TOP, h: UP });
  assert.equal(live.ball.carry, null, "stand");
  live.ball.carry = { key };
  revive(live, { cell: [17, 18, 17], face: TOP, h: UP });
  assert.equal(live.ball.carry, null, "revive");
});

test("relevel moves a hop the platform carries, its saved centre with it, by the platform's change of place as the edit lays the platform where the level's start lays it, as a riding ball's travel follows its platform, so the hop comes down on the platform and rides it again", () => {
  const l = level([...row(14, 18), [17, 12, 17]], [start(), RAIL]);
  const live = opened(begin(l));
  const key = cellKey(17, 12, 17);
  const b = live.ball;
  const shift = () => shiftOf(live.world, key);
  b.pos = [17 * UNIT, 13 * UNIT + shift()[1] - 100, 17 * UNIT - UNIT / 2 - ROLL.resume - 300];
  b.state = FALL;
  b.v = motion.types["30"].fall.start;
  assert.ok(
    until(live, 0, (l) => l.ball.riding !== null, 60),
    "come down on the platform",
  );
  frame(live, PAD.cross);
  steps(live, 5);
  assert.deepEqual([b.state, b.carry], [HOP, { key }]);
  const was = shift();
  const off = (p) => p.map((v, i) => v - shift()[i]);
  const [pos, saved] = [off(b.pos), off(b.saved)];
  relevel(live, l, index(l));
  assert.notDeepEqual(shift(), was, "the platform laid again where the start lays it");
  assert.deepEqual([off(b.pos), off(b.saved), b.carry], [pos, saved, { key }]);
  const told = [];
  until(live, 0, (l, events) => (told.push(...events), l.ball.state !== HOP), 60);
  assert.deepEqual(told, [{ rode: { key, again: true } }, { at: "landed", again: true }]);
  assert.deepEqual(b.riding, { key });
});

test("a run ends once, by the first code that reaches it", () => {
  const live = begin(level(row(10, 18), [start()]));
  const out = [];
  end(live, play.ending.exit, out);
  end(live, play.ending.lost, out);
  assert.deepEqual(out, [{ ended: { code: play.ending.exit, score: 0, clock: live.words.clock } }]);
  assert.equal(live.words.outcome, play.ending.exit);
});

test("stand puts the ball on a station with the words running on, and relevel lays the world anew", () => {
  const l = level(row(10, 18), [start(), { x: 17, y: 12, z: 17, kind: 0, on: [object(0, 31)] }]);
  const live = begin(l);
  steps(live, 25, PAD.up);
  const { frame: at, clock } = live.words;
  stand(live, { cell: [17, 12, 17], face: TOP, h: [1, 0, 0] });
  assert.deepEqual(blockUnder(live.ball), [17, 12, 17]);
  assert.deepEqual(live.ball.h, [1, 0, 0]);
  assert.equal(live.ball.state, REST);
  assert.equal(live.words.standing, 31);
  assert.deepEqual([live.words.frame, live.words.clock], [at, clock]);

  const shorter = level(row(13, 18), [start()]);
  const probe = probeOf(live);
  relevel(live, shorter, index(shorter));
  assert.equal(live.level, shorter);
  assert.equal(probe.solid([17, 12, 17]), false, "the block under the ball is gone");
  assert.equal(live.words.keys, 1, "and the key on it with it");
  assert.equal(live.words.standing, -1);
  assert.equal(live.words.frame, at);
  assert.deepEqual(
    [...live.world.walkers.values()].map((w) => w.at),
    [],
  );
  const walked = level(row(10, 18), [
    start(),
    { x: 17, y: 10, z: 17, kind: 0, on: [object(0, 50, 4)] },
  ]);
  relevel(live, walked, index(walked));
  assert.deepEqual(
    [...live.world.walkers.values()].map((w) => w.at),
    [drawnAt(live, at)],
    "the walkers laid at the run's frame, as the game's draw stands at it",
  );
  assert.equal(live.world.moved, 0, "the captivators' moves counted afresh");
});

test("a run recorded replays frame for frame from a fresh start", () => {
  const l = level(row(10, 18), [
    start(),
    { x: 17, y: 14, z: 17, kind: 0, on: [object(0, 53, 4)] },
    { x: 17, y: 12, z: 17, kind: 0, on: [object(0, 37)] },
  ]);
  const scripted = {
    pad: ({ words: { frame: f } }) =>
      (f >= 30 && f <= 70) || (f >= 131 && f <= 200)
        ? PAD.up
        : f === 90
          ? PAD.left
          : f === 220
            ? PAD.up | PAD.cross
            : 0,
    done: () => false,
  };
  const wanderer = (live) => [...live.world.walkers.values()].find((w) => w.type === 53);
  const trace = (live, driver, n) => {
    const out = [];
    for (let i = 0; i < n; i++) {
      const pad = driver.pad(live);
      const events = frame(live, pad);
      out.push({
        pad,
        events,
        pos: [...live.ball.pos],
        h: [...live.ball.h],
        state: live.ball.state,
        wanderer: [...wanderer(live).pos],
        clock: live.words.clock,
      });
    }
    return out;
  };
  const rec = recorder(scripted);
  const first = trace(begin(l), rec, 260);
  assert.equal(rec.pads.length, 260);
  assert.ok(rec.pads.includes(PAD.left) && rec.pads.includes(PAD.up | PAD.cross));
  assert.ok(
    first.some((t) => t.events.some((e) => e.turned)),
    "the turn happened",
  );
  assert.ok(
    first.some((t) => t.state === JUMP),
    "and the jump",
  );
  assert.ok(new Set(first.map((t) => t.wanderer.join())).size > 3, "the wandering ball wandered");
  const second = trace(begin(l), replayDriver(rec.pads), 260);
  assert.deepEqual(second, first);
});
