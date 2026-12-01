import { test } from "node:test";
import assert from "node:assert/strict";
import { objects, releases } from "./fixtures.js";
import { KIND, cellKey } from "../../public/js/format/lattice.js";
import {
  FALL,
  HOP,
  JUMP,
  PAD,
  REST,
  ROLLING,
  aloft,
  ballAt,
  blockUnder,
  cellOf,
  centreOf,
  clearance,
  faceUnder,
  heightOf,
  positionOf,
  progressOf,
  read,
  run as runFrame,
  step,
} from "../../public/js/play/ball.js";
import { frame } from "../../public/js/play/rules.js";
import {
  JUMPS,
  RIDDEN,
  RIDE,
  RULES,
  TOP,
  UNIT,
  UP,
  carried,
  fallen,
  heldHops,
  lattice,
  near,
  rest,
  row,
  run,
  table,
  travelling,
} from "./ball-lattice.js";
import { begin, level, opened, start, until } from "./rules-level.js";

/** `probe` with the blocks given slick, as ice is. */
const slippery = (probe, ...cells) => {
  const ice = new Set(cells.map((c) => cellKey(...c)));
  return { ...probe, slick: (cell) => ice.has(cellKey(...cell)) };
};

/** `probe` with the blocks given brittle, as a crumbling block is. */
const brittle = (probe, ...cells) => {
  const set = new Set(cells.map((c) => cellKey(...c)));
  return { ...probe, brittle: (cell) => set.has(cellKey(...cell)) };
};

const EDGE = objects.motion.kinds["6"].edge;

const HELD = { ...RULES, edge: EDGE };

/** A ball jumped from the top of (17, 17, 17) onto a platform three blocks long along x, at home
    from (17, 15, 17) and carried 300 toward -x, until it rides. */
function ridden() {
  const b = ballAt(RIDDEN, [17, 17, 17], TOP, UP);
  const at = { travel: [-300, 0, 0] };
  const body = [
    [17, 15, 17],
    [18, 15, 17],
    [19, 15, 17],
  ];
  const probe = carried(row(17, 18), body, () => at.travel, b);
  run(b, probe, 1, PAD.up | PAD.cross);
  const frames = [];
  for (let f = 1; f <= 40 && !b.riding; f++) frames.push(run(b, probe, 1, 0));
  return { b, probe, at, frames };
}

/** The body of `ridden()`'s platform: three blocks along x at home from (17, 15, 17). */
const RAIL = [
  [17, 15, 17],
  [18, 15, 17],
  [19, 15, 17],
];

/** A ball let fall from 300 over its rest on the top of `RAIL`, carried `travel`, with its centre
    at `x` along the run and `y` across it, until it rides, lands or has passed the body, the
    platform named along the run `lane` where one is given. */
function letFall(x, travel, y = 15 * UNIT, lane = null) {
  const bottom = 17 * UNIT + UNIT / 2 + table.rolling.resume;
  const out = fallen(row(17, 18), TOP, UP, RAIL, travel, [x, y, 17 * UNIT - 356 - 300], 0, lane);
  for (let f = 0; f < 60 && out.b.state === FALL && out.b.pos[2] < bottom; f++)
    out.frames.push(run(out.b, out.probe, 1, 0));
  return out;
}

const RODE = [{ rode: { key: "rail" } }, { at: "landed" }];

test("where the probe says the block under is slick the roll goes on over an edge beside a neighbour, into the cell beyond, and falls from the roll's drop", () => {
  const stone = row(15, 18, [[18, 15, 17]]);
  const ice = slippery(stone, [17, 15, 17]);
  const b = ballAt(RULES, [17, 15, 17], TOP, UP);
  const events = [];
  // the input routine drops the request at such an edge whatever the block, as the game's routine
  // does, and the rules make it again on ice after it, which is what a frame with the request
  // forced is
  const forced = (probe) => {
    const out = [];
    b.pad = PAD.up;
    read(b, probe, out);
    b.forward = true;
    runFrame(b, probe, out);
    events.push(...out);
  };
  forced(stone);
  assert.equal(b.state, REST, "stone refuses the edge");
  forced(ice);
  assert.equal(b.state, ROLLING);
  let dropped = null;
  for (let f = 0; f < 40 && dropped === null; f++) {
    const before = b.progress;
    forced(ice);
    if (b.state === FALL) dropped = { before, cell: cellOf(b) };
  }
  assert.ok(dropped, "the ball falls");
  assert.equal(dropped.cell[1], 14, "in the cell beyond the edge");
  const [from] = table.rolling.over;
  assert.ok(
    dropped.before >= from && dropped.before < from + table.rolling.top,
    String(dropped.before),
  );
  assert.ok(!events.some((e) => e.face), "nothing takes it round");
});

test("a roll's drop boards on the frame it drops a platform whose body has come under the ball since the frame before, off an ice block's end beside a neighbour with a platform's run beside it in its own layer, as a draft alone lays, and falls past one still away", () => {
  const slid = (arrives) => {
    const at = { travel: [2 * UNIT, 0, 0] };
    const b = ballAt(RIDDEN, [17, 15, 17], TOP, UP);
    const ice = slippery(row(15, 18, [[18, 15, 17]]), [17, 15, 17]);
    const probe = carried(ice, [[17, 14, 17]], () => at.travel, b);
    const forced = () => {
      const out = [];
      b.pad = PAD.up;
      read(b, probe, out);
      b.forward = true;
      return runFrame(b, probe, out);
    };
    const { over } = table.rolling;
    for (let f = 0; f < 60 && !(cellOf(b)[1] === 14 && b.progress >= over[0]); f++) forced();
    assert.deepEqual(
      [b.state, b.floor],
      [ROLLING, false],
      "over the gap, its read finding it empty",
    );
    if (arrives) at.travel = [0, 0, 0];
    return { b, out: forced() };
  };
  const boarded = slid(true);
  assert.deepEqual(boarded.out, RODE);
  assert.deepEqual([boarded.b.state, boarded.b.riding], [REST, { key: "rail" }]);
  const away = slid(false);
  assert.deepEqual(away.out, []);
  assert.deepEqual([away.b.state, away.b.riding], [FALL, null]);
});

test("a way the caller sets throws the jump back as off a wall from the wall's progress where the heading differs from it, said as a wall met, and is cleared where it lies along", () => {
  const probe = row(10, 18);
  const rows = JUMPS.rows;
  // the first row that brings the centre past the wall's progress in its own cell
  const first = rows.findIndex((r) => UNIT / 2 - r[2] >= table.jump.wall);
  const jump = (way) => {
    const b = ballAt(RULES, [17, 18, 17], TOP, UP);
    const ways = [];
    const said = [];
    for (let f = 0; f <= first; f++) {
      b.pad = PAD.up | PAD.cross;
      b.way = way;
      said.push(...step(b, probe).map((e) => [f, e]));
      ways.push(b.way);
      if (b.state !== JUMP) break;
    }
    return { b, ways, said };
  };
  const against = jump([0, 1, 0]);
  assert.equal(against.b.state, FALL);
  assert.equal(
    against.ways.length,
    first + 1,
    "thrown back on the first row past the wall's progress",
  );
  assert.deepEqual(against.said, [[first, { met: "wall" }]], "and said on that row's frame");
  assert.equal(against.b.speed, rows[first][2] - rows[first - 1][2], "back at the row's advance");
  assert.equal(against.b.v, table.jump.bounce, "dropped at the bounce's start while rising");
  assert.deepEqual(against.b.way, [0, 1, 0], "the way stands through a bounce");
  rest(against.b, probe);
  assert.deepEqual(blockUnder(against.b), [17, 18, 17]);

  const along = jump(UP);
  assert.equal(along.b.state, JUMP, "no wall along the way");
  assert.deepEqual(
    along.ways.slice(0, -1),
    Array(first).fill(UP),
    "kept short of the wall's progress",
  );
  assert.equal(along.ways.at(-1), null, "cleared on the row past it");
  for (let f = 0; f < 40 && along.b.state === JUMP; f++) {
    along.b.pad = 0;
    step(along.b, probe);
  }
  rest(along.b, probe);
  assert.deepEqual(blockUnder(along.b), [17, 16, 17], "down two blocks on");
});

test("on a block the probe says is brittle, with the floor ahead empty and nothing beside, a rolling ball loses the forward request and its speed from the hold's progress and is set back from the push's progress, so it never goes round the edge it would on stone", () => {
  const stone = row(15, 18);
  const probe = brittle(stone, [17, 15, 17]);
  const rolled = (rules, probe) => {
    const b = ballAt(rules, [17, 16, 17], TOP, UP);
    const frames = [];
    for (let f = 1; f <= 120; f++) {
      const before = { progress: b.progress, speed: b.speed, block: blockUnder(b) };
      const events = run(b, probe, 1, PAD.up);
      frames.push({
        f,
        before,
        events,
        progress: b.progress,
        speed: b.speed,
        forward: b.forward,
        block: blockUnder(b),
      });
    }
    return { b, frames };
  };
  const wrapped = ({ frames }) => frames.some((s) => s.events.some((e) => e.face === "wrap"));
  assert.ok(wrapped(rolled(RULES, stone)), "stone takes the ball round the far edge");
  assert.ok(wrapped(rolled(HELD, stone)), "as does a probe that calls nothing brittle");
  assert.ok(wrapped(rolled(RULES, probe)), "and rules without the edge rule");
  const { b, frames } = rolled(HELD, probe);
  assert.ok(!wrapped({ frames }), "held, the ball never goes round");
  assert.deepEqual(blockUnder(b), [17, 15, 17]);
  assert.equal(b.state, ROLLING);
  const onBlock = (s) => s.before.block[1] === 15;
  const first = frames.find((s) => onBlock(s) && s.before.progress >= EDGE.hold);
  const i = frames.indexOf(first);
  assert.ok(frames[i - 1].before.progress < EDGE.hold);
  assert.ok(frames[i - 1].forward && frames[i - 1].speed === table.rolling.top);
  assert.equal(first.forward, false, "the request dropped");
  assert.equal(first.speed, table.rolling.gain, "the speed dropped, and grown by the gain alone");
  assert.equal(first.progress, first.before.progress + table.rolling.gain);
  const pushed = frames.find((s) => onBlock(s) && s.before.progress >= EDGE.back);
  assert.ok(pushed, "the push's progress reached by the creep");
  assert.equal(
    pushed.progress,
    pushed.before.progress - EDGE.push + table.rolling.gain,
    "set back along the heading, then on by the gain",
  );
  const after = frames.slice(i);
  assert.ok(after.every((s) => !s.forward && s.speed === table.rolling.gain));
  assert.ok(after.every((s) => s.progress >= EDGE.hold && s.progress < table.rolling.wrap));
  assert.ok(after.every((s) => s.block[1] === 15));
  assert.ok(
    after.filter((s) => s.before.progress >= EDGE.back).length > 1,
    "pushed back more than once",
  );
});

test("the hold asks a rolling ball with no jump asked: from rest past the hold's progress the roll starts and is held on the frame after, Cross with Up jumps off the block, with the floor ahead there the roll goes on at the top speed, and a block beside refuses the edge as on stone", () => {
  const probe = brittle(row(15, 18), [17, 15, 17]);
  const b = ballAt(HELD, [17, 15, 17], TOP, UP);
  b.pos = b.pos.map((v, i) => v + b.h[i] * 100);
  b.progress = progressOf(b);
  assert.ok(b.progress > EDGE.hold);
  assert.deepEqual(run(b, probe, 1, PAD.up), []);
  assert.equal(b.state, ROLLING);
  assert.equal(b.forward, true, "not held from rest, the speed being nothing");
  assert.equal(b.speed, table.rolling.gain);
  run(b, probe, 1, PAD.up);
  assert.equal(b.forward, false, "held once rolling");
  assert.equal(b.speed, table.rolling.gain);
  run(b, probe, 1, PAD.up | PAD.cross);
  assert.equal(b.state, JUMP, "the jump asked lets the request stand");

  const floor = brittle(row(14, 18), [17, 15, 17]);
  const c = ballAt(HELD, [17, 16, 17], TOP, UP);
  const speeds = new Set();
  for (let f = 0; f < 60 && blockUnder(c)[1] !== 14; f++) {
    run(c, floor, 1, PAD.up);
    if (blockUnder(c)[1] === 15) speeds.add(c.speed);
  }
  assert.deepEqual(blockUnder(c), [17, 14, 17]);
  assert.deepEqual([...speeds], [table.rolling.top]);
  assert.equal(c.forward, true);

  const beside = brittle(row(15, 18, [[18, 15, 17]]), [17, 15, 17]);
  const d = ballAt(HELD, [17, 15, 17], TOP, UP);
  assert.deepEqual(run(d, beside, 1, PAD.up), [{ refused: "edge" }]);
  assert.equal(d.state, REST);
});

test("the hold asks nothing of the forward request: with Up released past the middle of a brittle block at a row's end, where stone would take the ball round, it is held from the hold's progress as with Up held", () => {
  const stone = row(15, 18);
  const probe = brittle(stone, [17, 15, 17]);
  // Up held until the ball is past the middle of the row's last block, then released
  const released = (probe) => {
    const b = ballAt(HELD, [17, 16, 17], TOP, UP);
    const frames = [];
    let up = true;
    for (let f = 1; f <= 120; f++) {
      const before = { progress: b.progress, block: blockUnder(b) };
      if (before.block[1] === 15 && before.progress > table.rolling.middle) up = false;
      const events = run(b, probe, 1, up ? PAD.up : 0);
      frames.push({ before, events, up, progress: b.progress, speed: b.speed, forward: b.forward });
    }
    return { b, frames };
  };
  const wrapped = ({ frames }) => frames.some((s) => s.events.some((e) => e.face === "wrap"));
  const onStone = released(stone);
  assert.ok(
    onStone.frames.some((s) => !s.up),
    "Up released",
  );
  assert.ok(wrapped(onStone), "stone takes the ball round the far edge with Up released");
  const { b, frames } = released(probe);
  assert.ok(!wrapped({ frames }), "held, the ball never goes round");
  assert.deepEqual(blockUnder(b), [17, 15, 17]);
  assert.equal(b.state, ROLLING);
  const onBlock = frames.filter((s) => s.before.block[1] === 15 && !s.up);
  const held = onBlock.filter((s) => s.before.progress >= EDGE.hold);
  assert.ok(held.length > 5, String(held.length));
  assert.ok(
    held.every((s) => !s.forward && s.speed === table.rolling.gain),
    "the request dropped and the speed grown from nothing again, with Up released",
  );
  assert.ok(
    onBlock
      .filter((s) => s.before.progress < EDGE.hold)
      .every((s) => s.speed === table.rolling.top),
    "rolling on at the top speed to the hold",
  );
});

test("a landing on a platform's body rides it: the position made relative to the platform, the block under and the centre in the level, the platform's own blocks alone solid to the ball, and the forward jump leaves it with the position no longer relative to the platform", () => {
  const { b, probe, at, frames } = ridden();
  assert.equal(frames.length, 30, "on the frame the jump comes down");
  assert.deepEqual(frames.at(-1), [{ rode: { key: "rail" } }, { at: "landed" }]);
  assert.deepEqual(b.riding, { key: "rail" });
  assert.deepEqual(b.travel, [-300, 0, 0]);
  assert.equal(b.state, REST);
  assert.deepEqual(blockUnder(b), [17, 15, 17], "the block under in the level");
  assert.deepEqual(positionOf(b), [17 * UNIT, 15 * UNIT, 17 * UNIT - 356]);
  assert.deepEqual(b.pos, [17 * UNIT + 300, 15 * UNIT, 17 * UNIT - 356], "the platform's");
  assert.deepEqual(cellOf(b, b.pos), [18, 15, 16], "over the body's second block at home");
  assert.deepEqual(cellOf(b), [17, 15, 16], "over the landing's cell in the level");
  assert.deepEqual(centreOf(b), [17.5, 15.5, 17.5 - 356 / UNIT]);
  assert.equal(heightOf(b), 100);
  assert.equal(clearance(b, probe), 100);
  assert.equal(probe.solid([18, 15, 17]), true, "the platform's blocks at home are solid");
  assert.equal(probe.solid([17, 15, 17]), true);
  assert.equal(probe.solid([17, 17, 17]), false, "the level's are not");
  run(b, probe, 30, 0);
  assert.equal(b.state, REST, "at rest over a cell of the level's that holds no block");
  assert.deepEqual(b.rest, { cell: [17, 15, 17], face: TOP, h: UP });
  at.travel = [-800, 0, 0];
  b.travel = at.travel;
  assert.deepEqual(blockUnder(b), [16, 15, 17], "carried with the platform");
  assert.deepEqual(positionOf(b), [17 * UNIT - 500, 15 * UNIT, 17 * UNIT - 356]);
  near(centreOf(b)[0], 17.5 - 500 / UNIT);
  run(b, probe, 5, 0);
  assert.equal(b.state, REST, "and never dropped");
  assert.deepEqual(b.rest.cell, [16, 15, 17]);
  const left = run(b, probe, 1, PAD.up | PAD.cross);
  assert.deepEqual(left, [{ alit: { key: "rail" } }]);
  assert.equal(b.riding, null);
  assert.equal(b.travel, null);
  assert.equal(b.state, JUMP);
  assert.deepEqual(
    b.saved,
    [17 * UNIT - 500 - table.jump.recentre, 15 * UNIT, 17 * UNIT - 356],
    "the jump from where the ball is in the level, drawn toward the middle by the jump's step",
  );
  assert.deepEqual(positionOf(b), b.pos);
});

test("the block landing refuses a platform's cell: a body slid into the arc's way at head height during the landings' rows, the point under the centre lying in it, lands nothing, and the snap over nothing falls on through the body", () => {
  const b = ballAt(RIDDEN, [17, 17, 17], TOP, UP);
  const at = { travel: [0, 0, 0] };
  const body = [
    [19, 15, 16],
    [20, 15, 16],
  ];
  const probe = carried(row(17, 18), body, () => at.travel, b);
  run(b, probe, 1, PAD.up | PAD.cross);
  const before = run(b, probe, 20, 0);
  assert.equal(b.state, JUMP);
  assert.ok(!before.some((e) => e.at), "nothing met before the body comes");
  at.travel = [-2 * UNIT, 0, 0];
  const under = () =>
    cellOf(
      b,
      b.pos.map((c, i) => c - b.n[i] * b.radius),
    );
  const rows = [];
  for (let f = 21; f <= 29; f++)
    rows.push({
      events: run(b, probe, 1, 0),
      cell: cellOf(b, b.pos),
      under: probe.platform(under()),
    });
  assert.ok(
    rows.every((r) => r.cell.join() === "17,15,16"),
    "the rows run inside the body's cell",
  );
  assert.ok(
    rows.every((r) => r.under),
    "the point under the centre in the body",
  );
  assert.ok(!rows.some((r) => r.events.length), "no landing and no bounce");
  assert.equal(b.state, JUMP);
  assert.deepEqual(run(b, probe, 1, 0), [], "the snap");
  assert.equal(b.state, FALL, "nothing under the snapped centre but the body, which is no landing");
  assert.deepEqual(cellOf(b, b.pos), [17, 15, 16]);
  assert.equal(b.speed, 0);
  const fell = run(b, probe, 200, 0);
  assert.ok(!fell.some((e) => e.at || e.rode), "through the body");
  assert.ok(
    fell.some((e) => e.lost),
    "and lost",
  );
});

test("riding, the ball will not roll off the platform's side where a block of its body stands beside, and rolls along it and round its ends and sides as round a free block, never falling", () => {
  const { b, probe } = ridden();
  assert.deepEqual(run(b, probe, 1, PAD.up), [{ refused: "edge" }]);
  assert.equal(b.state, REST);
  run(b, probe, 1, PAD.right);
  assert.deepEqual(b.h, [1, 0, 0], "facing along the platform");
  rest(b, probe);
  const faces = new Set();
  const blocks = new Set();
  let wraps = 0;
  for (let f = 0; f < 300; f++) {
    const events = run(b, probe, 1, PAD.up);
    assert.notEqual(b.state, FALL, `frame ${f}`);
    assert.ok(!events.some((e) => e.refused || e.lost || e.alit), `frame ${f}`);
    wraps += events.filter((e) => e.face === "wrap").length;
    if (b.state === REST || b.state === ROLLING) {
      faces.add(faceUnder(b));
      blocks.add(blockUnder(b).join(","));
    }
  }
  assert.ok(wraps >= 4, String(wraps));
  assert.deepEqual([...faces].sort(), [0, 1, 4, 5], "the top, both ends and the underside");
  assert.deepEqual(b.riding, { key: "rail" }, "riding throughout");
  assert.deepEqual([...blocks].sort(), ["16,15,17", "17,15,17", "18,15,17"]);
});

const SPEED = objects.motion.kinds["5"].speed;

const [, eu] = releases;
const PAL = {
  ...RULES,
  table: eu.objects.motion.types["30"],
  jump: eu.objects.jump,
  ride: eu.objects.motion.kinds["5"].ride,
};

test("a hop off a moving platform is carried a step ahead of where it left and, on the first of the rows the landings try a platform in that brings it within the body landing's height, rides the platform again, said as riding it again and landed again, with no hop's end", () => {
  const { b, frame } = travelling(SPEED);
  const left = [...b.pos];
  const said = [];
  for (let f = 1; f <= 40 && !(f > 1 && b.riding); f++)
    said.push(...frame(f === 1 ? PAD.cross : 0).map((e) => [f, e]));
  const [k] = said.at(-1);
  assert.deepEqual(said, [
    [1, { alit: { key: "rail", carried: true } }],
    [k, { rode: { key: "rail", again: true } }],
    [k, { at: "landed", again: true }],
  ]);
  const { rows, count } = JUMPS;
  assert.ok(count - k < table.jump.catch, "in the rows the landings try a platform in");
  const { off } = RIDE.body;
  const rest = table.rolling.resume;
  assert.ok(rest + rows[k][0] <= off && rest + rows[k - 1][0] > off, `the first within it, ${k}`);
  assert.deepEqual(b.pos, [left[0] + SPEED, left[1], left[2] - rows[k][0]], "a step on");
  assert.deepEqual([b.state, b.carry], [REST, { key: "rail" }], "the carry left standing");
});

test("a carried hop's shadow falls on the platform's own block under it, at its leading end too, where the hop runs a step ahead of the body as it is drawn", () => {
  const { b, probe, frame } = travelling(SPEED, RIDDEN, [], 19);
  const there = () => b.travel[0] + 2 * SPEED >= UNIT / 2;
  for (let f = 0; f < 40 && !there(); f++) frame(0);
  assert.ok(there(), "carried to within two steps of the body's next cell");
  let shadowed = 0;
  for (let f = 1; f <= 40 && !(f > 1 && b.riding); f++) {
    frame(f === 1 ? PAD.cross : 0);
    const h = heightOf(b);
    if (b.state !== HOP) continue;
    assert.equal(clearance(b, probe), h <= UNIT ? h : Infinity, `frame ${f}`);
    if (h <= UNIT) shadowed++;
  }
  assert.ok(shadowed > 0);
});

test("a hop off a dwelling platform rides it again where it left, the step nothing", () => {
  const { b, frame } = travelling(0);
  const left = [...b.pos];
  const [hop] = heldHops({ b, frame }, 1);
  assert.equal(hop.along, 0);
  assert.deepEqual(b.pos, [left[0], left[1], left[2] - JUMPS.rows[hop.k][0]]);
});

test("held hops off a moving platform ride it again with the hop's sink carried through each board, so the fourth boards on its 29th frame, a step on each time", () => {
  const hops = heldHops(travelling(SPEED), 4);
  assert.deepEqual(
    hops.map((h) => h.k),
    [30, 30, 30, 29],
  );
  const { off } = RIDE.body;
  for (const { k, start, height } of hops) {
    assert.equal(height, start + JUMPS.rows[k][0], "the height the hop's row left");
    assert.ok(height <= off && start + JUMPS.rows[k - 1][0] > off, `${k}`);
  }
  assert.deepEqual(
    hops.map((h) => h.along),
    Array(4).fill(SPEED),
  );
});

test("under the PAL disc's tables every held hop off a moving platform rides it again on its 27th frame, the arc's last row at the face's level sinking nothing, a step of that disc's on each time", () => {
  const speed = eu.objects.motion.kinds["5"].speed;
  const hops = heldHops(travelling(speed, PAL), 4);
  assert.deepEqual(
    hops.map((h) => h.k),
    Array(4).fill(PAL.jump.count - 1),
  );
  assert.deepEqual(
    hops.map((h) => [h.height, h.along]),
    Array(4).fill([PAL.table.rolling.resume, speed]),
  );
});

test("a block over the run drops a carried hop on the frame a hop from a block is dropped, and the ball falls uncarried, the platform travelling on under it, and rides it as a fresh landing", () => {
  const roof = [18, 15, 15];
  const plain = ballAt(RIDDEN, [18, 15, 17], TOP, UP);
  const blocked = lattice([18, 15, 17], roof);
  let dropped = 0;
  for (let f = 1; f <= 30 && !dropped; f++)
    if (run(plain, blocked, 1, f === 1 ? PAD.cross : 0).some((e) => e.met)) dropped = f;
  assert.ok(dropped > 0);
  const { b, frame } = travelling(SPEED, RIDDEN, [roof]);
  const said = [];
  for (let f = 1; f <= dropped; f++) said.push(...frame(f === 1 ? PAD.cross : 0));
  assert.deepEqual(said, [{ alit: { key: "rail", carried: true } }, { met: "ceiling" }]);
  assert.deepEqual([b.state, b.carry], [FALL, null]);
  const along = b.pos[0];
  const fell = [];
  for (let f = 0; f < 30 && !b.riding; f++) {
    fell.push(...frame(0));
    if (!b.riding) assert.equal(b.pos[0], along, "no step added in the fall");
  }
  assert.deepEqual(fell, RODE, "a fresh landing, not a ride again");
});

test("a carried hop that drifts into a block two over the run while its centre stands in the cell over its own is thrown down through the platform, uncarried, on the frame the centre drops back through the top of its cell, set back by twice that frame's rise, where with no block there it rides the platform again", () => {
  const { resume } = table.rolling;
  const rows = JUMPS.rows.map(([height]) => height);
  // the hop's row whose centre has dropped back out of the cell over its own
  const back = rows.findIndex((h, k) => k > 0 && resume + rows[k - 1] >= UNIT && resume + h < UNIT);
  const rise = resume + rows[back] - (resume + rows[back - 1] - UNIT);
  assert.ok(rise > 0, "measured as a rise");
  const roof = [19, 15, 15];
  const roofed = travelling(SPEED, RIDDEN, [roof]);
  const free = travelling(SPEED, RIDDEN);
  const said = [];
  for (let f = 1; f <= back; f++) {
    const pad = f === 1 ? PAD.cross : 0;
    said.push(...roofed.frame(pad));
    free.frame(pad);
    if (f === back - 1) assert.deepEqual(cellOf(roofed.b, roofed.b.pos), roof, "inside the block");
  }
  const { b } = roofed;
  assert.deepEqual(said, [{ alit: { key: "rail", carried: true } }, { met: "ceiling" }]);
  assert.deepEqual([b.state, b.carry, b.v], [FALL, null, -rise]);
  assert.deepEqual(
    b.pos,
    free.b.pos.map((v, i) => v - 2 * rise * b.n[i]),
  );
  assert.deepEqual(cellOf(b, b.pos), [19, 15, 17], "in the layer of the platform's run");
  const fell = [];
  for (let f = 0; f < 30; f++) fell.push(...roofed.frame(0));
  assert.deepEqual(fell, [], "through the platform");
  const told = [];
  for (let f = 0; f < 30 && !free.b.riding; f++) told.push(...free.frame(0));
  assert.deepEqual(told, [{ rode: { key: "rail", again: true } }, { at: "landed", again: true }]);
});

test("a carried hop whose platform has gone from under it by its last rows runs out and falls at the hop's drop, uncarried", () => {
  const { b, probe, at } = ridden();
  assert.deepEqual(run(b, probe, 1, PAD.cross), [{ alit: { key: "rail", carried: true } }]);
  assert.deepEqual([b.state, b.riding, b.carry], [HOP, null, { key: "rail" }]);
  assert.deepEqual(
    b.saved,
    [17 * UNIT, 15 * UNIT, 17 * UNIT - 356],
    "the hop from where the ball is in the level",
  );
  at.travel = [-2000, 0, 0];
  const events = [];
  for (let f = 0; f < 30 && b.state === HOP; f++) events.push(...run(b, probe, 1, 0));
  assert.deepEqual(events, []);
  assert.deepEqual([b.state, b.v, b.riding, b.carry], [FALL, table.fall.hop, null, null]);
});

test("a jump off a platform a carried hop has ridden again lets the carry go as it starts: Up with Cross says the ball alit and carries nothing on, the carry empty from that frame, and a hop from the block the jump comes down on stays where it began along the run, the platform travelling on", () => {
  const ledge = [18, 19, 20, 21].map((x) => [x, 13, 17]);
  const ride = travelling(SPEED, RIDDEN, ledge);
  const { b, frame } = ride;
  heldHops(ride, 1);
  assert.deepEqual([b.riding, b.carry], [{ key: "rail" }, { key: "rail" }], "the hop's carry");
  assert.deepEqual(frame(PAD.up | PAD.cross), [{ alit: { key: "rail" } }]);
  assert.deepEqual([b.state, b.riding, b.carry], [JUMP, null, null]);
  const said = [];
  for (let f = 0; f < 40 && b.state !== REST; f++) said.push(...frame(0));
  assert.deepEqual(said, [{ at: "landed", down: 0 }], "on a block of the level");
  assert.deepEqual([b.riding, b.carry], [null, null]);
  const along = b.pos[0];
  const hop = [];
  for (let f = 1; f <= 40 && (f === 1 || b.state !== REST); f++) {
    hop.push(...frame(f === 1 ? PAD.cross : 0));
    assert.equal(b.pos[0], along, `no step added on frame ${f}`);
  }
  assert.deepEqual(hop, [{ hopped: true }]);
});

test("the body landing measures the centre along the run alone, against the platform's position: a ball coming down on the top of a platform's body rides with its centre between the end faces or at either, where it stands, and falls through the body's cell as drawn with its centre a unit past either end face, while a landing on a block is as it was", () => {
  const { ends } = RIDE.body;
  // carried 300 toward -x the body's cells are drawn a block before their home, so the first
  // cell as drawn reaches past the near end face
  const near = 17 * UNIT - 300 - ends;
  const onNear = letFall(near, [-300, 0, 0]);
  assert.deepEqual(onNear.frames.at(-1), RODE);
  assert.deepEqual(onNear.b.riding, { key: "rail" });
  assert.equal(positionOf(onNear.b)[0], near, "the centre keeps its place along the run");
  assert.ok(heightOf(onNear.b) <= RIDE.body.off, "at the height it came within");
  const pastNear = letFall(near - 1, [-300, 0, 0]);
  assert.ok(
    pastNear.probe.platform(cellOf(pastNear.b, [near - 1, 15 * UNIT, 17 * UNIT])),
    "over the body's cell as drawn",
  );
  assert.equal(pastNear.b.riding, null);
  assert.equal(pastNear.b.state, FALL);
  assert.ok(!pastNear.frames.flat().some((e) => e.at || e.rode), "no landing of any kind");
  assert.ok(pastNear.b.pos[2] >= 17 * UNIT + UNIT / 2 + table.rolling.resume, "through the body");
  // carried 300 toward +x the cells as drawn reach past the far end face
  const far = 17 * UNIT + 300 + 2 * UNIT + ends;
  const onFar = letFall(far, [300, 0, 0]);
  assert.deepEqual(onFar.frames.at(-1), RODE);
  assert.equal(positionOf(onFar.b)[0], far);
  const pastFar = letFall(far + 1, [300, 0, 0]);
  assert.ok(pastFar.probe.platform(cellOf(pastFar.b, [far + 1, 15 * UNIT, 17 * UNIT])));
  assert.equal(pastFar.b.riding, null);
  assert.ok(!pastFar.frames.flat().some((e) => e.at || e.rode));
  const between = letFall(17 * UNIT + 300, [-300, 0, 0]);
  assert.deepEqual(between.frames.at(-1), RODE);
  const onStone = letFall(17 * UNIT, [-300, 0, 0], 17 * UNIT);
  assert.deepEqual(onStone.frames.at(-1), [{ at: "landed", down: -55 }]);
  assert.equal(onStone.b.riding, null);
  assert.equal(onStone.b.state, REST);
  assert.deepEqual(blockUnder(onStone.b), [17, 17, 17]);
  assert.equal(heightOf(onStone.b), table.rolling.resume);
});

test("the body landing boards a ball over a cell of the platform's run the body as drawn has not reached, its centre within the body along the run, where a probe naming the drawn body's cells alone lets it fall past", () => {
  const lane = Array.from({ length: 8 }, (_, i) => [15 + i, 15, 17]);
  const travel = [200, 0, 0];
  const x = 17 * UNIT + travel[0] + 2 * UNIT + RIDE.body.ends - 56;
  const along = letFall(x, travel, 15 * UNIT, lane);
  assert.deepEqual(
    cellOf(along.b, [x, 15 * UNIT, 17 * UNIT]),
    [20, 15, 17],
    "56 short of the far end face",
  );
  assert.equal(along.probe.solid([20, 15, 17]), false, "a cell the body as drawn has not reached");
  assert.deepEqual(along.frames.at(-1), RODE);
  assert.deepEqual(along.b.riding, { key: "rail" });
  assert.equal(positionOf(along.b)[0], x, "the centre keeps its place along the run");
  const drawn = letFall(x, travel);
  assert.equal(drawn.b.riding, null);
  assert.ok(!drawn.frames.flat().some((e) => e.at || e.rode), "no landing of any kind");
});

test("a hop under a platform's run is dropped as under a block above where its centre lies within the end landing's slack of the body along the run, wherever the body is drawn, and rises on a unit beyond the slack, or where the body is drawn over it beyond the slack", () => {
  const lane = Array.from({ length: 10 }, (_, i) => [12 + i, 17, 15]);
  const body = [
    [19, 17, 15],
    [20, 17, 15],
  ];
  const reach = RIDE.body.ends + RIDE.end.tolerance;
  const over = [17, 17, 15];
  const hop = (at, across = 0) => {
    const b = ballAt(RIDDEN, [17, 17, 17], TOP, UP);
    b.pos[0] += across;
    const probe = carried(
      lattice([17, 17, 17]),
      body,
      () => [at - 19 * UNIT, 0, 0],
      b,
      "rail",
      lane,
    );
    const events = run(b, probe, 1, PAD.cross);
    for (let f = 0; f < 60 && b.state !== REST; f++) events.push(...run(b, probe, 1, 0));
    return { events, drawnOver: probe.solid(over) };
  };
  const within = hop(17 * UNIT + reach);
  assert.equal(within.drawnOver, false, "the body as drawn is not over the ball");
  assert.deepEqual(within.events[0], { met: "ceiling" });
  assert.ok(
    within.events.some((e) => e.at === "landed"),
    "and the ball falls back and lands",
  );
  const beyond = hop(17 * UNIT + reach + 1);
  assert.deepEqual(beyond.events, [{ hopped: true }], "a unit beyond the slack, the hop runs out");
  const behind = hop(17 * UNIT + 200 - reach - 1 - UNIT, 200);
  assert.equal(behind.drawnOver, true, "the body's last block drawn over the ball, a unit beyond");
  assert.deepEqual(behind.events, [{ hopped: true }]);
});

test("the end landing takes a ball coming down on the top of a platform that runs up and down, a face along the run the body landing refuses: within the table's slack past the end face it rides, laid the rest height off the face along the run, and a unit beyond the slack it falls on and rides on the frame after", () => {
  const tower = [
    [17, 15, 17],
    [17, 15, 18],
  ];
  const travel = [0, 0, -300];
  const top = 17 * UNIT - 300 - RIDE.body.ends;
  const rest = table.rolling.resume;
  const { tolerance } = RIDE.end;
  const high = fallen(lattice(), TOP, UP, tower, travel, [17 * UNIT, 15 * UNIT, top - 400]);
  assert.deepEqual(high.frames.at(-1), RODE);
  assert.deepEqual(high.b.riding, { key: "rail" });
  assert.deepEqual(high.b.travel, travel);
  assert.equal(positionOf(high.b)[2], top - rest, "laid the rest height off the top face");
  assert.equal(heightOf(high.b), rest);
  assert.deepEqual(
    positionOf(high.b).slice(0, 2),
    [17 * UNIT, 15 * UNIT],
    "and moved on no other axis",
  );
  const edge = [17 * UNIT, 15 * UNIT, top - tolerance - 15];
  const within = fallen(lattice(), TOP, UP, tower, travel, edge, 1);
  assert.deepEqual(within.frames, [RODE], "at the slack exactly, after the frame's fall");
  assert.equal(positionOf(within.b)[2], top - rest);
  const beyond = fallen(lattice(), TOP, UP, tower, travel, [...edge.slice(0, 2), edge[2] - 1], 1);
  assert.deepEqual(beyond.frames, [[]], "a unit beyond it, nothing");
  assert.equal(beyond.b.state, FALL);
  assert.equal(beyond.b.riding, null);
  assert.deepEqual(run(beyond.b, beyond.probe, 1, 0), RODE);
  assert.equal(positionOf(beyond.b)[2], top - rest);
});

test("the end landing lays the centre the rest height off the end face along the run on either end, by the way the normal points: up the axis against the far end and down it against the near end, the cell a block under the centre along the normal naming the platform", () => {
  const travel = [-300, 0, 0];
  const at = 17 * UNIT - 300;
  const rest = table.rolling.resume;
  const farFace = at + 2 * UNIT + RIDE.body.ends;
  const up = fallen(lattice(), 1, UP, RAIL, travel, [farFace + 200, 15 * UNIT, 17 * UNIT]);
  assert.deepEqual(up.frames.at(-1), RODE);
  assert.equal(faceUnder(up.b), 1);
  assert.equal(positionOf(up.b)[0], farFace + rest);
  assert.equal(heightOf(up.b), rest);
  assert.deepEqual(blockUnder(up.b), [18, 15, 17], "the last block as drawn");
  const nearFace = at - RIDE.body.ends;
  const down = fallen(lattice(), 4, UP, RAIL, travel, [nearFace - 200, 15 * UNIT, 17 * UNIT]);
  assert.deepEqual(down.frames.at(-1), RODE);
  assert.equal(faceUnder(down.b), 4);
  assert.equal(positionOf(down.b)[0], nearFace - rest);
  assert.equal(heightOf(down.b), rest);
  assert.deepEqual(blockUnder(down.b), [16, 15, 17], "the first block as drawn");
  const tooFar = fallen(
    lattice(),
    1,
    UP,
    RAIL,
    travel,
    [farFace + rest + 16, 15 * UNIT, 17 * UNIT],
    1,
  );
  assert.deepEqual(tooFar.frames, [[]], "a unit beyond the slack, nothing");
  assert.deepEqual(run(tooFar.b, tooFar.probe, 1, 0), RODE);
  assert.equal(positionOf(tooFar.b)[0], farFace + rest);
});

/** A platform's record at (17, 12, 17), `length` blocks long, the axis word of its run `axis`, its
    run from its cell to `far`, setting off there out of the face `type`. */
const rail = (axis, type, far, length) => ({
  x: 17,
  y: 12,
  z: 17,
  kind: KIND.PLATFORM,
  type,
  f: [axis, 1, ...far, 17, 12, 17, -1, -1, -1],
  length,
});

const LIFT = rail(5, 0, [17, 12, 5], 1);

const SLED = rail(2, 3, [17, 4, 17], 2);

/** A run of a level of the start's block and the platform `record`, past its opening, with its
    ball, the platform's key and its walker, the ball let fall onto the top of the platform's
    first block until it rides it at rest unless `aboard` is off, with `blocks` laid as well. */
function railed(record, aboard = true, blocks = []) {
  const cell = [record.x, record.y, record.z];
  const live = opened(begin(level([[17, 18, 17], cell, ...blocks], [start(), record])));
  const key = cellKey(...cell);
  const [b, w] = [live.ball, live.world.walkers.get(`${key}/null`)];
  if (aboard) {
    b.pos = [w.pos[0], w.pos[1], w.pos[2] - UNIT / 2 - table.rolling.resume - 60];
    b.state = FALL;
    b.v = table.fall.start;
    assert.ok(
      until(live, 0, () => b.riding !== null, 40),
      "comes down on the platform",
    );
    frame(live, 0);
    assert.deepEqual([b.state, heightOf(b)], [REST, table.rolling.resume]);
  }
  return { live, b, key, w };
}

/** The run `r` stepped with nothing held until `holds` of its platform's walker, within a bound. */
function waited(r, holds) {
  for (let f = 0; f < 600 && !holds(r.w); f++) frame(r.live, 0);
  return r;
}

/** A hop of the run's ball, Cross pressed on its first frame, to the frame that leaves the ball
    out of the air: each event with the frame of the hop it came on. */
function hopOf(live) {
  const said = [];
  let k = 0;
  do said.push(...frame(live, ++k === 1 ? PAD.cross : 0).map((e) => [k, e]));
  while (aloft(live.ball) && k < 60);
  return said;
}

test("a hop off the top of a platform that rises under it, an end face, is left a step beyond the end landing's slack by its last row and rides the platform again on the frame its count runs out, the platform come that step nearer, laid the rest height off the face, and where the platform stops under the hop that frame's landings ride nothing, the ball falls uncarried and rides afresh on the frame after", () => {
  const [[ends]] = hopOf(railed(LIFT, false).live);
  const rest = table.rolling.resume;
  const last = rest + JUMPS.rows[ends - 1][0];
  const { tolerance } = RIDE.end;
  assert.ok(last + SPEED > tolerance && last <= tolerance, "beyond the slack by the step alone");
  const rising = railed(LIFT);
  const { key } = rising;
  const alit = [1, { alit: { key, carried: true } }];
  assert.deepEqual(hopOf(rising.live), [
    alit,
    [ends, { rode: { key, again: true } }],
    [ends, { at: "landed", again: true }],
  ]);
  assert.deepEqual([heightOf(rising.b), rising.b.carry], [rest, { key }]);
  // half a hop short of its upper end, so that it stops in mid hop
  const { live, b, w } = waited(railed(LIFT), (w) => w.pos[2] - w.low <= (ends >> 1) * SPEED);
  assert.deepEqual(hopOf(live), [
    alit,
    [ends + 1, { rode: { key } }],
    [ends + 1, { at: "landed" }],
  ]);
  assert.deepEqual([heightOf(b), b.carry, w.dwell > 0], [rest, null, true]);
});

test("a carried hop begun within a step of its platform's leading end face runs its last rows past the face, where the body test refuses it, and rides the platform again on the frame its count runs out, the platform come a step on under it: where it left along the run, with the hop's sink", () => {
  const [[ends]] = hopOf(railed(SLED, false).live);
  const { live, b, key } = railed(SLED);
  const face = SLED.y * UNIT - UNIT / 2;
  b.pos[1] = face + SPEED - 1;
  assert.deepEqual(hopOf(live), [
    [1, { alit: { key, carried: true } }],
    [ends, { rode: { key, again: true } }],
    [ends, { at: "landed", again: true }],
  ]);
  assert.equal(b.pos[1], face + SPEED - 1, "where it left along the run");
  assert.equal(heightOf(b), table.rolling.resume + JUMPS.rows[ends - 1][0]);
});

test("a carried hop begun within a step of its platform's leading end face, where the platform stops under it, ends over the cell past the run's end: on a block that stands there at rest, said as hopped, its carry let go on that frame, and with none there in a fall past the end face, uncarried", () => {
  const [[ends]] = hopOf(railed(SLED, false).live);
  const past = [17, 3, 17];
  const stopped = (blocks) => {
    // half a hop short of its far end, so that it stops in mid hop
    const r = waited(railed(SLED, true, blocks), (w) => w.pos[1] - w.low <= (ends >> 1) * SPEED);
    r.b.pos[1] = SLED.y * UNIT - UNIT / 2 + SPEED - 1;
    return { ...r, said: hopOf(r.live) };
  };
  const stood = stopped([past]);
  const alit = [1, { alit: { key: stood.key, carried: true } }];
  assert.deepEqual(stood.said, [alit, [ends, { hopped: true }]]);
  assert.deepEqual([stood.b.state, blockUnder(stood.b)], [REST, past]);
  assert.deepEqual([stood.b.riding, stood.b.carry, stood.w.dwell > 0], [null, null, true]);
  const fell = stopped([]);
  assert.deepEqual(fell.said, [alit]);
  assert.deepEqual([fell.b.state, fell.b.riding, fell.b.carry], [FALL, null, null]);
  assert.ok(fell.b.pos[1] < fell.w.pos[1] - UNIT / 2, "past the end face");
});

test("a hop's end takes no cell the probe names a platform at for a floor: over a body's first cell as drawn, its centre a unit past the end face, the hop runs out and the ball falls through the body, where rules with no ride stand it there as on stone", () => {
  const ended = (rules) => {
    const b = ballAt(rules, [16, 15, 17], TOP, UP);
    b.pos[0] = 17 * UNIT - 300 - RIDE.body.ends - 1;
    const probe = carried(lattice(), RAIL, () => [-300, 0, 0], b);
    const said = run(b, probe, 1, PAD.cross);
    for (let f = 0; f < 40 && b.state === HOP; f++) said.push(...run(b, probe, 1, 0));
    return { b, probe, said };
  };
  const stone = ended(RULES);
  assert.deepEqual([stone.said, stone.b.state], [[{ hopped: true }], REST]);
  const fell = ended(RIDDEN);
  assert.equal(fell.probe.solid([16, 15, 17]), true, "the body as drawn under the ball");
  assert.deepEqual([fell.said, fell.b.state, fell.b.v], [[], FALL, table.fall.hop]);
  assert.deepEqual(run(fell.b, fell.probe, 30, 0), [], "through the body");
});

test("a hop off the top of a platform that sinks under it is carried down with it, a step nearer its end face than the rows stand, and rides it again on the first row within the end landing's slack, as one begun on a dwell that ends in mid hop does, carried down from the frame the platform sets off", () => {
  const rest = table.rolling.resume;
  const within = (k, nearer) => rest + JUMPS.rows[k][0] - nearer <= RIDE.end.tolerance;
  const hopped = (begins) => {
    const { live, b, key, w } = waited(railed(LIFT), begins);
    const said = hopOf(live);
    const [k] = said.at(-1);
    assert.deepEqual(said, [
      [1, { alit: { key, carried: true } }],
      [k, { rode: { key, again: true } }],
      [k, { at: "landed", again: true }],
    ]);
    assert.equal(heightOf(b), rest, "laid the rest height off the end face");
    return { k, step: w.step[2] };
  };
  const sinking = hopped((w) => w.step[2] > 0);
  assert.ok(within(sinking.k, SPEED) && !within(sinking.k - 1, SPEED), `${sinking.k}`);
  const setOff = hopped((w) => w.dir[2] > 0 && w.dwell === sinking.k >> 1);
  assert.ok(within(setOff.k, 0) && !within(setOff.k - 1, 0), `${setOff.k}`);
  assert.equal(setOff.step, SPEED, "sinking by the hop's end");
});

test("a hop off a platform that runs level keeps the step ahead its first frame took where the platform stops in mid hop, and takes none where it begins on a dwell that ends in mid hop, each riding again on the row a hop off a platform that never stops rides on", () => {
  const [steady] = heldHops(travelling(SPEED), 1);
  const hopped = (begins) => {
    const { live, b, key, w } = waited(railed(SLED), begins);
    const left = b.pos[1];
    const said = hopOf(live);
    assert.deepEqual(said, [
      [1, { alit: { key, carried: true } }],
      [steady.k, { rode: { key, again: true } }],
      [steady.k, { at: "landed", again: true }],
    ]);
    return [b.pos[1] - left, w.step[1]];
  };
  const half = (steady.k >> 1) * SPEED;
  assert.deepEqual(
    hopped((w) => w.pos[1] - w.low <= half),
    [-SPEED, 0],
    "stopped, a step ahead",
  );
  assert.deepEqual(
    hopped((w) => w.dir[1] > 0 && w.dwell === steady.k >> 1),
    [0, SPEED],
    "set off, where it left",
  );
});
