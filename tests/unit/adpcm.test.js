import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { objects, releases } from "./fixtures.js";
import { decodeBlocks, decodeSample, parseBank, shapeOf } from "../../public/js/viewer/adpcm.js";

// Blocks the Python decoder ran, every byte and sample an integer, so the port is held to it.
const { runs, banks, samples } = JSON.parse(
  readFileSync(fileURLToPath(new URL("../fixtures/adpcm-vectors.json", import.meta.url)), "utf8"),
);
const BLOCK = 16;
const FULL = 32768;
const at = (path) => fileURLToPath(new URL(`../../public/${path}`, import.meta.url));
const shipped = [
  ...new Set(releases.map((r) => (r.objects.motion.sound ?? objects.motion.sound).bank)),
];

/** A bank of the samples given, each at the note word given, and its pairs. */
function laid(bodies, notes = bodies.map(() => 0x1900)) {
  const head = 4 + 8 * bodies.length;
  const bytes = new Uint8Array(head + bodies.reduce((n, b) => n + b.length, 0));
  const view = new DataView(bytes.buffer);
  view.setUint32(0, bodies.length, true);
  let off = head;
  bodies.forEach((b, i) => {
    view.setUint32(4 + 8 * i, off, true);
    view.setUint32(8 + 8 * i, notes[i], true);
    bytes.set(b, off);
    off += b.length;
  });
  return bytes;
}
const sample = (name) => Uint8Array.from(samples.find((s) => s.name.startsWith(name)).bytes);
const withPair = (bytes, i, offset, note) => {
  const out = bytes.slice();
  const view = new DataView(out.buffer);
  if (offset !== undefined) view.setUint32(4 + 8 * i, offset, true);
  if (note !== undefined) view.setUint32(8 + 8 * i, note, true);
  return out;
};
const flagged = (body, k, flag) => {
  const out = body.slice();
  out[k * BLOCK + 1] = flag;
  return out;
};

test("every run of blocks decodes from its history to the samples and the history the Python decoder gives, every range and filter, the floors, the clamp and the history from block to block among them", () => {
  assert.ok(runs.length >= 20);
  for (const run of runs) {
    const { pcm, old, older } = decodeBlocks(Uint8Array.from(run.bytes), ...run.history);
    assert.deepEqual([...pcm], run.pcm, run.name);
    assert.deepEqual([old, older], run.left, run.name);
  }
});

test("a bank's header reads as the Python reader reads it, each sample its first byte, the byte after its last and its note word", () => {
  for (const bank of banks)
    assert.deepEqual(
      parseBank(Uint8Array.from(bank.bytes)).map(({ at, end, note }) => [at, end, note]),
      bank.samples,
      bank.name,
    );
});

test("a sample decodes as the Python decoder plays it, a one-shot through its last block heard and a loop's first pass then a repeat from the history it leaves, with where the repeat begins and ends", () => {
  for (const s of samples) {
    const { pcm, loop } = decodeSample(Uint8Array.from(s.bytes));
    assert.deepEqual(
      Array.from(pcm, (v) => v * FULL),
      s.pcm,
      s.name,
    );
    assert.deepEqual(loop && [loop.start, loop.end], s.loop, s.name);
  }
  assert.equal(samples.filter((s) => s.loop).length, 1);
});

test("a bank too short for its count, counting nothing or whose pairs run past it is refused", () => {
  assert.throws(() => parseBank(new Uint8Array(3)), /too few for its count/);
  assert.throws(() => parseBank(new Uint8Array(4)), /counts no samples/);
  assert.throws(
    () => parseBank(Uint8Array.of(3, 0, 0, 0, ...new Array(8).fill(0))),
    /past its end/,
  );
});

test("a sample opening anywhere but after the one before it, inside the bank, or a first not where the pairs end, is refused", () => {
  const body = sample("a one-shot");
  const bank = laid([body, body, body]);
  assert.throws(() => parseBank(withPair(bank, 0, 36)), /sample 0 opens at 36/);
  assert.throws(() => parseBank(withPair(bank, 2, 28 + body.length)), /sample 2 opens before/);
  assert.throws(() => parseBank(withPair(bank, 2, bank.length)), /sample 2 opens past/);
});

test("a sample that is not whole blocks, or whose note word sets bit 15, is refused", () => {
  const body = sample("a one-shot");
  assert.throws(() => parseBank(laid([Uint8Array.of(...body, 0)])), /not a whole number of blocks/);
  assert.throws(() => parseBank(laid([body], [0x8000])), /note word is 32768/);
  assert.equal(parseBank(laid([body], [0x7fff]))[0].note, 0x7fff);
});

test("a sample out of its shape is refused, decoded or read for its shape alone, naming the first block that does not hold", () => {
  const shot = sample("a one-shot");
  const loop = sample("a loop");
  const header = (body, k, byte) => {
    const out = body.slice();
    out[k * BLOCK] = byte;
    return out;
  };
  const cases = [
    [header(shot, 0, 0x01), /block 0 is not nothing/],
    [header(shot, 1, 0x50), /block 1 names filter 5/],
    [header(shot, 1, 0x0d), /block 1 names range 13/],
    [flagged(shot, 1, 8), /block 1 is flagged 8/],
    [flagged(shot, 3, 0), /block 3 ends neither/],
    [flagged(shot, 2, 3), /block 2 is the one-shot's last heard/],
    [flagged(shot, 1, 1), /block 1 ends the sample early/],
    [flagged(loop, 1, 2), /block 1 does not start the loop/],
    [flagged(loop, 2, 3), /block 2 ends the sample early/],
    [flagged(loop, 2, 6), /block 2 starts the loop past block 1/],
    [shot.subarray(0, 17), /not whole blocks/],
  ];
  for (const [body, error] of cases) {
    assert.throws(() => decodeSample(body), error);
    assert.throws(() => shapeOf(body), error);
  }
});

test("a loop whose repeat would leave another history than its first pass is refused", () => {
  const loop = sample("a loop");
  const last = loop.slice();
  // a last block that reads the history ends a repeat elsewhere
  last[3 * BLOCK] = 0x16;
  assert.throws(() => decodeSample(last), /repeat leaves another history/);
});

test("a loop whose repeat would leave one word of its first pass's history otherwise, the last sample alone or the one before it alone, is refused", () => {
  // a loop of two blocks of nothing under the filters given but for the last block's last byte
  const looping = (a, b, tail) => {
    const body = new Uint8Array(3 * BLOCK);
    body.set([a << 4, 6], BLOCK);
    body.set([b << 4, 3], 2 * BLOCK);
    body[3 * BLOCK - 1] = tail;
    return body;
  };
  const cases = [
    [looping(3, 2, 0x78), [false, true]],
    [looping(1, 1, 0x80), [true, false]],
  ];
  for (const [body, same] of cases) {
    const first = decodeBlocks(body);
    const repeat = decodeBlocks(body.subarray(BLOCK), first.old, first.older);
    assert.deepEqual([repeat.old === first.old, repeat.older === first.older], same);
    assert.throws(() => decodeSample(body), /repeat leaves another history/, `${same}`);
  }
});

test("a release's sound table ships each sample of the bank it names as a voice plays it: its note word, the samples through its last block heard and, for a loop, where its repeat goes back to", () => {
  for (const r of releases) {
    const sound = r.objects.motion.sound ?? objects.motion.sound;
    const bytes = new Uint8Array(readFileSync(at(sound.bank)));
    const parsed = parseBank(bytes);
    assert.equal(sound.samples.length, parsed.length, r.id);
    for (const [i, { at: from, end, note }] of parsed.entries()) {
      const { pcm, loop } = decodeSample(bytes.subarray(from, end));
      const s = sound.samples[i];
      const where = `${r.id} sample ${i}`;
      assert.equal(s.note, note, where);
      assert.equal(s.heard, loop ? loop.start : pcm.length, where);
      assert.equal(s.loop === null, loop === null, where);
      if (loop) assert.equal(loop.end - loop.start, s.heard - s.loop, where);
    }
  }
});

test("a sample's shape, read off its blocks undecoded, is the one its release's table ships for it", () => {
  for (const r of releases) {
    const sound = r.objects.motion.sound ?? objects.motion.sound;
    const bytes = new Uint8Array(readFileSync(at(sound.bank)));
    for (const [i, { at: from, end }] of parseBank(bytes).entries())
      assert.deepEqual(
        shapeOf(bytes.subarray(from, end)),
        { heard: sound.samples[i].heard, loop: sound.samples[i].loop },
        `${r.id} sample ${i}`,
      );
  }
});

test("every bank a release plays reads whole, every sample of it decoding as its shape has it", () => {
  assert.deepEqual(shipped.sort(), ["sfx/HIRO.sfx", "sfx/jp/HIRO.sfx"]);
  for (const path of shipped) {
    const bytes = new Uint8Array(readFileSync(at(path)));
    const parsed = parseBank(bytes);
    assert.ok(parsed.length > 30, path);
    for (const [i, { at: from, end }] of parsed.entries())
      assert.doesNotThrow(() => decodeSample(bytes.subarray(from, end)), `${path} sample ${i}`);
  }
});
