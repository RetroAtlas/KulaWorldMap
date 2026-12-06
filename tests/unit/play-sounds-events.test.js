import { test } from "node:test";
import assert from "node:assert/strict";
import { KIND, TYPE } from "../../public/js/format/lattice.js";
import { PAD, blockUnder } from "../../public/js/play/ball.js";
import { frame } from "../../public/js/play/rules.js";
import { sounded, soundsOf } from "../../public/js/play/sounds.js";
import {
  CORKSCREW,
  TOP,
  UP,
  begin,
  level,
  link,
  motion,
  object,
  on,
  row,
  slot,
  standing,
  start,
} from "./hazards-level.js";
import { begin as beginRun, level as keyless, room } from "./rules-level.js";
import {
  begun,
  called,
  calls,
  crumbling,
  has,
  kinds,
  moments,
  stepped,
  types,
} from "./play-sounds-run.js";

test("a coin's take calls the coin's take on the frame the ball takes it, and nothing before", () => {
  const live = begin(level(row(10, 18), [start(), on(16, TYPE.COIN)]));
  const frames = stepped(live, soundsOf(live), 200, PAD.up, has("took"));
  assert.ok(frames.at(-1).events.some((e) => e.took?.type === TYPE.COIN));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.COIN].take)]);
  assert.deepEqual(calls(frames), [called(types[TYPE.COIN].take)]);
});

test("a key's take calls the key's take while keys are left, and the last key's take calls the last key in its place as it opens the exits", () => {
  const l = keyless(row(10, 18), [start(), on(16, TYPE.KEY), on(13, TYPE.KEY)], 99, false);
  const live = beginRun(l);
  const frames = stepped(live, soundsOf(live), 300, PAD.up, has("opened"));
  assert.deepEqual(
    frames.filter((f) => has("took")(f.events)).map((f) => f.calls),
    [[called(types[TYPE.KEY].take)], [called(types[TYPE.KEY].last)]],
  );
  assert.deepEqual(calls(frames), [called(types[TYPE.KEY].take), called(types[TYPE.KEY].last)]);
});

test("a pill's take calls its type's take, the bouncy pill's take a number other than its type", () => {
  const live = begin(level(row(10, 18), [start(), on(16, TYPE.BOUNCY_PILL)]));
  const frames = stepped(live, soundsOf(live), 200, PAD.up, has("took"));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.BOUNCY_PILL].take)]);
  assert.notEqual(types[TYPE.BOUNCY_PILL].take.number, TYPE.BOUNCY_PILL);
});

test("a switch's throw calls by the state it stood in, its throw off from on and its throw on from off", () => {
  const switches = [15, 13].map((y) => on(y, TYPE.SWITCH, { colour: 2 }));
  const live = begin(level(row(10, 18), [start(), ...switches]));
  const frames = stepped(live, soundsOf(live), 200, PAD.up, () => blockUnder(live.ball)[1] < 13);
  assert.deepEqual(
    frames.filter((f) => has("threw")(f.events)).map((f) => f.calls),
    [[called(types[TYPE.SWITCH].off)], [called(types[TYPE.SWITCH].on)]],
  );
});

test("a teleporter's send calls the send on the frame it sends the ball, and its count's start nothing", () => {
  const near = {
    x: 17,
    y: 15,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.TELEPORTER, { link: link(2) })],
  };
  const far = {
    x: 20,
    y: 12,
    z: 17,
    kind: 0,
    on: [object(TOP, TYPE.TELEPORTER, { link: link(1) })],
  };
  const live = begin(level([...row(10, 18), [20, 12, 17]], [start(), near, far]));
  const frames = stepped(live, soundsOf(live), 300, PAD.up, has("sent"));
  assert.ok(frames.some((f) => has("sending")(f.events)));
  assert.deepEqual(calls(frames), [called(types[TYPE.TELEPORTER].send)]);
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.TELEPORTER].send)]);
});

test("a boost button's launch calls the launch on the frame it launches the ball", () => {
  const live = begin(level(row(5, 18), [start(), on(16, TYPE.BOOST_BUTTON)]));
  live.words.wait = 0;
  const frames = stepped(live, soundsOf(live), 200, PAD.up, has("boosted"));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.BOOST_BUTTON].launch)]);
  assert.deepEqual(calls(frames), [called(types[TYPE.BOOST_BUTTON].launch)]);
});

test("a crumbling block's break calls the break once, as the ball first stands on it whole, though the block breaks again on every frame the ball stands there", () => {
  const l = level([...row(15, 18), [17, 15, 19]], [start(), crumbling(15)]);
  const live = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const frames = stepped(live, soundsOf(live), 18);
  assert.ok(frames.every((f) => has("broke")(f.events)));
  assert.deepEqual(frames[0].calls, [called(kinds[KIND.CRUMBLING].break)]);
  assert.deepEqual(calls(frames), [called(kinds[KIND.CRUMBLING].break)]);
});

test("the spikes' catch calls their type's catch on the frame they kill the ball", () => {
  const live = begin(level(row(10, 18), [start(), on(15, TYPE.SPIKES)]));
  const frames = stepped(live, soundsOf(live), 200, PAD.up, has("dying"));
  assert.ok(frames.at(-1).events.some((e) => e.dying?.type === TYPE.SPIKES));
  assert.deepEqual(frames.at(-1).calls, [called(types[TYPE.SPIKES].catch)]);
});

test("a captivator's catch calls its type's catch, where the hedgehog's catch in its brown form calls nothing, as its take in its green form calls nothing", () => {
  const landed = motion.types[String(CORKSCREW)].phases.indexOf(0);
  const l = level(row(10, 18), [start(), on(15, CORKSCREW, { colour: landed })]);
  const caught = standing(l, { cell: [17, 15, 17], face: TOP, h: UP });
  const [first] = stepped(caught, soundsOf(caught), 1);
  assert.ok(first.events.some((e) => e.dying?.type === CORKSCREW));
  assert.deepEqual(first.calls, [called(types[CORKSCREW].catch)]);

  const hedgehog = level(row(10, 18), [start(), on(16, TYPE.HEDGEHOG)]);
  const at = { cell: [17, 16, 17], face: TOP, h: UP };
  const brown = begin(hedgehog, at);
  brown.world.pickups.get(slot([17, 16, 17])).phase = [0, 0, 0];
  brown.words.wait = 0;
  const [touched] = stepped(brown, soundsOf(brown), 1);
  assert.ok(touched.events.some((e) => e.dying?.type === TYPE.HEDGEHOG));
  assert.deepEqual(touched.calls, []);
  const green = begin(hedgehog, at);
  green.world.pickups.get(slot([17, 16, 17])).phase = [motion.types[TYPE.HEDGEHOG].form.past, 0, 0];
  const taken = stepped(green, soundsOf(green), 5, 0, has("took"));
  assert.ok(taken.at(-1).events.some((e) => e.took?.type === TYPE.HEDGEHOG));
  assert.deepEqual(calls(taken), []);
});

test("a jump's landing on a block and a hop's end call the landing on the frame the ball comes down", () => {
  const live = standing(level(row(10, 18), [start()]), { cell: [17, 18, 17], face: TOP, h: UP });
  const s = soundsOf(live);
  const jump = stepped(live, s, 40, PAD.up | PAD.cross, (events) =>
    events.some((e) => e.at === "landed"),
  );
  assert.deepEqual(jump.at(-1).calls, [called(moments.land)]);
  assert.deepEqual(calls(jump), [called(moments.land)]);
  const hop = stepped(live, s, 40, PAD.cross, has("hopped"));
  assert.deepEqual(hop.at(-1).calls, [called(moments.land)]);
  assert.deepEqual(calls(hop), [called(moments.land)]);
});

test("a landing on a block calls the landing on the frames the game's ball is live on, the run's first frame and every frame from the one its opening wakes the ball on, and in a Simon room on a frame an arcade level's ball sleeps on, with no teleporter's mark and the start's guard down, where a landing on a platform, a hop's end and a block met in the air call it whatever those hold", () => {
  const onBlock = [{ at: "landed", down: 0 }];
  const others = [
    [{ rode: { key: "rail" } }, { at: "landed" }],
    [{ hopped: true }],
    [{ met: "wall" }],
    [{ met: "ceiling" }],
  ];
  const arcade = () => begin(level(row(10, 18), [start()]));
  const callsOn = (out, n, words = {}, live = arcade()) => {
    const s = soundsOf(live);
    for (let f = 0; f <= n; f++) frame(live, 0);
    Object.assign(live.words, words);
    sounded(s, live, out);
    return begun(s);
  };
  const { asleep, wakes } = arcade().opening;
  const land = [called(moments.land)];
  assert.ok(asleep > 0 && asleep < wakes, "the opening has frames before and in its sleep");
  assert.deepEqual(callsOn(onBlock, asleep - 1), land, "the last frame before the ball sleeps");
  assert.deepEqual(callsOn(onBlock, asleep), [], "the first frame the ball sleeps on");
  assert.deepEqual(callsOn(onBlock, wakes - 1), [], "the last frame the ball sleeps on");
  assert.deepEqual(callsOn(onBlock, wakes), land, "the frame the ball wakes on");
  assert.deepEqual(callsOn(onBlock, asleep, {}, beginRun(room())), land, "a Simon room");
  assert.deepEqual(callsOn(onBlock, wakes, { marker: TYPE.TELEPORTER }), [], "a teleporter's mark");
  assert.deepEqual(callsOn(onBlock, wakes, { marker: TYPE.SWITCH }), land, "a switch's mark");
  assert.deepEqual(callsOn(onBlock, wakes, { guard: 1 }), [], "the start's guard");
  for (const out of others) {
    assert.deepEqual(callsOn(out, asleep), land, JSON.stringify(out));
    assert.deepEqual(callsOn(out, wakes, { marker: TYPE.TELEPORTER, guard: 1 }), land);
  }
});

test("a block marked on a level with no key calls the mark at its own volume as the ball first stands on the block", () => {
  const live = beginRun(keyless(row(10, 18), [start()], 99, false));
  const [first] = stepped(live, soundsOf(live), 1);
  assert.ok(first.events.some((e) => e.marked));
  assert.deepEqual(first.calls, [called(moments.mark)]);
  assert.notEqual(moments.mark.volume, moments.land.volume);
});

test("a run's sound calls the level's start as it is made, on an arcade level, and nothing in a Simon room", () => {
  const s = soundsOf(begin(level(row(10, 18), [start()])));
  assert.deepEqual(s.voices.filter(Boolean).map(called), [called(moments.start)]);
  assert.equal(s.voices.find(Boolean).start, 0);
  assert.deepEqual(soundsOf(beginRun(room())).voices.filter(Boolean), []);
});
