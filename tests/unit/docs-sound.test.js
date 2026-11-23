import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { objects, releases } from "./fixtures.js";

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
