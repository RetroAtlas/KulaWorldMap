import { test } from "node:test";
import assert from "node:assert/strict";
import { objects } from "./fixtures.js";
import {
  FLOOR,
  FULL,
  DOWN,
  SAMPLE,
  depthOf,
  responseAt,
  responseOf,
  ring,
} from "../../public/js/viewer/reverb.js";

const hall = objects.motion.sound.reverb;
const r = hall.registers;
// a register's unit in samples, and a volume as a fraction of full scale
const PER = hall.unit / SAMPLE;
const of = (name) => r[name] / FULL;
const TURN = hall.area / SAMPLE;
const SPU = objects.motion.sound.rate;
const response = responseOf(hall, SPU);
const [ll, lr, rl, rr] = response.channels;
const first = (c) => c.findIndex((v) => v !== 0);
// the reflection each comb tap reads, where the left's tap first sounds and the input's share there
const READS = { 1: "SAME", 2: "SAME", 3: "DIFF", 4: "DIFF" };
const onset = (tap) => (r[`mL${READS[tap]}`] - r[`mLCOMB${tap}`]) * PER;
const share = (tap) => of("vLIN") * of("vIIR") * of(`vCOMB${tap}`) * of("vAPF1") * of("vAPF2");

test("the hall's response is true stereo at the reverb's own rate, four channels of one length: left to left, left to right, right to left and right to right", () => {
  assert.equal(response.rate * DOWN, SPU);
  assert.equal(response.channels.length, 4);
  assert.equal(new Set(response.channels.map((c) => c.length)).size, 1);
});

test("each side's first sound comes the nearest comb tap's distance under the reflection it reads after its input, and the other side's waits on the reflection across first", () => {
  const near = (side) =>
    Math.min(
      r[`m${side}SAME`] - r[`m${side}COMB1`],
      r[`m${side}SAME`] - r[`m${side}COMB2`],
      r[`m${side}DIFF`] - r[`m${side}COMB3`],
      r[`m${side}DIFF`] - r[`m${side}COMB4`],
    );
  const across = (from, to) =>
    r[`m${from}DIFF`] -
    r[`d${from}DIFF`] +
    Math.min(r[`m${to}DIFF`] - r[`m${to}COMB3`], r[`m${to}DIFF`] - r[`m${to}COMB4`]);
  assert.deepEqual(
    [first(ll), first(rr), first(lr), first(rl)],
    [near("L"), near("R"), across("L", "R"), across("R", "L")].map((units) => units * PER),
  );
});

test("the first sound is the input through the reflection's low-pass, its comb tap and both all-pass filters, each taking its own volume's share", () => {
  assert.ok(Math.abs(ll[first(ll)] - share(1)) < 1e-7);
});

test("each later comb tap's first sound comes out of nothing its own distance under the reflection it reads, the input through the low-pass and both all-pass filters at that tap's own volume's share, a volume under nothing turning it over", () => {
  for (const tap of [2, 3, 4]) {
    assert.equal(ll[onset(tap) - 1], 0, `before comb tap ${tap}`);
    assert.ok(Math.abs(ll[onset(tap)] - share(tap)) < 1e-7, `comb tap ${tap}`);
  }
});

test("a pass on, a comb tap's first sound stands at what the reflection's low-pass keeps of the pass before, all but the low-pass's own share, on the same-side reflection and on the different-side reflection", () => {
  for (const tap of [1, 3]) {
    const kept = ll[onset(tap) + 1] / ll[onset(tap)];
    assert.ok(Math.abs(kept - (1 - of("vIIR"))) < 1e-6, `${READS[tap]} ${kept}`);
  }
});

test("a round of the same-side reflection on, the first sound comes back at the wall's share of the low-pass's, the hall's decay", () => {
  const round = (r.mLSAME - r.dLSAME) * PER;
  const back = ll[first(ll) + round] / ll[first(ll)];
  assert.ok(Math.abs(back - of("vWALL") * of("vIIR")) < 1e-6, `${back}`);
});

test("the response ends after its last sample at the floor of a 16-bit step, and a turn of the ring run past its end gives nothing at the floor", () => {
  const end = ll.length;
  assert.ok(response.channels.some((c) => Math.abs(c[end - 1]) >= FLOOR));
  for (const impulse of [
    [1, 0],
    [0, 1],
  ])
    for (const side of ring(hall, impulse, end + TURN))
      assert.ok(side.slice(end).every((v) => Math.abs(v) < FLOOR));
});

test("the ring holds what it writes to 16 bits, so an impulse past what a reflection can hold comes out the same however loud", () => {
  const at = first(ll) + 1;
  const [loud] = ring(hall, [4, 0], at);
  const [louder] = ring(hall, [8, 0], at);
  const [unit] = ring(hall, [1, 0], at);
  assert.equal(loud[at - 1], louder[at - 1]);
  assert.ok(Math.abs(loud[at - 1]) < 4 * Math.abs(unit[at - 1]));
});

test("at the SPU's own rate every other sample of the response is its own at half, a convolution at twice its rate keeping the hall's level", () => {
  const spu = responseAt(response, SPU);
  spu.forEach((c, k) => {
    assert.equal(c.length, 2 * response.channels[k].length);
    response.channels[k].forEach((v, n) => assert.equal(c[2 * n], v / 2));
  });
  const sum = (c) => c.reduce((a, v) => a + v, 0);
  spu.forEach((c, k) =>
    assert.ok(Math.abs(sum(c) - sum(response.channels[k])) < 1e-3 * Math.abs(sum(c))),
  );
});

// a response of one sample alone at `at`, taken to the SPU's own rate
const LENGTH = 48;
const alone = (at) => {
  const c = new Float32Array(LENGTH);
  c[at] = 1;
  return responseAt({ rate: SPU / DOWN, channels: [c] }, SPU)[0];
};

test("at the SPU's own rate each sample of the response lays the same taps either side of itself wherever it stands, the first and the last among them, and nothing past their reach", () => {
  const [middle, last] = [LENGTH / 2, LENGTH - 1];
  const mid = alone(middle);
  const reach = mid.findLastIndex((v) => v !== 0) - 2 * middle;
  assert.ok(reach > 1 && reach < middle);
  assert.equal(
    mid.findIndex((v) => v !== 0),
    2 * middle - reach,
  );
  const [opening, closing] = [alone(0), alone(last)];
  for (let d = 0; d <= reach; d++) {
    assert.equal(mid[2 * middle - d], mid[2 * middle + d], `${d} either side`);
    assert.equal(opening[d], mid[2 * middle + d], `${d} after the first`);
    assert.equal(closing[2 * last - d], mid[2 * middle - d], `${d} before the last`);
  }
  assert.equal(closing[2 * last + 1], mid[2 * middle + 1]);
  assert.ok(opening.slice(reach + 1).every((v) => v === 0));
  assert.ok(closing.slice(0, 2 * last - reach).every((v) => v === 0));
});

test("at the SPU's own rate a sample with nothing either side of it as far as the taps reach comes out as psx-spx's taps over full scale, each in its place, the sample at half in their middle", () => {
  const taps = [
    -0x0001, 0x0000, 0x0002, 0x0000, -0x000a, 0x0000, 0x0023, 0x0000, -0x0067, 0x0000, 0x010a,
    0x0000, -0x0268, 0x0000, 0x0534, 0x0000, -0x0b90, 0x0000, 0x2806, 0x4000, 0x2806, 0x0000,
    -0x0b90, 0x0000, 0x0534, 0x0000, -0x0268, 0x0000, 0x010a, 0x0000, -0x0067, 0x0000, 0x0023,
    0x0000, -0x000a, 0x0000, 0x0002, 0x0000, -0x0001,
  ];
  const middle = LENGTH / 2;
  const reach = (taps.length - 1) / 2;
  const laid = alone(middle).subarray(2 * middle - reach, 2 * middle + reach + 1);
  assert.deepEqual(
    Array.from(laid, (v) => v * FULL),
    taps,
  );
});

test("at another rate the response follows the SPU rate's linearly, each sample taken by the rates' ratio", () => {
  const spu = responseAt(response, SPU);
  const twice = responseAt(response, 2 * SPU);
  twice.forEach((c, k) => {
    const s = spu[k];
    for (let m = 0; m + 1 < s.length; m += 997) {
      assert.ok(Math.abs(c[2 * m] - s[m] / 2) < 1e-9);
      assert.ok(Math.abs(c[2 * m + 1] - (s[m] + s[m + 1]) / 4) < 1e-7);
    }
  });
});

test("the depth is the hall's output volume as a gain of full scale", () => {
  assert.equal(depthOf(hall), hall.depth / FULL);
});
