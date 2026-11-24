import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { objects, releases } from "./fixtures.js";
import { KIND, TYPE } from "../../public/js/format/lattice.js";

const sound = readFileSync(fileURLToPath(new URL("../../docs/sound.md", import.meta.url)), "utf8");
const number = (s) => Number(s.replace(/,/g, "").replace("\u2212", "-"));
const list = (s) => s.split(/, | and /);
const WORDS = { one: 1, two: 2, three: 3 };
const base = objects.motion.sound;
const [, pal, japanese] = releases.map((r) => ({ ...base, ...r.objects.motion.sound }));
const line = (pattern, what) => {
  const m = pattern.exec(sound);
  assert.ok(m, `sound.md has no line on ${what} matching ${pattern}`);
  return m.slice(1);
};
const [rate, unit] = line(
  /^A sample plays at ([\d,]+) Hz times its pitch over (\d+),/m,
  "a pitch's rate",
).map(number);
const hertz = (pitch) => (rate * pitch) / unit;
const pitchOf = (table, word) => table.pitch.notes[word >> 8];

test("sound.md's pitch of a note on the sample note is what every disc's table ships at the sample note's high byte", () => {
  for (const table of [base, pal, japanese])
    assert.equal(table.pitch.notes[table.pitch.sample >> 8], unit);
});

test("sound.md's line on the US bank's words gives the pitches the US and the PAL tables ship for them and the rates they play at", () => {
  const [words, us, usHz, eu, euHz] = line(
    /^The US bank's words are (.+?), whole semitones, at pitches of ((?:\d+, )*\d+ and \d+), ((?:[\d,.]+, )*[\d,.]+ and [\d,.]+) Hz; the PAL disc plays the same words at ((?:\d+, )*\d+ and \d+), ((?:[\d,.]+, )*[\d,.]+ and [\d,.]+) Hz\.$/m,
    "the US bank's words",
  ).map(list);
  const notes = words.map((w) => Number.parseInt(w, 16));
  assert.ok(notes.every((n) => n % 256 === 0));
  for (const [table, pitches, rates] of [
    [base, us, usHz],
    [pal, eu, euHz],
  ]) {
    assert.deepEqual(
      pitches.map(number),
      notes.map((n) => pitchOf(table, n)),
    );
    assert.deepEqual(
      rates.map(number),
      notes.map((n) => Number(hertz(pitchOf(table, n)).toFixed(1))),
    );
  }
});

test("sound.md's line on the Japanese bank gives the pitches and the rates the Japanese table ships for its two new note words", () => {
  const [first, firstPitch, firstHz, second, secondPitch, secondHz] = line(
    /a one-shot of \d+ blocks at (0x[0-9a-f]{4}), a pitch of (\d+), ([\d,]+) Hz, where the US disc's 28 is a loop .*? one-shots at (0x[0-9a-f]{4}), a pitch of (\d+), ([\d,]+) Hz\.$/m,
    "the Japanese bank",
  );
  for (const [word, pitch, hz] of [
    [first, firstPitch, firstHz],
    [second, secondPitch, secondHz],
  ]) {
    assert.equal(number(pitch), pitchOf(japanese, Number.parseInt(word, 16)));
    assert.equal(number(hz), Math.round(hertz(number(pitch))));
  }
});

test("sound.md's voices give the switch's bit, the sample note, the full side and the options' level the table ships", () => {
  const [bit, sample] = line(
    /a word with bit (\d+) clear is the note, played against a sample note of (0x[0-9a-f]+), and one with bit \d+ set gives the sample note/m,
    "a record's note",
  );
  assert.deepEqual(
    [2 ** number(bit), Number.parseInt(sample, 16)],
    [base.pitch.switch, base.pitch.sample],
  );
  const [full] = line(
    /^The loader starts both sides of every record at (0x[0-9a-f]+), the SPU's full/m,
    "the sides",
  );
  assert.equal(Number.parseInt(full, 16), base.full);
  const [level] = line(
    /^It starts the options' level, the word the call reads at `0x[0-9a-f]+`, at (\d+) \(/m,
    "the options' level",
  );
  assert.equal(number(level), base.level.options);
});

test("sound.md's pitch lines give the PAL disc's flattest notes and the pitches two and four octaves over the sample note as the tables ship them", () => {
  const [low, word, flat, sharp] = line(
    /the flattest a semitone under an octave, about (\d+)% low, and the flattest word of its bank (0x[0-9a-f]+), at (\d+) against (\d+)\.$/m,
    "the PAL disc's flat notes",
  ).map((s) => (s.startsWith("0x") ? Number.parseInt(s, 16) : number(s)));
  const top = base.pitch.sample >> 8;
  const [usNotes, euNotes] = [base.pitch.notes, pal.pitch.notes];
  const [most] = line(
    /^Both versions give (\d+) from two octaves over the sample note/m,
    "the most",
  ).map(number);
  const open = usNotes.findIndex((p) => p === most);
  assert.deepEqual([open, euNotes.indexOf(most)], [top + 24, top + 24]);
  assert.deepEqual([usNotes[top + 48], euNotes[top + 47], euNotes[top + 48]], [most, most, 0]);
  const ratios = euNotes.slice(0, open).map((p, h) => [p / usNotes[h], h]);
  const [ratio, flattest] = ratios.reduce((a, b) => (b[0] < a[0] ? b : a));
  assert.equal((((flattest - top) % 12) + 12) % 12, 11);
  assert.equal(Math.round((1 - ratio) * 100), low);
  assert.deepEqual([pitchOf(pal, word), pitchOf(base, word)], [flat, sharp]);
  const [bank] = line(/^The US bank's words are (.+?), whole semitones/m, "the bank's words");
  const flats = list(bank)
    .map((w) => Number.parseInt(w, 16))
    .map((n) => [pitchOf(pal, n) / pitchOf(base, n), n]);
  assert.equal(flats.reduce((a, b) => (b[0] < a[0] ? b : a))[1], word);
  const [under] = line(
    /ships the pitch of every whole note word under (0x[0-9a-f]+) against the sample note/m,
    "the notes shipped",
  );
  for (const table of [base, pal, japanese])
    assert.equal(table.pitch.notes.length, Number.parseInt(under, 16) >> 8);
});

test("sound.md's sound call gives the table's bound and its none, the voices, the level's divisor, the root, the fall-off and the tag as the table ships them", () => {
  const [bound, entries, none] = line(
    /^A number under (\d+) is taken through a table of (\d+) halfwords at `0x[0-9a-f]+` to a sample, (\u2212\d+) for none/m,
    "the table",
  ).map(number);
  assert.deepEqual(
    [base.table.length, base.table.length, Math.min(...base.table)],
    [bound, entries, none],
  );
  const [voices, under, after] = line(
    /^The call takes the first of (\d+) voices whose entry's sample word is \u22121, free, its search testing the voices under (\d+) in its loop and the (\d+)th after it/m,
    "the voices",
  ).map(number);
  assert.deepEqual([base.voices, base.voices - 1, base.voices], [voices, under, after]);
  const [over, options] = line(
    /over (\d+), toward nothing, so the options' level of (\d+) leaves the volume as it is/m,
    "the level",
  ).map(number);
  assert.deepEqual([base.level.over, base.level.options], [over, options]);
  const [bits, from, count, first, last, shift] = line(
    /its top (\d+) bits less (\d+) index a table of (\d+) halfwords, ([\d,]+) to ([\d,]+), and that entry shifted up by half of 31 less the zeros and down by (\d+) is the root/m,
    "the root",
  ).map(number);
  const { root } = base;
  assert.deepEqual(
    [root.bits, root.from, root.table.length, root.table[0], root.table.at(-1), root.shift],
    [bits, from, count, first, last, shift],
  );
  assert.equal(count, 2 ** bits - from);
  const [times] = line(/^The fall-off is (\w+) times the distance/m, "the fall-off");
  assert.equal(WORDS[times], base.falloff);
  const [lean] = line(
    /by a third of x over the distance at most, a ratio of (\d+) to 1/m,
    "the lean",
  ).map(number);
  assert.equal((base.falloff + 1) / (base.falloff - 1), lean);
  const [tag, step] = line(
    /^A tag over (\d+) lowers the record's note by (\d+), a semitone/m,
    "the tag",
  ).map(number);
  assert.deepEqual([base.tag.over, base.tag.step, 256], [tag, step, step]);
});

test("sound.md's Japanese call gives the bound and the entries its table changes from the US one", () => {
  const [bound, gone, was, at28, newFirst, newLast, from, to] = line(
    /^The Japanese call takes numbers under (\d+) .*?: the table names no sample at (\d+), where the US's names (\d+), and names 28 at (\d+) and (\d+) to (\d+) at (\d+) to (\d+), where the US's names none or has ended\.$/m,
    "the Japanese table",
  ).map(number);
  const [us, jp] = [base.table, japanese.table];
  assert.equal(jp.length, bound);
  assert.deepEqual([jp[gone], us[gone], jp[at28]], [-1, was, 28]);
  assert.deepEqual(
    jp.slice(from, to + 1),
    Array.from({ length: newLast - newFirst + 1 }, (_, i) => newFirst + i),
  );
  const changed = jp.map((s, i) => i).filter((i) => jp[i] !== (i < us.length ? us[i] : -1));
  assert.deepEqual(changed, [
    gone,
    at28,
    ...Array.from({ length: to - from + 1 }, (_, i) => from + i),
  ]);
  assert.ok(changed.slice(1).every((i) => i >= us.length || us[i] === -1));
});

test("sound.md's helpers give the follow's shift and the reaper's passes on the base's table, and the Japanese cut freeing its voice with its silence", () => {
  const [shift] = line(
    /by the call's fall-off, both shifted down by (\d+), never reading the swap word/m,
    "the follow",
  ).map(number);
  assert.equal(base.follow.shift, shift);
  const [ended] = line(
    /^So a one-shot's voice is free (\w+) passes after its sound ends, keyed off on the first and freed on the second, and a voice cut falls silent on the reaper's next pass, .*?, and is free at once/m,
    "the passes",
  );
  assert.deepEqual(base.passes, { ended: WORDS[ended], silent: 1, free: 0 });
  line(
    /^On the Japanese disc the cuts key a voice off and free nothing, .*?, so a voice cut is free with its silence/m,
    "the Japanese cuts",
  );
  assert.deepEqual(japanese.passes, { ...base.passes, free: base.passes.silent });
  assert.deepEqual(pal.passes, base.passes);
});

const { types, kinds, moments } = base;
const heard = (by) => Object.values(by).flatMap((m) => Object.values(m));

test("sound.md's takes give each pickup its own type for its number and the fruit's one sample, as the table ships them", () => {
  const [key, glass, gem, coin, glasses, first, last] = line(
    /^A pickup's take plays its own type as its number: a key (\d+) while keys are left .*?, the hourglass (\d+) .*?, a gem (\d+) .*?, a coin (\d+) .*?, the sunglasses (\d+) .*? and each fruit, types (\d+) to (\d+), its own .*?, five numbers the table takes to one sample\.$/m,
    "the takes",
  ).map(number);
  const pickups = [
    [TYPE.KEY, key],
    [TYPE.HOURGLASS, glass],
    [TYPE.GEM, gem],
    [TYPE.COIN, coin],
    [TYPE.SUNGLASSES, glasses],
  ];
  for (const [type, said] of pickups) {
    assert.equal(said, type);
    assert.equal(types[type].take.number, said, `type ${type}`);
  }
  assert.deepEqual([first, last], [TYPE.FRUIT[0], TYPE.FRUIT.at(-1)]);
  for (const t of TYPE.FRUIT) assert.equal(types[t].take.number, t, `type ${t}`);
  assert.equal(new Set(TYPE.FRUIT.map((t) => base.table[t])).size, 1);
});

test("sound.md's last key plays its own number after a key's take, which the table ships second", () => {
  const [opens] = line(/^The last key plays (\d+) as it opens the exits/m, "the last key").map(
    number,
  );
  const key = types[TYPE.KEY];
  assert.deepEqual(Object.keys(key), ["take", "last"]);
  assert.equal(key.last.number, opens);
});

test("sound.md's pills play numbers that do not follow their types, and nothing plays the number between, which the table takes to the lethargy pill's sample", () => {
  const [lethargy, slow, invincible, glowing, bouncy, bounding, none] = line(
    /the lethargy pill, type (\d+), plays (\d+), .*? the invincibility pill, type (\d+), plays (\d+) as well .*? and the bouncy pill, type (\d+), plays (\d+) .*? no call plays (\d+), which the table takes to their sample\.$/m,
    "the pills",
  ).map(number);
  assert.deepEqual(
    [lethargy, invincible, bouncy],
    [TYPE.LETHARGY_PILL, TYPE.INVINCIBILITY_PILL, TYPE.BOUNCY_PILL],
  );
  assert.deepEqual(
    [lethargy, invincible, bouncy].map((t) => types[t].take.number),
    [slow, glowing, bounding],
  );
  assert.equal(slow, glowing);
  assert.ok(!heard(types).some((s) => s.number === none));
  assert.equal(base.table[none], base.table[slow]);
});

test("sound.md's switch is thrown off from the f4 an exit opens with and on from any other, the throw off shipped first", () => {
  const [off, lit, on] = line(
    /^A switch thrown plays by its own `f4` before the throw turns its colour over: (\d+) where it is (\d+), on, so that the throw turns it off, and (\d+) where it is off/m,
    "the switch",
  ).map(number);
  const thrown = types[TYPE.SWITCH];
  assert.deepEqual(Object.keys(thrown), ["off", "on"]);
  assert.deepEqual([thrown.off.number, thrown.on.number], [off, on]);
  assert.equal(objects.motion.types[TYPE.EXIT].opened.f4, lit);
});

test("sound.md's teleporter, boost button and crumbling block play the numbers the sound ships under their type and kind", () => {
  const [send] = line(/^A teleporter plays (\d+) as it sends the ball/m, "the teleporter").map(
    number,
  );
  const [launch] = line(
    /^A boost button plays (\d+) as it launches the ball/m,
    "the boost button",
  ).map(number);
  const [broken] = line(
    /^A crumbling block plays (\d+) as the ball first stands on it/m,
    "the crumbling block",
  ).map(number);
  assert.equal(types[TYPE.TELEPORTER].send.number, send);
  assert.equal(types[TYPE.BOOST_BUTTON].launch.number, launch);
  assert.equal(kinds[KIND.CRUMBLING].break.number, broken);
});

test("sound.md's spikes and moving spikes play one number as they kill, and the catch one for all five captivators but none for the hedgehog", () => {
  const [spikes, pop, moving, popToo] = line(
    /^Spikes, type (\d+), play (\d+) as they kill .*?, and the moving spikes, type (\d+), play (\d+) as well/m,
    "the spikes",
  ).map(number);
  assert.deepEqual([spikes, moving], [TYPE.SPIKES, TYPE.MOVING_SPIKES]);
  assert.deepEqual([types[spikes].catch.number, types[moving].catch.number], [pop, popToo]);
  const [caught, from, to, after] = line(
    /^A captivator's catch plays (\d+), one call for all five types, (\d+) to (\d+) and (\d+)/m,
    "the catch",
  ).map(number);
  const five = [
    TYPE.CAPTIVATOR_SLOW,
    TYPE.ROLLING_STONE,
    TYPE.CAPTIVATOR_QUICK,
    TYPE.CAPTIVATOR_WANDERING,
    TYPE.CAPTIVATOR_BOUNCING,
  ];
  assert.deepEqual([from, to, after], [five[0], five[3], five[4]]);
  for (const t of five) assert.equal(types[t].catch.number, caught, `type ${t}`);
  const [hedgehog] = line(
    /^The hedgehog, type (\d+), is silent in both forms/m,
    "the hedgehog",
  ).map(number);
  assert.equal(hedgehog, TYPE.HEDGEHOG);
  assert.equal(types[hedgehog], undefined);
});

test("sound.md's landings, block marked and level's start are the ball's and the level's own moments the table ships, every one at the one volume but the marking", () => {
  const [landing] = line(/^The ball's landings all play (\d+):/m, "the landings").map(number);
  const [marked, softer] = line(
    /^A block marked on a level with no key plays (\d+) at (\d+),/m,
    "the marking",
  ).map(number);
  const [start] = line(
    /^A level's start plays (\d+) just before the level's loop/m,
    "the start",
  ).map(number);
  assert.deepEqual(Object.keys(moments), ["land", "start", "mark"]);
  assert.deepEqual(
    [moments.land.number, moments.mark.number, moments.mark.volume, moments.start.number],
    [landing, marked, softer, start],
  );
  const [volume, quieter] = line(
    /^Every one of them plays at a volume of (\d+) but a block marked, which plays at (\d+)/m,
    "the volumes",
  ).map(number);
  const own = Object.entries(moments).filter(([name]) => name !== "mark");
  for (const s of [...heard(types), ...heard(kinds), ...own.map(([, s]) => s)])
    assert.equal(s.volume, volume);
  assert.equal(quieter, softer);
});

test("sound.md's fire and ice play loops under their tags at the moments' volume, the same on their kinds and their types", () => {
  const [burn, burnTag, slide, slideTag, volume] = line(
    /^Fire and ice each play a loop of their own .*?: fire plays (\d+) under tag (\d+) and ice (\d+) under tag (\d+), both at (\d+)/m,
    "fire and ice",
  ).map(number);
  const fire = kinds[KIND.FIRE].burn;
  const ice = kinds[KIND.ICE].slide;
  assert.deepEqual(
    [fire.number, fire.tag, ice.number, ice.tag, fire.volume, ice.volume],
    [burn, burnTag, slide, slideTag, volume, volume],
  );
  assert.deepEqual([types[TYPE.FIRE], types[TYPE.ICE]], [kinds[KIND.FIRE], kinds[KIND.ICE]]);
  const [first, second, firstSample, secondSample] = line(
    /^The table takes (\d+) and (\d+) to samples (\d+) and (\d+), both loops/m,
    "the loops' samples",
  ).map(number);
  assert.deepEqual([first, second], [burn, slide]);
  assert.deepEqual([base.table[first], base.table[second]], [firstSample, secondSample]);
  for (const s of [firstSample, secondSample]) assert.notEqual(base.samples[s].loop, null);
});

test("sound.md's fire holds its loop by the count the table ships, and a loop's tag is never the one an untagged call takes", () => {
  const [hold] = line(
    /the count is set to (\d+), the loop called first where it stood at nothing/m,
    "the fire's count",
  ).map(number);
  assert.equal(kinds[KIND.FIRE].burn.hold, hold);
  line(/^A voice is untagged whose tag is nothing, .*?`sound\.tag\.none`/m, "the untagged voices");
  assert.equal(base.tag.none, 0);
  const tagged = [...heard(types), ...heard(kinds)].filter((s) => "tag" in s);
  assert.deepEqual(
    tagged.map((s) => s.number),
    [
      kinds[KIND.FIRE].burn.number,
      kinds[KIND.ICE].slide.number,
      kinds[KIND.FIRE].burn.number,
      kinds[KIND.ICE].slide.number,
    ],
  );
  for (const s of tagged) assert.notEqual(s.tag, base.tag.none);
});

test("sound.md's PAL and Japanese discs ship the base's moments under the sound", () => {
  line(/^The PAL disc makes the same calls with the same numbers and volumes/m, "the PAL calls");
  line(/^The Japanese disc makes them too/m, "the Japanese calls");
  for (const table of [pal, japanese])
    assert.deepEqual([table.types, table.kinds, table.moments], [types, kinds, moments]);
});
