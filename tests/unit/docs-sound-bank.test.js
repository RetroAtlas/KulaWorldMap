import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { docText, objects, releases } from "./fixtures.js";
import { decodeBlocks, decodeSample } from "../../public/js/viewer/adpcm.js";
import { discWord } from "../../public/js/viewer/release.js";
import { LATE, bankOf } from "../../public/js/viewer/sounds.js";
import { WAKE } from "../../public/js/viewer/ui/audio.js";

const at = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const sound = docText("docs/sound.md");
const WORDS = [
  ..."no one two three four five six seven eight nine ten".split(" "),
  ..."eleven twelve thirteen fourteen fifteen sixteen".split(" "),
];
const number = (s) => (WORDS.includes(s) ? WORDS.indexOf(s) : Number(s.replace(/,/g, "")));
// A capture is a figure where it reads as one, and a name otherwise.
const read = (s) => (Number.isNaN(number(s)) ? s : number(s));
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

// The size every sample of the banks is a whole number of, and the samples the decoder gives it.
const blockBytes = every.map((s) => s.body.length).reduce(gcd);
const blockSamples = decodeBlocks(us.samples[0].body.subarray(0, blockBytes)).pcm.length;
const blocksOf = ({ body }) =>
  Array.from({ length: body.length / blockBytes }, (_, k) =>
    body.subarray(k * blockBytes, (k + 1) * blockBytes),
  );
// A block's first byte holds its range under its filter.
const filterOf = (block) => block[0] >> 4;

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

// Each row is a figure of the bank and what the banks the build ships and their tables hold for it.
const claims = [
  [
    "samples of the US bank, its one-shots and its loops, and the block they go back to",
    [us.samples.length, shots.length, loops.length, spans(loops.map((s) => s.i)), loopBlock],
    /^Of the US bank's (\d+) samples (\d+) are one-shots and (\w+), (.+?), loop: after a loop's last block the voice goes back to block (\d+) and plays on/m,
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
    "disc whose bank is the US one",
    listed(sharing.map((d) => d.name)),
    /^The (\w+) disc's bank is the US one byte for byte\.$/m,
  ],
  [
    "count of the Japanese bank's samples",
    [listed(own.map((d) => d.name)), apart.samples.length],
    /^The (\w+) disc's bank holds (\d+) samples:/m,
  ],
  [
    "samples the Japanese bank shares with the US one",
    spans(apart.samples.filter(shared).map((s) => s.i)),
    /bank holds \d+ samples: (.+?) are the US ones byte for byte and at the same note words \("The voices" below\),/,
  ],
  [
    "sample the Japanese bank changes, against the US bank's sample at its place",
    changed.flatMap((s) => [s.i, shape(s), s.i, shape(us.samples[s.i])]),
    /, (\d+) is another sample, a (one-shot|loop) where the US disc's sample (\d+) is a (one-shot|loop),/,
  ],
  [
    "samples the Japanese bank adds",
    [spans(added.map((s) => s.i)), `${uniform(added.map(shape))}s`],
    /, and (.+?) are new, (one-shots|loops)\.$/m,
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
