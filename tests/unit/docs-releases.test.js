import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { annotations, levelKey, mapData, most, objects, releases } from "./fixtures.js";
import { RULES, heldHops, travelling } from "./ball-lattice.js";
import { HOURGLASS, TABLES, circuits, level, object, row, start } from "./rules-level.js";
import { KIND, cellsAlong } from "../../public/js/format/lattice.js";
import { beams, index, levelClock, levelTitle, platformAxis } from "../../public/js/viewer/data.js";
import { blockPhase } from "../../public/js/viewer/motion.js";
import { clockFilled, setReleases } from "../../public/js/viewer/release.js";
import { levelCentre } from "../../public/js/viewer/state.js";
import { hudOf } from "../../public/js/play/phrases.js";
import { frame, heeds, openingOf, restart, startRun } from "../../public/js/play/rules.js";
import { sounded, soundsOf, tickOf } from "../../public/js/play/sounds.js";
import { drawnAt, frameShown } from "../../public/js/play/world.js";

const text = (path) =>
  readFileSync(fileURLToPath(new URL(`../../${path}`, import.meta.url)), "utf8");
const disc = text("docs/disc.md");
const format = text("docs/level-format.md");
const readme = text("README.md");
const reasons = text("docs/annotations.md");
const number = (s) => Number(s.replace(/,/g, ""));
const rows = (pattern) => [...disc.matchAll(pattern)].map((m) => m.slice(1));
const layouts = releases.map((r) => r.packs);

test("disc.md's image table names each release, counts its sectors and puts its room where its layout does", () => {
  const found = rows(
    /^\| ([^|`]+), ([A-Z]{4}-\d{5}) \| ([\d,]+) \| \d{4}-\d{2}-\d{2} \| `([^`]+)` at \d+ to \d+ \| [\d,]+ \| [\d,]+ \| \d+ \| \d+ \| (\d+) \|$/gm,
  );
  assert.deepEqual(
    found.map(([name, serial, sectors, boot, room]) => [
      name,
      serial,
      number(sectors),
      boot,
      number(room),
    ]),
    releases.map((r, i) => [r.name, r.serial, r.sectors, r.boot, layouts[i].room.lba]),
  );
});

test("disc.md's pack sector table is where each release's layout puts every pack", () => {
  assert.deepEqual(
    rows(/^\| `([^`]+)` \| (\d+) \| (\d+) \| (\d+) \|$/gm).map(([path, ...at]) => [
      path,
      ...at.map(number),
    ]),
    layouts[0].packs.map((p, k) => [p.path, ...layouts.map((l) => l.packs[k].lba)]),
  );
});

const figure = (s) => (s === "nothing" ? 0 : number(s));

test("level-format.md's hourglass sentence gives the other discs' figures as their rules make them", () => {
  const m =
    /^The hourglass scores differently on the other two discs, read off their executables: the PAL disc's hourglass turns the clock round from (\d+) ticks rather than (\d+) and scores (\d+) at most, and the Japanese disc's hourglass turns it round from (\d+) and scores (\w+)\.$/m.exec(
      format,
    );
  assert.ok(m, "level-format.md has no sentence on the hourglass's points on the other discs");
  const [us, eu, jp] = releases;
  assert.deepEqual(m.slice(1).map(figure), [
    eu.rules.hourglass.from,
    us.rules.hourglass.from,
    most(eu.rules.hourglass),
    jp.rules.hourglass.from,
    most(jp.rules.hourglass),
  ]);
});

test("the README's hourglass sentence gives each disc's figure as its rules make it", () => {
  const m =
    /^The hourglass scores (\d+) at most on the North American disc, (\d+) on the PAL disc and (\w+) on the Japanese one, so the points and the best score the map gives a level are those of the disc shown\.$/m.exec(
      readme,
    );
  assert.ok(m, "the README has no sentence on the hourglass's points on the three discs");
  assert.deepEqual(
    m.slice(1).map(figure),
    releases.map((r) => most(r.rules.hourglass)),
  );
});

const motion = text("docs/motion.md");
const tgi = text("docs/tgi.md");
const camera = text("docs/camera.md");
const pal = releases[1].objects;
const signed = (s) => number(s.replace("\u2212", "-"));
const saidOn = (disc) => (doc, pattern, what) => {
  const m = pattern.exec(doc);
  assert.ok(m, `${what} has no ${disc} line matching ${pattern}`);
  return m.slice(1).map(signed);
};
const said = saidOn("PAL");

test("motion.md's PAL lines on the ball give the figures the PAL table holds", () => {
  const ball = pal.motion.types["30"];
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the breath takes the time against (\d+) and a fortieth/m,
      "The ball",
    ),
    [ball.breathe.full],
  );
  assert.deepEqual(
    said(motion, /^On the PAL disc the speed grows by (\d+) a frame to (\d+) \(/m, "the roll"),
    [ball.rolling.gain, ball.rolling.top],
  );
  assert.deepEqual(
    said(motion, /^On the PAL disc the count is (\d+) and the step (\d+) or −\d+ \(/m, "the turn"),
    [ball.quarter.frames, ball.quarter.step],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the count is (\d+) and the step (\d+) \(`SCES_010\.00`, `0x80030d9c`/m,
      "the edge",
    ),
    [ball.wrap.frames, ball.wrap.step],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the wall tells the view a count of (\d+) and a step of (−\d+)/m,
      "the wall",
    ),
    [ball.climb.frames, ball.climb.step],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the fall adds (−\d+) a frame to no more than (−\d+)/m,
      "the fall",
    ),
    [ball.fall.gain, ball.fall.top],
  );
  assert.deepEqual(
    said(motion, /^On the PAL disc the landing's shake runs (\d+) frames/m, "the landing's shake"),
    [ball.fall.shake.frames],
  );
  assert.deepEqual(
    [ball.fall.shake.magnitude, ball.fall.shake.axes],
    [objects.motion.types["30"].fall.shake.magnitude, objects.motion.types["30"].fall.shake.axes],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the jump sets both speeds to (\d+) \(`SCES_010\.00`, `0x8002fea0`\), takes the arc's count of (\d+)/m,
      "the jump",
    ),
    [ball.jump.speed, pal.jump.count],
  );
  assert.equal(ball.jump.skip, null);
  assert.deepEqual(
    said(camera, /^On the PAL disc R1 and R2 add (\d+) a frame/m, "camera.md's view in play"),
    [ball.look.held],
  );
});

test("motion.md's lines on the hop a platform carries give the frames the ball rides its platform again on, under the US disc's and the PAL disc's tables", () => {
  const us = heldHops(travelling(objects.motion.kinds["5"].speed), 4).map((h) => h.k);
  const rules = {
    ...RULES,
    table: pal.motion.types["30"],
    jump: pal.jump,
    ride: pal.motion.kinds["5"].ride,
  };
  const [first] = heldHops(travelling(pal.motion.kinds["5"].speed, rules), 1).map((h) => h.k);
  const the = saidOn("US");
  assert.deepEqual(
    [
      ...the(
        motion,
        /the ball boards on the hop's (\d+)th frame with the landing's sound/,
        "the board",
      ),
      ...the(motion, /so every fourth held hop boards on its (\d+)th frame;/, "the held hops"),
      ...said(
        motion,
        /and every hop boards on its (\d+)th frame \(`SCES_010\.00`/,
        "the PAL board",
      ),
    ],
    [us[0], us[3], first],
  );
});

test("motion.md's PAL lines on the pills, the platform, the spikes, the vanishing block, the glow and the crumbling block give the figures the PAL table holds", () => {
  const { types, kinds, glow } = pal.motion;
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the lethargy pill sets its word to (\d+) and the other two pills and the sunglasses theirs to (\d+)/m,
      "the pills",
    ),
    [types["32"].lasts.word, types["33"].lasts.word],
  );
  for (const t of ["34", "38"]) assert.equal(types[t].lasts.word, types["33"].lasts.word, t);
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc those words run as this disc's words do: .* the bouncy pill's hold is (\d+)/m,
      "the hold",
    ),
    [types["33"].lasts.hold],
  );
  const { blink } = types["38"].lasts;
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the timer is laid at (\d+) \(.*?\), so the first spell is (\d+) frames and every spell after (\d+), (\d+) frames in all/m,
      "the blink",
    ),
    [blink.frames, blink.first, blink.frames, blink.first + (blink.times - 1) * blink.frames],
  );
  assert.deepEqual(
    said(
      reasons,
      /^On the PAL disc the pill's case sets the word to (\d+) \(`SCES_010\.00`, `0x800390d0`\) and the ball's routine counts it down/m,
      "annotations.md's type 34",
    ),
    [types["34"].lasts.word],
  );
  assert.deepEqual(
    said(
      motion,
      /^The PAL loader zeroes the dwell and writes the speed back as the disc holds it \(`SCES_010\.00`, `0x800332e4` to `0x800332ec`\), (\d+) a frame at fifty frames a second, the same 1500 units a second, and its routine sets the dwell to (\d+) at each end/m,
      "the platform",
    ),
    [kinds["5"].speed, kinds["5"].dwell],
  );
  const spikes = types["11"];
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the cycle is (\d+) frames, [\d.]+ s, the states lasting/m,
      "the spikes",
    ),
    [spikes.cycle[0].length],
  );
  assert.deepEqual(
    said(
      motion,
      /so the spikes are deadly for (\d+) frames of the (\d+)/m,
      "the spikes' deadly frames",
    ),
    [spikes.deadly[0].filter(Boolean).length, spikes.deadly[0].length],
  );
  const [vanishing] = kinds["7"].cycle;
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the cycle is (\d+) frames, [\d.]+ s, absent for (\d+), fading in over (\d+), settling over (\d+), solid for (\d+), dimming over (\d+) and flashing out over (\d+)/m,
      "the vanishing block",
    ),
    [
      vanishing.length,
      ...[0, 1, 2, 3, 4, 5].map((state) => vanishing.filter((s) => s === state).length),
    ],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the count is (\d+) \(`SCES_010\.00`, `0x8002dc98`/m,
      "the devices' light",
    ),
    [glow.every],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the routine takes (\d+) off `f2` a frame/m,
      "the crumbling block",
    ),
    [kinds["6"].shrink],
  );
  assert.deepEqual(
    said(motion, /^On the PAL disc the break's shake runs (\d+) frames/m, "the break's shake"),
    [kinds["6"].shake.frames],
  );
  assert.deepEqual(
    [kinds["6"].shake.magnitude, kinds["6"].shake.axes],
    [objects.motion.kinds["6"].shake.magnitude, objects.motion.kinds["6"].shake.axes],
  );
  const { origin } = pal.motion.play.screen;
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the origin down is laid at (\d+) as the game starts/m,
      "the display's origin",
    ),
    [origin[1]],
  );
  assert.equal(origin[0], objects.motion.play.screen.origin[0]);
});

test("motion.md's PAL lines on the level's end and the effects give the words, the view, the tables and the HUD's points the PAL table holds", () => {
  const { play, effects } = pal.motion;
  const words =
    /pair 12 letters "([^"]+)" where this disc's letters "([^"]+)", .*? pair 32 "([^"]+)" where this disc's letters "([^"]+)"/.exec(
      motion,
    );
  assert.ok(words, "motion.md has no PAL line on the end screen's pairs");
  assert.deepEqual(words.slice(1), [
    play.words.acid,
    objects.motion.play.words.acid,
    play.words.equal,
    objects.motion.play.words.equal,
  ]);
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the three angles step (−?\d+), (−?\d+) and (−?\d+) a frame \(.*?\) and the fourth (\d+) in the arcade and (\d+) on a level with no key/m,
      "the ending's view",
    ),
    [...play.view.angles, play.view.swing, play.view.bonus.swing],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the seven tables run (\d+), (\d+), (\d+), (\d+), (\d+), (\d+) and (\d+) frames/m,
      "the effects' tables",
    ),
    ["0", "1", "2", "3", "4", "8", "9"].map((k) => effects.tables[k].frames),
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the points lie on a screen (\d+) lines high \(.*?\): the clock's point at (\d+) and (\d+) \(.*?\), the icons' points at (\d+) and (\d+), (\d+) and (\d+), (\d+) and (\d+), (\d+) and (\d+) and (\d+) and (\d+) \(.*?\) and the teleport's point at (\d+) and (\d+)/m,
      "the HUD's points",
    ),
    [play.screen.high, ...effects.hud.clock, ...effects.hud.fruit.flat(), ...effects.hud.teleport],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the strengths are (\d+), \d+ and (\d+) and the steps (\d+), \d+ and (\d+)/m,
      "the flash",
    ),
    [
      effects.flash.teleport.from,
      effects.flash.bonus.from,
      effects.flash.teleport.step,
      effects.flash.bonus.step,
    ],
  );
});

test("tgi.md's and camera.md's PAL lines give the cycles, the flight and the screen as the PAL skins and table hold them, and the face builder's hides as absent from the skins", () => {
  const { cycles } = pal.skins;
  assert.deepEqual(
    said(
      tgi,
      /^On the PAL disc the fire's cycle runs (\d+) frames and the invisible block's shimmer (\d+) with a brightness cycle of (\d+)/m,
      "tgi.md's first set",
    ),
    [cycles.fire.frames.length, cycles.invisible.frames.length, cycles.invisible.level.length],
  );
  assert.deepEqual(
    said(
      tgi,
      /^On the PAL disc the swirl's eight frames run a (\d+)-frame cycle against (\d+)/m,
      "tgi.md's swirl",
    ),
    [cycles.bonus.frames.length, objects.skins.cycles.bonus.frames.length],
  );
  said(
    tgi,
    /^On the PAL disc the face builder makes the same tests of the same kinds at addresses of its own/m,
    "tgi.md's PAL hiding tests",
  );
  assert.ok(!("hides" in pal.skins));
  const { flight } = pal.motion.play;
  assert.deepEqual(
    said(
      camera,
      /^On the PAL disc the parameter steps 16 while it is under (\d+) and the slowing step starts at (\d+) \(.*?\), so it steps 16 to \d+, then \d+, \d+ and one less each frame, \d+ at the end, (\d+) steps from 0 to/m,
      "camera.md's fly-in",
    ),
    [flight.slow + 1, flight.first, flight.frames],
  );
  const { screen } = pal.motion.types["32"].lasts;
  assert.deepEqual(
    said(
      camera,
      /^On the PAL disc the idle phase steps \d+ a pass, the magnitude wanes by (\d+) and the stretch's phase steps (\d+)/m,
      "camera.md's screen",
    ),
    [screen.wane, screen.step],
  );
});

const jp = releases[2];
const jpMotion = jp.objects.motion;
const jpMap = JSON.parse(text("tools/maps/jp.json"));
const jpRow = (key) => Object.values(jpMap.rows).find((r) => r.key === key).value;
const jpPair = (index) => jpMap.words.pairs[index][0];
const saidJp = saidOn("Japanese");
const letteredJp = (doc, pattern, what) => {
  const m = pattern.exec(doc);
  assert.ok(m, `${what} has no Japanese line matching ${pattern}`);
  return m.slice(1);
};

test("motion.md's Japanese lines on the ball, the hourglass and the fast star give the figures the Japanese table holds", () => {
  const { types } = jpMotion;
  assert.deepEqual(
    saidJp(
      motion,
      /^On the PAL disc the breath takes the time against \d+ and a fortieth of the difference as here \(.*?\), and on the Japanese disc against (\d+) and a fiftieth of it/m,
      "The ball",
    ),
    [types["30"].breathe.full],
  );
  assert.equal(types["30"].breathe.over, 50);
  assert.deepEqual(
    saidJp(
      motion,
      /^On the Japanese disc the case takes the clock from (\d+) \(`SCPS_100\.64`, .*?\) with nothing added to the score/m,
      "the hourglass",
    ),
    [types["35"].take.clock.from],
  );
  assert.equal(types["35"].take.clock.second, null);
  assert.equal(types["35"].take.points, null);
  assert.match(
    motion,
    /^The PAL hazards routine carries the case \(.*?\) and the Japanese none, no test of type 52 standing in its routine/m,
  );
  assert.equal(types["52"].points, null);
});

test("motion.md's Japanese lines on the clock, the end screen and the ending's view give the figures and the words the Japanese table, its rules and its map hold", () => {
  const { play } = jpMotion;
  assert.deepEqual(
    saidJp(
      motion,
      /^The Japanese start fills the clock with the level's time times (\d+), .*?, and with (\d+) where the level has no trailer \(.*?\), then makes a clock of exactly (\d+) into (\d+)/m,
      "the clock",
    ),
    [jp.rules.clock.fill, jp.rules.clock.default, ...jp.rules.clock.swap],
  );
  assert.equal(play.clock.second, jp.rules.clock.fill);
  const { words } = play;
  assert.deepEqual(
    letteredJp(
      motion,
      /^On the Japanese disc the table holds (\d+) entries .*?: the deaths read (\S+), (\S+), (\S+), (\S+), (\S+), (\S+) at pair 12 where this disc's letters "ACID!", (\S+) and (\S+), every way out (\S+), the loading (\S+) and the game's end (.+?), the last two without the mark\.$/m,
      "the end screen's words",
    ),
    [
      String(jpMap.words.count),
      words.spikes,
      words.time,
      words.lost,
      words.fire,
      words.captivator,
      words.acid,
      words.laser,
      words.simon,
      words.exit,
      jpPair("0"),
      words.over,
    ],
  );
  for (const out of ["bonus", "hidden"]) assert.equal(words[out], words.exit, out);
  assert.deepEqual(
    letteredJp(
      motion,
      /^On the Japanese disc the other modes' pairs read (\S+) and (\S+) for the trial's two exits, (.+?) and (.+?) for its qualifying, and (\S+), (\S+) and (\S+) for two players/m,
      "the other modes' words",
    ),
    [jpPair("34"), jpPair("36"), jpPair("24"), jpPair("22"), words.won1, words.won2, words.equal],
  );
  assert.deepEqual(
    [jpPair("28"), jpPair("30"), jpPair("32")],
    [words.won1, words.won2, words.equal],
  );
  assert.deepEqual(
    letteredJp(
      motion,
      /^The Japanese table's pair at 38, which the other discs lack, letters (.+?), and the loader picks it/m,
      "the Perfect! pair",
    ),
    [jpPair("38")],
  );
  assert.ok(!Object.values(words).includes(jpPair("38")));
  assert.deepEqual(
    saidJp(
      motion,
      /^On the Japanese disc the three angles step (−?\d+), (−?\d+) and (−?\d+) a frame \(.*?\), the fourth (\d+) in the arcade and (\d+) on a level with no key/m,
      "the ending's view",
    ),
    [...play.view.angles, play.view.swing, play.view.bonus.swing],
  );
});

test("motion.md's Japanese lines on the Simon match and the landing and tgi.md's lines on the hiding tests give the figures the Japanese table and its map hold", () => {
  assert.deepEqual(
    saidJp(
      motion,
      /^On the Japanese disc the screen's loader and the menu code name the winner and end the game where either player's points are (\d+) or more .*? so a match is won past (\d+) points rather than (\d+)/m,
      "the Simon match",
    ),
    [jpRow("simon.points.gate"), jpMotion.play.simon.points, objects.motion.play.simon.points],
  );
  assert.deepEqual(
    saidJp(
      motion,
      /^On the Japanese disc the landing takes the point (\d+) under the centre, a unit deeper \(.*?\), and lifts the centre (\d+) as here/m,
      "the landing",
    ),
    [jpRow("land.under"), jpRow("land.lift")],
  );
  assert.deepEqual(
    saidJp(
      tgi,
      /^On the Japanese disc the face builder folds the kinds into ranges and the lists come out the same: an ordinary face's path tests kinds below (\d+) and then kind (\d+) .*? the crumbling block's path kinds below (\d+), then (\d+) and (\d+) .*? the invisible block's path kinds below (\d+) in one test/m,
      "tgi.md's hiding tests",
    ),
    [
      "hide.below",
      "hide.also.b",
      "crumbling.below",
      "crumbling.b",
      "crumbling.c",
      "invisible.below",
    ].map(jpRow),
  );
  assert.ok(!("hides" in jp.objects.skins));
});

const sound = text("docs/sound.md");
/** Each disc's motion table composed as the viewer composes it, the release's keys over the
    base's keys. */
const composed = releases.map(({ objects: { motion: own } }) => ({
  ...objects.motion,
  ...own,
  kinds: { ...objects.motion.kinds, ...own.kinds },
  types: { ...objects.motion.types, ...own.types },
}));
/** A run of `l` under disc `i`'s table and rules, standing the ball `at` a station where one is
    given. */
const runOn = (l, i, at = null) =>
  startRun(
    l,
    index(l),
    { ...TABLES, motion: composed[i], rules: releases[i].rules },
    circuits(),
    at,
  );
const TURNS = 400;
/** Steps `live` to its first read of the pad, `each` given every frame's events, and fails where
    no read has come in `TURNS` frames. */
function toRead(live, each = () => {}) {
  for (let turn = 0; !heeds(live); turn++) {
    assert.ok(turn < TURNS, `no read of the pad in ${TURNS} frames`);
    each(frame(live, 0));
  }
}
const WORDED = { second: 2, four: 4 };
/** A line's figures, a figure written as a word read as its number. */
const worded = (doc, pattern, what) => {
  const m = pattern.exec(doc);
  assert.ok(m, `${what} has no line matching ${pattern}`);
  return m.slice(1).map((v) => WORDED[v] ?? number(v));
};

test("motion.md's game opening and play's opening held to it: by the game's first read the platforms have run four times and its clock ticked to the read's frame, and play's opening holds them so that its platform has run as often by its own first read, on every disc, its clock the frames behind it started from", () => {
  const [read, runs, ticked, palTicked, palRead] = worded(
    motion,
    /^So by the first read of the pad, on the (\d+)th frame, every platform has run (four) times, .*? has ticked (\d+) times; on the PAL disc, .*? the read and the clock's (\d+)st tick come on the (\d+)st\.$/m,
    "the game's first read",
  );
  const [first, short, flown, own] = worded(
    motion,
    /^Play holds the platforms, the captivators' moves and the hazards from its (second) frame to short of its (\d+)th, as the game's flight holds them from its second frame to its (\d+)th, .*? by play's first read of the pad on the (\d+)th frame/m,
    "play's opening",
  );
  const [behind, palBehind] = said(
    motion,
    /^Play's clock starts where the game's clock stands at its first read, .*?, (\d+) on this disc and the Japanese and (\d+) on the PAL,/m,
    "play's clock",
  );
  const openings = composed.map((m) => openingOf(m.play));
  assert.deepEqual(
    openings.map((o) => [o.from + 1, o.to + 1, o.behind]),
    [
      [first, short, behind],
      [first, short, palBehind],
      [first, short, behind],
    ],
  );
  assert.equal(flown, composed[0].play.flight.frames);
  assert.deepEqual(
    [own, own + behind, own + palBehind],
    [composed[0].play.start.wait, read, palRead],
  );
  assert.deepEqual([ticked, palTicked], [read, palRead]);
  const f = [2, 1, 20, 4, 17, 20, 10, 17, -1, -1, -1];
  const l = level(
    [...row(10, 18), [20, 10, 17]],
    [start(), { x: 20, y: 10, z: 17, kind: 5, type: 3, f, length: 2 }],
  );
  const live = runOn(l, 0);
  const w = [...live.world.walkers.values()].find((v) => v.kind === 5);
  toRead(live);
  const moved = (10 * objects.block - w.pos[1]) / composed[0].kinds["5"].speed;
  assert.equal(moved, runs, "the platform's runs by play's read");
  const clocks = [0, 1, 2].map((i) => {
    const run = runOn(l, i);
    toRead(run);
    frame(run, 0);
    return run.words.clock;
  });
  assert.deepEqual(
    clocks,
    [ticked, palTicked, ticked].map(
      (n, i) => clockFilled(l.time, releases[i].rules) - n * composed[i].play.clock.tick,
    ),
    "the clock at the read",
  );
});

test("motion.md's line on what play draws at gives the frames the game's draw is ahead of a run, and on every disc a run makes its first read of the pad on the game's frame of the game's first read, the frame drawn before it the game's frame before", () => {
  const [read, palRead] = worded(
    motion,
    /^So by the first read of the pad, on the (\d+)th frame, .*?; on the PAL disc, .*? come on the (\d+)st\.$/m,
    "the game's first read",
  );
  const [behind, palBehind] = worded(
    motion,
    /^Play draws its run's frame n at the game's frame n \+ (\d+), n \+ (\d+) on the PAL disc, /m,
    "play's drawn frames",
  );
  assert.deepEqual(
    composed.map((m) => openingOf(m.play).behind),
    [behind, palBehind, behind],
  );
  const l = level(row(10, 18), [start()]);
  const reads = composed.map((m, i) => {
    const live = runOn(l, i);
    toRead(live);
    assert.equal(frameShown(live), drawnAt(live) - 1, `disc ${i}: the frame drawn before`);
    return drawnAt(live) + 1;
  });
  assert.deepEqual(reads, [read, palRead, read], "the game's frames of its first read, from 1");
});

test("sound.md's line on the short level's ticks in play gives the calls play's opening makes on each disc's table, none on the US and PAL discs, whose flights cross the counts it names first, and the Japanese disc's silent one", () => {
  const [usCrossed, palCrossed, clock, at, gameAt] = saidOn("short level's")(
    sound,
    /^So of the one level whose clock starts under the bound .*? on the US and PAL discs, whose flights cross (\d+) and (\d+) before the frames play's opening runs through, and on the Japanese disc takes the silent voice of the tick at (\d+) on its (\d+)th frame, as the game's flight takes it on its (\d+)st\.$/m,
    "sound.md",
  );
  const arctic = mapData.levels.find((l) => l.pack === "/ARCTIC/ARCTIC.PAK" && l.index === 2);
  const opening = releases.map((r, i) => {
    const live = runOn(arctic, i);
    const s = soundsOf(live);
    const ticks = [];
    toRead(live, (events) => {
      sounded(s, live, events);
      for (const v of s.voices)
        if (v?.start === s.time && v.number === composed[i].sound.moments.clock.number)
          ticks.push([live.words.frame, live.words.clock, v.left, v.right]);
    });
    return { ticks, start: live.words.clock + live.words.frame };
  });
  assert.deepEqual(
    opening.map((o) => o.ticks),
    [[], [], [[at, clock, 0, 0]]],
  );
  assert.equal(gameAt, at + openingOf(composed[2].play).behind);
  const crossed = [0, 1].map((i) => {
    const { sound, play } = composed[i];
    let before = clockFilled(arctic.time, releases[i].rules) - play.clock.tick;
    while (before > 0 && !tickOf(before - play.clock.tick, before, sound))
      before -= play.clock.tick;
    return before;
  });
  assert.deepEqual(crossed, [usCrossed, palCrossed]);
  crossed.forEach((c, i) => assert.ok(c >= opening[i].start, "crossed before play's opening"));
});

const viewer = text("docs/viewer.md");

test("viewer.md's lines on the level line and play's clock give the figure each disc's HUD counts as a 99-second level opens, the seconds its clock runs, and the figures play's HUD opens at and comes to the ball's first move at, a second under the level line's figure on every disc", (t) => {
  t.after(() => setReleases([]));
  setReleases(releases);
  const [time, ...line] = worded(
    viewer,
    /^Its time is the figure the disc shown's HUD counts as the level opens, .*?, so a level whose file gives (\d+) reads (\d+) under the US disc, whose clock runs [\d.]+ seconds, (\d+) under the PAL disc and (\d+) under the Japanese\.$/m,
    "viewer.md's level line",
  );
  assert.deepEqual(
    line,
    releases.map((r) => levelClock({ time }, r.id)),
  );
  const runs = worded(
    viewer,
    /^Play's clock follows the disc shown, .*?, so a 99-second level's clock runs ([\d.]+) seconds on the US disc, its (\d+) on the PAL disc and (\d+) on the Japanese disc, /m,
    "viewer.md's play's clock",
  );
  assert.deepEqual(
    runs,
    composed.map((m, i) => clockFilled(time, releases[i].rules) / m.play.clock.tick / m.hz),
  );
  const figures = worded(
    viewer,
    /^Play's HUD opens a 99-second level at (\d+) on the US disc, (\d+) on the PAL and (\d+) on the Japanese, .*?, and by the ball's first move it reads what the game's clock does then, (\d+), (\d+) and (\d+), a second under the level line's figure on every disc\.$/m,
    "viewer.md's play's HUD",
  );
  const [opens, moves] = [figures.slice(0, 3), figures.slice(3)];
  const l = level(row(10, 18), [start()], time);
  const hud = (live, i) =>
    Number(hudOf(live.words, null, null, composed[i].play, releases[i].rules).clock.slice(5));
  const moved = (i) => {
    const live = runOn(l, i);
    toRead(live);
    frame(live, 0);
    return hud(live, i);
  };
  assert.deepEqual(
    [0, 1, 2].map((i) => hud(runOn(l, i), i)),
    opens,
    "as play's run starts",
  );
  assert.deepEqual([0, 1, 2].map(moved), moves, "as the ball can first move");
  assert.deepEqual(
    moves,
    line.map((n) => n - 1),
    "a second under the level line",
  );
});

const BLOCKS = { "a block": 1, "half a block": 0.5 };
/** The cells of every platform's run and of every beam of `l`, as the loaders fill them. */
const spans = (l) => [
  ...l.records
    .filter((x) => x.kind === KIND.PLATFORM)
    .flatMap((x) => cellsAlong(x.f.slice(2, 5), x.f.slice(5, 8), platformAxis(x), x.length - 1)),
  ...beams(l).flatMap(({ a, b, axis }) =>
    cellsAlong(
      a.map((v, i) => Math.min(v, b[i])),
      a.map((v, i) => Math.max(v, b[i])),
      axis,
    ),
  ),
];
/** The box round `cells`. */
const boxOf = (cells) => ({
  min: [0, 1, 2].map((i) => Math.min(...cells.map((c) => c[i]))),
  max: [0, 1, 2].map((i) => Math.max(...cells.map((c) => c[i]))),
});

test("camera.md's lines on the box the start measures name the levels whose runs and beams reach past the lattice's own blocks on each disc, the US and PAL discs' HIDDEN 6 and no other level of the Japanese disc among them, and how far along y the middle of the lattice's own box stands off the middle of that wider box on each", () => {
  const named =
    /so the box takes in every run and every beam, past the lattice's own blocks on (LEVEL \d+), (LEVEL \d+) and the US and PAL discs' (HIDDEN \d+)\.$/m.exec(
      camera,
    );
  assert.ok(named, "camera.md has no line on the levels the measure's box reaches past");
  const off =
    /^The viewer's box is the lattice's own box, so its ending turns about a middle that stands off the game's middle along y by ([\d.]+) blocks on (LEVEL \d+), (a block) on (LEVEL \d+) and (half a block) on the US and PAL discs' (HIDDEN \d+) /m.exec(
      camera,
    );
  assert.ok(off, "camera.md has no line on the middle the viewer's box gives those levels");
  const titles = named.slice(1);
  assert.deepEqual([off[2], off[4], off[6]], titles, "the same three levels");
  const along = Object.fromEntries(
    titles.map((title, i) => [title, BLOCKS[off[1 + 2 * i]] ?? number(off[1 + 2 * i])]),
  );
  const wider = releases.flatMap((r) =>
    mapData.levels
      .map((base) => r.levels[levelKey(base)] ?? base)
      .flatMap((l) => {
        const box = boxOf([l.min, l.max, ...spans(l)]);
        const by = levelCentre(box).map((v, i) => v - levelCentre(l)[i]);
        return by.some((v) => v !== 0) ? [{ disc: r.id, title: levelTitle(l), by }] : [];
      }),
  );
  const usAndPal = releases.slice(0, 2).map((r) => r.id);
  assert.deepEqual(
    wider.map((w) => `${w.disc} ${w.title}`).sort(),
    releases
      .flatMap((r) =>
        [titles[0], titles[1], ...(usAndPal.includes(r.id) ? [titles[2]] : [])].map(
          (title) => `${r.id} ${title}`,
        ),
      )
      .sort(),
  );
  for (const w of wider)
    assert.deepEqual(
      [w.by[0], Math.abs(w.by[1]), w.by[2]],
      [0, along[w.title], 0],
      `${w.disc} ${w.title}`,
    );
});

const AXES = ["x", "y", "z"];
const ABSENT = 0;

test("camera.md's lines on the vanishing blocks the box leaves out name the phases each disc's cycle opens absent, the levels whose box narrows once the blocks of those phases are left out of the count, the same two on every disc, and how far along which axis the middle of the lattice's own box stands off the middle of that narrower box on each", () => {
  const named =
    /whose phase starts it absent, an `f2` under (\d+) \(.*?, so the box leaves those blocks out, which narrows it on (LEVEL \d+) and (FINAL \d+) on every disc\.$/m.exec(
      camera,
    );
  assert.ok(named, "camera.md has no line on the levels the measure's box narrows on");
  const off =
    /^The lattice's own box takes in the vanishing blocks that start absent, so on (LEVEL \d+) and (FINAL \d+) the viewer's ending turns about a middle (a block|half a block) along ([xyz]) and (a block|half a block) along ([xyz]) off the game's middle on every disc /m.exec(
      camera,
    );
  assert.ok(off, "camera.md has no line on the middle the viewer's box gives those two levels");
  const titles = named.slice(2);
  assert.deepEqual(off.slice(1, 3), titles, "the same two levels");
  const along = Object.fromEntries(
    titles.map((title, i) => [
      title,
      AXES.map((axis) => (axis === off[4 + 2 * i] ? BLOCKS[off[3 + 2 * i]] : 0)),
    ]),
  );
  const vanishing = composed.map((m) => m.kinds[String(KIND.VANISHING)]);
  const absent = (d, x) => blockPhase(vanishing[d], x, 0).state === ABSENT;
  vanishing.forEach((entry, d) =>
    assert.deepEqual(
      entry.cycle.map((_, f2) => absent(d, { f: [f2] })),
      entry.cycle.map((_, f2) => f2 < number(named[1])),
      `${releases[d].id}: the phases that start absent`,
    ),
  );
  const narrower = releases.flatMap((r, d) =>
    mapData.levels
      .map((base) => r.levels[levelKey(base)] ?? base)
      .flatMap((l) => {
        const there = [];
        for (let k = 0; k < l.cells.length; k += 4) {
          const x = l.records[l.cells[k + 3] - mapData.firstRecord];
          if (x?.kind !== KIND.VANISHING || !absent(d, x)) there.push(l.cells.slice(k, k + 3));
        }
        const [every, counted] = [[l.min, l.max], there].map((cells) =>
          boxOf([...cells, ...spans(l)]),
        );
        const by = levelCentre(counted).map((v, i) => v - levelCentre(l)[i]);
        return isDeepStrictEqual(every, counted) ? [] : [{ disc: r.id, title: levelTitle(l), by }];
      }),
  );
  assert.deepEqual(
    narrower.map((n) => `${n.disc} ${n.title}`).sort(),
    releases.flatMap((r) => titles.map((title) => `${r.id} ${title}`)).sort(),
  );
  for (const n of narrower)
    assert.deepEqual(n.by.map(Math.abs), along[n.title], `${n.disc} ${n.title}`);
});

/** An hourglass under the ball as a `time`-second level on disc `i` starts again, taken where the
    walk first runs: whether on the run's first read, the clock read and its HUD figure, the clock
    left and the points. */
function firstTake(i, time = 99) {
  const glass = { x: 17, y: 16, z: 17, kind: 0, on: [object(0, HOURGLASS)] };
  const l = level(row(10, 18), [start(), glass], time);
  const live = restart(runOn(l, i, { cell: [17, 16, 17], face: 0, h: [0, -1, 0] }));
  const heeded = [];
  let out = [];
  for (let turn = 0; !out.some((e) => e.took); turn++) {
    assert.ok(turn < TURNS, `nothing taken in ${TURNS} frames`);
    heeded.push(heeds(live));
    out = frame(live, 0);
  }
  const { clock } = out.find((e) => e.clock);
  const hud = hudOf(
    { ...live.words, clock: clock.from },
    null,
    null,
    composed[i].play,
    releases[i].rules,
  );
  return {
    first: heeded.indexOf(true) === heeded.length - 1,
    from: clock.from,
    hud: Number(hud.clock.slice(5)),
    left: clock.to,
    points: out.find((e) => e.took).took.points,
  };
}

test("the hourglass's notes and annotations.md's lines on play's take give what it scores as soon as the ball can move on a level of the usual length of each disc, on the run's first read of the pad, the clock that reads and leaves, the HUD's figure then and the most a take scores", () => {
  const takes = [0, 1, 2].map((i) => firstTake(i));
  assert.ok(
    takes.every((t) => t.first),
    "taken on the run's first read",
  );
  const glass = annotations.types[String(HOURGLASS)];
  const early = /and (\d+) if taken as soon as the ball can move on a level of the usual length\.$/;
  assert.deepEqual(
    [glass.note, glass.releases.eu.note].map((n) => Number(early.exec(n)?.[1])),
    [takes[0].points, takes[1].points],
  );
  assert.match(glass.releases.jp.note, /scores nothing/);
  assert.equal(takes[2].points, 0);
  const m =
    /^On a 99-second level the clock then stands at (\d+) ticks on the US disc, (\d+) on the PAL disc and (\d+) on the Japanese disc, whose start fills such a level's clock to (\d+), so the take leaves (\d+) ticks and scores (\d+) on the US disc, (\d+) ticks and (\d+) on the PAL disc and (\d+) ticks and (\w+) on the Japanese disc\.$/m.exec(
      reasons,
    );
  assert.ok(m, "annotations.md has no line on play's take as the ball can first move");
  assert.deepEqual(m.slice(1).map(figure), [
    ...takes.map((t) => t.from),
    clockFilled(99, releases[2].rules),
    ...takes.flatMap((t) => [t.left, t.points]),
  ]);
  const late =
    /^Taken with a tick left it scores (\d+) on the US disc, (\d+) on the PAL disc and (\w+) on the Japanese\.$/m.exec(
      reasons,
    );
  assert.ok(late, "annotations.md has no line on the most a take scores");
  assert.deepEqual(
    late.slice(1).map(figure),
    releases.map((r) => most(r.rules.hourglass)),
  );
  const shown =
    /^The notes count a take from the ball's first move, .*?, (\d+) at that move of a 99-second level on the US disc, (\d+) on the PAL disc and (\d+) on the Japanese, /m.exec(
      reasons,
    );
  assert.ok(shown, "annotations.md has no line on the HUD as the ball can first move");
  assert.deepEqual(
    shown.slice(1).map(Number),
    takes.map((t) => t.hud),
  );
});

test("annotations.md's line on the shorter levels with an hourglass counts them and scores a take as soon as the ball can move on the shortest and the longest by the US and PAL discs' walks", () => {
  const m =
    /^The notes put that take on a level of the usual length, since (\d+) of the US disc's (\d+) levels with an hourglass run 99 seconds and the other (\d+) run (\d+) to (\d+), where a take as soon as the ball can move scores (\d+) down to (\d+) on that disc and (\d+) down to (\d+) on the PAL disc\.$/m.exec(
      reasons,
    );
  assert.ok(m, "annotations.md has no line on the lengths of the levels with an hourglass");
  const withOne = mapData.levels.filter((l) =>
    l.records.some((r) => r.on.some((o) => o.type === HOURGLASS)),
  );
  const shorter = withOne.map((l) => l.time).filter((t) => t !== 99);
  const [shortest, longest] = [Math.min(...shorter), Math.max(...shorter)];
  assert.deepEqual(m.slice(1).map(figure), [
    withOne.length - shorter.length,
    withOne.length,
    shorter.length,
    shortest,
    longest,
    ...[0, 1].flatMap((i) => [firstTake(i, shortest).points, firstTake(i, longest).points]),
  ]);
});

test("motion.md's lines on the hourglass give what a take leaves and scores as soon as the ball can move on a 99-second level of each disc, and the clock by then", () => {
  const takes = [0, 1, 2].map((i) => firstTake(i));
  const hourglass = (r) => r.rules.hourglass;
  assert.deepEqual(
    saidOn("US")(
      motion,
      /: taken as soon as the ball can move on a 99-second level, its clock down to (\d+) by the first read of the pad, it leaves (\d+) ticks, (\d+) whole seconds, and scores (\d+), /,
      "the hourglass",
    ),
    [
      takes[0].from,
      takes[0].left,
      takes[0].points / hourglass(releases[0]).points,
      takes[0].points,
    ],
  );
  assert.deepEqual(
    said(
      motion,
      /^On the PAL disc the case takes the clock from \d+ .*?, so taken as soon as the ball can move on a 99-second level, its clock down to (\d+) by the first read, it leaves (\d+) ticks and scores (\d+), /m,
      "the hourglass",
    ),
    [takes[1].from, takes[1].left, takes[1].points],
  );
  assert.deepEqual(
    saidJp(
      motion,
      /^On the Japanese disc the case takes the clock from \d+ .*?, and taken as soon as the ball can move on a 99-second level, whose clock the start fills to (\d+) and the first read finds at (\d+), it leaves (\d+) ticks\.$/m,
      "the hourglass",
    ),
    [clockFilled(99, releases[2].rules), takes[2].from, takes[2].left],
  );
});
