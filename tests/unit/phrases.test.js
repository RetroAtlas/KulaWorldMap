import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mapData, objects, releases } from "./fixtures.js";
import { index, levelClock, motionTableOf, setObjects } from "../../public/js/viewer/data.js";
import { clockFilled, setReleases } from "../../public/js/viewer/release.js";
import { end, frame, heeds, startRun } from "../../public/js/play/rules.js";
import { conclude, startGame, startSimon } from "../../public/js/play/game.js";
import {
  DONE_WHY,
  FOLLOW,
  FOLLOWING,
  FOLLOWING_PAD,
  NOT_REPLAYED,
  REPLAY,
  REPLAYING,
  REPLAYING_ON,
  REPLAYING_ON_PAD,
  REPLAYING_PAD,
  RUN_ENDS,
  banked,
  howEnded,
  hudOf,
  isFollowing,
  keptAs,
  roomTold,
  thenOn,
} from "../../public/js/play/phrases.js";
import { CUT, REPLAYED, UNFIT } from "../../public/js/play/recording.js";
import {
  ROOMS,
  TABLES,
  begin,
  bounded,
  circuits,
  counted,
  level,
  play,
  room,
  row,
  settings,
  start,
} from "./rules-level.js";

const AGAIN = "Space or Enter starts the level again.";

test("what a key goes on to names the level the game loads next, or this one again, and the pad while it shows", () => {
  const next = mapData.levels.find((l) => l.shown === "LEVEL 2");
  assert.equal(thenOn(null, false), AGAIN);
  assert.equal(thenOn(null, true), "Space, Enter or a tap on the pad starts the level again.");
  assert.equal(thenOn(next, false), "Space or Enter goes on to LEVEL 2.");
  assert.equal(thenOn(next, true), "Space, Enter or a tap on the pad goes on to LEVEL 2.");
});

/** A level of each form: an arcade level with a key far off, one with no key, and a hidden one. */
const forms = () => ({
  exit: level(row(10, 18), [start()]),
  bonus: level(row(10, 18), [start()], 99, false),
  hidden: level(row(10, 18), [start(), settings(objects.skins.hidden.type)]),
});

/** The run's clock laid as `l`'s start fills it under a release's `rules`, before the opening ticks
    it on. */
function filled(live, l, rules = null) {
  live.words.clock = rules ? clockFilled(l.time, rules) : l.time * play.clock.second;
  return live;
}

/** A run of `l` under a release's `rules` scoring `score`, ended by `code` over `game` with its
    clock full: how it ended, in `table`'s words, the ending perfect where `perfect`. */
function endedBy(
  l,
  code,
  score,
  { game = null, table = play, rules = null, perfect = false } = {},
) {
  const live = filled(
    startRun(l, index(l), { ...TABLES, rules }, circuits(), null, game),
    l,
    rules,
  );
  live.words.score = score;
  end(live, code, []);
  return howEnded(code, live.words, conclude(live), table, rules, perfect);
}

/** The US table with the Japanese disc's words, which end in no mark. */
const japanese = () => ({
  ...play,
  words: releases.find((r) => r.id === "jp").objects.motion.play.words,
});

test("how the level ended gives the map's word for each way out and the end screen's word for each death, with the points and the seconds left, a death past the arcade's mode scoring nothing", () => {
  const ways = {
    exit: "Out by the exit: the level is done.",
    bonus: "Every block is marked: the level is done.",
    hidden: "Out by the hidden exit: the level is done.",
  };
  const levels = forms();
  for (const [name, l] of Object.entries(levels))
    assert.equal(
      endedBy(l, play.ending[name], 1500),
      `${ways[name]} 1500 points, 99 seconds left.`,
      name,
    );
  for (const [name, code] of Object.entries(play.ending)) {
    if (code > 0) continue;
    const word = play.words[name];
    assert.equal(endedBy(levels.exit, code, 50), `${word} 50 points, 99 seconds left.`, name);
    assert.equal(endedBy(levels.bonus, code, 50), `${word} 0 points, 99 seconds left.`, name);
    assert.equal(endedBy(levels.hidden, code, 50), `${word} 0 points, 99 seconds left.`, name);
  }
  const run = begin(levels.exit);
  run.words.score = 1;
  run.words.clock = play.clock.second;
  end(run, play.ending.exit, []);
  assert.equal(
    howEnded(play.ending.exit, run.words, conclude(run), play),
    `${ways.exit} 1 point, 1 second left.`,
  );
});

test("with a run on, how the level ended adds the points banked or the penalty taken and the total, and the game's word where the total has gone below nothing", () => {
  const first = () => counted(forms().exit, 0, 0);
  assert.equal(
    endedBy(first(), play.ending.exit, 1500, { game: startGame() }),
    "Out by the exit: the level is done. 1500 points, 99 seconds left. 1500 points banked, 1500 points in all.",
  );
  const game = { ...startGame(), total: 1000 };
  assert.equal(
    endedBy(first(), play.ending.lost, 50, { game }),
    `${play.words.lost} 50 points, 99 seconds left. 100 points off the total, 900 points in all.`,
  );
  assert.equal(
    endedBy(first(), play.ending.lost, 50, { game: startGame() }),
    `${play.words.lost} 50 points, 99 seconds left. 100 points off the total, -100 points in all. ${play.words.over} The run starts afresh.`,
  );
});

test("what the ending did to the run's total: the points banked or the penalty taken, the total, and the game's word where it has gone below nothing", () => {
  const { words } = play;
  const did = (settled) => banked({ over: false, ...settled }, words);
  assert.equal(
    did({ penalty: 0, banked: 1500, total: 1500 }),
    "1500 points banked, 1500 points in all.",
  );
  assert.equal(did({ penalty: 0, banked: 1, total: 1 }), "1 point banked, 1 point in all.");
  assert.equal(
    did({ penalty: 800, banked: 0, total: 700 }),
    "800 points off the total, 700 points in all.",
  );
  assert.equal(
    did({ penalty: 800, banked: 0, total: -800, over: true }),
    `800 points off the total, -800 points in all. ${words.over} The run starts afresh.`,
  );
});

test("the game's word is closed with a full stop before the run starts afresh where it ends in a Latin letter or a digit, with the Japanese full stop where it ends in the prolonged sound mark or in kanji, and keeps the mark it ends in", () => {
  const did = (over) =>
    banked({ penalty: 800, banked: 0, total: -800, over: true }, { ...play.words, over });
  const sum = "800 points off the total, -800 points in all.";
  assert.equal(did("Game Over"), `${sum} Game Over. The run starts afresh.`);
  assert.equal(did("Game Over 2"), `${sum} Game Over 2. The run starts afresh.`);
  assert.equal(did("ゲームオーバー"), `${sum} ゲームオーバー。 The run starts afresh.`);
  assert.equal(did("合格"), `${sum} 合格。 The run starts afresh.`);
  assert.equal(did("Game Over!"), `${sum} Game Over! The run starts afresh.`);
  assert.equal(did("Game Over."), `${sum} Game Over. The run starts afresh.`);
});

test("how the level ended closes the Japanese disc's word for a death with the Japanese full stop before the points, in hiragana or in katakana, and keeps the mark the US word ends in", () => {
  const l = forms().exit;
  assert.equal(
    endedBy(l, play.ending.lost, 50, { table: japanese() }),
    "落ちた。 50 points, 99 seconds left.",
  );
  assert.equal(
    endedBy(l, play.ending.time, 50, { table: japanese() }),
    "タイムアウト。 50 points, 99 seconds left.",
  );
  assert.equal(endedBy(l, play.ending.lost, 50), "FELL OFF! 50 points, 99 seconds left.");
});

test("how the level ended adds the Japanese disc's Perfect! after the map's sentence for each way out where the ending is perfect, before the points and what a run banked, closed as a word is where it ends in a letter, and never for a death or a room", () => {
  const jp = releases.find((r) => r.id === "jp").rules;
  const { word } = jp.perfect;
  assert.equal(word, "大変良くできました Perfect!");
  const ways = {
    exit: "Out by the exit: the level is done.",
    bonus: "Every block is marked: the level is done.",
    hidden: "Out by the hidden exit: the level is done.",
  };
  const levels = forms();
  const under = { table: japanese(), rules: jp, perfect: true };
  for (const [name, l] of Object.entries(levels))
    assert.equal(
      endedBy(l, play.ending[name], 4000, under),
      `${ways[name]} ${word} 4000 points, 119 seconds left.`,
      name,
    );
  assert.equal(
    endedBy(counted(levels.exit, 0, 0), play.ending.exit, 4000, { ...under, game: startGame() }),
    `${ways.exit} ${word} 4000 points, 119 seconds left. 4000 points banked, 4000 points in all.`,
  );
  assert.equal(
    endedBy(levels.exit, play.ending.exit, 4000, { table: japanese(), rules: jp }),
    `${ways.exit} 4000 points, 119 seconds left.`,
    "not perfect",
  );
  assert.equal(
    endedBy(levels.exit, play.ending.exit, 4000, {
      ...under,
      rules: { ...jp, perfect: { ...jp.perfect, word: "Perfect" } },
    }),
    `${ways.exit} Perfect. 4000 points, 119 seconds left.`,
    "a word ending in a letter",
  );
  assert.equal(
    endedBy(levels.exit, play.ending.lost, 4000, under),
    "落ちた。 4000 points, 119 seconds left.",
    "a death",
  );
  assert.equal(
    endedBy(room(), play.ending.exit, 4000, under),
    "良くできました。 The round is done. 4000 points, 119 seconds left.",
    "a room",
  );
});

test("a room's word says the round is done, or lost, with whose point it is where a match is on, and names the winner where the match is won", () => {
  const { exit, simon, won1 } = play.words;
  assert.equal(roomTold(play.ending.exit, exit, null), `${exit} The round is done.`);
  assert.equal(
    roomTold(play.ending.exit, exit, { point: null, won: null }),
    `${exit} The round is done.`,
  );
  assert.equal(roomTold(play.ending.simon, simon, null), `${simon} The round is lost.`);
  assert.equal(
    roomTold(play.ending.simon, simon, { point: 1, won: null }),
    `${simon} The round is lost, a point to Player 2.`,
  );
  assert.equal(
    roomTold(play.ending.simon, simon, { point: 0, won: won1 }),
    `${won1} The round is lost, a point to Player 1.`,
  );
});

test("a room's word is closed with the Japanese full stop before the round's verdict where it is the Japanese disc's word, the winner's word too, and the US words keep their marks", () => {
  const { exit, simon, won1 } = japanese().words;
  assert.equal(roomTold(play.ending.exit, exit, null), "良くできました。 The round is done.");
  assert.equal(roomTold(play.ending.simon, simon, null), "間違えた。 The round is lost.");
  assert.equal(
    roomTold(play.ending.simon, simon, { point: 0, won: won1 }),
    "1プレイヤーの勝ち。 The round is lost, a point to Player 1.",
  );
  assert.equal(roomTold(play.ending.exit, play.words.exit, null), "Well Done! The round is done.");
  assert.equal(
    roomTold(play.ending.simon, play.words.simon, { point: 0, won: play.words.won1 }),
    "Player 1 Won! The round is lost, a point to Player 1.",
  );
});

test("in a Simon room how the level ended is the room's word with the points and the seconds left, and a match won starts afresh", () => {
  const { exit, simon, won2 } = play.words;
  assert.equal(
    endedBy(room(), play.ending.exit, 0, { game: startSimon(ROOMS) }),
    `${exit} The round is done. 0 points, 99 seconds left.`,
  );
  assert.equal(
    endedBy(room(), play.ending.simon, 0, { game: startSimon(ROOMS) }),
    `${simon} The round is lost, a point to Player 2. 0 points, 99 seconds left.`,
  );
  assert.equal(
    endedBy(room(), play.ending.simon, 0),
    `${simon} The round is lost. 0 points, 99 seconds left.`,
  );
  // the first room, the other player a point short of the table's points, loses the match on the
  // first player's wrong move
  const first = { ...room(), index: 0 };
  const game = { ...startSimon(ROOMS), points: [0, ROOMS.points] };
  assert.equal(
    endedBy(first, play.ending.simon, 0, { game }),
    `${won2} The round is lost, a point to Player 2. 0 points, 99 seconds left. The match starts afresh.`,
  );
});

test("the HUD's figures count the time, the keys or the blocks left and the points, with a run's total, and in a Simon room the round and its moves, with the match's turn and points", () => {
  const keyed = filled(begin(forms().exit), forms().exit);
  const figures = {
    clock: "Time 99",
    keys: "Keys 1",
    keysTitle: "The keys left to take",
    points: "0 points",
  };
  assert.deepEqual(hudOf(keyed.words, null, null, play), figures);
  assert.deepEqual(hudOf(keyed.words, { ...startGame(), total: 1500 }, null, play), {
    ...figures,
    total: "Total 1500",
  });
  const bonus = begin(forms().bonus);
  bonus.words.score = 50;
  bonus.words.clock = play.clock.second - 1;
  assert.deepEqual(hudOf(bonus.words, null, null, play), {
    clock: "Time 0",
    keys: "9 blocks",
    keysTitle: "The blocks left to roll onto",
    points: "50 points",
  });
  const played = begin(room());
  const room1 = {
    clock: "Time 99",
    keys: "Keys 0",
    keysTitle: "The keys left to take",
    points: "0 points",
    round: "Round 1",
    moves: "2 moves",
  };
  assert.deepEqual(hudOf(played.words, null, played.match, play), room1);
  const match = begin(room(), null, startSimon(ROOMS));
  match.game.points = [1, 0];
  assert.deepEqual(hudOf(match.words, match.game, match.match, play), {
    ...room1,
    turn: "Player 1's turn",
    match: "Match 1 : 0",
  });
});

test("under a release's rules the HUD counts the time as that disc's HUD does, one more than the whole seconds the clock holds in its ticks, so a 99-second level's run opens at 82 on the US disc, 98 on the PAL disc and 119 on the Japanese and comes to its first read of the pad at 82, 98 and 118, a second under the level line's figure as the level opens on every disc, and reads 1 as the clock runs out, while the ending's seconds left are the whole seconds alone, and with no rules the table's seconds count with nothing added", (t) => {
  t.after(() => {
    setObjects({});
    setReleases([]);
  });
  setObjects(objects);
  setReleases(releases);
  const l = forms().exit;
  const under = (r) =>
    startRun(l, index(l), { ...TABLES, motion: motionTableOf(r.id), rules: r.rules }, circuits());
  const exit = "Out by the exit: the level is done.";
  assert.deepEqual(
    releases.map((r) => {
      const { words } = under(r);
      return [
        hudOf(words, null, null, play, r.rules).clock,
        howEnded(play.ending.exit, words, null, play, r.rules),
      ];
    }),
    [
      ["Time 82", `${exit} 0 points, 81 seconds left.`],
      ["Time 98", `${exit} 0 points, 97 seconds left.`],
      ["Time 119", `${exit} 0 points, 118 seconds left.`],
    ],
  );
  assert.deepEqual(
    releases.map((r) => {
      const live = under(r);
      for (const more = bounded(); !heeds(live) && more();) frame(live, 0);
      frame(live, 0);
      return [hudOf(live.words, null, null, play, r.rules).clock, levelClock(l, r.id)];
    }),
    [
      ["Time 82", 83],
      ["Time 98", 99],
      ["Time 118", 119],
    ],
  );
  const us = releases[0].rules;
  const out = under(releases[0]);
  for (const clock of [0, -2]) {
    out.words.clock = clock;
    assert.equal(hudOf(out.words, null, null, play, us).clock, "Time 1");
    assert.equal(
      howEnded(play.ending.time, out.words, null, play, us),
      `${play.words.time} 0 points, 0 seconds left.`,
    );
  }
  out.words.clock = us.clock.shown;
  assert.equal(hudOf(out.words, null, null, play, us).clock, "Time 2");
  assert.equal(
    howEnded(play.ending.time, out.words, null, play, us),
    `${play.words.time} 0 points, 1 second left.`,
  );
  const none = startRun(l, index(l), TABLES, circuits());
  assert.equal(hudOf(none.words, null, null, play).clock, "Time 98");
  assert.equal(
    howEnded(play.ending.exit, none.words, null, play),
    `${exit} 0 points, 98 seconds left.`,
  );
});

test("Keep says the route is kept with the run to replay, why a cut run ends short, or that a Simon room keeps none", () => {
  const way = "The way the ball has come is now the route";
  const grows = "and grows as the ball goes on";
  assert.equal(keptAs(true, true), `${way}, kept with the run to replay, ${grows}.`);
  assert.equal(keptAs(false, true), `${way}, kept with the run to replay.`);
  const pressed = "A switch was pressed in the panel, so the kept run ends there.";
  assert.equal(keptAs(true, true, CUT.press), `${way}, ${grows}. ${pressed}`);
  assert.equal(keptAs(false, true, CUT.press), `${way}. ${pressed}`);
  const room = "A Simon room keeps no run to replay.";
  assert.equal(keptAs(true, false), `${way}, ${grows}. ${room}`);
  assert.equal(keptAs(false, false), `${way}. ${room}`);
});

test("every word a log is cut with has a sentence of its own for where the kept run ends, said as it is cut, with the route going on, and said after", () => {
  const said = new Set();
  for (const why of Object.values(CUT)) {
    const here = RUN_ENDS(why, true);
    const there = RUN_ENDS(why, false);
    assert.match(here, /^[A-Z][^.]+, so the kept run ends here; the route goes on growing\.$/, why);
    assert.match(there, /^[A-Z][^.]+, so the kept run ends there\.$/, why);
    assert.equal(there.split(", so")[0], here.split(", so")[0], why);
    assert.doesNotMatch(here, /undefined/, why);
    said.add(here);
  }
  assert.equal(said.size, Object.keys(CUT).length);
  assert.equal(
    RUN_ENDS(CUT.level, true),
    "The level changed under the ball, so the kept run ends here; the route goes on growing.",
  );
});

test("the route's button reads Follow under the title the page gives it, and Replay under a title of its own where the route carries its run, which says where the replay goes on from", () => {
  const page = readFileSync(new URL("../../public/index.html", import.meta.url), "utf8");
  const [, title, word] = /id="followBtn"[^>]*\stitle="([^"]+)"[^>]*>\s*([^<]+?)\s*</.exec(page);
  assert.deepEqual(FOLLOW, { word, title });
  assert.deepEqual(FOLLOW, { word: "Follow", title: "Roll the ball along the route" });
  assert.deepEqual(REPLAY, {
    word: "Replay",
    title:
      "Start the level again and replay the kept run, from the stop the ball stands on or from the run's start",
  });
});

test("the strip's line while a kept run replays says where it replays from, its start or the stop the ball stood on, and what takes the ball back, the pad named while it shows, and each line a driver stands under is known for one", () => {
  const replaying = "Replaying the kept run from its start";
  const onward = "Replaying the kept run on from the stop the ball stood on";
  assert.equal(REPLAYING, `${replaying}; an arrow or Space takes the ball back.`);
  assert.equal(REPLAYING_PAD, `${replaying}; an arrow, Space or the pad takes the ball back.`);
  assert.equal(REPLAYING_ON, `${onward}; an arrow or Space takes the ball back.`);
  assert.equal(REPLAYING_ON_PAD, `${onward}; an arrow, Space or the pad takes the ball back.`);
  for (const line of [REPLAYING, REPLAYING_ON])
    assert.equal(line.split("; ")[1], FOLLOWING.split("; ")[1]);
  for (const line of [REPLAYING_PAD, REPLAYING_ON_PAD])
    assert.equal(line.split("; ")[1], FOLLOWING_PAD.split("; ")[1]);
  const lines = [
    FOLLOWING,
    FOLLOWING_PAD,
    REPLAYING,
    REPLAYING_PAD,
    REPLAYING_ON,
    REPLAYING_ON_PAD,
  ];
  assert.equal(new Set(lines).size, lines.length);
  for (const line of lines) assert.equal(isFollowing(line), true, line);
  for (const text of [...Object.values(DONE_WHY), null, ""])
    assert.equal(isFollowing(text), false, String(text));
});

test("every word a replay is done with has a sentence that says the keys have the ball: that the kept run is done, or that it no longer plays as it was kept", () => {
  const said = Object.values(REPLAYED).map((why) => DONE_WHY[why]);
  assert.deepEqual(said, [
    "The kept run is done: the keys have the ball.",
    "The kept run no longer plays as it was kept: the keys have the ball from here.",
  ]);
  assert.equal(new Set(Object.values(DONE_WHY)).size, Object.keys(DONE_WHY).length);
});

test("every word a kept run is not replayed for has a sentence of its own, said with the ball following the route by its stops, and alone where nothing follows", () => {
  const said = new Set();
  for (const why of Object.values(UNFIT)) {
    const follows = NOT_REPLAYED(why, true);
    assert.match(follows, /^[A-Z][^.,]+, so the ball follows the route by its stops\.$/, why);
    assert.equal(NOT_REPLAYED(why, false), `${follows.split(", so")[0]}.`, why);
    said.add(follows);
  }
  assert.equal(said.size, Object.keys(UNFIT).length);
  const by = "so the ball follows the route by its stops.";
  assert.equal(NOT_REPLAYED(UNFIT.disc, true), `The run was kept on another disc, ${by}`);
  assert.equal(
    NOT_REPLAYED(UNFIT.stale, true),
    `The kept run no longer plays as it was kept, ${by}`,
  );
  assert.equal(NOT_REPLAYED(UNFIT.stale, false), "The kept run no longer plays as it was kept.");
  assert.equal(NOT_REPLAYED(UNFIT.simon, false), "A Simon room keeps no run to replay.");
  assert.equal(NOT_REPLAYED(UNFIT.unread, true), `The kept run cannot be read, ${by}`);
});
