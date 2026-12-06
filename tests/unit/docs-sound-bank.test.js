import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { objects, releases } from "./fixtures.js";
import { decodeBlocks, decodeSample } from "../../public/js/viewer/adpcm.js";
import { discWord } from "../../public/js/viewer/release.js";
import { LATE, bankOf } from "../../public/js/viewer/sounds.js";
import { WAKE } from "../../public/js/viewer/ui/audio.js";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const sound = readFileSync(at("docs/sound.md"), "utf8");
const WORDS = [
  ..."no one two three four five six seven eight nine ten".split(" "),
  ..."eleven twelve thirteen fourteen fifteen sixteen".split(" "),
];
const number = (s) => (WORDS.includes(s) ? WORDS.indexOf(s) : Number(s.replace(/,/g, "")));
// A capture is a figure where it reads as one, and a name otherwise.
const read = (s) => (Number.isNaN(number(s)) ? s : number(s));
const hex = (n) => `0x${n.toString(16).padStart(4, "0")}`;
const listed = (xs) => (xs.length < 2 ? `${xs}` : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
// A list of samples as the docs give one, a run of three or more as its ends.
const spans = (ns) => {
  const runs = [];
  for (const n of ns) {
    if (runs.length && n === runs.at(-1).at(-1) + 1) runs.at(-1).push(n);
    else runs.push([n]);
  }
  return listed(runs.flatMap((run) => (run.length > 2 ? [`${run[0]} to ${run.at(-1)}`] : run)));
};
const uniform = (xs) => (xs.every((x) => x === xs[0]) ? xs[0] : null);
const span = (xs) => [Math.min, Math.max].map((pick) => xs.reduce((a, b) => pick(a, b)));
const gcd = (a, b) => (b ? gcd(b, a % b) : a);

const discs = releases.map((r) => {
  const table = r.objects.motion.sound ?? objects.motion.sound;
  const bytes = new Uint8Array(readFileSync(at(`public/${table.bank}`)));
  const samples = bankOf(bytes, table).map((s, i) => ({
    ...s,
    ...table.samples[i],
    i,
    body: bytes.subarray(s.at, s.end),
  }));
  return { name: discWord(r.id), table, bytes, samples };
});
const [us] = discs;
const sharing = discs.filter((d) => d !== us && d.table.bank === us.table.bank);
const own = discs.filter((d) => d.table.bank !== us.table.bank);
const [apart] = own;
const every = [us, ...own].flatMap((d) => d.samples);
const { pitch, tag, rate } = us.table;

// The size every sample of the banks is a whole number of, and the samples the decoder gives it.
const blockBytes = every.map((s) => s.body.length).reduce(gcd);
const blockSamples = decodeBlocks(us.samples[0].body.subarray(0, blockBytes)).pcm.length;
const blocksOf = ({ body }) =>
  Array.from({ length: body.length / blockBytes }, (_, k) =>
    body.subarray(k * blockBytes, (k + 1) * blockBytes),
  );
const blocks = every.flatMap(blocksOf);
// A block's first byte holds its range under its filter, and its second its flags.
const rangeOf = (block) => block[0] & 15;
const filterOf = (block) => block[0] >> 4;
const flagsOf = (s) => blocksOf(s).map((block) => block[1]);
const flagAt = (ss, k) => uniform(ss.map((s) => flagsOf(s).at(k)));
const [opening] = span(every.map((s) => s.body.findIndex((b) => b !== 0)));
const silence = decodeBlocks(us.samples[0].body.subarray(0, opening));
const silent = !silence.pcm.some((v) => v) && !silence.old && !silence.older;

const shape = (s) => (s.loop === null ? "one-shot" : "loop");
const shots = us.samples.filter((s) => s.loop === null);
const loops = us.samples.filter((s) => s.loop !== null);
const loopBlock = uniform(loops.map((s) => s.loop / blockSamples));
const loopFilter = (s) => filterOf(blocksOf(s)[loopBlock]);
// Whether a loop's repeat decodes the block it goes back to otherwise than its first pass does.
const differs = (s) => {
  const { pcm, loop } = decodeSample(s.body);
  return pcm.subarray(s.loop, s.loop + blockSamples).some((v, i) => v !== pcm[loop.start + i]);
};
const turned = loops.filter(differs);
const alike = loops.filter((s) => !turned.includes(s));
const notes = [...new Set(us.samples.map((s) => s.note))].sort((a, b) => a - b);
const underSwitch = every.every((s) => s.note < pitch.switch);
// The rate equal temperament gives a note word, its high byte a semitone, and how far under it
// the voice of the disc that shares the US bank plays the word.
const tempered = (n) => rate * 2 ** ((n - pitch.sample) / (12 << 8));
const { notes: pitches } = sharing[0].table.pitch;
const voiced = (n) => (rate * pitches[n >> 8]) / pitches[pitch.sample >> 8];
const under = (n) => tempered(n) - voiced(n);
const widest = notes.reduce((a, b) => (under(b) > under(a) ? b : a));

const shared = (s) => {
  const mine = us.samples[s.i];
  return (
    mine !== undefined &&
    mine.note === s.note &&
    mine.body.length === s.body.length &&
    mine.body.every((b, k) => b === s.body[k])
  );
};
const changed = apart.samples.filter((s) => s.i < us.samples.length && !shared(s));
const added = apart.samples.filter((s) => s.i >= us.samples.length);
const sized = (s) => [shape(s), s.body.length / blockBytes, s.note];
const ahead = (s) => flagsOf(s).slice(0, -2);
const marked = apart.samples.filter((s) => s.loop === null && ahead(s).some((flag) => flag));
const marks = marked.flatMap((s) => ahead(s).flatMap((flag, k) => (flag ? [{ flag, k }] : [])));

// Each row is a figure of the bank and what the banks the build ships and their tables hold for it.
const claims = [
  [
    "size of the US bank",
    us.bytes.length,
    /^`\/HIRO\/HIRO\.SFX` is the one file of its kind on the disc, ([\d,]+) bytes\.$/m,
  ],
  [
    "count of the US bank's samples and where the first opens",
    [us.samples.length, us.samples[0].at],
    /^It opens with a little-endian `u32` count, (\d+), then a pair of `u32` for each sample, .*?: the first opens where the pairs end, at (\d+),/m,
  ],
  [
    "size of a block, the ranges and the filters the blocks name and the samples a block holds",
    [blockBytes, ...span(blocks.map(rangeOf)), ...span(blocks.map(filterOf)), blockSamples],
    /^A sample is SPU ADPCM, a run of (\d+)-byte blocks: a header byte whose low nibble is the range, (\d+) to (\d+), and whose high nibble is the filter, (\d+) to (\d+), a flag byte, and \w+ bytes of (\d+) four-bit samples/m,
  ],
  [
    "count of the bits the blocks' flags set",
    32 - Math.clz32(blocks.reduce((set, block) => set | block[1], 0)),
    /and no block sets a bit above the (\w+)\.$/m,
  ],
  [
    "block of nothing every sample opens on and the samples it decodes to",
    [opening, silent ? silence.pcm.length : null],
    /^Every sample opens on a block of (\w+) bytes of nothing, which decodes to (\d+) samples of nothing and leaves the history at nothing,/m,
  ],
  [
    "one-shots of the US bank and the flags they end on",
    [
      shots.length,
      us.samples.length,
      flagAt(shots, -2),
      flagAt(shots, -1),
      uniform(shots.flatMap(ahead)),
    ],
    /^(\d+) of the (\d+) samples are one-shots, which end on two blocks: one flagged (\d+), .*?, and a last one flagged (\d+), .*?; every block before them is flagged (\d+)\.$/m,
  ],
  [
    "loops of the US bank, the block they go back to and their flags",
    [
      loops.length,
      spans(loops.map((s) => s.i)),
      loopBlock,
      flagAt(loops, loopBlock),
      flagAt(loops, -1),
      uniform(loops.flatMap((s) => flagsOf(s).slice(loopBlock + 1, -1))),
      loopBlock,
    ],
    /^The other (\w+), (.+?), loop: block (\d+) is flagged (\d+), a loop's start with repeat, the last block (\d+), end and repeat, and every block between (\d+), repeat alone, so after the last block the voice goes back to block (\d+) and plays on/m,
  ],
  [
    "loops whose repeat decodes otherwise than their first pass, by the filter of the block they go back to",
    [
      loopBlock,
      uniform(alike.map(loopFilter)),
      turned.filter(loopFilter).length,
      loops.length,
      uniform(alike.map((s) => s.i)),
    ],
    /where block (\d+)'s filter is not (\d+), in (\w+) of the (\w+), all but (\d+), the repeat's first samples come out otherwise than the first pass's samples\.$/m,
  ],
  [
    "bound of the note words, its bit and the sample note",
    [underSwitch ? pitch.switch : null, Math.log2(pitch.switch), pitch.sample],
    /^The note word is the note a sample plays at, its high byte a semitone, and is under (0x[0-9a-f]+) on every sample: the loader plays a word with bit (\d+) clear against a sample note of (0x[0-9a-f]+),/m,
  ],
  [
    "note words of the US bank",
    notes.every((n) => n % tag.step === 0) ? listed(notes.map(hex)) : null,
    /^The US bank's words are (.+?), whole semitones,/m,
  ],
  [
    "rate and sample note the WAVs' rate is taken from",
    [rate, pitch.sample],
    /at its note's rate by equal temperament, ([\d,]+) × 2\^\(\(n − (0x[0-9a-f]+)\) \/ \d+\) Hz/,
  ],
  [
    "widest gap of the PAL voice under the rate the WAVs are written at, the word it falls at and the word with none",
    [
      listed(sharing.map((d) => d.name)),
      uniform(notes.filter((n) => under(n) <= 0)),
      Math.round(under(widest)),
      Math.round((1000 * under(widest)) / tempered(widest)) / 10,
      widest,
    ],
    /^On the (\w+) disc the voice plays every word of the bank but (0x[0-9a-f]+) slower than that, by up to (\d+) Hz, ([\d.]+)%, at (0x[0-9a-f]+) /m,
  ],
  [
    "disc whose bank is the US one",
    listed(sharing.map((d) => d.name)),
    /^The (\w+) disc's bank is the US one byte for byte\.$/m,
  ],
  [
    "size of the Japanese bank, its count and where its first sample opens",
    [listed(own.map((d) => d.name)), apart.bytes.length, apart.samples.length, apart.samples[0].at],
    /^The (\w+) disc's bank is ([\d,]+) bytes and holds (\d+) samples, the first opening at (\d+):/m,
  ],
  [
    "samples the Japanese bank shares with the US one",
    spans(apart.samples.filter(shared).map((s) => s.i)),
    /the first opening at \d+: (.+?) are the US ones byte for byte and at the same note words,/,
  ],
  [
    "sample the Japanese bank changes, against the US bank's sample at its place",
    changed.flatMap((s) => [s.i, ...sized(s), s.i, ...sized(us.samples[s.i])]),
    /, (\d+) is another sample, a (one-shot|loop) of (\d+) blocks at (0x[0-9a-f]{4}), .*?, where the US disc's sample (\d+) is a (one-shot|loop) of (\d+) blocks at (0x[0-9a-f]{4}),/,
  ],
  [
    "samples the Japanese bank adds",
    [
      spans(added.map((s) => s.i)),
      `${uniform(added.map(shape))}s`,
      uniform(added.map((s) => s.note)),
    ],
    /, and (.+?) are new, (one-shots|loops) at (0x[0-9a-f]{4}),/,
  ],
  [
    "one-shots that set a flag ahead of the blocks they end on",
    [
      spans(marked.map((s) => s.i)),
      uniform(marks.map(({ flag }) => flag)),
      uniform(marks.map(({ k }) => k)),
      flagAt(marked, -2),
      flagAt(marked, -1),
    ],
    /^Samples (.+?) set flag (\d+), a loop's start alone, on block (\d+), which changes nothing they play, since they end on the (\d+) and the (\d+) of a one-shot\.$/m,
  ],
  [
    "count of the banks whose note words leave the switch's bit clear",
    underSwitch ? discs.length : null,
    /; no word of the (\w+) banks sets the bit\.$/m,
  ],
  [
    "flag of the block a one-shot falls silent at",
    flagAt(shots, -2),
    /and a one-shot falls silent at its block flagged (\d+) alone/,
  ],
  [
    "paths the build ships the banks at",
    [`public/${us.table.bank}`, listed(own.map((d) => d.name)), `public/${apart.table.bank}`],
    /: the US disc's bank at `([^`]+)`, .*?, the (\w+) disc's bank at `([^`]+)`,/,
  ],
  [
    "disc whose table names the US file",
    listed(sharing.map((d) => d.name)),
    /as `sound\.bank`, a path under `public\/`, the (\w+) disc's naming the US file,/,
  ],
];

for (const [what, value, pattern] of claims) {
  test(`sound.md's ${what} is what the shipped banks and their tables hold`, () => {
    const m = pattern.exec(sound);
    assert.ok(m, `sound.md has no sentence matching ${pattern}`);
    assert.deepEqual(m.slice(1).map(read), [].concat(value));
  });
}

test("sound.md's wait of a pick's sound on its bank is the one the page drops the sound after", () => {
  const m = /that cannot start within (\w+) a second/.exec(sound);
  assert.ok(m, "sound.md has no sentence on a sound that cannot start in time");
  assert.equal({ half: 1000 / 2 }[m[1]], LATE);
});

test("sound.md's seconds a press is given to run the context in are the ones the page counts the context as waking for", () => {
  const m = /the browser refuses or (\w+) seconds have passed/.exec(sound);
  assert.ok(m, "sound.md has no sentence on how long a context is waking");
  assert.equal(WORDS.indexOf(m[1]) * 1000, WAKE);
});
