import { test } from "node:test";
import assert from "node:assert/strict";
import {
  FALL,
  PAD,
  REST,
  ballAt,
  blockUnder,
  cellOf,
  heightOf,
} from "../../public/js/play/ball.js";
import { RIDDEN, TOP, UNIT, UP, carried, lattice, run, table } from "./ball-lattice.js";

/** A ball riding at rest on a one-block platform from (17, 18, 17), carried `at.travel`. */
function aboard(cells, at = { travel: [0, 0, 0] }) {
  const b = ballAt(RIDDEN, [17, 18, 17], TOP, UP);
  const probe = carried(lattice(...cells), [[17, 18, 17]], () => at.travel, b);
  b.pos = [17 * UNIT, 18 * UNIT, 17 * UNIT - 356 - 300];
  b.state = FALL;
  b.v = table.fall.start;
  for (let f = 0; f < 60 && !b.riding; f++) run(b, probe, 1, 0);
  run(b, probe, 1, 0);
  assert.deepEqual([b.riding, b.state, heightOf(b), b.left], [{ key: "rail" }, REST, 100, false]);
  return { b, probe };
}

/** `pad` once, then nothing until the ball rests: the events by frame, and the frame it fell. */
function pressed(b, probe, pad, { most = 120, each = () => {} } = {}) {
  const said = [];
  let dropped = null;
  for (let f = 1; f <= most; f++) {
    said.push(...run(b, probe, 1, f === 1 ? pad : 0).map((e) => [f, e]));
    each(f);
    if (dropped === null && b.state === FALL) dropped = f;
    if (b.state === REST) break;
  }
  return { said, dropped };
}

/** The same press from the top of a block at (17, 18, 17), heading -y, over the blocks `cells`. */
const fromBlock = (pad, ...cells) =>
  pressed(ballAt(RIDDEN, [17, 18, 17], TOP, UP), lattice([17, 18, 17], ...cells), pad);

test("a jump off a platform marks the ball as having left it and passes a block over the cell ahead with nothing said, the centre rising inside the block, landing two blocks on as a jump under no block lands, and that end landing on a block clears the mark, so the next jump is dropped under a block above as a plain jump is", () => {
  const roof = [17, 17, 15];
  const free = fromBlock(PAD.up | PAD.cross, [17, 16, 17]);
  const roofed = fromBlock(PAD.up | PAD.cross, [17, 16, 17], roof);
  assert.equal(free.dropped, null);
  assert.ok(roofed.dropped !== null, "a plain jump is dropped under the block");
  const { b, probe } = aboard([[17, 16, 17], roof, [17, 15, 15], [17, 14, 17]]);
  const marks = [];
  const inside = [];
  const off = pressed(b, probe, PAD.up | PAD.cross, {
    each: (f) => {
      marks.push(b.left);
      if (cellOf(b, b.pos).join() === roof.join()) inside.push(f);
    },
  });
  assert.deepEqual(off, { said: [[1, { alit: { key: "rail" } }], ...free.said], dropped: null });
  assert.ok(inside.length > 0, "the centre inside the block over the cell ahead");
  assert.deepEqual(marks.slice(0, -1), Array(marks.length - 1).fill(true), "marked from the leave");
  assert.deepEqual([b.state, blockUnder(b), b.left], [REST, [17, 16, 17], false]);
  const next = pressed(b, probe, PAD.up | PAD.cross);
  assert.equal(next.dropped, roofed.dropped);
  assert.deepEqual(next.said[0], roofed.said[0]);
});

test("a hop off a platform marks the ball as having left it and is dropped under a block over it on the frame a hop from a block is, the hop's test asking nothing of the mark, which stands through the drop and the ride the fall comes down on", () => {
  const roof = [17, 18, 15];
  const plain = fromBlock(PAD.cross, roof);
  assert.deepEqual(plain.said[0], [plain.dropped, { met: "ceiling" }]);
  const { b, probe } = aboard([roof]);
  const off = pressed(b, probe, PAD.cross);
  assert.equal(off.dropped, plain.dropped);
  assert.deepEqual(off.said.slice(0, 2), [
    [1, { alit: { key: "rail", carried: true } }],
    plain.said[0],
  ]);
  assert.deepEqual(off.said.at(-1)[1], { at: "landed" }, "back on the platform's body");
  assert.deepEqual([b.state, b.riding, b.left], [REST, { key: "rail" }, true]);
});

test("the mark of a platform's leave stands through every landing but a jump's end on a block: a landing in the arc's last rows, a landing on a platform, a bounce off a wall, a hop carried back onto its platform, a hop's end and the fall after a failed end landing, and a jump after that last passes a block over the cell ahead", () => {
  const free = fromBlock(PAD.up | PAD.cross, [17, 16, 17]);
  const [end] = free.said.at(-1);

  const high = aboard([[17, 16, 16]]);
  high.b.long = table.jump.arm;
  const caught = pressed(high.b, high.probe, PAD.up | PAD.cross);
  assert.deepEqual(caught.said.at(-1)[1], { at: "landed", down: 0 });
  assert.ok(caught.said.at(-1)[0] < end, "in the arc's last rows");
  assert.deepEqual([blockUnder(high.b), high.b.left], [[17, 16, 16], true]);

  const at = { travel: [0, 0, 0] };
  const moved = aboard([], at);
  run(moved.b, moved.probe, 1, PAD.up | PAD.cross);
  at.travel = [0, -2 * UNIT, 0];
  const boarded = pressed(moved.b, moved.probe, 0);
  assert.deepEqual(boarded.said.at(-2)[1], { rode: { key: "rail" } });
  assert.deepEqual([blockUnder(moved.b), moved.b.left], [[17, 16, 17], true]);

  const walled = aboard([[17, 17, 16]]);
  const bounced = pressed(walled.b, walled.probe, PAD.up | PAD.cross);
  assert.ok(bounced.said.some(([, e]) => e.met === "wall"));
  assert.deepEqual([walled.b.riding, walled.b.left], [{ key: "rail" }, true]);

  const hopped = aboard([]);
  const hop = pressed(hopped.b, hopped.probe, PAD.cross);
  assert.deepEqual(hop.said.at(-1)[1], { at: "landed", again: true }, "carried back onto it");
  assert.deepEqual([hopped.b.riding, hopped.b.left], [{ key: "rail" }, true]);
  const marked = ballAt(RIDDEN, [17, 18, 17], TOP, UP);
  marked.left = true;
  const ended = pressed(marked, lattice([17, 18, 17]), PAD.cross);
  assert.deepEqual(ended.said.at(-1)[1], { hopped: true });
  assert.equal(marked.left, true, "a hop's end on a block");

  const roof = [17, 15, 16];
  const low = aboard([[17, 16, 18], roof, [17, 14, 18]]);
  const fell = pressed(low.b, low.probe, PAD.up | PAD.cross);
  assert.equal(fell.dropped, end, "the end landing failed");
  assert.deepEqual([blockUnder(low.b), low.b.left], [[17, 16, 18], true]);
  const under = pressed(low.b, low.probe, PAD.up | PAD.cross);
  assert.deepEqual(under, { said: [[end, { at: "landed", down: 0 }]], dropped: null });
  assert.deepEqual([blockUnder(low.b), low.b.left], [[17, 14, 18], false]);
});
